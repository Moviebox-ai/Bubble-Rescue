import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import JavaScriptObfuscator from 'javascript-obfuscator';

const args = process.argv.slice(2);
const maxMode = args.includes('--max');
const dirArg = args.find((arg) => !arg.startsWith('--')) || 'dist';
const targetDir = path.resolve(process.cwd(), dirArg);
const assetsDir = path.join(targetDir, 'assets');

if (!existsSync(assetsDir)) {
  throw new Error(`Assets directory not found: ${assetsDir}`);
}

// Obfuscate only our own app chunks; never mutate third-party SDKs
// (playgama-bridge.js, firebase-*.js) so platform APIs and performance stay intact.
const files = readdirSync(assetsDir).filter((file) =>
  /^(index|App)-[A-Za-z0-9_-]+\.js$/.test(file)
);

if (files.length === 0) {
  throw new Error(`No app JS bundles found in ${assetsDir}`);
}

let obfuscatedCount = 0;

for (const file of files) {
  const fullPath = path.join(assetsDir, file);
  const source = readFileSync(fullPath, 'utf8');
  const beforeKb = (Buffer.byteLength(source, 'utf8') / 1024).toFixed(1);

  const result = JavaScriptObfuscator.obfuscate(source, {
    compact: true,
    target: 'browser',
    ignoreImports: true,
    identifierNamesGenerator: 'hexadecimal',
    renameGlobals: false,
    renameProperties: false,
    stringArray: true,
    stringArrayEncoding: [maxMode ? 'rc4' : 'base64'],
    stringArrayThreshold: maxMode ? 0.9 : 0.75,
    stringArrayRotate: true,
    stringArrayShuffle: true,
    stringArrayCallsTransform: maxMode,
    stringArrayWrappersCount: maxMode ? 2 : 1,
    stringArrayWrappersType: 'function',
    splitStrings: maxMode,
    splitStringsChunkLength: 8,
    numbersToExpressions: maxMode,
    controlFlowFlattening: maxMode,
    controlFlowFlatteningThreshold: maxMode ? 0.2 : 0,
    deadCodeInjection: false,
    debugProtection: false,
    selfDefending: false,
    disableConsoleOutput: false,
    simplify: true,
    sourceMap: false,
    unicodeEscapeSequence: false,
  });

  const code = result.getObfuscatedCode();
  writeFileSync(fullPath, code, 'utf8');
  const afterKb = (Buffer.byteLength(code, 'utf8') / 1024).toFixed(1);
  process.stdout.write(
    `Obfuscated (${maxMode ? 'RC4-max' : 'standard'}) ${dirArg}/assets/${file}: ${beforeKb} kB -> ${afterKb} kB\n`
  );
  obfuscatedCount++;
}

process.stdout.write(`Successfully obfuscated ${obfuscatedCount} app bundle(s) in ${dirArg}.\n`);
