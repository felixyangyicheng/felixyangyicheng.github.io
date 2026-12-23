using Microsoft.JSInterop;

namespace Capybara.HashCheckService;

public class HashServiceSHA256 : IHashService
{
    private readonly IJSRuntime _jSRuntime;
    public HashServiceSHA256(IJSRuntime jSRuntime)
    {
        _jSRuntime = jSRuntime;
    }

    public async Task<string> ComputeHashAsync(string text, bool isToUpper)
    {
        try
        {
            var value = await _jSRuntime.InvokeAsync<string>("GetTextSHA256", text);
            return value.ToUpperOrLower(isToUpper);
        }
        catch (Exception ex) when (ex is JSException or JSDisconnectedException)
        {
            Console.Error.WriteLine($"[HashServiceSHA256] GetTextSHA256 failed: {ex.Message}");
            return string.Empty;
        }
    }

    public async Task<string> ComputeHashAsync(byte[] buffer, bool isToUpper)
    {
        try
        {
            var value = await _jSRuntime.InvokeAsync<string>("GetFileSHA256", buffer);
            return value.ToUpperOrLower(isToUpper);
        }
        catch (Exception ex) when (ex is JSException or JSDisconnectedException)
        {
            Console.Error.WriteLine($"[HashServiceSHA256] GetFileSHA256 failed: {ex.Message}");
            return string.Empty;
        }
    }
}