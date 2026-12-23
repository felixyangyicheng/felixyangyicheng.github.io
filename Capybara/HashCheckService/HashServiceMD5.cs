using Microsoft.JSInterop;

namespace Capybara.HashCheckService;

public class HashServiceMD5 : IHashService
{
    private readonly IJSRuntime _jSRuntime;
    public HashServiceMD5(IJSRuntime jSRuntime)
    {
        _jSRuntime = jSRuntime;
    }

    public async Task<string> ComputeHashAsync(string text, bool isToUpper)
    {
        try
        {
            var value = await _jSRuntime.InvokeAsync<string>("GetTextMD5", text);
            return value.ToUpperOrLower(isToUpper);
        }
        catch (Exception ex) when (ex is JSException or JSDisconnectedException)
        {
            Console.Error.WriteLine($"[HashServiceMD5] GetTextMD5 failed: {ex.Message}");
            return string.Empty;
        }
    }

    public async Task<string> ComputeHashAsync(byte[] buffer, bool isToUpper)
    {
        try
        {
            var value = await _jSRuntime.InvokeAsync<string>("GetFileMD5", buffer);
            return value.ToUpperOrLower(isToUpper);
        }
        catch (Exception ex) when (ex is JSException or JSDisconnectedException)
        {
            Console.Error.WriteLine($"[HashServiceMD5] GetFileMD5 failed: {ex.Message}");
            return string.Empty;
        }
    }
}