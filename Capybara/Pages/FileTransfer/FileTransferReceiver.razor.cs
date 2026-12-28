

using Microsoft.Extensions.Logging;

namespace Capybara.Pages.FileTransfer
{
    public partial class FileTransferReceiver
    {
        [Parameter]
        public int RoomId { get; set; }

        private ConnectionTypeEnum _connectionType = ConnectionTypeEnum.None;
        private bool _serviceUnavailable = false;

        private HubConnection _hub = null!;
        private DotNetObjectReference<FileTransferReceiver> _objRef = null!;
        private IJSObjectReference? _scriptLoader;

        private readonly List<FileTransferInfo> _files = new List<FileTransferInfo>();

        protected override async Task OnParametersSetAsync()
        {
            await base.OnInitializedAsync();
            // See FileTransferSender: static prerender must not dial the hub or touch
            // a JS runtime that does not exist outside the browser.
            if (!OperatingSystem.IsBrowser())
            {
                return;
            }
            Logger.LogDebug($"Préparation à l'initialisation du module....");
            // See FileTransferSender: file-transfer.js is loaded on demand here.
            try
            {
                _scriptLoader = await JSRuntime.InvokeAsync<IJSObjectReference>("import", "./js/app-load.js");
                await _scriptLoader.InvokeVoidAsync("ensureScript", "./js/file-transfer.js");
            }
            catch (Exception ex) when (ex is JSException or JSDisconnectedException)
            {
                Logger.LogWarning($"[FileTransferReceiver] app-load.js import failed: {ex.Message}");
                throw;
            }
            _objRef = DotNetObjectReference.Create(this);

            _hub = new HubConnectionBuilder()
                .WithUrl($"{Urls.FileShareServer}/file-transfer-hub")
                .WithAutomaticReconnect()
                .Build();

            _hub.On<string>("ReceiveSenderIceCandidate", async (candidate) =>
            {
                Logger.LogDebug("Reception des informations sur le candidat de l'émetteur");
                await InvokeAsync(StateHasChanged);
                try
                {
                    await JSRuntime.InvokeVoidAsync("receiveIceCandidate", candidate);
                }
                catch (Exception ex) when (ex is JSException or JSDisconnectedException)
                {
                    Logger.LogDebug($"[FileTransferReceiver] receiveIceCandidate failed: {ex.Message}");
                    throw;
                }
            });

            _hub.On<string>("ReceiveOffer", async (offer) =>
            {
                Logger.LogDebug("Réception de l'instruction de demande de canal réseau");
                await InvokeAsync(StateHasChanged);
                try
                {
                    await JSRuntime.InvokeVoidAsync("createReceiverConnection", offer);
                }
                catch (Exception ex) when (ex is JSException or JSDisconnectedException)
                {
                    Logger.LogDebug($"[FileTransferReceiver] createReceiverConnection failed: {ex.Message}");
                    throw;
                }
            });
            _hub.On("ReceiveSwitchConnectionType", async () =>
            {
                //Basculer en mode de transfert intermédiaire via le serveur
                _connectionType = ConnectionTypeEnum.ServiceRelay;
                await InvokeAsync(StateHasChanged);
            });
            _hub.On<string>("ReceiveFileInfo", async (fileInfo) =>
            {
                await OnReceiveFileInfo(fileInfo);
            });
            _hub.On<byte[]>("ReceiveFile", async (buffer) =>
            {
                await OnFileReceivingAsync(buffer);
            });
            _hub.On("ReceiveFileSent", async () =>
            {
                await OnFileReceived();
            });

            try
            {
                await _hub.StartAsync();
            }
            catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or Microsoft.AspNetCore.SignalR.HubException)
            {
                // See FileTransferSender: friendly degradation when the relay is down.
                _serviceUnavailable = true;
                Logger.LogWarning(ex, "Le service de transfert de fichiers est injoignable");
                return;
            }
            try
            {
                await JSRuntime.InvokeVoidAsync("initialization", _objRef, Urls.StunServer);
            }
            catch (Exception ex) when (ex is JSException or JSDisconnectedException)
            {
                Logger.LogDebug($"[FileTransferReceiver] initialization failed: {ex.Message}");
                throw;
            }

            try
            {
                var result = await _hub.InvokeAsync<string>("JoinRoom", RoomId);
                if (result != "ok")
                {
                    await Dialog.ShowMessageBoxAsync("Avertissement", result, yesText: "Confirmer");
                    NavigationManager.NavigateTo($"/file-transfer");
                }
            }
            catch (Exception ex) when (ex is Microsoft.AspNetCore.SignalR.HubException or TaskCanceledException)
            {
                _serviceUnavailable = true;
                Logger.LogWarning(ex, "La jointure de la salle {RoomId} a échoué", RoomId);
            }
        }

        [JSInvokable]
        public async Task SendIceCandidateToServer(string candidate)
        {
            Logger.LogDebug("Prêt à envoyer les informations du candidat....");
            var result = await _hub.InvokeAsync<string>("SendReceiverIceCandidate", candidate);
            Logger.LogDebug($"Réponse du serveur:{result}");
        }

