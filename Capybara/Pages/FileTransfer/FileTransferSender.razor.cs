using System.Threading.Channels;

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
        private ConnectionTypeEnum _connectionType = ConnectionTypeEnum.None;

        private HubConnection _hub = null!;
        private DotNetObjectReference<FileTransferSender> _objRef = null!;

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


        protected class UploadModel
        {
            public int Progress { get; set; } = 0;
            public bool Uploaded { get; set; } = false;
            public bool Deleted { get; set; }

            public string Name { get; set; } = "";

            public DateTimeOffset LastModified { get; set; }

            public long Size { get; set; }

            public string ContentType { get; set; } = "";
            public byte[] Content { get; set; } = [];

        }

      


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
            System.Console.WriteLine($"Préparation à l'initialisation de la salle....");
            _objRef = DotNetObjectReference.Create(this);


			_hub = new HubConnectionBuilder()
	           .WithUrl($"{Configuration["fileshare.srv"]}/file-transfer-hub").WithAutomaticReconnect()
	           .Build();

			_hub.On("ReceiverJoin", async () =>
            {
                System.Console.WriteLine("Entrée du destinataire");
                _isReceiverJoined = true;
                await InvokeAsync(StateHasChanged);
                try
                {
                    await JSRuntime.InvokeVoidAsync("createSenderConnection");
                }
                catch (Exception ex) when (ex is JSException or JSDisconnectedException)
                {
                    System.Console.WriteLine($"[FileTransferSender] createSenderConnection failed: {ex.Message}");
                    throw;
                }
            });

            _hub.On<string>("ReceiveReceiverIceCandidate", async (candidate) =>
            {
                System.Console.WriteLine("Réception des informations sur le candidat de la partie destinataire");
                await InvokeAsync(StateHasChanged);
                try
                {
                    await JSRuntime.InvokeVoidAsync("receiveIceCandidate", candidate);
                }
                catch (Exception ex) when (ex is JSException or JSDisconnectedException)
                {
                    System.Console.WriteLine($"[FileTransferSender] receiveIceCandidate failed: {ex.Message}");
                    throw;
                }
            });

            _hub.On<string>("ReceiveAnswer", async (answer) =>
            {
                System.Console.WriteLine("Réception de l'instruction de réponse du canal réseau");
                try
                {
                    await JSRuntime.InvokeVoidAsync("receiveAnswer", answer);
                }
                catch (Exception ex) when (ex is JSException or JSDisconnectedException)
                {
                    System.Console.WriteLine($"[FileTransferSender] receiveAnswer failed: {ex.Message}");
                    throw;
                }
                await InvokeAsync(StateHasChanged);
            });
            await _hub.StartAsync();

            try
            {
                await JSRuntime.InvokeVoidAsync("initialization", _objRef, Configuration["StunServer"]);
            }
            catch (Exception ex) when (ex is JSException or JSDisconnectedException)
            {
                System.Console.WriteLine($"[FileTransferSender] initialization failed: {ex.Message}");
                throw;
            }

            _roomId = await _hub.InvokeAsync<int>("CreateRoom");
            _qrValue = $"{NavigationManager.BaseUri}file-transfer/receiver/{_roomId}";

            System.Console.WriteLine("En attente de l'arrivée du destinataire....");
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
                System.Console.WriteLine($"[FileTransferSender] QRCodeGen failed: {ex.Message}");
            }
        }

        protected async Task OnChange(InputFileChangeEventArgs e)
        {

            var fileList = e.GetMultipleFiles(e.FileCount);
    
            var tasks = fileList.Select(async f => await OnSubmit(f));
            await Task.WhenAll(tasks);
        }

        protected async Task OnSubmit(IBrowserFile efile)
        {
            await LoadingAsync("Traitement du fichier en cours...");

            if (efile == null) return;

            var file = new FileTransferInfo();
            file.FileName = efile.Name;
            var ms = new MemoryStream();
            // await efile.OpenReadStream(512000 * 1000).CopyToAsync(ms);
            // var buffer = ms.ToArray();
            var buffer = new byte[1024 * 512];



            file.UploadProgress = 0;

            int count;
            int totalCount = 0;
            using var stream = efile.OpenReadStream(512000*1000);
            var finalBuffer = new byte[stream.Length];

            while ((count = await stream.ReadAsync(buffer, 0, buffer.Length)) != 0)
            {
                Buffer.BlockCopy(buffer, 0, finalBuffer, totalCount, count);
                totalCount += count;
                file.UploadProgress = (int)(totalCount * 100.0 / stream.Length);
                // Throttle: one render per whole percent instead of one per 512 KB read.
                if ((int)file.UploadProgress != _lastRenderedPercent)
                {
                    _lastRenderedPercent = (int)file.UploadProgress;
                    StateHasChanged();
                }
            }

            // BUGFIX: `buffer` is the 512 KB read buffer (last chunk only);
            // `finalBuffer` holds the whole file.
            file.FileContext = finalBuffer;
            file.FileSize = finalBuffer.Length;
            var hashService = HashServiceFactory.Create(HashTypeEnum.SHA1);
            file.SHA1 = await hashService.ComputeHashAsync(finalBuffer, false);
            _files.Add(file);
            StateHasChanged();

            await LoadingCompletedAsync();
        }
        [JSInvokable]
        public async Task SendIceCandidateToServer(string candidate)
        {
            System.Console.WriteLine("Prêt à envoyer les informations du candidat....");
            var result = await _hub.InvokeAsync<string>("SendSenderIceCandidate", candidate);
            System.Console.WriteLine($"réponse du serveur:{result}");
        }

        [JSInvokable]
        public async Task SendOfferToServer(string offer)
        {
            System.Console.WriteLine("Prêt à envoyer l'instruction de demande de canal réseau....");
            var result = await _hub.InvokeAsync<string>("SendOffer", offer);
            System.Console.WriteLine($"réponse du serveur:{result}");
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
            System.Console.WriteLine($"réponse du serveur:{result}");
            await InvokeAsync(StateHasChanged);
        }

        protected async Task OnUploadReadStreamAsync(IBrowserFile f)
        {
            long maxFileSize = 100000000;
            if (f.Size >= maxFileSize)
            {
                var options = new DialogOptions()
                {
                    NoHeader = true
                };
                var parameters = new DialogParameters();
                parameters.Add("ContentText", $"La taille du fichier {f.Name} dépasse la limite du système");
				await Dialog.ShowAsync<DialogOk>("Avertissement", parameters, options);
                return;
            }
            var file = new FileTransferInfo();
            file.FileName = f.Name;
            var ms = new MemoryStream();
            await f.OpenReadStream(maxFileSize).CopyToAsync(ms);
            var buffer = ms.ToArray();
            file.FileContext = buffer;
            file.FileSize = buffer.Length;
            var hashService = HashServiceFactory.Create(HashTypeEnum.SHA1);
            file.SHA1 = await hashService.ComputeHashAsync(buffer, false);
            _files.Add(file);
            Snackbar.Add($"{file.FileName} ajouté", Severity.Info);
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
				System.Console.WriteLine($"[FileTransferSender] SendFileAsync interop failed: {ex.Message}");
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
