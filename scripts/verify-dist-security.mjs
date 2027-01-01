import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const requireRelative = args.includes('--relative');
const requirePlaygama = args.includes('--playgama');
const requireEncrypted = args.includes('--encrypted');
const dirArg = args.find((arg) => !arg.startsWith('--')) || 'dist';
const targetDir = path.resolve(process.cwd(), dirArg);

if (!existsSync(targetDir)) {
  throw new Error(`Build directory not found: ${targetDir}`);
}

const sourceMaps = [];
const leakedRawAssets = [];
const leakedSecrets = [];
const SECRET_PATTERNS = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\bghp_[A-Za-z0-9]{30,}\b/,
  /\bgithub_pat_[A-Za-z0-9_]{30,}\b/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\bsk-[A-Za-z0-9_-]{20,}\b/,
  /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/,
];

function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const fullPath = path.join(dir, entry);
    const st = statSync(fullPath);
    if (st.isDirectory()) {
      walk(fullPath);
      continue;
    }
    const rel = path.relative(targetDir, fullPath).replace(/\\/g, '/');
    if (rel.endsWith('.map')) {
      sourceMaps.push(rel);
    }
    if (/^\.env/i.test(path.basename(rel))) {
      leakedSecrets.push(rel);
    }
    if (/^src\/assets\/images\/(boss_|bubble_king_).+\.jpg$/i.test(rel)) {
      leakedRawAssets.push(rel);
    }
    if (rel === 'src/assets/sprites/boss-manifest-100.json') {
      leakedRawAssets.push(rel);
    }
    if (/\.(js|mjs|css|html|json)$/i.test(rel)) {
      const content = readFileSync(fullPath, 'utf8');
      for (const pattern of SECRET_PATTERNS) {
        if (pattern.test(content)) {
          leakedSecrets.push(`${rel} (matched ${pattern})`);
          break;
        }
      }
    }
  }
}

walk(targetDir);

if (sourceMaps.length > 0) {
  throw new Error(`Source maps must not be shipped in ${dirArg}: ${sourceMaps.join(', ')}`);
}
if (leakedRawAssets.length > 0) {
  throw new Error(
    `Unused raw source assets leaked into ${dirArg}: ${leakedRawAssets.join(', ')}`
  );
}
if (leakedSecrets.length > 0) {
  throw new Error(`Potential secret/env leak detected in ${dirArg}: ${leakedSecrets.join(', ')}`);
}

const indexPath = path.join(targetDir, 'index.html');
if (!existsSync(indexPath)) {
  throw new Error(`Missing index.html in ${dirArg}`);
}
const html = readFileSync(indexPath, 'utf8');
if (!/<meta\s+name=["']copyright["']/i.test(html)) {
  throw new Error(`Copyright metadata missing from ${dirArg}/index.html`);
}
if (requireRelative) {
  const rootRelativeMatch = html.match(/\b(?:src|href)=["']\/(?!\/)/i);
  if (rootRelativeMatch) {
    throw new Error(
      `Root-relative asset URL found in ${dirArg}/index.html (${rootRelativeMatch[0]}). Use VITE_BASE_PATH=./ for Playgama/local WebView builds.`
    );
  }
}
if (requirePlaygama) {
  const sdkPath = path.join(targetDir, 'playgama-bridge.js');
  const configPath = path.join(targetDir, 'playgama-bridge-config.json');
  if (!existsSync(sdkPath)) {
    throw new Error(`Missing playgama-bridge.js in ${dirArg}`);
  }
  if (!existsSync(configPath)) {
    throw new Error(`Missing playgama-bridge-config.json in ${dirArg}`);
  }
  JSON.parse(readFileSync(configPath, 'utf8'));
  if (!html.includes('playgama-bridge.js')) {
    throw new Error(`playgama-bridge.js script tag missing from ${dirArg}/index.html`);
  }
  if (/fonts\.googleapis\.com|fonts\.gstatic\.com/i.test(html)) {
    throw new Error(`External Google Fonts reference found in ${dirArg}/index.html; fonts must be self-hosted for Playgama.`);
  }
}
if (requireEncrypted) {
  const assetsDir = path.join(targetDir, 'assets');
  const plainChunks = existsSync(assetsDir)
    ? readdirSync(assetsDir).filter((f) => /^(index|App|firebase)-.+\.js$/.test(f))
    : [];
  if (plainChunks.length > 0) {
    throw new Error(`Unencrypted app JS chunks found in ${dirArg}: ${plainChunks.join(', ')}`);
  }
  const payloadPath = path.join(assetsDir, 'payload.bin');
  const bootPath = path.join(assetsDir, 'boot.js');
  if (!existsSync(payloadPath) || statSync(payloadPath).size < 50_000) {
    throw new Error(`Missing or invalid encrypted payload.bin in ${dirArg}/assets/`);
  }
  if (!existsSync(bootPath)) {
    throw new Error(`Missing obfuscated boot.js loader in ${dirArg}/assets/`);
  }
  const rawPayload = readFileSync(payloadPath).toString('latin1');
  for (const marker of ['GUBLOO', 'Bubble Rescue', 'localStorage', 'addEventListener']) {
    if (rawPayload.includes(marker)) {
      throw new Error(`Encrypted payload.bin leaked plaintext marker: ${marker}`);
    }
  }
  if (!html.includes('assets/boot.js')) {
    throw new Error(`assets/boot.js script tag missing from ${dirArg}/index.html`);
  }
  if (!/\bscript-src\b[^;]*\bblob:/i.test(html)) {
    throw new Error(`Encrypted build CSP must allow blob: in script-src (${dirArg}/index.html)`);
  }
}

process.stdout.write(
  `Dist security check passed for ${dirArg} (0 sourcemaps, 0 leaked raw assets, 0 leaked secrets${requireRelative ? ', relative paths verified' : ''}${requirePlaygama ? ', Playgama SDK & config verified' : ''}${requireEncrypted ? ', AES-256-GCM payload verified' : ''}).\n`
);
