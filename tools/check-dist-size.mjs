import fs from 'node:fs';
import { brotliDecompressSync, gunzipSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const distDir = path.join(repoRoot, 'client', 'dist');
const clientSrcDir = path.join(repoRoot, 'client', 'src');

const MAX_NON_AUDIO_BYTES = 12 * 1024 * 1024;
const LAZY_AUDIO_EXTS = new Set(['.wav', '.mp3', '.ogg', '.opus']);
const MB = 1024 * 1024;

function walkFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath));
    } else if (entry.isFile()) {
      results.push(fullPath);
    }
  }
  return results;
}

function findEagerGlobCalls(dir) {
  const findings = [];
  const sourceExts = new Set(['.js', '.jsx', '.mjs', '.ts', '.tsx']);
  for (const filePath of walkFiles(dir)) {
    if (!sourceExts.has(path.extname(filePath).toLowerCase())) continue;
    const content = fs.readFileSync(filePath, 'utf8');
    const globPattern = /import\.meta\.glob\s*\(/g;
    let match;
    while ((match = globPattern.exec(content)) !== null) {
      let depth = 1;
      let cursor = match.index + match[0].length;
      while (cursor < content.length && depth > 0) {
        const ch = content[cursor];
        if (ch === '(') depth += 1;
        else if (ch === ')') depth -= 1;
        cursor += 1;
      }
      const callSnippet = content.slice(match.index, cursor);
      if (/\beager\s*:\s*true\b/.test(callSnippet)) {
        const line = content.slice(0, match.index).split('\n').length;
        findings.push(`${path.relative(repoRoot, filePath).replaceAll('\\', '/')}:${line}`);
      }
    }
  }
  return findings;
}

if (!fs.existsSync(distDir)) {
  console.error(`Build directory not found: ${distDir}. Run "npm run build" first.`);
  process.exit(1);
}

const distFiles = walkFiles(distDir);
let totalBytes = 0;
let audioBytes = 0;
let audioCount = 0;
const bytesByExt = new Map();

for (const filePath of distFiles) {
  const size = fs.statSync(filePath).size;
  const ext = path.extname(filePath).toLowerCase() || '(none)';
  // Preload rewrites must be identical for compressed and uncompressed clients.
  if (ext === '.br' || ext === '.gz') {
    const decompress = ext === '.br' ? brotliDecompressSync : gunzipSync;
    const original = fs.readFileSync(filePath.slice(0, -ext.length));
    if (!decompress(fs.readFileSync(filePath)).equals(original)) {
      throw new Error(`Compressed asset differs from its original: ${filePath}`);
    }
  }
  totalBytes += size;
  bytesByExt.set(ext, (bytesByExt.get(ext) || 0) + size);
  if (LAZY_AUDIO_EXTS.has(ext)) {
    audioBytes += size;
    audioCount += 1;
  }
}

const nonAudioBytes = totalBytes - audioBytes;
const eagerFindings = findEagerGlobCalls(clientSrcDir);

console.log(`client/dist files: ${distFiles.length} (${audioCount} lazy audio [.wav/.mp3/.ogg/.opus] excluded from budget)`);
console.log(`Total dist size:        ${(totalBytes / MB).toFixed(2)} MB (${totalBytes} bytes)`);
console.log(`Lazy audio size:        ${(audioBytes / MB).toFixed(2)} MB (${audioBytes} bytes)`);
console.log(`Non-audio payload:      ${(nonAudioBytes / MB).toFixed(2)} MB (${nonAudioBytes} bytes) / limit ${(MAX_NON_AUDIO_BYTES / MB).toFixed(2)} MB`);

for (const [ext, bytes] of [...bytesByExt.entries()].sort((a, b) => b[1] - a[1])) {
  console.log(`  ${ext.padEnd(8)} ${(bytes / MB).toFixed(2)} MB (${bytes} bytes)`);
}

let failed = false;
if (nonAudioBytes > MAX_NON_AUDIO_BYTES) {
  console.error(`FAIL: Non-audio dist payload (${(nonAudioBytes / MB).toFixed(2)} MB) exceeds 12.00 MB limit.`);
  failed = true;
}
if (eagerFindings.length > 0) {
  console.error(`FAIL: Found import.meta.glob with eager: true in client/src/: ${eagerFindings.join(', ')}`);
  failed = true;
}

if (failed) {
  process.exit(1);
}

console.log('OK: Non-audio payload < 12 MB and 0 eager import.meta.glob calls in client/src/.');
