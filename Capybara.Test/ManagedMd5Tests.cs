using System.Security.Cryptography;
using System.Text;
using Capybara.HashCheckService;

namespace Capybara.Test;

/// <summary>
/// The BCL MD5 is unsupported on the browser platform, so the WASM app ships a
/// small managed implementation. The tests run on the desktop runtime, where
/// MD5.HashData works — perfect oracle to validate the managed one.
/// </summary>
[TestFixture]
public class ManagedMd5Tests
{
    [TestCase("", "d41d8cd98f00b204e9800998ecf8427e")]
    [TestCase("a", "0cc175b9c0f1b6a831c399e269772661")]
    [TestCase("abc", "900150983cd24fb0d6963f7d28e17f72")]
    [TestCase("message digest", "f96b697d7cb7938d525a2f31aaf161d0")]
    [TestCase("abcdefghijklmnopqrstuvwxyz", "c3fcd3d76192e4007dfb496cca67e13b")]
    public void Matches_rfc1321_test_vectors(string input, string expectedHex)
    {
        var hash = Convert.ToHexString(ManagedMd5.HashData(Encoding.UTF8.GetBytes(input))).ToLowerInvariant();

        Assert.That(hash, Is.EqualTo(expectedHex));
    }

    [Test]
    public void Matches_bcl_md5_across_block_boundaries_and_sizes()
    {
        foreach (var length in new[] { 0, 1, 55, 56, 57, 63, 64, 65, 119, 120, 121, 127, 128, 129, 200 })
        {
            var data = new byte[length];
            new Random(length).NextBytes(data);

            Assert.That(ManagedMd5.HashData(data), Is.EqualTo(MD5.HashData(data)), $"failed at length {length}");
        }

        var big = new byte[1_000_000];
        new Random(42).NextBytes(big);
        Assert.That(ManagedMd5.HashData(big), Is.EqualTo(MD5.HashData(big)), "failed at 1 MB");
    }
}