        [JSInvokable]
        public async Task SendAnswerToServer(string answer)
        {
            Logger.LogDebug("Prêt à envoyer l'instruction de réponse du canal réseau....");
            var result = await _hub.InvokeAsync<string>("SendAnswer", answer);
            Logger.LogDebug($"Réponse du serveur:{result}");
            await InvokeAsync(StateHasChanged);
        }

        [JSInvokable]
        public async Task ReceiverConnected()
        {
            //receiver ready
            _connectionType = ConnectionTypeEnum.WebRTC;
            await InvokeAsync(StateHasChanged);
        }

        [JSInvokable]
        public async Task FileReceivingWithWebRTC(byte[] buffer)
        {
            await OnFileReceivingAsync(buffer);
        }

        [JSInvokable]
        public async Task FileInfoReceived(string fileInfo)
        {
            await OnReceiveFileInfo(fileInfo);
        }

        private async Task OnReceiveFileInfo(string fileInfo)
        {
            var file = JsonSerializer.Deserialize<FileTransferInfo>(fileInfo);
            if (file == null)
            {
                return;
            }
            file.FileContext = Array.Empty<byte>();
            file.State = FileTransferStateEnum.Sending;
            _files.Add(file);
            // BUGFIX: chunks arrive one at a time (WebRTC datachannel is fed 16 KB
            // blocks by file-transfer.js; the SignalR relay forwards the same 16 KB
            // blocks). `file.FileContext = chunk` kept only the LAST chunk, so every
            // file over 16 KB ended up truncated and failed its checksum. Chunks
            // are now accumulated per file until the "sent" signal completes it.
            _reassembling[file] = new MemoryStream();
            _lastRenderedPercent = -1; // new file: restart the render throttle
            await InvokeAsync(StateHasChanged);
        }

        [JSInvokable]
        public async Task FileReceivedWithWebRTC()
        {
            await OnFileReceived();
        }

        // Reassembly buffer for the file currently in Sending state; its contents
        // are handed to file.FileContext when OnFileReceived() finalizes the file.
        private readonly Dictionary<FileTransferInfo, MemoryStream> _reassembling = new();
        private int _lastRenderedPercent = -1;

        private async Task OnFileReceivingAsync(byte[] buffer)
        {
            var file = _files.FirstOrDefault(x => x.State == FileTransferStateEnum.Sending);
            if (file is null || buffer.Length == 0)
            {
                return;
            }
            if (!_reassembling.TryGetValue(file, out var stream))
            {
                stream = new MemoryStream();
                _reassembling[file] = stream;
            }
            stream.Write(buffer, 0, buffer.Length);
            file.TransferProgress = file.FileSize > 0
                ? Math.Min(100.0, (double)stream.Length / file.FileSize * 100)
                : 100.0;
            // Throttle: one render per whole percent instead of one per received chunk.
            if ((int)file.TransferProgress != _lastRenderedPercent)
            {
                _lastRenderedPercent = (int)file.TransferProgress;
                await InvokeAsync(StateHasChanged);
            }
        }

        private async Task OnFileReceived()
        {
            var file = _files.FirstOrDefault(x => x.State == FileTransferStateEnum.Sending);
            if (file is null)
            {
                return;
            }
            if (_reassembling.TryGetValue(file, out var stream))
            {
                file.FileContext = stream.ToArray();
                _reassembling.Remove(file);
                stream.Dispose();
            }
            file.State = FileTransferStateEnum.Sent;
            var checksum = await HashServiceFactory.Create(HashTypeEnum.SHA256).ComputeHashAsync(file.FileContext, false);
            if (file.Checksum != checksum)
            {
                file.Message = "Échec de la vérification du fichier";
                file.Succeed = false;
            }
            else
            {
                file.Succeed = true;
            }
            await InvokeAsync(StateHasChanged);
        }

        private async Task DownloadFileAsync(string fileName)
        {
            try
            {
                await JSRuntime.InvokeVoidAsync("saveToFileWithBufferAndName", fileName, _files.First(x => x.FileName == fileName).FileContext);
            }
            catch (Exception ex) when (ex is JSException or JSDisconnectedException)
            {
                Logger.LogDebug($"[FileTransferReceiver] saveToFileWithBufferAndName failed: {ex.Message}");
                throw;
            }
        }

        public async ValueTask DisposeAsync()
        {
            _objRef?.Dispose();
            if (_scriptLoader is not null)
            {
                try
                {
                    await _scriptLoader.DisposeAsync();
                }
                catch (JSDisconnectedException)
                {
                    // The circuit is already gone; nothing to release.
                }
            }
            foreach (var stream in _reassembling.Values)
            {
                stream.Dispose();
            }
            _reassembling.Clear();
            if (_hub is not null)
            {
                await _hub.DisposeAsync();
            }
        }
    }
}
