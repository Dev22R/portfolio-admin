/**
 * Generates the complete favicon, Apple touch, PWA, maskable, and notification badge icon set
 * from our custom DM geometric monogram SVG.
 * Uses `sharp` when available, with a pure-Node zlib PNG fallback if native addons are blocked.
 *
 * Usage: npm run icons:generate
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const publicDir = path.join(rootDir, 'public');
const iconsDir = path.join(publicDir, 'icons');

fs.mkdirSync(iconsDir, { recursive: true });

function buildLogoSvg({ maskable = false, solidSquare = false } = {}) {
  const scale = maskable ? 0.72 : 1;
  const offset = maskable ? (64 * (1 - scale)) / 2 : 0;
  const rx = solidSquare || maskable ? 0 : 16;

  return `<svg viewBox="0 0 64 64" width="512" height="512" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="dm-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#6366f1" />
      <stop offset="55%" stop-color="#4f46e5" />
      <stop offset="100%" stop-color="#3730a3" />
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="64" height="64" rx="${rx}" fill="url(#dm-bg)" />
  <g transform="translate(${offset}, ${offset}) scale(${scale})">
    <path d="M15 20h7.5c6.9 0 11.5 4.7 11.5 12s-4.6 12-11.5 12H15V20Z" stroke="#ffffff" stroke-width="4.4" stroke-linejoin="round" />
    <path d="M36.5 44V20l6.25 10.5L49 20v24" stroke="#ffffff" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" />
    <circle cx="49" cy="14" r="3.6" fill="#34d399" />
  </g>
</svg>`;
}

function buildMonochromeBadgeSvg() {
  return `<svg viewBox="0 0 64 64" width="96" height="96" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M13 19h8c7.4 0 12.2 5 12.2 13S28.4 45 21 45h-8V19Z" stroke="#ffffff" stroke-width="5" stroke-linejoin="round" />
  <path d="M36.5 45V19l6.5 11.5L49.5 19v26" stroke="#ffffff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" />
</svg>`;
}

/**
 * Pack an array of PNG buffers into a multi-resolution .ico file.
 */
function packIco(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);

  const entries = [];
  let offset = 6 + images.length * 16;

  for (const img of images) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(img.size >= 256 ? 0 : img.size, 0);
    entry.writeUInt8(img.size >= 256 ? 0 : img.size, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(img.data.length, 8);
    entry.writeUInt32LE(offset, 12);
    entries.push(entry);
    offset += img.data.length;
  }

  return Buffer.concat([header, ...entries, ...images.map((i) => i.data)]);
}

/* ---------------- Pure-Node PNG Fallback Rasterizer ---------------- */
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function distToRoundedRect(px, py, size, r) {
  const half = size / 2;
  const qx = Math.abs(px - half) - (half - r);
  const qy = Math.abs(py - half) - (half - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0);
}

