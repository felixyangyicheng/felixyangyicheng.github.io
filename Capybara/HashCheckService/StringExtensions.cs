using System.Globalization;

namespace Capybara.HashCheckService;

/// <summary>
/// Case helpers shared by the hash services.
/// TODO: move into a shared class library (original author's note).
/// </summary>
public static class StringExtensions
{
    public static string ToUpperOrLower(this string value, bool isToUpper)
    {
        // Culture-sensitive casing would corrupt hex digests for users whose UI
        // culture maps i -> İ etc. (Turkish). Hash output is ASCII, so invariant
        // culture is the correct choice.
        return isToUpper ? value.ToUpper(CultureInfo.InvariantCulture) : value.ToLower(CultureInfo.InvariantCulture);
    }
}
