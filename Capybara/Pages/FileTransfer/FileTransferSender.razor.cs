using System.Threading.Channels;

using Microsoft.Extensions.Logging;

namespace Capybara.Pages.FileTransfer
{
    public partial class FileTransferSender
    {
        private readonly CancellationTokenSource _closeCts = new();
        private int _roomId;
        private bool _isLoading = false;
        private string _loadingMessage = "";
        private string _qrValue = "";
        private BarCodes? _qrCodeGenerator;
        private bool _qrGenerated = false;

        private bool _isReceiverJoined = false;
        private bool _serviceUnavailable = false;
        private ConnectionTypeEnum _connectionType = ConnectionTypeEnum.None;

        private HubConnection _hub = null!;
        private DotNetObjectReference<FileTransferSender> _objRef = null!;
        private IJSObjectReference? _scriptLoader;

        private readonly List<FileTransferInfo> _files = new List<FileTransferInfo>();

        // One file at a time: the chunk protocol carries no file id (the receiver
        // attributes every chunk to the first Sending file), so concurrent sends
        // would interleave chunks and corrupt the transfer.
        private readonly SemaphoreSlim _fileQueueSlim = new(1, 1);
        // Ordered FIFO queue fed by UI events and drained by a single pump task:
        // replaces the old ConcurrentQueue + 2 ms busy-poll loop, and the pump
        // surfaces send failures that the fire-and-forget task used to swallow.
        private readonly Channel<FileTransferInfo> _fileQueue = Channel.CreateUnbounded<FileTransferInfo>();
        private int _lastRenderedPercent = -1;

        protected ElementReference UploadElement { get; set; }
        protected InputFile? inputFile { get; set; }

        protected override async Task OnParametersSetAsync()
        {
            await base.OnInitializedAsync();
            // Static prerender (BlazorWasmPreRendering.Build) runs on plain .NET at
            // publish time: there is no browser JS runtime here, and the hub calls
            // below would connect to the live server and CREATE A REAL ROOM from the
            // build machine. Render the markup shell only.
            if (!OperatingSystem.IsBrowser())
            {
                return;
            }
            Logger.LogDebug($"Préparation à l'initialisation de la salle....");
            // file-transfer.js is no longer a global script tag (index.html): this
            // page is its only producer, so it loads it here, before any interop.
            try
            {
                _scriptLoader = await JSRuntime.InvokeAsync<IJSObjectReference>("import", "./js/app-load.js");
                await _scriptLoader.InvokeVoidAsync("ensureScript", "./js/file-transfer.js");
            }
            catch (Exception ex) when (ex is JSException or JSDisconnectedException)
            {
                Logger.LogWarning($"[FileTransferSender] app-load.js import failed: {ex.Message}");
                throw;
            }
            _objRef = DotNetObjectReference.Create(this);


			_hub = new HubConnectionBuilder()
	           .WithUrl($"{Urls.FileShareServer}/file-transfer-hub").WithAutomaticReconnect()
	           .Build();

			_hub.On("ReceiverJoin", async () =>
            {
                Logger.LogDebug("Entrée du destinataire");
                _isReceiverJoined = true;
                await InvokeAsync(StateHasChanged);
                try
                {
                    await JSRuntime.InvokeVoidAsync("createSenderConnection");
                }
                catch (Exception ex) when (ex is JSException or JSDisconnectedException)
                {
                    Logger.LogDebug($"[FileTransferSender] createSenderConnection failed: {ex.Message}");
                    throw;
                }
            });

            _hub.On<string>("ReceiveReceiverIceCandidate", async (candidate) =>
            {
                Logger.LogDebug("Réception des informations sur le candidat de la partie destinataire");
                await InvokeAsync(StateHasChanged);
                try
                {
                    await JSRuntime.InvokeVoidAsync("receiveIceCandidate", candidate);
                }
                catch (Exception ex) when (ex is JSException or JSDisconnectedException)
                {
                    Logger.LogDebug($"[FileTransferSender] receiveIceCandidate failed: {ex.Message}");
                    throw;
                }
            });

            _hub.On<string>("ReceiveAnswer", async (answer) =>
            {
                Logger.LogDebug("Réception de l'instruction de réponse du canal réseau");
                try
                {
                    await JSRuntime.InvokeVoidAsync("receiveAnswer", answer);
                }
                catch (Exception ex) when (ex is JSException or JSDisconnectedException)
                {
                    Logger.LogDebug($"[FileTransferSender] receiveAnswer failed: {ex.Message}");
                    throw;
                }
                await InvokeAsync(StateHasChanged);
            });
            try
            {
                await _hub.StartAsync();
            }
            catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or Microsoft.AspNetCore.SignalR.HubException)
            {
                // Le service de mise en relation (duckdns) est hors ligne :
                // on reste sur la page avec un message clair plutôt que
                // de propager une exception brute vers le blazor-error-ui.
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
                Logger.LogDebug($"[FileTransferSender] initialization failed: {ex.Message}");
                throw;
            }

