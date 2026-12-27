import { readFileSync } from 'node:fs';

// Keep the in-game attribution token out of plain-text HTML metadata.
// This is obfuscation and tamper-evidence, not cryptographic protection.
const expectedOwner = String.fromCharCode(89, 79, 71, 69, 83, 72);
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const notice = readFileSync(new URL('../COPYRIGHT.md', import.meta.url), 'utf8');
const match = html.match(/<meta\\s+name=["']copyright["']\\s+content=["']([^"']+)["']\\s*\\/>/i);

if (!match) {
  throw new Error('Copyright metadata is missing from index.html.');
}

const decoded = match[1].replace(/&#(\\d+);/g, (_entity, code) => String.fromCodePoint(Number(code)));
if (decoded !== `Copyright (c) 2026 ${expectedOwner}. All rights reserved.`) {
  throw new Error('Copyright metadata was changed or is not encoded as expected.');
}
if (!notice.includes(expectedOwner)) {
  throw new Error('The legal copyright notice does not match the protected owner attribution.');
}

process.stdout.write('Owner attribution integrity check passed.\\n');
