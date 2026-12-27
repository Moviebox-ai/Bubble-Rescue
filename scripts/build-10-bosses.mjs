import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const OUT_DIR = 'src/assets/sprites';
fs.mkdirSync(OUT_DIR, { recursive: true });

// Standard CRC32 table for valid PNG chunks
const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[i] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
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
function encodeRgbaPng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function probeDimensions(filePath) {
  const out = execFileSync(
    'ffprobe',
    ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0:s=x', filePath],
    { encoding: 'utf8' }
  ).trim();
  const [w, h] = out.split('x').map(Number);
  if (!w || !h) throw new Error(`Could not probe dimensions for ${filePath}: "${out}"`);
  return { w, h };
}

function decodeImageRgba(filePath, width, height) {
  return execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', filePath, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'],
    { maxBuffer: width * height * 4 + 1024 * 1024 }
  );
}

function isNearWhite(r, g, b, lumMin = 236, satMax = 28) {
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  return minC >= lumMin && maxC - minC <= satMax;
}

/**
 * Flood-fill from all 4 outer edges + interior pure-white enclosed gaps (e.g. between arms/legs)
 * so exterior white background becomes true alpha=0 while keeping bright teeth, eyes, and silver intact.
 */
function whiteBgToAlpha(rgba, w, h, opts = {}) {
  const lumMin = opts.lumMin ?? 232;
  const satMax = opts.satMax ?? 30;
  const out = Buffer.from(rgba);
  const visited = new Uint8Array(w * h);
  const isBg = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const push = (x, y) => {
    const idx = y * w + x;
    if (visited[idx]) return;
    const i = idx * 4;
    if (isNearWhite(out[i], out[i + 1], out[i + 2], lumMin, satMax)) {
      visited[idx] = 1;
      isBg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    push(0, y);
    push(w - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx - x) / w;
    if (x > 0) push(x - 1, y);
    if (x < w - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < h - 1) push(x, y + 1);
  }

  // Optional pass to punch out large enclosed pure-white holes (e.g. inside horseshoe magnets / armpits)
  if (opts.punchInteriorWhite) {
    const minHole = opts.minHolePixels ?? 120;
    const seen = new Uint8Array(w * h);
    const region = new Int32Array(w * h);
    for (let start = 0; start < w * h; start++) {
      if (isBg[start] || seen[start]) continue;
      const si = start * 4;
      if (!isNearWhite(out[si], out[si + 1], out[si + 2], opts.holeLumMin ?? 242, opts.holeSatMax ?? 18)) continue;
      let rh = 0;
      let rt = 0;
      seen[start] = 1;
      region[rt++] = start;
      while (rh < rt) {
        const cur = region[rh++];
        const cx = cur % w;
        const cy = (cur - cx) / w;
        const neighbors = [
          cx > 0 ? cur - 1 : -1,
          cx < w - 1 ? cur + 1 : -1,
          cy > 0 ? cur - w : -1,
          cy < h - 1 ? cur + w : -1,
        ];
        for (const n of neighbors) {
          if (n < 0 || isBg[n] || seen[n]) continue;
          const ni = n * 4;
          if (isNearWhite(out[ni], out[ni + 1], out[ni + 2], opts.holeLumMin ?? 242, opts.holeSatMax ?? 18)) {
            seen[n] = 1;
            region[rt++] = n;
          }
        }
      }
      if (rt >= minHole) {
        for (let k = 0; k < rt; k++) isBg[region[k]] = 1;
      }
    }
  }

  // Clear background pixels and softly feather + de-fringe 2px white halo edges
  for (let idx = 0; idx < w * h; idx++) {
    const i = idx * 4;
    if (isBg[idx]) {
      out[i] = 0;
      out[i + 1] = 0;
      out[i + 2] = 0;
      out[i + 3] = 0;
    } else {
      out[i + 3] = 255;
    }
  }

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (isBg[idx]) continue;
      const i = idx * 4;
      const adjBg =
        isBg[idx - 1] || isBg[idx + 1] || isBg[idx - w] || isBg[idx + w];
      if (!adjBg) continue;
      const r = out[i];
      const g = out[i + 1];
      const b = out[i + 2];
      const minC = Math.min(r, g, b);
      const maxC = Math.max(r, g, b);
      const sat = maxC - minC;
      // Soft matte removal of pale anti-aliased fringe against white
      if (minC > 195 && sat < 45) {
        const a = Math.max(0, Math.min(1, (250 - minC) / 55));
        out[i + 3] = Math.round(a * 255);
      } else if (minC > 165 && sat < 35) {
        out[i + 3] = 210;
      }
    }
  }

  // Remove tiny isolated speckles if requested
  if (opts.minIslandPixels) {
    const seen = new Uint8Array(w * h);
    const region = new Int32Array(w * h);
    for (let start = 0; start < w * h; start++) {
      if (seen[start] || out[start * 4 + 3] < 20) continue;
      let rh = 0;
      let rt = 0;
      seen[start] = 1;
      region[rt++] = start;
      while (rh < rt) {
        const cur = region[rh++];
        const cx = cur % w;
        const cy = (cur - cx) / w;
        const neighbors = [
          cx > 0 ? cur - 1 : -1,
          cx < w - 1 ? cur + 1 : -1,
          cy > 0 ? cur - w : -1,
          cy < h - 1 ? cur + w : -1,
        ];
        for (const n of neighbors) {
          if (n < 0 || seen[n] || out[n * 4 + 3] < 20) continue;
          seen[n] = 1;
          region[rt++] = n;
        }
      }
      if (rt < opts.minIslandPixels) {
        for (let k = 0; k < rt; k++) {
          const pi = region[k] * 4;
          out[pi] = 0;
          out[pi + 1] = 0;
          out[pi + 2] = 0;
          out[pi + 3] = 0;
        }
      }
    }
  }

  return out;
}

