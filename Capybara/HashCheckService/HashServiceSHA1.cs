using Microsoft.JSInterop;

namespace Capybara.HashCheckService;

public class HashServiceSHA1 : IHashService
{
    private readonly IJSRuntime _jSRuntime;
    public HashServiceSHA1(IJSRuntime jSRuntime)
    {
        _jSRuntime = jSRuntime;
    }

    public async Task<string> ComputeHashAsync(string text, bool isToUpper)
    {
        try
        {
            var value = await _jSRuntime.InvokeAsync<string>("GetTextSHA1", text);
            return value.ToUpperOrLower(isToUpper);
        }
        catch (Exception ex) when (ex is JSException or JSDisconnectedException)
        {
            Console.Error.WriteLine($"[HashServiceSHA1] GetTextSHA1 failed: {ex.Message}");
            return string.Empty;
        }
    }

    public async Task<string> ComputeHashAsync(byte[] buffer, bool isToUpper)
    {
        try
        {
            var value = await _jSRuntime.InvokeAsync<string>("GetFileSHA1", buffer);
            return value.ToUpperOrLower(isToUpper);
        }
        catch (Exception ex) when (ex is JSException or JSDisconnectedException)
        {
            Console.Error.WriteLine($"[HashServiceSHA1] GetFileSHA1 failed: {ex.Message}");
            return string.Empty;
        }
    }
}