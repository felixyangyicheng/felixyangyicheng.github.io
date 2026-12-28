using Capybara.Models.Enums;

namespace Capybara.Models;
internal class FileTransferInfo : FileMetadata
{
    public byte[] FileContext { get; set; } = Array.Empty<byte>();
    public FileTransferStateEnum State { get; set; }
    public double TransferProgress { get; set; }
    public double UploadProgress { get; set; }
    public bool Succeed { get; set; }
    public string Message { get; set; } = "";
}

internal class FileMetadata
{
    public string FileName { get; set; } = null!;
    public string Checksum { get; set; } = null!;
    public int FileSize { get; set; }
}