import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = path.resolve(__dirname, '../.tts-cache');

export const ROBOZAO_VOICES = Object.freeze({
  pt: 'pt-BR-AntonioNeural',
  en: 'en-US-GuyNeural',
  es: 'es-MX-JorgeNeural',
  fr: 'fr-FR-HenriNeural',
  de: 'de-DE-ConradNeural',
  ru: 'ru-RU-DmitryNeural',
  ja: 'ja-JP-KeitaNeural',
  ko: 'ko-KR-InJoonNeural',
  zh: 'zh-CN-YunxiNeural',
  tr: 'tr-TR-AhmetNeural',
  ar: 'ar-SA-HamedNeural'
});

const MAX_TEXT_LENGTH = 420;
const SYNTH_TIMEOUT_MS = 9000;
const inFlight = new Map();

export function resolveRobozaoVoice(lang = 'pt') {
  const base = String(lang || 'pt').trim().toLowerCase().split(/[-_]/)[0];
  return ROBOZAO_VOICES[base] || ROBOZAO_VOICES.pt;
}

export function sanitizeTtsText(raw) {
  return String(raw || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, MAX_TEXT_LENGTH);
}

function getCacheKey(voice, text) {
  return crypto.createHash('sha256').update(`${voice}\0${text}`).digest('hex').slice(0, 32);
}

function ensureCacheDir() {
  if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
  }
}

function runEdgeTts(voice, text, outPath) {
  const pythonBin = process.env.ROBOZAO_PYTHON_BIN || 'python';
  const args = [
    '-m',
    'edge_tts',
    '--voice',
    voice,
    '--rate=+6%',
    '--text',
    text,
    '--write-media',
    outPath
  ];
  return new Promise((resolve, reject) => {
    execFile(pythonBin, args, { timeout: SYNTH_TIMEOUT_MS, windowsHide: true }, (err) => {
      if (err) return reject(err);
      resolve(outPath);
    });
  });
}

/**
 * Synthesizes (or returns cached) MP3 buffer/file path for a question read by the Robozão.
 * Deduplicates concurrent requests for the same (voice, text) pair.
 */
export async function getOrCreateRobozaoAudio({ text, lang = 'pt' } = {}) {
  const cleanText = sanitizeTtsText(text);
  if (!cleanText) {
    throw new Error('EMPTY_TEXT');
  }

  const voice = resolveRobozaoVoice(lang);
  const key = getCacheKey(voice, cleanText);
  ensureCacheDir();

  const finalPath = path.join(CACHE_DIR, `${key}.mp3`);
  if (fs.existsSync(finalPath)) {
    const stat = fs.statSync(finalPath);
    if (stat.size > 256) {
      return { filePath: finalPath, voice, cacheHit: true, key };
    }
    try { fs.unlinkSync(finalPath); } catch { /* ignore */ }
  }

  if (inFlight.has(key)) {
    await inFlight.get(key);
    return { filePath: finalPath, voice, cacheHit: true, key };
  }

  const tmpPath = path.join(CACHE_DIR, `${key}.${process.pid}.${Date.now()}.tmp.mp3`);
  const task = (async () => {
    try {
      await runEdgeTts(voice, cleanText, tmpPath);
      const stat = fs.existsSync(tmpPath) ? fs.statSync(tmpPath) : null;
      if (!stat || stat.size <= 256) {
        throw new Error('EMPTY_AUDIO');
      }
      fs.renameSync(tmpPath, finalPath);
    } finally {
      if (fs.existsSync(tmpPath)) {
        try { fs.unlinkSync(tmpPath); } catch { /* ignore */ }
      }
      inFlight.delete(key);
    }
  })();

  inFlight.set(key, task);
  await task;
  return { filePath: finalPath, voice, cacheHit: false, key };
}
