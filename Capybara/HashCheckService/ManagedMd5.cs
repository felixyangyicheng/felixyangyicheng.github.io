namespace Capybara.HashCheckService;

/// <summary>
/// Pure managed MD5 (RFC 1321). Blazor WebAssembly cannot use the BCL MD5:
/// System.Security.Cryptography defers MD5 to OS/WebCrypto APIs which do not
/// implement it, so MD5.* throws PlatformNotSupportedException on the browser
/// platform (hence the [UnsupportedOSPlatform("browser")] annotation and the
/// CA1416 warning). This class lets HashService offer MD5 without shipping
/// crypto-js to the browser. SHA-1/SHA-256 stay on the BCL (WebCrypto-backed).
/// </summary>
internal static class ManagedMd5
{
    // Per-round left-shift amounts (RFC 1321, section 3.4).
    private static readonly int[] S =
    {
        7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
        5,  9, 14, 20, 5,  9, 14, 20, 5,  9, 14, 20, 5,  9, 14, 20,
        4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
        6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
    };

    // T[i] = floor(abs(sin(i + 1)) * 2^32), computed once at type init.
    private static readonly uint[] K = BuildK();

    private static uint[] BuildK()
    {
        var k = new uint[64];
        for (var i = 0; i < 64; i++)
        {
            k[i] = (uint)(4294967296.0 * Math.Abs(Math.Sin(i + 1)));
        }
        return k;
    }

    public static byte[] HashData(byte[] data)
    {
        var bitLength = (long)data.Length * 8;

        // Pad: 0x80, then zeros so length ≡ 56 (mod 64), then 8-byte LE bit count.
        var padLength = (55 - data.Length % 64 + 64) % 64;
        var totalLength = data.Length + 1 + padLength + 8;
        var buffer = new byte[totalLength];
        Array.Copy(data, buffer, data.Length);
        buffer[data.Length] = 0x80;
        for (var i = 0; i < 8; i++)
        {
            buffer[totalLength - 8 + i] = (byte)(bitLength >> (8 * i));
        }

        uint a0 = 0x67452301, b0 = 0xEFCDAB89, c0 = 0x98BADCFE, d0 = 0x10325476;

        for (var offset = 0; offset < totalLength; offset += 64)
        {
            var m = new uint[16];
            for (var j = 0; j < 16; j++)
            {
                var p = offset + j * 4;
                m[j] = (uint)(buffer[p] | (buffer[p + 1] << 8) | (buffer[p + 2] << 16) | (buffer[p + 3] << 24));
            }

            uint a = a0, b = b0, c = c0, d = d0;
            for (var i = 0; i < 64; i++)
            {
                uint f;
                int g;
                if (i < 16)
                {
                    f = (b & c) | (~b & d);
                    g = i;
                }
                else if (i < 32)
                {
                    f = (d & b) | (~d & c);
                    g = (5 * i + 1) % 16;
                }
                else if (i < 48)
                {
                    f = b ^ c ^ d;
                    g = (3 * i + 5) % 16;
                }
                else
                {
                    f = c ^ (b | ~d);
                    g = (7 * i) % 16;
                }

                f = f + a + K[i] + m[g];
                a = d;
                d = c;
                c = b;
                b = b + RotateLeft(f, S[i]);
            }

            a0 += a;
            b0 += b;
            c0 += c;
            d0 += d;
        }

        var hash = new byte[16];
        WriteLittleEndian(hash, 0, a0);
        WriteLittleEndian(hash, 4, b0);
        WriteLittleEndian(hash, 8, c0);
        WriteLittleEndian(hash, 12, d0);
        return hash;
    }

    private static void WriteLittleEndian(byte[] buffer, int offset, uint value)
    {
        buffer[offset] = (byte)value;
        buffer[offset + 1] = (byte)(value >> 8);
        buffer[offset + 2] = (byte)(value >> 16);
        buffer[offset + 3] = (byte)(value >> 24);
    }

    private static uint RotateLeft(uint value, int count)
    {
        return (value << count) | (value >> (32 - count));
    }
}
