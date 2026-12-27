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
  ihdr[9] = 6; // color type RGBA (true alpha transparency)
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter None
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

function decodeImageRgba(filePath, width, height) {
  return execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', filePath, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'],
    { maxBuffer: width * height * 4 + 1024 * 1024 }
  );
}

/** Sample actual dominant chroma-green color from border pixels of an image/cell. */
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

/** Detect dark divider line bands across a slice [x0..x1, y0..y1]. */
function findDividerSegments(rgba, w, x0, x1, y0, y1, axis) {
  const len = axis === 'y' ? y1 - y0 : x1 - x0;
  const cross = axis === 'y' ? x1 - x0 : y1 - y0;
  const isLine = new Uint8Array(len);

  for (let p = 0; p < len; p++) {
    let darkCount = 0;
    for (let q = 0; q < cross; q += 2) {
      const x = axis === 'y' ? x0 + q : x0 + p;
      const y = axis === 'y' ? y0 + p : y0 + q;
      const i = (y * w + x) * 4;
      const r = rgba[i];
      const g = rgba[i + 1];
      const b = rgba[i + 2];
      // Dark divider line (including dark-green blended 1-2px hairlines like rgb(0,131,0))
      if (r < 60 && b < 60 && g < 175) darkCount++;
    }
    if (darkCount / (cross / 2) > 0.65) isLine[p] = 1;
  }

  // Group non-line runs as segments (skip very thin border strips < 120px)
  const segs = [];
  let start = -1;
  for (let p = 0; p <= len; p++) {
    const active = p < len && !isLine[p];
    if (active && start === -1) start = p;
    if (!active && start !== -1) {
      if (p - start > 120) segs.push([start, p]);
      start = -1;
    }
  }
  return segs;
}

/** Remove bright chroma green with smooth edge anti-aliasing & green despill. */
function chromaKeyToAlpha(rgba, w, h, key, options = {}) {
  const out = Buffer.from(rgba);
  const { softFeather = true, allowInteriorKey = true } = options;

  // Distance metric emphasizing green excess over red/blue
  const greenExcess = (r, g, b) => g - Math.max(r, b);
  const keyDist = (r, g, b) => {
    const dr = r - key.r;
    const dg = g - key.g;
    const db = b - key.b;
    return Math.sqrt(dr * dr * 1.15 + dg * dg * 0.9 + db * db * 1.15);
  };

  // Pass 1: exact & near chroma green removal (also handles enclosed armpit/horn gaps)
  const bgMask = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const i = idx * 4;
      const r = out[i];
      const g = out[i + 1];
      const b = out[i + 2];
      const ex = greenExcess(r, g, b);
      const dist = keyDist(r, g, b);

      // Strong pure chroma green -> definitely background
      if (dist < 78 || (ex > 95 && g > 140)) {
        bgMask[idx] = 1;
        out[i + 3] = 0;
      } else if (softFeather && ex > 24 && g > 90 && dist < 195) {
        // Compute green-screen alpha for semi-transparent aura/anti-aliased fringe
        // Protect cyan/yellow interior bubbles:
        // - Cyan has high blue (b ~ g) so greenExcess is small
        // - Yellow has high red (r ~ g) so greenExcess is small
        // Only green-dominant pixels (g noticeably > max(r, b)) get keyed!
        const alpha = Math.max(0, Math.min(1, 1 - (ex - 22) / 72));
        out[i + 3] = Math.round(alpha * 255);
        // Despill green on fringe so edges stay rich purple/gold/cyan with zero green halo
        const neutral = Math.max(r, b);
        if (g > neutral) {
          out[i + 1] = Math.round(Math.min(neutral, (r + b) * 0.52));
        }
      } else {
        out[i + 3] = 255;
      }
    }
  }

  // Pass 2: if not allowing interior holes, restore any transparent pixel NOT edge-connected.
  // For Bubble King we DO want closed armpit/horn/leg chroma-green holes transparent,
  // while keeping pure cyan/yellow/purple bubbles opaque (already guaranteed by ex > 95).
  if (!allowInteriorKey) {
    const visited = new Uint8Array(w * h);
    const stack = [];
    for (let x = 0; x < w; x++) {
      stack.push(x, (h - 1) * w + x);
    }
    for (let y = 0; y < h; y++) {
      stack.push(y * w, y * w + (w - 1));
    }
    while (stack.length > 0) {
      const idx = stack.pop();
      if (visited[idx] || !bgMask[idx]) continue;
      visited[idx] = 1;
      const x = idx % w;
      const y = (idx / w) | 0;
      if (x > 0) stack.push(idx - 1);
      if (x < w - 1) stack.push(idx + 1);
      if (y > 0) stack.push(idx - w);
      if (y < h - 1) stack.push(idx + w);
    }
    for (let i = 0; i < w * h; i++) {
      if (bgMask[i] && !visited[i]) out[i * 4 + 3] = 255;
    }
  }

  // Pass 3: gentle neighbor-aware despill on opaque pixels directly touching transparency
  const final = Buffer.from(out);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      const i = idx * 4;
      if (out[i + 3] === 0) continue;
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
          // Slightly soften outer dark-green JPEG compression fringe
          if (greenExcess(r, g, b) > 36) {
            final[i + 3] = Math.min(final[i + 3], 150);
          }
        }
      }
      // Remove pure zero-alpha RGB noise so PNG compresses cleanly & avoids green bleed in bilinear filtering
      if (final[i + 3] === 0) {
        final[i] = 0;
        final[i + 1] = 0;
        final[i + 2] = 0;
      }
    }
  }

  return final;
}

