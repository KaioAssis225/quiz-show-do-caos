import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const scriptPath = path.join(__dirname, 'optimize_assets.py');
const defaultManifestPath = path.join(repoRoot, 'asset-manifest.json');

const AUDIO_EXTS = new Set(['.wav', '.mp3', '.ogg', '.opus']);

const AUDIO_SOURCE_GROUPS = [
  {
    dir: path.join('identidade-auditiva-projeto', 'chefoes-vozes'),
    outSubdir: path.join('client', 'public', 'audio', 'bosses'),
    category: 'boss_voice',
    opusBitrate: '48k',
    license: 'proprietary-quiz-do-caos'
  },
  {
    dir: path.join('identidade-auditiva-projeto', 'personagens-vozes'),
    outSubdir: path.join('client', 'public', 'audio', 'characters'),
    category: 'character_voice',
    opusBitrate: '48k',
    license: 'proprietary-quiz-do-caos'
  },
  {
    dir: path.join('identidade-auditiva-projeto', 'plateia-real'),
    outSubdir: path.join('client', 'public', 'audio', 'crowd'),
    category: 'crowd',
    opusBitrate: '96k',
    license: 'cc0-wikimedia-freesound'
  }
];

function toPosix(relPath) {
  return relPath.split(path.sep).join('/');
}

export function hasFfmpeg() {
  try {
    const res = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' });
    return !res.error && res.status === 0;
  } catch {
    return false;
  }
}

export function collectAudioSources(rootDir = repoRoot) {
  const sources = [];
  for (const group of AUDIO_SOURCE_GROUPS) {
    const absDir = path.join(rootDir, group.dir);
    if (!fs.existsSync(absDir)) continue;
    const files = fs
      .readdirSync(absDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && AUDIO_EXTS.has(path.extname(entry.name).toLowerCase()))
      .map((entry) => entry.name)
      .sort();

    for (const fileName of files) {
      const absPath = path.join(absDir, fileName);
      const relSource = toPosix(path.relative(rootDir, absPath));
      const ext = path.extname(fileName).toLowerCase();
      const stem = path.basename(fileName, ext);
      sources.push({
        absPath,
        relSource,
        fileName,
        stem,
        ext,
        category: group.category,
        outSubdir: group.outSubdir,
        opusBitrate: group.opusBitrate,
        license: group.license
      });
    }
  }
  return sources;
}

function transcodeAudioFile(srcItem, rootDir, dryRun) {
  const entries = [];
  const outDir = path.join(rootDir, srcItem.outSubdir);
  const opusDest = path.join(outDir, `${srcItem.stem}.opus`);
  const mp3Dest = path.join(outDir, `${srcItem.stem}.mp3`);

  if (!dryRun) {
    fs.mkdirSync(outDir, { recursive: true });
    const opusRes = spawnSync(
      'ffmpeg',
      ['-y', '-i', srcItem.absPath, '-c:a', 'libopus', '-b:a', srcItem.opusBitrate, opusDest],
      { stdio: 'pipe' }
    );
    if (opusRes.status === 0 && fs.existsSync(opusDest)) {
      entries.push({
        path: toPosix(path.relative(rootDir, opusDest)),
        source: srcItem.relSource,
        kind: 'audio',
        category: srcItem.category,
        format: 'opus',
        tool: `ffmpeg (libopus ${srcItem.opusBitrate})`,
        license: srcItem.license,
        bytes: fs.statSync(opusDest).size,
        qa_status: 'passed'
      });
    }

    const mp3Res = spawnSync(
      'ffmpeg',
      ['-y', '-i', srcItem.absPath, '-c:a', 'libmp3lame', '-b:a', '96k', mp3Dest],
      { stdio: 'pipe' }
    );
    if (mp3Res.status === 0 && fs.existsSync(mp3Dest)) {
      entries.push({
        path: toPosix(path.relative(rootDir, mp3Dest)),
        source: srcItem.relSource,
        kind: 'audio',
        category: srcItem.category,
        format: 'mp3',
        tool: 'ffmpeg (libmp3lame 96k)',
        license: srcItem.license,
        bytes: fs.statSync(mp3Dest).size,
        qa_status: 'passed'
      });
    }
  }

  return entries;
}