function renderLogoPngFallback(size, { maskable = false, solidSquare = false, monochrome = false } = {}) {
  const raw = Buffer.alloc(size * (1 + size * 4));
  const scale = maskable ? 0.72 : 1;
  const offset = (1 - scale) / 2;
  const toNorm = (v) => (v - offset) / scale;

  for (let y = 0; y < size; y += 1) {
    const rowStart = y * (1 + size * 4);
    raw[rowStart] = 0;
    for (let x = 0; x < size; x += 1) {
      const nx = toNorm((x + 0.5) / size);
      const ny = toNorm((y + 0.5) / size);
      const idx = rowStart + 1 + x * 4;

      let bgA = 255;
      if (!solidSquare && !maskable && !monochrome) {
        const dRect = distToRoundedRect(x + 0.5, y + 0.5, size, size * 0.25);
        if (dRect > 0.75) bgA = 0;
        else if (dRect > -0.75) bgA = Math.round(((0.75 - dRect) / 1.5) * 255);
      }
      if (monochrome) bgA = 0;

      // Gradient background (#6366f1 -> #4f46e5 -> #3730a3)
      const t = (x + y) / (2 * size);
      let r = Math.round(99 + (55 - 99) * t);
      let g = Math.round(102 + (48 - 102) * t);
      let b = Math.round(241 + (163 - 241) * t);
      let a = bgA;

      // Check DM strokes in normalized 0..1 space (mapped from 64x64 viewBox)
      const strokeHalf = 2.3 / 64;
      const dSegments = [
        // D vertical + top/bottom + curve approx
        distToSegment(nx, ny, 15 / 64, 20 / 64, 15 / 64, 44 / 64),
        distToSegment(nx, ny, 15 / 64, 20 / 64, 23 / 64, 20 / 64),
        distToSegment(nx, ny, 15 / 64, 44 / 64, 23 / 64, 44 / 64),
        distToSegment(nx, ny, 23 / 64, 20 / 64, 32 / 64, 24 / 64),
        distToSegment(nx, ny, 32 / 64, 24 / 64, 34 / 64, 32 / 64),
        distToSegment(nx, ny, 34 / 64, 32 / 64, 32 / 64, 40 / 64),
        distToSegment(nx, ny, 32 / 64, 40 / 64, 23 / 64, 44 / 64),
        // M strokes
        distToSegment(nx, ny, 36.5 / 64, 44 / 64, 36.5 / 64, 20 / 64),
        distToSegment(nx, ny, 36.5 / 64, 20 / 64, 42.75 / 64, 30.5 / 64),
        distToSegment(nx, ny, 42.75 / 64, 30.5 / 64, 49 / 64, 20 / 64),
        distToSegment(nx, ny, 49 / 64, 20 / 64, 49 / 64, 44 / 64),
      ];
      const minStroke = Math.min(...dSegments);

      const dDot = Math.hypot(nx - 49 / 64, ny - 14 / 64) - 3.6 / 64;

      if (minStroke <= strokeHalf) {
        r = 255;
        g = 255;
        b = 255;
        a = 255;
      } else if (!monochrome && dDot <= 0) {
        r = 52;
        g = 211;
        b = 153;
        a = 255;
      }

      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
      raw[idx + 3] = a;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

async function generate() {
  const standardSvg = buildLogoSvg({ maskable: false, solidSquare: false });
  const appleSvg = buildLogoSvg({ maskable: false, solidSquare: true });
  const maskableSvg = buildLogoSvg({ maskable: true, solidSquare: true });
  const badgeSvg = buildMonochromeBadgeSvg();

  // Always write crisp SVG favicon
  fs.writeFileSync(path.join(publicDir, 'favicon.svg'), standardSvg, 'utf8');

  let sharpLib = null;
  try {
    sharpLib = (await import('sharp')).default;
    // Trigger native load check
    await sharpLib(Buffer.from(standardSvg)).resize(16, 16).png().toBuffer();
  } catch {
    sharpLib = null;
    console.warn('[icons:generate] sharp native module unavailable, using built-in Node PNG generator.');
  }

  if (sharpLib) {
    const icoPngs = await Promise.all(
      [16, 32, 48].map(async (size) => ({
        size,
        data: await sharpLib(Buffer.from(standardSvg)).resize(size, size).png().toBuffer(),
      }))
    );
    fs.writeFileSync(path.join(publicDir, 'favicon.ico'), packIco(icoPngs));

    await sharpLib(Buffer.from(appleSvg))
      .resize(180, 180)
      .flatten({ background: '#4f46e5' })
      .png()
      .toFile(path.join(publicDir, 'apple-touch-icon.png'));

    await sharpLib(Buffer.from(standardSvg))
      .resize(192, 192)
      .png()
      .toFile(path.join(iconsDir, 'icon-192.png'));

    await sharpLib(Buffer.from(standardSvg))
      .resize(512, 512)
      .png()
      .toFile(path.join(iconsDir, 'icon-512.png'));

    await sharpLib(Buffer.from(maskableSvg))
      .resize(192, 192)
      .flatten({ background: '#4f46e5' })
      .png()
      .toFile(path.join(iconsDir, 'icon-maskable-192.png'));

    await sharpLib(Buffer.from(maskableSvg))
      .resize(512, 512)
      .flatten({ background: '#4f46e5' })
      .png()
      .toFile(path.join(iconsDir, 'icon-maskable-512.png'));

    await sharpLib(Buffer.from(badgeSvg))
      .resize(96, 96)
      .png()
      .toFile(path.join(iconsDir, 'badge-96.png'));
  } else {
    const icoPngs = [16, 32, 48].map((size) => ({
      size,
      data: renderLogoPngFallback(size, { solidSquare: false }),
    }));
    fs.writeFileSync(path.join(publicDir, 'favicon.ico'), packIco(icoPngs));
    fs.writeFileSync(
      path.join(publicDir, 'apple-touch-icon.png'),
      renderLogoPngFallback(180, { solidSquare: true })
    );
    fs.writeFileSync(
      path.join(iconsDir, 'icon-192.png'),
      renderLogoPngFallback(192, { solidSquare: false })
    );
    fs.writeFileSync(
      path.join(iconsDir, 'icon-512.png'),
      renderLogoPngFallback(512, { solidSquare: false })
    );
    fs.writeFileSync(
      path.join(iconsDir, 'icon-maskable-192.png'),
      renderLogoPngFallback(192, { maskable: true, solidSquare: true })
    );
    fs.writeFileSync(
      path.join(iconsDir, 'icon-maskable-512.png'),
      renderLogoPngFallback(512, { maskable: true, solidSquare: true })
    );
    fs.writeFileSync(
      path.join(iconsDir, 'badge-96.png'),
      renderLogoPngFallback(96, { monochrome: true })
    );
  }

  console.log(
    '[icons:generate] Generated favicon.svg, favicon.ico, apple-touch-icon.png, PWA icons, maskable icons, and badge-96.png'
  );
}

generate().catch((err) => {
  console.error('[icons:generate] Failed:', err);
  process.exit(1);
});