            try
            {
                _roomId = await _hub.InvokeAsync<int>("CreateRoom");
            }
            catch (Exception ex) when (ex is Microsoft.AspNetCore.SignalR.HubException or TaskCanceledException)
            {
                _serviceUnavailable = true;
                Logger.LogWarning(ex, "La création de la salle de transfert a échoué");
                return;
            }
            _qrValue = $"{NavigationManager.BaseUri}file-transfer/receiver/{_roomId}";

            Logger.LogDebug("En attente de l'arrivée du destinataire....");
            _ = PumpFileQueueAsync(_closeCts.Token);
        }

        protected override async Task OnAfterRenderAsync(bool firstRender)
        {
            // ZXingBlazor's BarCodes only renders once QRCodeGen is called, unlike the
            // MudBarcode component it replaced (which rendered from its Value parameter).
            if (_qrGenerated || _qrCodeGenerator is null || string.IsNullOrEmpty(_qrValue))
            {
                return;
            }

            _qrGenerated = true;
            try
            {
                await _qrCodeGenerator.QRCodeGen(_qrValue);
            }
            catch (Exception ex) when (ex is JSException or JSDisconnectedException)
            {
                Logger.LogDebug($"[FileTransferSender] QRCodeGen failed: {ex.Message}");
            }
        }

        // Single unified file-loading path (the old OnSubmit / OnUploadReadStreamAsync
        // pair duplicated the logic, and OnUploadReadStreamAsync was never referenced;
        // UploadModel was dead too). Files load sequentially on purpose: every file is
        // held fully in memory, so concurrent reads of multiple large files spike the
        // WASM heap.
        protected async Task OnChange(InputFileChangeEventArgs e)
        {
            foreach (var file in e.GetMultipleFiles(e.FileCount))
            {
                await LoadFileAsync(file);
            }
        }

        private const long MaxFileSize = 100_000_000;

        protected async Task LoadFileAsync(IBrowserFile efile)
        {
            if (efile.Size >= MaxFileSize)
            {
                Snackbar.Add($"La taille du fichier {efile.Name} dépasse la limite du système ({MaxFileSize / 1_000_000} Mo)", Severity.Warning);
                return;
            }

            await LoadingAsync("Traitement du fichier en cours...");

            var file = new FileTransferInfo();
            file.FileName = efile.Name;
            var buffer = new byte[1024 * 512];

            file.UploadProgress = 0;

            int count;
            long totalCount = 0;
            using var stream = efile.OpenReadStream(MaxFileSize);
            var finalBuffer = new byte[stream.Length];

            while ((count = await stream.ReadAsync(buffer, 0, buffer.Length)) != 0)
            {
                Buffer.BlockCopy(buffer, 0, finalBuffer, (int)totalCount, count);
                totalCount += count;
                file.UploadProgress = (int)(totalCount * 100.0 / stream.Length);
                // Throttle: one render per whole percent instead of one per 512 KB read.
                if ((int)file.UploadProgress != _lastRenderedPercent)
                {
                    _lastRenderedPercent = (int)file.UploadProgress;
                    StateHasChanged();
                }
            }

            file.FileContext = finalBuffer;
            file.FileSize = finalBuffer.Length;
            var hashService = HashServiceFactory.Create(HashTypeEnum.SHA256);
            file.Checksum = await hashService.ComputeHashAsync(finalBuffer, false);
            _files.Add(file);
            Snackbar.Add($"{file.FileName} ajouté", Severity.Info);
            StateHasChanged();

            await LoadingCompletedAsync();
        }
        [JSInvokable]
        public async Task SendIceCandidateToServer(string candidate)
        {
            Logger.LogDebug("Prêt à envoyer les informations du candidat....");
            var result = await _hub.InvokeAsync<string>("SendSenderIceCandidate", candidate);
            Logger.LogDebug($"réponse du serveur:{result}");
        }

