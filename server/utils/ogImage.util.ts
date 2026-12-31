// OG share images — pure-Node PNG rendering, no image dependencies.
import { crc32, deflateSync } from 'node:zlib';

export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;

type Rgb = readonly [number, number, number];

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function chunk(type: string, data: Buffer): Buffer {
  const typeBuf = Buffer.from(type, 'ascii');
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])) >>> 0, 0);
  return Buffer.concat([length, typeBuf, data, crc]);
}

// Encodes 8-bit RGB pixels as a PNG — no filters, no interlace.
export function encodePng(width: number, height: number, rgb: Buffer): Buffer {
  const stride = width * 3;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    rgb.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type: truecolor RGB
  ihdr[10] = 0; // compression: deflate
  ihdr[11] = 0; // filter: none
  ihdr[12] = 0; // interlace: none
  return Buffer.concat([
    SIGNATURE,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// Accepts "#abc", "abc", "#aabbcc" — returns six uppercase digits.
function normalizeHex(value: string): string | null {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim());
  if (!match) return null;
  return match[1].length === 3
    ? [...match[1]].map((digit) => digit + digit).join('').toUpperCase()
    : match[1].toUpperCase();
}

export function hexToRgb(value: string): Rgb | null {
  const digits = normalizeHex(value);
  if (!digits) return null;
  return [
    parseInt(digits.slice(0, 2), 16),
    parseInt(digits.slice(2, 4), 16),
    parseInt(digits.slice(4, 6), 16),
  ];
}

// Parses the generator share param: three to six hex colors joined by "-".
export function parsePaletteParam(value: string): string[] | null {
  const parts = value.split('-').filter(Boolean);
  if (parts.length < 3 || parts.length > 6) return null;
  const colors: string[] = [];
  for (const part of parts) {
    const digits = normalizeHex(part);
    if (!digits) return null;
    colors.push(digits);
  }
  return colors;
}

// The palette as itself — equal horizontal color bands, no UI.
export function renderPalettePng(
  colors: string[],
  width: number = OG_IMAGE_WIDTH,
  height: number = OG_IMAGE_HEIGHT
): Buffer | null {
  if (colors.length === 0) return null;
  const rgbs: Rgb[] = [];
  for (const color of colors) {
    const rgb = hexToRgb(color);
    if (!rgb) return null;
    rgbs.push(rgb);
  }
  const rgb = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y++) {
    const band = Math.min(rgbs.length - 1, Math.floor((y / height) * rgbs.length));
    const [r, g, b] = rgbs[band];
    const row = y * width * 3;
    for (let x = 0; x < width; x++) {
      rgb[row + x * 3] = r;
      rgb[row + x * 3 + 1] = g;
      rgb[row + x * 3 + 2] = b;
    }
  }
  return encodePng(width, height, rgb);
}
