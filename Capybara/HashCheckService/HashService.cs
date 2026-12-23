using Microsoft.JSInterop;

namespace Capybara.HashCheckService;

/// <summary>
/// Computes hashes by invoking the crypto-js helpers exposed on window
/// (see wwwroot/js/crypto-js-inner.js). Replaces the former per-algorithm
/// HashServiceMD5/HashServiceSHA1/HashServiceSHA256 classes, which differed
/// only in the JS function names they called.
/// </summary>
public class HashService : IHashService
{
    private readonly IJSRuntime _jSRuntime;
    private readonly string _textFunction;
    private readonly string _fileFunction;

    public HashService(IJSRuntime jSRuntime, HashTypeEnum hashType)
    {
        _jSRuntime = jSRuntime;
        (_textFunction, _fileFunction) = hashType switch
        {
            HashTypeEnum.MD5 => ("GetTextMD5", "GetFileMD5"),
            HashTypeEnum.SHA1 => ("GetTextSHA1", "GetFileSHA1"),
            HashTypeEnum.SHA256 => ("GetTextSHA256", "GetFileSHA256"),
            _ => throw new ArgumentOutOfRangeException(nameof(hashType), hashType, "无效的哈希类型"),
        };
    }

    public async Task<string> ComputeHashAsync(string text, bool isToUpper)
    {
        try
        {
            var value = await _jSRuntime.InvokeAsync<string>(_textFunction, text);
            return value.ToUpperOrLower(isToUpper);
        }
        catch (Exception ex) when (ex is JSException or JSDisconnectedException)
        {
            Console.Error.WriteLine($"[HashService] {_textFunction} failed: {ex.Message}");
            return string.Empty;
        }
    }

    public async Task<string> ComputeHashAsync(byte[] buffer, bool isToUpper)
    {
        try
        {
            var value = await _jSRuntime.InvokeAsync<string>(_fileFunction, buffer);
            return value.ToUpperOrLower(isToUpper);
        }
        catch (Exception ex) when (ex is JSException or JSDisconnectedException)
        {
            Console.Error.WriteLine($"[HashService] {_fileFunction} failed: {ex.Message}");
            return string.Empty;
        }
    }
}