/** Crop sub-rect from RGBA buffer. */
function cropRgba(src, sw, sh, x0, y0, cw, ch) {
  const dst = Buffer.alloc(cw * ch * 4);
  for (let y = 0; y < ch; y++) {
    const sy = y0 + y;
    if (sy < 0 || sy >= sh) continue;
    const srcOff = (sy * sw + x0) * 4;
    const dstOff = y * cw * 4;
    src.copy(dst, dstOff, srcOff, srcOff + cw * 4);
  }
  return dst;
}

/** Strip any dark divider residue left along the 4 inner edges of a cropped cell. */
function trimBorderLines(cell, cw, ch, pad = 4) {
  let left = 0;
  let right = cw;
  let top = 0;
  let bottom = ch;

  const isDarkEdge = (x0, y0, x1, y1) => {
    let dark = 0;
    let total = 0;
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const i = (y * cw + x) * 4;
        if (cell[i + 3] > 20) {
          total++;
          if (cell[i] < 45 && cell[i + 1] < 45 && cell[i + 2] < 45) dark++;
        }
      }
    }
    return total > 10 && dark / total > 0.65;
  };

  for (let k = 0; k < 10; k++) {
    if (top < ch - 2 && isDarkEdge(left, top, right, top + 1)) top++;
    if (bottom > 2 && isDarkEdge(left, bottom - 1, right, bottom)) bottom--;
    if (left < cw - 2 && isDarkEdge(left, top, left + 1, bottom)) left++;
    if (right > 2 && isDarkEdge(right - 1, top, right, bottom)) right--;
  }

  // Clamp tiny extra border strip just in case anti-aliasing left a 2px black hairline
  left = Math.min(left + pad, cw - 1);
  top = Math.min(top + pad, ch - 1);
  right = Math.max(right - pad, left + 1);
  bottom = Math.max(bottom - pad, top + 1);

  return {
    data: cropRgba(cell, cw, ch, left, top, right - left, bottom - top),
    w: right - left,
    h: bottom - top,
  };
}

/** Find tight opaque bounding box of a keyed RGBA frame. */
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

/** High-quality bilinear resample of an RGBA buffer. */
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

      // Premultiplied alpha interpolation prevents dark/green edge fringes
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
        dst[di] = 0;
        dst[di + 1] = 0;
        dst[di + 2] = 0;
        dst[di + 3] = 0;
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

