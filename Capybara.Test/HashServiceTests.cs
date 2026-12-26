using System.Security.Cryptography;
using System.Text;
using Capybara.HashCheckService;
using Capybara.Models.Enums;

namespace Capybara.Test;

/// <summary>
/// End-to-end tests for the hash services (factory + HashService + algorithms),
/// using the standard RFC test vectors. These now run without any JS interop,
/// which is what makes them possible in the first place.
/// </summary>
[TestFixture]
public class HashServiceTests
{
    [TestCase(HashTypeEnum.MD5, "abc", "900150983cd24fb0d6963f7d28e17f72")]
    [TestCase(HashTypeEnum.SHA1, "abc", "a9993e364706816aba3e25717850c26c9cd0d89d")]
    [TestCase(HashTypeEnum.SHA256, "abc", "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad")]
    [TestCase(HashTypeEnum.MD5, "", "d41d8cd98f00b204e9800998ecf8427e")]
    [TestCase(HashTypeEnum.SHA1, "", "da39a3ee5e6b4b0d3255bfef95601890afd80709")]
    [TestCase(HashTypeEnum.SHA256, "", "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855")]
    public async Task Text_hash_matches_known_vectors(HashTypeEnum hashType, string text, string expectedHex)
    {
        var service = new HashServiceFactory().Create(hashType);

        var actual = await service.ComputeHashAsync(text, false);

        Assert.That(actual, Is.EqualTo(expectedHex));
    }

    [TestCase(HashTypeEnum.SHA256, "abc", "BA7816BF8F01CFEA414140DE5DAE2223B00361A396177A9CB410FF61F20015AD")]
    public async Task Text_hash_uppercase_flag(HashTypeEnum hashType, string text, string expectedHex)
    {
        var service = new HashServiceFactory().Create(hashType);

        var actual = await service.ComputeHashAsync(text, true);

        Assert.That(actual, Is.EqualTo(expectedHex));
    }

    [TestCase(HashTypeEnum.SHA1, "abc", "a9993e364706816aba3e25717850c26c9cd0d89d")]
    [TestCase(HashTypeEnum.MD5, "abc", "900150983cd24fb0d6963f7d28e17f72")]
    public async Task Byte_buffer_hash_matches_known_vectors(HashTypeEnum hashType, string text, string expectedHex)
    {
        var service = new HashServiceFactory().Create(hashType);

        var actual = await service.ComputeHashAsync(Encoding.UTF8.GetBytes(text), false);

        Assert.That(actual, Is.EqualTo(expectedHex));
    }

    [Test]
    public void Factory_creates_a_service_for_every_hash_type()
    {
        foreach (var hashType in Enum.GetValues<HashTypeEnum>())
        {
            Assert.That(new HashServiceFactory().Create(hashType), Is.Not.Null, $"no service for {hashType}");
        }
    }

    [Test]
    public async Task Md5_above_chunk_threshold_matches_oneshot_and_bcl()
    {
        // HashService switches to incremental feeding above 256 KB; the result must
        // be identical to the single-pass path and to the BCL oracle on desktop.
        foreach (var length in new[] { 262_144, 262_145, 600_001, 1_000_000 })
        {
            var data = new byte[length];
            new Random(length).NextBytes(data);

            var viaService = await new HashService(HashTypeEnum.MD5).ComputeHashAsync(data, false);
            var expected = Convert.ToHexString(MD5.HashData(data)).ToLowerInvariant();

            Assert.That(viaService, Is.EqualTo(expected), $"failed at length {length}");
        }
    }
}
