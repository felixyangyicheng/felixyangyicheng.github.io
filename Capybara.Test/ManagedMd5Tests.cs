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

    [Test]
    public void IncrementalMd5_matches_bcl_for_arbitrary_append_boundaries()
    {
        // The block-completion branch of Append (pending tail continued by the next
        // call) is only reachable when a chunk boundary is NOT a multiple of 64;
        // HashService's own 256 KB chunks are, so this fuzzes the splitter directly.
        var data = new byte[1_000_000];
        new Random(7).NextBytes(data);
        var expected = MD5.HashData(data);

        foreach (var chunkSize in new[] { 1, 7, 63, 65, 1000, 65_536 + 1, 262_143, 262_145 })
        {
            var hasher = new ManagedMd5.IncrementalMd5();
            for (var offset = 0; offset < data.Length; offset += chunkSize)
            {
                var length = Math.Min(chunkSize, data.Length - offset);
                hasher.Append(data.AsSpan(offset, length));
            }
            Assert.That(hasher.FinalizeHash(), Is.EqualTo(expected), $"failed appending in {chunkSize}-byte chunks");
        }
    }
}
