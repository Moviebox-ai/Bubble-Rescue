import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const requireRelative = args.includes('--relative');
const requirePlaygama = args.includes('--playgama');
const dirArg = args.find((arg) => !arg.startsWith('--')) || 'dist';
const targetDir = path.resolve(process.cwd(), dirArg);

if (!existsSync(targetDir)) {
  throw new Error(`Build directory not found: ${targetDir}`);
}

const sourceMaps = [];
const leakedRawAssets = [];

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
    if (/^src\/assets\/images\/(boss_|bubble_king_).+\.jpg$/i.test(rel)) {
      leakedRawAssets.push(rel);
    }
    if (rel === 'src/assets/sprites/boss-manifest-100.json') {
      leakedRawAssets.push(rel);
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
}

process.stdout.write(
  `Dist security check passed for ${dirArg} (0 sourcemaps, 0 leaked raw assets${requireRelative ? ', relative paths verified' : ''}${requirePlaygama ? ', Playgama SDK & config verified' : ''}).\n`
);
