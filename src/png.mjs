// Tiny raster for the share card and app icons: dots on a honeycomb, written as PNG. No dependencies.
import zlib from 'node:zlib';

const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc32 = buf => { let c = -1; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0); out.write(type, 4, 'latin1'); data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

export class Raster {
  constructor(w, h, bg) {
    this.w = w; this.h = h; this.px = new Float32Array(w * h * 3);
    for (let i = 0; i < w * h; i++) this.px.set(bg, i * 3);
  }
  /* anti-aliased disc, colour [r,g,b] 0..255, alpha 0..1 */
  dot(cx, cy, r, col, a = 1) {
    const x0 = Math.max(0, Math.floor(cx - r - 1)), x1 = Math.min(this.w - 1, Math.ceil(cx + r + 1));
    const y0 = Math.max(0, Math.floor(cy - r - 1)), y1 = Math.min(this.h - 1, Math.ceil(cy + r + 1));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const cov = Math.min(1, Math.max(0, r - Math.hypot(x + 0.5 - cx, y + 0.5 - cy) + 0.5)) * a;
      if (!cov) continue;
      const i = (y * this.w + x) * 3;
      for (let k = 0; k < 3; k++) this.px[i + k] += (col[k] - this.px[i + k]) * cov;
    }
  }
  png() {
    const { w, h } = this, raw = Buffer.alloc((w * 3 + 1) * h);
    for (let y = 0; y < h; y++) {
      raw[y * (w * 3 + 1)] = 0;
      for (let x = 0; x < w * 3; x++) raw[y * (w * 3 + 1) + 1 + x] = Math.round(this.px[y * w * 3 + x]);
    }
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
  }
}

/* 5x7 dot font, only the letters the card needs */
const FONT = {
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
};

export const COLORS = { bg: [11, 10, 7], faint: [52, 48, 38], honey: [255, 194, 26], pale: [255, 228, 140] };

/* deterministic pseudo-random, so the card is identical on every build */
function rng(seed) { return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296); }

export function shareCard() {
  const W = 1200, H = 630, P = 20, DY = P * Math.sqrt(3) / 2;
  const r = new Raster(W, H, COLORS.bg);
  const rows = Math.ceil(H / DY) + 1, cols = Math.ceil(W / P) + 1;
  const lit = new Map();
  // the name, one letter cell per honeycomb dot, two lines
  const lines = ['DANIEL', 'SALLES'];
  const top = 9;
  lines.forEach((word, li) => {
    const width = word.length * 6 - 1;
    const left = Math.round((cols - width) / 2) - 1;
    [...word].forEach((ch, ci) => FONT[ch].forEach((row, ry) => [...row].forEach((b, rx) => {
      if (b === '#') lit.set(`${top + li * 9 + ry},${left + ci * 6 + rx}`, 1);
    })));
  });
  const rand = rng(7);
  for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
    const x = col * P + (row % 2 ? P / 2 : 0), y = row * DY;
    if (lit.has(`${row},${col}`)) r.dot(x, y, P * 0.4, COLORS.honey);
    else r.dot(x, y, P * 0.13, COLORS.faint);
  }
  // a few bees crossing the card, with fading trails
  for (let b = 0; b < 7; b++) {
    let x = 120 + rand() * 960, y = 60 + rand() * 120 + (b % 2) * 380, a = rand() * Math.PI * 2;
    for (let s = 0; s < 14; s++) {
      a += (rand() - 0.5) * 0.9; x += Math.cos(a) * 11; y += Math.sin(a) * 11;
      r.dot(x, y, 2.2 + s * 0.12, COLORS.honey, 0.12 + s * 0.05);
    }
    r.dot(x, y, 6, COLORS.pale);
  }
  return r.png();
}

/* app icon: a hexagon of dots with one bright cell, on the site background */
export function icon(size, pad = 0.14) {
  const r = new Raster(size, size, COLORS.bg);
  const R = 3, inner = size * (1 - 2 * pad), P = inner / (2 * R + 1), DY = P * Math.sqrt(3) / 2;
  const cx = size / 2, cy = size / 2;
  for (let q = -R; q <= R; q++) for (let s = Math.max(-R, -q - R); s <= Math.min(R, -q + R); s++) {
    const x = cx + P * (q + s / 2), y = cy + s * DY;
    const ring = Math.max(Math.abs(q), Math.abs(s), Math.abs(-q - s));
    const on = ring === R || (q === 0 && s === 0);
    r.dot(x, y, P * (on ? 0.38 : 0.16), on ? COLORS.honey : COLORS.faint);
  }
  return r.png();
}
