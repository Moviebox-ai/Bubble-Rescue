import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const SRC_DIR = 'src/assets/images';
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
  ihdr[9] = 6; // RGBA (true alpha transparency)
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

function sampleChromaColor(rgba, w, h) {
  const samplesR = [];
  const samplesG = [];
  const samplesB = [];
  const consider = (x, y) => {
    const i = (y * w + x) * 4;
    const r = rgba[i];
    const g = rgba[i + 1];
    const b = rgba[i + 2];
    if (g > 140 && g - Math.max(r, b) > 55) {
      samplesR.push(r);
      samplesG.push(g);
      samplesB.push(b);
    }
  };
  for (let x = 0; x < w; x += 8) {
    consider(x, 6);
    consider(x, h - 7);
  }
  for (let y = 0; y < h; y += 8) {
    consider(6, y);
    consider(w - 7, y);
  }
  if (samplesG.length < 10) return { r: 0, g: 255, b: 0 };
  const med = (arr) => {
    arr.sort((a, b) => a - b);
    return arr[Math.floor(arr.length / 2)];
  };
  return { r: med(samplesR), g: med(samplesG), b: med(samplesB) };
}

function chromaKeyToAlpha(rgba, w, h, key) {
  const out = Buffer.from(rgba);
  const greenExcess = (r, g, b) => g - Math.max(r, b);
  const keyDist = (r, g, b) => {
    const dr = r - key.r;
    const dg = g - key.g;
    const db = b - key.b;
    return Math.sqrt(dr * dr * 1.15 + dg * dg * 0.9 + db * db * 1.15);
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const i = idx * 4;
      const r = out[i];
      const g = out[i + 1];
      const b = out[i + 2];
      const ex = greenExcess(r, g, b);
      const dist = keyDist(r, g, b);

      if (dist < 78 || (ex > 95 && g > 140)) {
        out[i + 3] = 0;
      } else if (ex > 24 && g > 90 && dist < 195) {
        const alpha = Math.max(0, Math.min(1, 1 - (ex - 22) / 72));
        out[i + 3] = Math.round(alpha * 255);
        const neutral = Math.max(r, b);
        if (g > neutral) {
          out[i + 1] = Math.round(Math.min(neutral, (r + b) * 0.52));
        }
      } else {
        out[i + 3] = 255;
      }
    }
  }

  // Neighbor-aware green despill along opaque edges touching transparency
  const final = Buffer.from(out);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      const i = idx * 4;
      if (out[i + 3] === 0) {
        final[i] = 0;
        final[i + 1] = 0;
        final[i + 2] = 0;
        continue;
      }
      const touchesBg =
        out[(idx - 1) * 4 + 3] < 80 ||
        out[(idx + 1) * 4 + 3] < 80 ||
        out[(idx - w) * 4 + 3] < 80 ||
        out[(idx + w) * 4 + 3] < 80;
      if (touchesBg) {
        const r = out[i];
        const g = out[i + 1];
        const b = out[i + 2];
        const maxRB = Math.max(r, b);
        if (g > maxRB + 6) {
          final[i + 1] = Math.round(maxRB + (g - maxRB) * 0.25);
          if (greenExcess(r, g, b) > 36) {
            final[i + 3] = Math.min(final[i + 3], 150);
          }
        }
      }
    }
  }

  // Clear 1px outer border RGB noise
  for (let x = 0; x < w; x++) {
    for (const y of [0, h - 1]) {
      const i = (y * w + x) * 4;
      if (final[i + 3] === 0) final[i] = final[i + 1] = final[i + 2] = 0;
    }
  }
  for (let y = 0; y < h; y++) {
    for (const x of [0, w - 1]) {
      const i = (y * w + x) * 4;
      if (final[i + 3] === 0) final[i] = final[i + 1] = final[i + 2] = 0;
    }
  }
  return final;
}

function findContentBounds(rgba, w, h, alphaThreshold = 20) {
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (rgba[(y * w + x) * 4 + 3] > alphaThreshold) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return { minX: 0, minY: 0, maxX: w - 1, maxY: h - 1, cw: w, ch: h };
  return { minX, minY, maxX, maxY, cw: maxX - minX + 1, ch: maxY - minY + 1 };
}