/** Measure visual difference between two cells (to drop near-duplicates cleanly). */
function frameDiff(a, b) {
  const sw = 32;
  const sh = 32;
  const bufA = Buffer.alloc(sw * sh * 4);
  const bufB = Buffer.alloc(sw * sh * 4);
  blitScaledBilinear(a.data, a.w, a.h, bufA, sw, sh, 0, 0, sw, sh);
  blitScaledBilinear(b.data, b.w, b.h, bufB, sw, sh, 0, 0, sw, sh);
  let diff = 0;
  for (let i = 0; i < bufA.length; i += 4) {
    diff += Math.abs(bufA[i] - bufB[i]) + Math.abs(bufA[i + 1] - bufB[i + 1]) + Math.abs(bufA[i + 2] - bufB[i + 2]) + Math.abs(bufA[i + 3] - bufB[i + 3]);
  }
  return diff / (sw * sh * 4);
}

// 1. Process Hero Portrait (1024x1024 RGBA)
function processHero() {
  const file = path.join(SRC_DIR, 'bubble_king_hero_1798346496605.jpg');
  const w = 1024;
  const h = 1024;
  const raw = decodeImageRgba(file, w, h);
  const key = sampleChromaColor(raw, w, h);
  const keyed = chromaKeyToAlpha(raw, w, h, key, { softFeather: true, allowInteriorKey: true });
  const png = encodeRgbaPng(w, h, keyed);
  const outPath = path.join(OUT_DIR, 'bubble-king-hero.png');
  fs.writeFileSync(outPath, png);
  console.log(`hero: ${outPath} (${w}x${h}, key=${JSON.stringify(key)}, ${(png.length / 1024).toFixed(0)}KB)`);
}

const CELL_SIZE = 512;
const COLS = 3;
const ROWS = 2;
const SHEET_W = CELL_SIZE * COLS; // 1536
const SHEET_H = CELL_SIZE * ROWS; // 1024
const MARGIN = 24;