        [JSInvokable]
        public async Task SendOfferToServer(string offer)
        {
            Logger.LogDebug("Prêt à envoyer l'instruction de demande de canal réseau....");
            var result = await _hub.InvokeAsync<string>("SendOffer", offer);
            Logger.LogDebug($"réponse du serveur:{result}");
        }

        [JSInvokable]
        public async Task SenderConnected()
        {
            //envoi est pret
            _connectionType = ConnectionTypeEnum.WebRTC;
            await InvokeAsync(StateHasChanged);
        }

        public async Task EnableServiceRelay()
        {
            _connectionType = ConnectionTypeEnum.ServiceRelay;
            var result = await _hub.InvokeAsync<string>("SwitchConnectionType");
            Logger.LogDebug($"réponse du serveur:{result}");
            await InvokeAsync(StateHasChanged);
        }

        private async Task SendFileAsync(string fileName)
        {
            var file = _files.First(x => x.FileName == fileName);
            if (file.State != FileTransferStateEnum.Init)
            {
                return;
            }
            file.State = FileTransferStateEnum.Queue;
            _fileQueue.Writer.TryWrite(file);
            await InvokeAsync(StateHasChanged);
        }

        private async Task SendAllFilesAsync()
        {
            _files.Sort((x, y) => x.FileSize.CompareTo(y.FileSize));
			foreach (var file in _files)
            {
                if (file.State != FileTransferStateEnum.Init)
                {
                    continue;
                }
                file.State = FileTransferStateEnum.Queue;
                _fileQueue.Writer.TryWrite(file);
              
            }
            await InvokeAsync(StateHasChanged);
        }
		private async Task SendFileAsync(FileTransferInfo file)
		{
			// WebRTC hand-off: sendFile() only queues the chunks in JS, so the
			// transfer really completes later via the FileSent callback; until then
			// the file must stay in Sending (progress callbacks key on it) and the
			// semaphore stays held (released by FileSent, not by finally below).
			var awaitCompletionCallback = false;
			try
			{
				file.State = FileTransferStateEnum.Sending;
				_lastRenderedPercent = -1; // new file: restart the render throttle

				FileMetadata fileMetadata = file as FileMetadata;

				if (_connectionType == ConnectionTypeEnum.WebRTC)
				{
					// Send file metadata first
					await JSRuntime.InvokeVoidAsync("sendFileInfo", JsonSerializer.Serialize(fileMetadata));

					// Send the actual file data in chunks
					awaitCompletionCallback = true;
					try
					{
						await JSRuntime.InvokeVoidAsync("sendFile", file.FileContext);
					}
					catch (Exception ex) when (ex is JSException or JSDisconnectedException)
					{
						// JS never took over: complete here so finally releases the slot.
						awaitCompletionCallback = false;
						file.State = FileTransferStateEnum.Sent;
						throw;
					}
				}
				else if (_connectionType == ConnectionTypeEnum.ServiceRelay)
				{
					// Send file metadata to the server
					await _hub.InvokeAsync("SendFileInfo", JsonSerializer.Serialize(fileMetadata));

					// Send the file data via SignalR
					await SendFileWithSignalRAsync(file);
				}

				if (_connectionType != ConnectionTypeEnum.WebRTC)
				{
					file.State = FileTransferStateEnum.Sent;
				}
			}
			catch (Exception ex) when (ex is JSException or JSDisconnectedException)
			{
				Logger.LogDebug($"[FileTransferSender] SendFileAsync interop failed: {ex.Message}");
				throw;
			}
			finally
			{
				// Release the semaphore slot when the file is sent. For a successful
				// WebRTC hand-off the release is deferred to FileSent(), when the
				// datachannel reports the last chunk; releasing here would let the
				// next file's metadata interleave with this file's chunk stream.
				if (!awaitCompletionCallback)
				{
					_fileQueueSlim.Release();
				}
			}
		}
		private async Task SendFileWithSignalRAsync(FileTransferInfo file)
		{
			int totalBytesSent = 0;
			int lastRenderedPercent = -1;

			for (int offset = 0; offset < file.FileContext.Length; offset += _chunkSize)
			{
				int remainingBytes = file.FileContext.Length - offset;
				int chunkToSend = Math.Min(_chunkSize, remainingBytes);
				byte[] chunk = new byte[chunkToSend];
				Array.Copy(file.FileContext, offset, chunk, 0, chunkToSend);

				// Send the chunk via SignalR
				await _hub.InvokeAsync("SendFile", chunk);

				totalBytesSent += chunkToSend;
				file.TransferProgress = (double)totalBytesSent / file.FileContext.Length * 100;

				// Throttle: one render per whole percent instead of one per 16 KB chunk.
				int percent = (int)file.TransferProgress;
				if (percent != lastRenderedPercent)
				{
					lastRenderedPercent = percent;
					await InvokeAsync(StateHasChanged);
				}
				await Task.Delay(10); // Optional delay to control pacing
			}

			await _hub.InvokeAsync("SendFileSent");
		}
		private async Task PumpFileQueueAsync(CancellationToken ct)
        {
            try
            {
                await foreach (var file in _fileQueue.Reader.ReadAllAsync(ct))
                {
                    await _fileQueueSlim.WaitAsync(ct);
                    try
                    {
                        // SendFileAsync owns the semaphore release: normal completions
                        // release in its finally, and so do all failure paths that throw
                        // (the WebRTC hand-off defers the release to FileSent()).
                        await SendFileAsync(file);
                    }
                    catch (OperationCanceledException)
                    {
                        throw;
                    }
                    catch (Exception)
                    {
                        // The old fire-and-forget task swallowed these exceptions: a
                        // failed hub/JS call left the file stuck in "Sending" forever.
                        // The semaphore was already released by SendFileAsync's finally.
                        file.State = FileTransferStateEnum.Failed;
                        await InvokeAsync(StateHasChanged);
                    }
                }
            }
            catch (OperationCanceledException)
            {
                // Page disposed: the queue dies with the component.
            }
        }