function cropRgba(src, sw, sh, x0, y0, cw, ch) {
  const dst = Buffer.alloc(cw * ch * 4);
  for (let y = 0; y < ch; y++) {
    const sy = y0 + y;
    if (sy < 0 || sy >= sh) continue;
    src.copy(dst, y * cw * 4, (sy * sw + x0) * 4, (sy * sw + x0 + cw) * 4);
  }
  return dst;
}

function blitScaledBilinear(src, sw, sh, dst, dw, dh, dx, dy, tw, th) {
  for (let oy = 0; oy < th; oy++) {
    const ty = dy + oy;
    if (ty < 0 || ty >= dh) continue;
    const sy = ((oy + 0.5) * sh) / th - 0.5;
    const y0 = Math.max(0, Math.min(sh - 1, Math.floor(sy)));
    const y1 = Math.max(0, Math.min(sh - 1, y0 + 1));
    const fy = sy - Math.floor(sy);

    for (let ox = 0; ox < tw; ox++) {
      const tx = dx + ox;
      if (tx < 0 || tx >= dw) continue;
      const sx = ((ox + 0.5) * sw) / tw - 0.5;
      const x0 = Math.max(0, Math.min(sw - 1, Math.floor(sx)));
      const x1 = Math.max(0, Math.min(sw - 1, x0 + 1));
      const fx = sx - Math.floor(sx);

      const i00 = (y0 * sw + x0) * 4;
      const i10 = (y0 * sw + x1) * 4;
      const i01 = (y1 * sw + x0) * 4;
      const i11 = (y1 * sw + x1) * 4;

      const w00 = (1 - fx) * (1 - fy);
      const w10 = fx * (1 - fy);
      const w01 = (1 - fx) * fy;
      const w11 = fx * fy;

      const a00 = src[i00 + 3] / 255;
      const a10 = src[i10 + 3] / 255;
      const a01 = src[i01 + 3] / 255;
      const a11 = src[i11 + 3] / 255;

      const a = a00 * w00 + a10 * w10 + a01 * w01 + a11 * w11;
      const di = (ty * dw + tx) * 4;
      if (a <= 0.004) {
        dst[di] = dst[di + 1] = dst[di + 2] = dst[di + 3] = 0;
        continue;
      }
      const r = (src[i00] * a00 * w00 + src[i10] * a10 * w10 + src[i01] * a01 * w01 + src[i11] * a11 * w11) / a;
      const g = (src[i00 + 1] * a00 * w00 + src[i10 + 1] * a10 * w10 + src[i01 + 1] * a01 * w01 + src[i11 + 1] * a11 * w11) / a;
      const b = (src[i00 + 2] * a00 * w00 + src[i10 + 2] * a10 * w10 + src[i01 + 2] * a01 * w01 + src[i11 + 2] * a11 * w11) / a;
      dst[di] = Math.max(0, Math.min(255, Math.round(r)));
      dst[di + 1] = Math.max(0, Math.min(255, Math.round(g)));
      dst[di + 2] = Math.max(0, Math.min(255, Math.round(b)));
      dst[di + 3] = Math.max(0, Math.min(255, Math.round(a * 255)));
    }
  }
}

function removeSmallIslands(rgba, w, h, minArea = 100) {
  const visited = new Uint8Array(w * h);
  const out = Buffer.from(rgba);
  const queue = [];

  for (let i = 0; i < w * h; i++) {
    if (visited[i] || out[i * 4 + 3] < 20) continue;
    queue.length = 0;
    queue.push(i);
    visited[i] = 1;
    let head = 0;
    while (head < queue.length) {
      const idx = queue[head++];
      const x = idx % w;
      const y = (idx / w) | 0;
      if (x > 0 && !visited[idx - 1] && out[(idx - 1) * 4 + 3] >= 20) {
        visited[idx - 1] = 1;
        queue.push(idx - 1);
      }
      if (x < w - 1 && !visited[idx + 1] && out[(idx + 1) * 4 + 3] >= 20) {
        visited[idx + 1] = 1;
        queue.push(idx + 1);
      }
      if (y > 0 && !visited[idx - w] && out[(idx - w) * 4 + 3] >= 20) {
        visited[idx - w] = 1;
        queue.push(idx - w);
      }
      if (y < h - 1 && !visited[idx + w] && out[(idx + w) * 4 + 3] >= 20) {
        visited[idx + w] = 1;
        queue.push(idx + w);
      }
    }
    if (queue.length < minArea) {
      for (const idx of queue) {
        const p = idx * 4;
        out[p] = out[p + 1] = out[p + 2] = out[p + 3] = 0;
      }
    }
  }
  return out;
}