function processSheet(spec) {
  const w = 1376;
  const h = 768;
  const raw = decodeImageRgba(path.join(SRC_DIR, spec.src), w, h);
  const key = sampleChromaColor(raw, w, h);

  let cells = [];
  if (spec.hasGridLines) {
    const rowSegs = findDividerSegments(raw, w, 0, w, 0, h, 'y');
    console.log(`${spec.id}: detected ${rowSegs.length} rows:`, rowSegs);
    for (const [ry0, ry1] of rowSegs) {
      const colSegs = findDividerSegments(raw, w, 0, w, ry0, ry1, 'x');
      console.log(`  row [${ry0}..${ry1}]: ${colSegs.length} cols:`, colSegs);
      for (const [cx0, cx1] of colSegs) {
        const cw = cx1 - cx0;
        const ch = ry1 - ry0;
        const cellRaw = cropRgba(raw, w, h, cx0, ry0, cw, ch);
        const keyed = chromaKeyToAlpha(cellRaw, cw, ch, key, { softFeather: true, allowInteriorKey: true });
        const trimmed = trimBorderLines(keyed, cw, ch, 4);
        cells.push(trimmed);
      }
    }
  } else {
    // Borderless 3x2 sheet (idle): find the cleanest vertical & horizontal green valleys
    // near the nominal 1/3, 2/3, and 1/2 splits so outstretched capes never leak across cells.
    const findBestValleyX = (approx, r0, r1) => {
      let bestX = approx;
      let bestScore = -1;
      for (let x = Math.max(20, approx - 48); x < Math.min(w - 20, approx + 48); x++) {
        let greenPx = 0;
        for (let y = r0; y < r1; y++) {
          const i = (y * w + x) * 4;
          if (raw[i + 1] > 170 && raw[i + 1] - Math.max(raw[i], raw[i + 2]) > 90) greenPx++;
        }
        if (greenPx > bestScore) {
          bestScore = greenPx;
          bestX = x;
        }
      }
      return bestX;
    };
    const midY = Math.round(h / 2);
    for (let r = 0; r < 2; r++) {
      const ry0 = r === 0 ? 0 : midY;
      const ry1 = r === 0 ? midY : h;
      const sx1 = findBestValleyX(Math.round(w / 3), ry0, ry1);
      const sx2 = findBestValleyX(Math.round((w * 2) / 3), ry0, ry1);
      const xs = [0, sx1, sx2, w];
      for (let c = 0; c < 3; c++) {
        const cx0 = xs[c];
        const cx1 = xs[c + 1];
        const cw = cx1 - cx0;
        const ch = ry1 - ry0;
        const cellRaw = cropRgba(raw, w, h, cx0, ry0, cw, ch);
        const keyed = chromaKeyToAlpha(cellRaw, cw, ch, key, { softFeather: true, allowInteriorKey: true });
        cells.push({ data: keyed, w: cw, h: ch });
      }
    }
  }

  // If more than 6 cells (e.g. attack has 7), drop the most redundant adjacent duplicate
  if (cells.length === 7) {
    let minDiff = Infinity;
    let dropIdx = 2;
    for (let i = 0; i < cells.length - 1; i++) {
      const d = frameDiff(cells[i], cells[i + 1]);
      console.log(`  ${spec.id} diff[${i}->${i + 1}] = ${d.toFixed(2)}`);
      if (d < minDiff) {
        minDiff = d;
        dropIdx = i + 1;
      }
    }
    console.log(`  ${spec.id}: dropping near-duplicate frame index ${dropIdx} (diff=${minDiff.toFixed(2)})`);
    cells.splice(dropIdx, 1);
  }

  if (cells.length !== 6) {
    throw new Error(`${spec.id}: expected 6 frames, got ${cells.length}`);
  }

  // Compute uniform scale across the sheet so character proportions stay 100% consistent
  // while keeping EVERY pixel inside [MARGIN .. CELL_SIZE - MARGIN]
  const usable = CELL_SIZE - MARGIN * 2;
  let maxCellW = 1;
  let maxCellH = 1;
  for (const c of cells) {
    const b = findContentBounds(c.data, c.w, c.h, 16);
    c.bounds = b;
    maxCellW = Math.max(maxCellW, b.cw);
    maxCellH = Math.max(maxCellH, b.ch);
  }

  const uniformScale = Math.min(usable / maxCellW, usable / maxCellH);
  const sheet = Buffer.alloc(SHEET_W * SHEET_H * 4);
  const framesMeta = [];

  for (let i = 0; i < 6; i++) {
    const c = cells[i];
    const col = i % COLS;
    const row = Math.floor(i / COLS);
    const cellX = col * CELL_SIZE;
    const cellY = row * CELL_SIZE;

    // For frames preserving raw cell coordinates (e.g., death sparkle fade-out),
    // scale the entire source cell by uniformScale centered in the 512x512 slot;
    // otherwise align bottom-center so Bubble King's feet stay planted on the baseline!
    const cellBuf = Buffer.alloc(CELL_SIZE * CELL_SIZE * 4);
    if (spec.keepCellRelative?.includes(i)) {
      const s = Math.min(usable / c.w, usable / c.h);
      const tw = Math.round(c.w * s);
      const th = Math.round(c.h * s);
      const dx = Math.round((CELL_SIZE - tw) / 2);
      const dy = Math.round((CELL_SIZE - th) / 2);
      blitScaledBilinear(c.data, c.w, c.h, cellBuf, CELL_SIZE, CELL_SIZE, dx, dy, tw, th);
    } else {
      const b = c.bounds;
      const crop = cropRgba(c.data, c.w, c.h, b.minX, b.minY, b.cw, b.ch);
      const tw = Math.max(1, Math.round(b.cw * uniformScale));
      const th = Math.max(1, Math.round(b.ch * uniformScale));
      const dx = Math.round((CELL_SIZE - tw) / 2);
      const dy = spec.anchor === 'center'
        ? Math.round((CELL_SIZE - th) / 2)
        : CELL_SIZE - MARGIN - th;
      blitScaledBilinear(crop, b.cw, b.ch, cellBuf, CELL_SIZE, CELL_SIZE, dx, dy, tw, th);
    }

    // Copy 512x512 cell into sheet
    for (let y = 0; y < CELL_SIZE; y++) {
      const srcOff = y * CELL_SIZE * 4;
      const dstOff = ((cellY + y) * SHEET_W + cellX) * 4;
      cellBuf.copy(sheet, dstOff, srcOff, srcOff + CELL_SIZE * 4);
    }

    framesMeta.push({
      index: i,
      col,
      row,
      x: cellX,
      y: cellY,
      w: CELL_SIZE,
      h: CELL_SIZE,
      pivot: { x: 0.5, y: spec.anchor === 'center' ? 0.5 : 0.94 },
    });
  }

  // Count transparent pixels to verify true alpha transparency
  let transparentPx = 0;
  const totalPx = SHEET_W * SHEET_H;
  for (let i = 3; i < sheet.length; i += 4) if (sheet[i] === 0) transparentPx++;

  const outFile = `bubble-king-${spec.id}.png`;
  const outPath = path.join(OUT_DIR, outFile);
  const png = encodeRgbaPng(SHEET_W, SHEET_H, sheet);
  fs.writeFileSync(outPath, png);
  console.log(
    `${spec.id}: ${outPath} (${SHEET_W}x${SHEET_H}, alphaZero=${((transparentPx / totalPx) * 100).toFixed(1)}%, scale=${uniformScale.toFixed(3)}, ${(png.length / 1024).toFixed(0)}KB)`
  );

  return {
    id: spec.id,
    label: spec.label,
    file: `/src/assets/sprites/${outFile}`,
    sheetWidth: SHEET_W,
    sheetHeight: SHEET_H,
    frameWidth: CELL_SIZE,
    frameHeight: CELL_SIZE,
    columns: COLS,
    rows: ROWS,
    frameCount: 6,
    fps: spec.fps,
    loop: spec.loop,
    description: spec.description,
    frames: framesMeta,
  };
}

