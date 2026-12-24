import { MPEGDecoder } from "mpg123-decoder";

export type Pcm = { sampleRate: number; getChannelData: (channel: number) => Float32Array<ArrayBuffer> };
const pcm = (data: Float32Array, sampleRate: number): Pcm => {
  const own = new Float32Array(data.subarray(0, sampleRate * 90));
  return { sampleRate, getChannelData: () => own };
};

function wav(b: Uint8Array): Pcm | null {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const tag = (o: number) => String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]);
  if (b.length < 44 || tag(0) !== "RIFF" || tag(8) !== "WAVE") return null;
  let format = 0;
  let channels = 1;
  let rate = 0;
  let bits = 16;
  for (let o = 12; o + 8 <= b.length; ) {
    const size = v.getUint32(o + 4, true);
    if (tag(o) === "fmt ") {
      format = v.getUint16(o + 8, true);
      channels = v.getUint16(o + 10, true);
      rate = v.getUint32(o + 12, true);
      bits = v.getUint16(o + 22, true);
      if (format === 0xfffe) format = v.getUint16(o + 32, true);
    } else if (tag(o) === "data") {
      const step = (bits / 8) * channels;
      if (!rate || !step || !((format === 1 && [8, 16, 24, 32].includes(bits)) || (format === 3 && bits === 32))) return null;
      const n = Math.floor(Math.min(size, b.length - o - 8) / step);
      const out = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const p = o + 8 + i * step;
        out[i] =
          format === 3 ? v.getFloat32(p, true)
          : bits === 16 ? v.getInt16(p, true) / 32768
          : bits === 24 ? (((v.getUint8(p) | (v.getUint8(p + 1) << 8) | (v.getInt8(p + 2) << 16)) as number) / 8388608)
          : bits === 32 ? v.getInt32(p, true) / 2147483648
          : (v.getUint8(p) - 128) / 128;
      }
      return pcm(out, rate);
    }
    o += 8 + size + (size % 2);
  }
  return null;
}

/** MP3 ve WAV çözer; başka biçimlerde (ör. M4A) null döner. */
export async function decodeAudio(bytes: Uint8Array): Promise<Pcm | null> {
  const asWav = wav(bytes);
  if (asWav) return asWav;
  const id3 = bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33;
  if (!id3 && !(bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0)) return null;
  const d = new MPEGDecoder();
  try {
    await d.ready;
    const r = d.decode(bytes);
    return r.samplesDecoded > 2048 ? pcm(r.channelData[0], r.sampleRate) : null;
  } finally {
    d.free();
  }
}