function coolSnowDespill(rgba, w, h) {
  const out = Buffer.from(rgba);
  for (let i = 0; i < w * h; i++) {
    const p = i * 4;
    if (out[p + 3] === 0) continue;
    const r = out[p];
    const g = out[p + 1];
    const b = out[p + 2];
    // Shift mint-green translucent frost wisps behind shoulders into crisp glacial cyan-blue
    if (g > r + 14 && g > b + 6) {
      const excess = g - Math.max(r, b);
      out[p + 1] = Math.round(b + excess * 0.15);
      out[p + 2] = Math.min(255, Math.round(b + excess * 0.85));
    }
  }
  return out;
}

const TARGET_SIZE = 1024;
const PADDING = 36;

const BOSS_SOURCES = [
  { id: 'ocean', src: 'boss_ocean_kraken_1798347968018.jpg', out: 'boss-ocean-kraken.png' },
  { id: 'snow', src: 'boss_snow_colossus_1798347970592.jpg', out: 'boss-snow-colossus.png', coolSnow: true, minIslandArea: 140 },
  { id: 'candy', src: 'boss_candy_monarch_1798347972080.jpg', out: 'boss-candy-monarch.png', minIslandArea: 180 },
  { id: 'galaxy', src: 'boss_galaxy_sentinel_1798347971011.jpg', out: 'boss-galaxy-sentinel.png' },
];

for (const boss of BOSS_SOURCES) {
  const srcPath = path.join(SRC_DIR, boss.src);
  const { w, h } = probeDimensions(srcPath);
  const raw = decodeImageRgba(srcPath, w, h);
  const key = sampleChromaColor(raw, w, h);
  let keyed = chromaKeyToAlpha(raw, w, h, key);
  if (boss.coolSnow) {
    keyed = coolSnowDespill(keyed, w, h);
  }
  if (boss.minIslandArea) {
    keyed = removeSmallIslands(keyed, w, h, boss.minIslandArea);
  }

  // Normalize framing onto a clean 1024x1024 transparent canvas aligned bottom-center
  const bounds = findContentBounds(keyed, w, h, 24);
  const cropped = cropRgba(keyed, w, h, bounds.minX, bounds.minY, bounds.cw, bounds.ch);
  const usable = TARGET_SIZE - PADDING * 2;
  const scale = Math.min(usable / bounds.cw, usable / bounds.ch);
  const tw = Math.max(1, Math.round(bounds.cw * scale));
  const th = Math.max(1, Math.round(bounds.ch * scale));
  const dx = Math.round((TARGET_SIZE - tw) / 2);
  const dy = TARGET_SIZE - PADDING - th;

  const finalBuf = Buffer.alloc(TARGET_SIZE * TARGET_SIZE * 4);
  blitScaledBilinear(cropped, bounds.cw, bounds.ch, finalBuf, TARGET_SIZE, TARGET_SIZE, dx, dy, tw, th);

  let transparentPx = 0;
  for (let i = 3; i < finalBuf.length; i += 4) if (finalBuf[i] === 0) transparentPx++;

  const outPath = path.join(OUT_DIR, boss.out);
  const png = encodeRgbaPng(TARGET_SIZE, TARGET_SIZE, finalBuf);
  fs.writeFileSync(outPath, png);

  console.log(
    `${boss.id}: ${outPath} (${TARGET_SIZE}x${TARGET_SIZE}, src=${w}x${h}, key=${JSON.stringify(key)}, alphaZero=${((transparentPx / (TARGET_SIZE * TARGET_SIZE)) * 100).toFixed(1)}%, ${(png.length / 1024).toFixed(0)}KB)`
  );
}
