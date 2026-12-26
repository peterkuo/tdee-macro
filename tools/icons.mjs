// Generates clean geometric macro-balance ring PNG icons for TDEE & Macro.
import { deflateSync, crc32 } from 'node:zlib';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function blend(bg, fg, alpha) {
  return [
    Math.round(bg[0] * (1 - alpha) + fg[0] * alpha),
    Math.round(bg[1] * (1 - alpha) + fg[1] * alpha),
    Math.round(bg[2] * (1 - alpha) + fg[2] * alpha)
  ];
}

// 3-segment macro balance ring: Protein (sage cream), Carbs (warm ochre), Fat (soft terracotta)
const BG = [0x2f, 0x54, 0x46];
const SEG_PRO = [0xf6, 0xf5, 0xf0];
const SEG_CARB = [0xd8, 0xb0, 0x6f];
const SEG_FAT = [0xc9, 0x8a, 0x7a];
const DOT = [0xf6, 0xf5, 0xf0];

function sample(px, py, size) {
  const cx = size / 2;
  const cy = size / 2;
  const dx = px - cx;
  const dy = py - cy;
  const r = Math.hypot(dx, dy);
  const outer = size * 0.34;
  const inner = size * 0.215;
  const centerDot = size * 0.068;

  if (r <= centerDot) return DOT;
  if (r < inner || r > outer) return BG;

  let angle = Math.atan2(dy, dx) + Math.PI / 2;
  if (angle < 0) angle += Math.PI * 2;
  const deg = (angle * 180) / Math.PI;
  const gap = 8;

  // Segments: 0-108 (30% Protein), 108-252 (40% Carbs), 252-360 (30% Fat)
  if (deg >= gap / 2 && deg <= 108 - gap / 2) return SEG_PRO;
  if (deg >= 108 + gap / 2 && deg <= 252 - gap / 2) return SEG_CARB;
  if (deg >= 252 + gap / 2 && deg <= 360 - gap / 2) return SEG_FAT;
  return BG;
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const target = `icons/app-${n}.png`;
  if (existsSync(target) && !process.argv.includes('--force')) continue;
  const data = Buffer.alloc((n * 3 + 1) * n);
  const subs = [0.25, 0.75];
  for (let y = 0; y < n; y++) {
    const row = y * (n * 3 + 1);
    data[row] = 0;
    for (let x = 0; x < n; x++) {
      let r = 0, g = 0, b = 0;
      for (const oy of subs) {
        for (const ox of subs) {
          const c = sample(x + ox, y + oy, n);
          r += c[0]; g += c[1]; b += c[2];
        }
      }
      const off = row + 1 + x * 3;
      data[off] = Math.round(r / 4);
      data[off + 1] = Math.round(g / 4);
      data[off + 2] = Math.round(b / 4);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync(target, png);
}