/** Smoothly crop, center & fit the character onto a spotless 1024x1024 RGBA canvas with clean bottom margin. */
function fitToSquare(rgba, w, h, targetSize = 1024, padFrac = 0.06) {
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (rgba[(y * w + x) * 4 + 3] > 28) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  const cw = Math.max(1, maxX - minX + 1);
  const ch = Math.max(1, maxY - minY + 1);
  const usable = Math.round(targetSize * (1 - padFrac * 2));
  const scale = Math.min(usable / cw, usable / ch);
  const dw = Math.round(cw * scale);
  const dh = Math.round(ch * scale);
  const dx = Math.round((targetSize - dw) / 2);
  const dy = Math.round(targetSize - targetSize * padFrac - dh);

  const dst = Buffer.alloc(targetSize * targetSize * 4);
  for (let y = 0; y < dh; y++) {
    const sy = minY + Math.min(ch - 1, (y / dh) * ch);
    const y0 = Math.floor(sy);
    const y1 = Math.min(h - 1, y0 + 1);
    const wy = sy - y0;
    for (let x = 0; x < dw; x++) {
      const sx = minX + Math.min(cw - 1, (x / dw) * cw);
      const x0 = Math.floor(sx);
      const x1 = Math.min(w - 1, x0 + 1);
      const wx = sx - x0;

      const i00 = (y0 * w + x0) * 4;
      const i10 = (y0 * w + x1) * 4;
      const i01 = (y1 * w + x0) * 4;
      const i11 = (y1 * w + x1) * 4;

      const a =
        (rgba[i00 + 3] * (1 - wx) + rgba[i10 + 3] * wx) * (1 - wy) +
        (rgba[i01 + 3] * (1 - wx) + rgba[i11 + 3] * wx) * wy;
      if (a < 2) continue;

      const r =
        ((rgba[i00] * rgba[i00 + 3] * (1 - wx) + rgba[i10] * rgba[i10 + 3] * wx) * (1 - wy) +
          (rgba[i01] * rgba[i01 + 3] * (1 - wx) + rgba[i11] * rgba[i11 + 3] * wx) * wy) /
        Math.max(1, a);
      const g =
        ((rgba[i00 + 1] * rgba[i00 + 3] * (1 - wx) + rgba[i10 + 1] * rgba[i10 + 3] * wx) * (1 - wy) +
          (rgba[i01 + 1] * rgba[i01 + 3] * (1 - wx) + rgba[i11 + 1] * rgba[i11 + 3] * wx) * wy) /
        Math.max(1, a);
      const b =
        ((rgba[i00 + 2] * rgba[i00 + 3] * (1 - wx) + rgba[i10 + 2] * rgba[i10 + 3] * wx) * (1 - wy) +
          (rgba[i01 + 2] * rgba[i01 + 3] * (1 - wx) + rgba[i11 + 2] * rgba[i11 + 3] * wx) * wy) /
        Math.max(1, a);

      const di = ((dy + y) * targetSize + (dx + x)) * 4;
      dst[di] = Math.round(Math.max(0, Math.min(255, r)));
      dst[di + 1] = Math.round(Math.max(0, Math.min(255, g)));
      dst[di + 2] = Math.round(Math.max(0, Math.min(255, b)));
      dst[di + 3] = Math.round(Math.max(0, Math.min(255, a)));
    }
  }
  return dst;
}