processHero();

const specs = [
  {
    id: 'idle',
    label: 'Idle',
    src: 'bubble_king_idle_1798346498997.jpg',
    hasGridLines: false,
    anchor: 'center',
    fps: 6,
    loop: true,
    description: 'Floating bounce, jelly belly wobble, blinking eyes, billowing cape, and evil laugh.',
  },
  {
    id: 'attack',
    label: 'Attack',
    src: 'bubble_king_attack_1798346499810.jpg',
    hasGridLines: true,
    anchor: 'bottom',
    fps: 8,
    loop: true,
    description: 'Fists raised roaring, charging a glowing purple orb, and firing a bubble volley.',
  },
  {
    id: 'damage',
    label: 'Damage',
    src: 'bubble_king_damage_1798346502916.jpg',
    hasGridLines: true,
    anchor: 'bottom',
    fps: 8,
    loop: true,
    description: 'Squash-and-stretch hit impact, crimson flash tint, shaking eyes, and bursting bubbles.',
  },
  {
    id: 'special',
    label: 'Special Attack',
    src: 'bubble_king_special_1798346500673.jpg',
    hasGridLines: true,
    anchor: 'bottom',
    fps: 7,
    loop: true,
    description: 'Inflates giant, raises a massive rainbow bubble, and unleashes a prismatic shockwave.',
  },
  {
    id: 'death',
    label: 'Death',
    src: 'bubble_king_death_1798346503578.jpg',
    hasGridLines: true,
    anchor: 'bottom',
    keepCellRelative: [4, 5],
    fps: 6,
    loop: false,
    description: 'Violent wobble, crown tumbling off, blazing energy cracks, bubble burst, and fade-out.',
  },
];

const animations = {};
for (const spec of specs) {
  animations[spec.id] = processSheet(spec);
}

const atlas = {
  character: 'Bubble King',
  version: '1.0.0',
  format: 'RGBA8888 PNG (true alpha transparency)',
  heroPortrait: '/src/assets/sprites/bubble-king-hero.png',
  heroSize: { width: 1024, height: 1024 },
  grid: { columns: COLS, rows: ROWS, framesPerSheet: 6, frameWidth: CELL_SIZE, frameHeight: CELL_SIZE, padding: MARGIN },
  animations,
};

const atlasPath = path.join(OUT_DIR, 'bubble-king-atlas.json');
fs.writeFileSync(atlasPath, JSON.stringify(atlas, null, 2));
console.log(`atlas: ${atlasPath}`);
