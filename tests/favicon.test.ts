import { existsSync, readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

interface Image {
  width: number;
  height: number;
  /** RGBA, row by row. */
  pixels: Uint8Array;
}

/** Decodes an 8-bit RGBA, non-interlaced PNG: all the icons need. */
function decodePng(png: Uint8Array): Image {
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  let width = 0;
  let height = 0;
  const data: Uint8Array[] = [];
  for (let at = 8; at < png.length;) {
    const length = view.getUint32(at);
    const type = String.fromCharCode(...png.subarray(at + 4, at + 8));
    const body = png.subarray(at + 8, at + 8 + length);
    if (type === 'IHDR') {
      width = view.getUint32(at + 8);
      height = view.getUint32(at + 12);
      expect(
        [body[8], body[9], body[12]],
        'bit depth, colour type, interlace'
      ).toEqual([8, 6, 0]);
    }
    if (type === 'IDAT') data.push(body);
    at += 12 + length;
  }
  const raw = inflateSync(new Uint8Array(Buffer.concat(data)));
  const stride = width * 4;
  const pixels = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const byte = raw[y * (stride + 1) + 1 + x];
      const left = x >= 4 ? pixels[y * stride + x - 4] : 0;
      const up = y > 0 ? pixels[(y - 1) * stride + x] : 0;
      const corner = x >= 4 && y > 0 ? pixels[(y - 1) * stride + x - 4] : 0;
      const paeth = () => {
        const p = left + up - corner;
        const [a, b, c] = [
          Math.abs(p - left),
          Math.abs(p - up),
          Math.abs(p - corner),
        ];
        return a <= b && a <= c ? left : b <= c ? up : corner;
      };
      const predicted = [0, left, up, (left + up) >> 1, paeth()][filter];
      pixels[y * stride + x] = (byte + predicted) & 0xff;
    }
  }
  return { width, height, pixels };
}

/** The images inside an .ico, which must all be PNG-encoded. */
function decodeIco(ico: Uint8Array): Image[] {
  const view = new DataView(ico.buffer, ico.byteOffset, ico.byteLength);
  expect(view.getUint16(2, true), 'icon file type').toBe(1);
  return Array.from({ length: view.getUint16(4, true) }, (_, i) => {
    const entry = 6 + i * 16;
    const size = view.getUint32(entry + 8, true);
    const offset = view.getUint32(entry + 12, true);
    return decodePng(ico.subarray(offset, offset + size));
  });
}

const share = (
  image: Image,
  test: (r: number, g: number, b: number, a: number) => boolean
) => {
  let count = 0;
  for (let i = 0; i < image.pixels.length; i += 4) {
    const [r, g, b, a] = image.pixels.subarray(i, i + 4);
    if (test(r, g, b, a)) count++;
  }
  return count / (image.width * image.height);
};

/** The 码 icon: a black rounded square with a white glyph (partly grey at 16px, from smoothing). */
function expectTheIcon(image: Image) {
  expect(
    share(image, (r, g, b, a) => a > 200 && r + g + b < 150),
    'black'
  ).toBeGreaterThan(0.4);
  expect(
    share(image, (r, g, b, a) => a > 200 && r + g + b > 600),
    'white'
  ).toBeGreaterThan(0.05);
}

const read = (path: string) =>
  new Uint8Array(readFileSync(new URL(`../public/${path}`, import.meta.url)));

describe('favicon.ico', () => {
  // It was once the starter's placeholder: one 16px image, every pixel transparent.
  it('holds the icon at 16, 32 and 48 px', () => {
    const images = decodeIco(read('favicon.ico'));
    expect(images.map((image) => image.width)).toEqual([16, 32, 48]);
    for (const image of images) {
      expect(image.height).toBe(image.width);
      expectTheIcon(image);
    }
  });
});

describe('apple-touch-icon.png', () => {
  // iOS rounds the corners itself and shows transparency as black, so it is opaque.
  it('is the icon at 180 px, with no transparency', () => {
    expect(
      existsSync(new URL('../public/apple-touch-icon.png', import.meta.url))
    ).toBe(true);
    const image = decodePng(read('apple-touch-icon.png'));
    expect([image.width, image.height]).toEqual([180, 180]);
    expect(share(image, (_r, _g, _b, a) => a === 255)).toBe(1);
    expectTheIcon(image);
  });

  it('is linked from every page', () => {
    const layout = readFileSync(
      new URL('../src/layouts/Base.astro', import.meta.url),
      'utf8'
    );
    expect(layout).toContain(
      '<link rel="apple-touch-icon" href="/apple-touch-icon.png" />'
    );
  });
});
