/* ================================================================
   PIXEL SIZE OF A STORED PICTURE, READ FROM ITS OWN HEADER.
   Used for og:image:width/height and the ImageObject of the share image.
   WARNING: THE COPY A LINK-PREVIEW CRAWLER IS SENT, NOT THE ORIGINAL. A
   compressed picture (panel §5.305) is answered per browser; crawlers send a bare
   wildcard and get the smallest JPEG/PNG (db/index.ts → imageAccept). That copy
   can be smaller than the original - a quality level caps the longest edge - so
   the size is read from exactly the file loadAssetMeta picks for "no AVIF, no
   WebP". A size that cannot be read is left out, never guessed.
   ================================================================ */
import { closeSync, openSync, readSync } from 'node:fs';
import { loadAssetMeta, loadAssetSlice } from './index';

export interface ImageSize {
  width: number;
  height: number;
  mime: string;
}

/* JPEG puts its size in the frame header, which can sit behind large EXIF/ICC
   blocks. Half a megabyte leaves ample room without reading a whole file; a
   header further in than that simply yields no size (and no tag). */
const HEAD_BYTES = 512 * 1024;

function head(path: string): { bytes: Uint8Array; mime: string } | undefined {
  const meta = loadAssetMeta(path);
  if (!meta) return undefined;
  if (meta.filePath) {
    const fd = openSync(meta.filePath, 'r');
    try {
      const buf = new Uint8Array(Math.min(HEAD_BYTES, meta.size));
      const n = readSync(fd, buf, 0, buf.length, 0);
      return { bytes: buf.subarray(0, n), mime: meta.mime };
    } finally {
      closeSync(fd);
    }
  }
  const bytes = loadAssetSlice(path, 0, Math.min(HEAD_BYTES, meta.size));
  return bytes ? { bytes, mime: meta.mime } : undefined;
}

const be16 = (b: Uint8Array, i: number) => (b[i] << 8) | b[i + 1];
const be32 = (b: Uint8Array, i: number) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;

/** Width and height in the bytes of a PNG, JPEG or GIF; undefined otherwise. */
export function sizeFromBytes(b: Uint8Array): { width: number; height: number } | undefined {
  // PNG: signature, then the IHDR chunk with width and height at 16..23.
  if (b.length >= 24 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) {
    return { width: be32(b, 16), height: be32(b, 20) };
  }
  // GIF: logical screen size, little-endian, at 6..9.
  if (b.length >= 10 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) {
    return { width: b[6] | (b[7] << 8), height: b[8] | (b[9] << 8) };
  }
  // JPEG: walk the markers to the first start-of-frame (SOF0..SOF15 except
  // DHT C4, JPG C8 and DAC CC); height then width follow its precision byte.
  if (b.length >= 4 && b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) return undefined;
      const marker = b[i + 1];
      if (marker === 0xff) { i += 1; continue; }
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { i += 2; continue; }
      const len = be16(b, i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { width: be16(b, i + 7), height: be16(b, i + 5) };
      }
      if (marker === 0xda || len < 2) return undefined;
      i += 2 + len;
    }
  }
  return undefined;
}

/** The size of the picture at a site path, as a crawler receives it. */
export function imageSize(path: string): ImageSize | undefined {
  try {
    const h = head(path);
    if (!h) return undefined;
    const s = sizeFromBytes(h.bytes);
    return s && s.width > 0 && s.height > 0 ? { ...s, mime: h.mime } : undefined;
  } catch {
    return undefined;
  }
}
