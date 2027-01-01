import crypto from 'node:crypto';
import { existsSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import JavaScriptObfuscator from 'javascript-obfuscator';

const dirArg = process.argv[2] || 'dist-encrypted';
const targetDir = path.resolve(process.cwd(), dirArg);
const assetsDir = path.join(targetDir, 'assets');
const indexPath = path.join(targetDir, 'index.html');

if (!existsSync(assetsDir) || !existsSync(indexPath)) {
  throw new Error(`Missing build output in ${targetDir}`);
}

const appFiles = readdirSync(assetsDir).filter((file) => /^index-[A-Za-z0-9_-]+\.js$/.test(file));
if (appFiles.length !== 1) {
  throw new Error(
    `Expected exactly 1 single-bundle index-*.js in ${assetsDir} (got ${appFiles.length}). Build with VITE_SINGLE_BUNDLE=true.`
  );
}

const entryFile = appFiles[0];
const entryPath = path.join(assetsDir, entryFile);
const plaintext = readFileSync(entryPath);
const sourceText = plaintext.toString('utf8');

if (/\bfrom\s*["']\.\//.test(sourceText) || /\bimport\(\s*["']\.\//.test(sourceText)) {
  throw new Error(
    `Entry bundle ${entryFile} still contains relative ES module imports; blob encryption requires a single self-contained bundle (VITE_SINGLE_BUNDLE=true).`
  );
}

// Generate fresh cryptographic randomness per build.
const key = crypto.randomBytes(32); // AES-256
const iv = crypto.randomBytes(12);  // 96-bit GCM IV
const mask = crypto.randomBytes(32);

const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
const authTag = cipher.getAuthTag();

// Wire format: [12-byte IV][ciphertext][16-byte GCM auth tag]
const encryptedPayload = Buffer.concat([iv, ciphertext, authTag]);
const payloadFile = 'payload.bin';
writeFileSync(path.join(assetsDir, payloadFile), encryptedPayload);
unlinkSync(entryPath);

// Remove any extra split JS chunks left over if any (none expected with codeSplitting: false)
const remainingJs = readdirSync(assetsDir).filter((f) => f.endsWith('.js') && f !== 'boot.js');
if (remainingJs.length > 0) {
  throw new Error(`Unexpected unencrypted chunks remain: ${remainingJs.join(', ')}`);
}

// Split XOR-masked key so the raw key bytes never sit contiguously in boot.js
const masked = Buffer.from(key.map((byte, i) => byte ^ mask[i]));
const k1 = Array.from(masked.subarray(0, 16));
const k2 = Array.from(masked.subarray(16, 32));
const m1 = Array.from(mask.subarray(0, 16));
const m2 = Array.from(mask.subarray(16, 32));

const html = readFileSync(indexPath, 'utf8');
const scriptMatch = html.match(
  new RegExp(`<script\\s+type=["']module["'][^>]*src=["']([^"']*assets/${entryFile.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})["'][^>]*>\\s*</script>`, 'i')
);
if (!scriptMatch) {
  throw new Error(`Could not locate script tag for ${entryFile} in ${indexPath}`);
}

const originalSrc = scriptMatch[1];
const basePrefix = originalSrc.slice(0, originalSrc.lastIndexOf('assets/'));
const payloadUrl = `${basePrefix}assets/${payloadFile}`;
const bootUrl = `${basePrefix}assets/boot.js`;

const rawLoader = `
(async () => {
  try {
    const res = await fetch(${JSON.stringify(payloadUrl)}, { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const buf = new Uint8Array(await res.arrayBuffer());
    const iv = buf.slice(0, 12);
    const data = buf.slice(12);
    const a = new Uint8Array(${JSON.stringify(k1)});
    const b = new Uint8Array(${JSON.stringify(k2)});
    const ma = new Uint8Array(${JSON.stringify(m1)});
    const mb = new Uint8Array(${JSON.stringify(m2)});
    const rawKey = new Uint8Array(32);
    for (let i = 0; i < 16; i++) {
      rawKey[i] = a[i] ^ ma[i];
      rawKey[i + 16] = b[i] ^ mb[i];
    }
    const cryptoKey = await crypto.subtle.importKey(
      'raw',
      rawKey,
      { name: 'AES-GCM' },
      false,
      ['decrypt']
    );
    rawKey.fill(0);
    const plainBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      cryptoKey,
      data
    );
    const blob = new Blob([plainBuf], { type: 'text/javascript' });
    const objUrl = URL.createObjectURL(blob);
    try {
      await import(objUrl);
    } finally {
      URL.revokeObjectURL(objUrl);
    }
  } catch (err) {
    const root = document.getElementById('root');
    if (root) {
      root.textContent = 'Unable to load encrypted application bundle.';
    }
    throw err;
  }
})();
`;

const obfuscatedLoader = JavaScriptObfuscator.obfuscate(rawLoader, {
  compact: true,
  target: 'browser',
  identifierNamesGenerator: 'hexadecimal',
  stringArray: true,
  stringArrayEncoding: ['rc4'],
  stringArrayThreshold: 1,
  splitStrings: true,
  splitStringsChunkLength: 6,
  numbersToExpressions: true,
  simplify: true,
  sourceMap: false,
}).getObfuscatedCode();

writeFileSync(path.join(assetsDir, 'boot.js'), obfuscatedLoader, 'utf8');

// Update CSP in the encrypted build output ONLY to allow ephemeral blob: modules
let updatedHtml = html.replace(
  scriptMatch[0],
  `<script type="module" src="${bootUrl}"></script>`
);
if (/\bscript-src\s+([^;"]+)(;?)/i.test(updatedHtml)) {
  updatedHtml = updatedHtml.replace(/\bscript-src\s+([^;"]+)(;?)/i, (match, list, semi) => {
    if (/\bblob:/i.test(list)) return match;
    return `script-src ${list.trim()} blob:${semi}`;
  });
}
writeFileSync(indexPath, updatedHtml, 'utf8');

process.stdout.write(
  `Encrypted ${entryFile} (${(plaintext.length / 1024).toFixed(1)} kB) -> ${dirArg}/assets/${payloadFile} (${(encryptedPayload.length / 1024).toFixed(1)} kB AES-256-GCM) + obfuscated boot.js\n`
);
