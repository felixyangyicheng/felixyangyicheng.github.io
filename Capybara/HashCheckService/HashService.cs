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
    private readonly HashTypeEnum _hashType;

    public HashService(HashTypeEnum hashType)
    {
        _hashType = hashType;
    }

    public Task<string> ComputeHashAsync(string text, bool isToUpper)
    {
        return Task.FromResult(Compute(Encoding.UTF8.GetBytes(text)).ToUpperOrLower(isToUpper));
    }

    public Task<string> ComputeHashAsync(byte[] buffer, bool isToUpper)
    {
        return Task.FromResult(Compute(buffer).ToUpperOrLower(isToUpper));
    }

    private string Compute(byte[] data)
    {
        HashTypeEnum hashType = _hashType;
        byte[] hash = hashType switch
        {
            HashTypeEnum.MD5 => ManagedMd5.HashData(data),
            HashTypeEnum.SHA1 => SHA1.HashData(data),
            HashTypeEnum.SHA256 => SHA256.HashData(data),
            _ => throw new ArgumentOutOfRangeException(nameof(hashType), hashType, "无效的哈希类型"),
        };
        return Convert.ToHexString(hash).ToLowerInvariant();
    }
}
