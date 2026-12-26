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
        var hasher = new IncrementalMd5();
        hasher.Append(data);
        return hasher.FinalizeHash();
    }

    /// <summary>
    /// Processes one 64-byte block: the working variables (aa..dd) run the
    /// 64-round inner loop, then their increments are folded into the running
    /// state (a..d). Identical math to the classic one-shot implementation.
    /// </summary>
    private static void ProcessBlock(ReadOnlySpan<byte> source, int offset, ref uint a, ref uint b, ref uint c, ref uint d)
    {
        var m = new uint[16];
        for (var j = 0; j < 16; j++)
        {
            var p = offset + j * 4;
            m[j] = (uint)(source[p] | (source[p + 1] << 8) | (source[p + 2] << 16) | (source[p + 3] << 24));
        }

        var aa = a;
        var bb = b;
        var cc = c;
        var dd = d;

        for (var i = 0; i < 64; i++)
        {
            uint f;
            int g;
            if (i < 16)
            {
                f = (bb & cc) | (~bb & dd);
                g = i;
            }
            else if (i < 32)
            {
                f = (dd & bb) | (~dd & cc);
                g = (5 * i + 1) % 16;
            }
            else if (i < 48)
            {
                f = bb ^ cc ^ dd;
                g = (3 * i + 5) % 16;
            }
            else
            {
                f = cc ^ (bb | ~dd);
                g = (7 * i) % 16;
            }

            f = f + aa + K[i] + m[g];
            aa = dd;
            dd = cc;
            cc = bb;
            bb = bb + RotateLeft(f, S[i]);
        }

        a += aa;
        b += bb;
        c += cc;
        d += dd;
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

    /// <summary>
    /// MD5 computed incrementally so large inputs can be fed in chunks with the
    /// UI thread yielding in between: Blazor WebAssembly is single-threaded, so
    /// one long synchronous hash would freeze rendering for hundreds of
    /// milliseconds on big files.
    /// </summary>
    internal sealed class IncrementalMd5
    {
        private uint _a = 0x67452301;
        private uint _b = 0xEFCDAB89;
        private uint _c = 0x98BADCFE;
        private uint _d = 0x10325476;

        // Bytes of the current message not yet processed into a full block.
        // 64 bytes (not 63): the pending-continuation branch fills this buffer to a
        // full block whenever a chunk boundary lands mid-block; a 63-byte buffer
        // made that CopyTo throw "Destination is too short" — dormant until the
        // boundary-fuzz test in ManagedMd5Tests reached it.
        private readonly byte[] _pending = new byte[64];
        private int _pendingLength;
        private long _totalBytes;

        public void Append(ReadOnlySpan<byte> data)
        {
            _totalBytes += data.Length;
            var offset = 0;

            if (_pendingLength > 0)
            {
                var take = Math.Min(64 - _pendingLength, data.Length);
                data.Slice(0, take).CopyTo(_pending.AsSpan(_pendingLength));
                _pendingLength += take;
                offset = take;

                if (_pendingLength < 64)
                {
                    return;
                }

                ProcessBlock(_pending, 0, ref _a, ref _b, ref _c, ref _d);
                _pendingLength = 0;
            }

            var wholeBlocks = (data.Length - offset) / 64;
            for (var i = 0; i < wholeBlocks; i++)
            {
                ProcessBlock(data, offset, ref _a, ref _b, ref _c, ref _d);
                offset += 64;
            }

            var remainder = data.Length - offset;
            if (remainder > 0)
            {
                data.Slice(offset, remainder).CopyTo(_pending);
                _pendingLength = remainder;
            }
        }

        public byte[] FinalizeHash()
        {
            // Pad: 0x80, then zeros so length ≡ 56 (mod 64), then 8-byte LE bit count.
            var bitLength = _totalBytes * 8;
            var padLength = (55 - _pendingLength % 64 + 64) % 64;
            var totalLength = _pendingLength + 1 + padLength + 8;

            var buffer = new byte[totalLength];
            Array.Copy(_pending, buffer, _pendingLength);
            buffer[_pendingLength] = 0x80;
            for (var i = 0; i < 8; i++)
            {
                buffer[totalLength - 8 + i] = (byte)(bitLength >> (8 * i));
            }

            var a = _a;
            var b = _b;
            var c = _c;
            var d = _d;
            for (var blockOffset = 0; blockOffset < totalLength; blockOffset += 64)
            {
                ProcessBlock(buffer, blockOffset, ref a, ref b, ref c, ref d);
            }

            var hash = new byte[16];
            WriteLittleEndian(hash, 0, a);
            WriteLittleEndian(hash, 4, b);
            WriteLittleEndian(hash, 8, c);
            WriteLittleEndian(hash, 12, d);
            return hash;
        }
    }
}
