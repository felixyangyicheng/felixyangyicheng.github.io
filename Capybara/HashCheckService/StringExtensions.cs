namespace Capybara.HashCheckService;

/// <summary>
/// Case helpers shared by the hash services.
/// TODO: move into a shared class library (original author's note).
/// </summary>
public static class StringExtensions
{
    public static string ToUpperOrLower(this string value, bool isToUpper)
    {
        return isToUpper ? value.ToUpper() : value.ToLower();
    }
}