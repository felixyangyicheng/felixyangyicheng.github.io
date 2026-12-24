using System.Globalization;
using Capybara.HashCheckService;

namespace Capybara.Test;

[TestFixture]
public class StringExtensionsTests
{
    [TestCase("a1B2", true, "A1B2")]
    [TestCase("a1B2", false, "a1b2")]
    public void Upper_lower_flags(string value, bool toUpper, string expected)
    {
        Assert.That(value.ToUpperOrLower(toUpper), Is.EqualTo(expected));
    }

    [Test]
    public void Casing_is_invariant_under_turkish_culture()
    {
        var original = CultureInfo.CurrentCulture;
        try
        {
            CultureInfo.CurrentCulture = new CultureInfo("tr-TR");

            // In Turkish, "i".ToUpper() yields "İ" (I with dot), which would
            // corrupt hex digests. Invariant culture must give plain "I".
            Assert.That("info".ToUpperOrLower(true), Is.EqualTo("INFO"));
            Assert.That("INFO".ToUpperOrLower(false), Is.EqualTo("info"));
        }
        finally
        {
            CultureInfo.CurrentCulture = original;
        }
    }
}