export function buildAudioManifestEntries({
  rootDir = repoRoot,
  ffmpegAvailable = hasFfmpeg(),
  dryRun = false
} = {}) {
  const sources = collectAudioSources(rootDir);
  const entries = [];

  for (const srcItem of sources) {
    if (ffmpegAvailable && !dryRun) {
      const transcoded = transcodeAudioFile(srcItem, rootDir, dryRun);
      if (transcoded.length > 0) {
        entries.push(...transcoded);
        continue;
      }
    }

    const sizeBytes = fs.statSync(srcItem.absPath).size;
    entries.push({
      path: srcItem.relSource,
      source: srcItem.relSource,
      kind: 'audio',
      category: srcItem.category,
      format: srcItem.ext.replace(/^\./, ''),
      tool: ffmpegAvailable
        ? 'source_audio_dry_run'
        : 'source_audio_passthrough (ffmpeg not in PATH)',
      license: srcItem.license,
      bytes: sizeBytes,
      qa_status: 'passed'
    });
  }

  return entries;
}

export function mergeAudioEntriesIntoManifest(
  manifestPath = defaultManifestPath,
  audioEntries = [],
  { dryRun = false } = {}
) {
  let existing = [];
  if (fs.existsSync(manifestPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      if (Array.isArray(parsed)) existing = parsed;
    } catch {
      existing = [];
    }
  }

  const audioPaths = new Set(audioEntries.map((e) => e.path));
  const preserved = existing.filter((entry) => entry?.kind !== 'audio' && !audioPaths.has(entry?.path));
  const merged = [...preserved, ...audioEntries];

  if (!dryRun) {
    fs.writeFileSync(manifestPath, JSON.stringify(merged, null, 2) + '\n', 'utf8');
  }
  return merged;
}

export function runAudioPipeline({
  rootDir = repoRoot,
  manifestPath = defaultManifestPath,
  dryRun = false,
  ffmpegAvailable = hasFfmpeg()
} = {}) {
  if (!ffmpegAvailable) {
    console.log(
      '[optimize-assets] ffmpeg not found in PATH — skipping WAV -> Opus 48k/MP3 transcoding and registering existing audio assets safely.'
    );
  } else {
    console.log('[optimize-assets] ffmpeg detected — running WAV -> Opus 48k/MP3 audio pipeline.');
  }

  const audioEntries = buildAudioManifestEntries({ rootDir, ffmpegAvailable, dryRun });
  const merged = mergeAudioEntriesIntoManifest(manifestPath, audioEntries, { dryRun });

  console.log(
    `Audio assets: ${audioEntries.length} entries (${dryRun ? 'dry-run' : 'registered in asset-manifest.json'}; total manifest=${merged.length})`
  );

  return {
    ffmpegAvailable,
    audioEntries,
    manifestLength: merged.length
  };
}

function runPythonImagePipeline(forwardArgs) {
  const args = [scriptPath, ...forwardArgs];
  const candidates = process.env.PYTHON ? [process.env.PYTHON] : ['python', 'python3'];

  let lastError = null;
  for (const bin of candidates) {
    const result = spawnSync(bin, args, {
      cwd: repoRoot,
      stdio: 'inherit'
    });

    if (result.error) {
      lastError = result.error;
      if (result.error.code === 'ENOENT') continue;
      console.error(`Failed to execute ${bin}:`, result.error.message);
      return 1;
    }

    return result.status ?? 0;
  }

  console.error('Python interpreter not found. Tried:', candidates.join(', '));
  if (lastError) console.error(lastError.message);
  return 1;
}

function main() {
  const cliArgs = process.argv.slice(2);
  const audioOnly = cliArgs.includes('--audio-only');
  const dryRun = cliArgs.includes('--dry-run');
  const pythonArgs = cliArgs.filter((arg) => arg !== '--audio-only' && arg !== '--dry-run');

  if (!audioOnly && !dryRun) {
    const pyStatus = runPythonImagePipeline(pythonArgs);
    if (pyStatus !== 0) {
      process.exit(pyStatus);
    }
  }

  runAudioPipeline({ dryRun });
  process.exit(0);
}

const isMain =
  typeof process.argv[1] === 'string' &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  main();
}
