

using Microsoft.Extensions.Logging;

namespace Capybara.Pages.FileTransfer
{
    public partial class FileTransferReceiver
    {
        [Parameter]
        public int RoomId { get; set; }

        private ConnectionTypeEnum _connectionType = ConnectionTypeEnum.None;

        private HubConnection _hub = null!;
        private DotNetObjectReference<FileTransferReceiver> _objRef = null!;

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
            Logger.LogDebug($"PrÃ©paration Ã  l'initialisation du module....");
            _objRef = DotNetObjectReference.Create(this);

            _hub = new HubConnectionBuilder()
                .WithUrl($"{Configuration["fileshare.srv"]}/file-transfer-hub")
                .WithAutomaticReconnect()
                .Build();

            _hub.On<string>("ReceiveSenderIceCandidate", async (candidate) =>
            {
                Logger.LogDebug("Reception des informations sur le candidat de l'Ã©metteur");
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
                Logger.LogDebug("RÃ©ception de l'instruction de demande de canal rÃ©seau");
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
                //Basculer en mode de transfert intermÃ©diaire via le serveur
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

            await _hub.StartAsync();
            try
            {
                await JSRuntime.InvokeVoidAsync("initialization", _objRef, Configuration["StunServer"]);
            }
            catch (Exception ex) when (ex is JSException or JSDisconnectedException)
            {
                Logger.LogDebug($"[FileTransferReceiver] initialization failed: {ex.Message}");
                throw;
            }

            var result = await _hub.InvokeAsync<string>("JoinRoom", RoomId);
            if (result != "ok")
            {
                await Dialog.ShowMessageBoxAsync("Avertissement", result, yesText: "Confirmer");
                NavigationManager.NavigateTo($"/file-transfer");
                return;
            }
        }

        [JSInvokable]
        public async Task SendIceCandidateToServer(string candidate)
        {
            Logger.LogDebug("PrÃªt Ã  envoyer les informations du candidat....");
            var result = await _hub.InvokeAsync<string>("SendReceiverIceCandidate", candidate);
            Logger.LogDebug($"RÃ©ponse du serveur:{result}");
        }

        [JSInvokable]
        public async Task SendAnswerToServer(string answer)
        {
            Logger.LogDebug("PrÃªt Ã  envoyer l'instruction de rÃ©ponse du canal rÃ©seau....");
            var result = await _hub.InvokeAsync<string>("SendAnswer", answer);
            Logger.LogDebug($"RÃ©ponse du serveur:{result}");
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
            // file over 16 KB ended up truncated and failed its SHA1 check. Chunks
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
            var sha1 = await HashServiceFactory.Create(HashTypeEnum.SHA1).ComputeHashAsync(file.FileContext, false);
            if (file.SHA1 != sha1)
            {
                file.Message = "Ã‰chec de la vÃ©rification du fichier";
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