        private int _chunkSize = 16384;

        [JSInvokable]
        public async Task FileSending(int length)
        {
            var file = _files.FirstOrDefault(x => x.State == FileTransferStateEnum.Sending);
            if (file is null || file.FileSize <= 0)
            {
                return;
            }
            file.TransferProgress = (double)(file.FileSize - length) / file.FileSize * 100;
            // Throttle: only re-render when the whole-percent value changes.
            if ((int)file.TransferProgress != _lastRenderedPercent)
            {
                _lastRenderedPercent = (int)file.TransferProgress;
                await InvokeAsync(StateHasChanged);
            }
        }

        [JSInvokable]
        public async Task FileSent()
        {
            // Last WebRTC chunk flushed: complete the file and free the queue slot
            // (the SendFileAsync finally deliberately skipped the release for the
            // hand-off path so the next file cannot interleave its chunks).
            var file = _files.FirstOrDefault(x => x.State == FileTransferStateEnum.Sending);
            if (file != null)
            {
                file.State = FileTransferStateEnum.Sent;
                _fileQueueSlim.Release();
            }
            await InvokeAsync(StateHasChanged);
        }

        private async Task LoadingAsync(string message)
        {
            _isLoading = true;
            _loadingMessage = message;
            await InvokeAsync(StateHasChanged);
        }
        private async Task LoadingCompletedAsync()
        {
            _isLoading = false;
            _loadingMessage = "";
            await InvokeAsync(StateHasChanged);
        }

        public async ValueTask DisposeAsync()
        {
            _closeCts.Cancel();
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
            // The hub connection outlives the render tree unless disposed here;
            // it is only created in the browser (see OnParametersSetAsync), so
            // the prerendered build pass never reaches this with a null hub.
            if (_hub is not null)
            {
                await _hub.DisposeAsync();
            }
            _closeCts.Dispose();
        }
 
    }
}