const JOBS = [
  {
    src: 'src/assets/images/boss_emberjaw_1798358869884.jpg',
    out: 'boss-emberjaw.png',
    opts: { lumMin: 230, satMax: 32, punchInteriorWhite: true, minHolePixels: 180, minIslandPixels: 18 },
  },
  {
    src: 'src/assets/images/boss_voltix_1798358871240.jpg',
    out: 'boss-voltix.png',
    opts: { lumMin: 234, satMax: 26, punchInteriorWhite: true, minHolePixels: 160, minIslandPixels: 24 },
  },
  {
    src: 'src/assets/images/boss_glopzilla_1798358870581.jpg',
    out: 'boss-glopzilla.png',
    opts: { lumMin: 232, satMax: 28, punchInteriorWhite: true, minHolePixels: 200, minIslandPixels: 24 },
  },
  {
    src: 'src/assets/images/boss_voidmancer_3d_1798382414471.jpg',
    out: 'boss-voidmancer.png',
    opts: { lumMin: 234, satMax: 26, punchInteriorWhite: true, minHolePixels: 120, minIslandPixels: 20 },
  },
  {
    src: 'src/assets/images/boss_gravok_3d_1798382412374.jpg',
    out: 'boss-gravok.png',
    opts: { lumMin: 232, satMax: 28, punchInteriorWhite: true, minHolePixels: 110, minIslandPixels: 20 },
  },
  {
    src: 'src/assets/images/boss_pyrocore_1798358871627.jpg',
    out: 'boss-pyrocore.png',
    opts: { lumMin: 234, satMax: 28, punchInteriorWhite: true, minHolePixels: 150, minIslandPixels: 20 },
  },
];

const onlyArg = process.argv.find((a) => a.startsWith('--only='));
const onlySet = onlyArg
  ? new Set(onlyArg.slice('--only='.length).split(',').map((s) => s.trim()).filter(Boolean))
  : null;

for (const job of JOBS) {
  if (onlySet && !onlySet.has(job.out)) continue;
  const { w, h } = probeDimensions(job.src);
  const rgba = decodeImageRgba(job.src, w, h);
  const alphaCut = whiteBgToAlpha(rgba, w, h, job.opts);
  const fitted = fitToSquare(alphaCut, w, h, 1024, 0.055);
  const outPath = path.join(OUT_DIR, job.out);
  fs.writeFileSync(outPath, encodeRgbaPng(1024, 1024, fitted));
  let transparentCount = 0;
  for (let i = 3; i < fitted.length; i += 4) {
    if (fitted[i] === 0) transparentCount++;
  }
  const pct = ((transparentCount / (1024 * 1024)) * 100).toFixed(1);
  console.log(`Built ${outPath} (1024x1024 RGBA, ${pct}% transparent)`);
}
