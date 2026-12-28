using System.Security.Cryptography;
using System.Text;
using Capybara.Models.Enums;

namespace Capybara.HashCheckService;

/// <summary>
/// Computes hashes with the .NET BCL (System.Security.Cryptography).
/// SHA-1/SHA-256 are WebCrypto-backed on the browser; MD5 is not supported
/// there at all (MD5.* is [UnsupportedOSPlatform("browser")]), so it uses the
/// small managed implementation. Previously this round-tripped through JS
/// interop into crypto-js (216 KB of wwwroot JS) for all algorithms.
/// </summary>
public class HashService : IHashService
{
    // MD5 is computed in chunks of this size, yielding to the UI thread between
    // chunks: Blazor WebAssembly is single-threaded and hashing a large file in
    // one go would block rendering for a noticeable moment.
    private const int Md5ChunkSize = 256 * 1024;

    private readonly HashTypeEnum _hashType;

    public HashService(HashTypeEnum hashType)
    {
        _hashType = hashType;
    }

    public Task<string> ComputeHashAsync(string text, bool isToUpper)
    {
        return ComputeAsync(Encoding.UTF8.GetBytes(text), isToUpper);
    }

    public Task<string> ComputeHashAsync(byte[] buffer, bool isToUpper)
    {
        return ComputeAsync(buffer, isToUpper);
    }

    private async Task<string> ComputeAsync(byte[] data, bool isToUpper)
    {
        HashTypeEnum hashType = _hashType;
        byte[] hash = hashType switch
        {
            HashTypeEnum.MD5 => await ComputeMd5Async(data),
            HashTypeEnum.SHA1 => SHA1.HashData(data),
            HashTypeEnum.SHA256 => SHA256.HashData(data),
            _ => throw new ArgumentOutOfRangeException(nameof(hashType), hashType, "Type de hachage invalide"),
        };
        return Convert.ToHexString(hash).ToLowerInvariant().ToUpperOrLower(isToUpper);
    }

    private static async Task<byte[]> ComputeMd5Async(byte[] data)
    {
        if (data.Length <= Md5ChunkSize)
        {
            return ManagedMd5.HashData(data);
        }

        var hasher = new ManagedMd5.IncrementalMd5();
        for (var offset = 0; offset < data.Length; offset += Md5ChunkSize)
        {
            var length = Math.Min(Md5ChunkSize, data.Length - offset);
            hasher.Append(data.AsSpan(offset, length));
            // Let the renderer and input events breathe between chunks.
            await Task.Yield();
        }
        return hasher.FinalizeHash();
    }
}
