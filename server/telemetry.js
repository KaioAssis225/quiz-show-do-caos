import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const DEFAULT_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'telemetry');
const FORBIDDEN_KEYS = new Set(['name', 'playerName', 'code', 'roomCode', 'ip']);
const UUID_RE = /^(?:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|[0-9a-f]{32})$/i;
let customDir = null;
let writeQueue = Promise.resolve();

export function setTelemetryDir(dir) {
  customDir = dir || null;
}

export function hashDeviceId(uuid) {
  const raw = typeof uuid === 'string' ? uuid.trim() : '';
  if (!UUID_RE.test(raw)) return null;
  return crypto.createHash('sha256').update(raw).digest('hex').slice(0, 16);
}

export function sanitizeTelemetry(obj) {
  if (Array.isArray(obj)) return obj.map(sanitizeTelemetry);
  if (!obj || typeof obj !== 'object') return obj;
  const clean = {};
  for (const [k, v] of Object.entries(obj)) {
    if (!FORBIDDEN_KEYS.has(k)) clean[k] = sanitizeTelemetry(v);
  }
  return clean;
}

export function track(event, payload = {}) {
  if (process.env.TELEMETRY === 'off') return writeQueue;
  const ts = new Date().toISOString();
  const dir = customDir || process.env.TELEMETRY_DIR || DEFAULT_DIR;
  const file = path.join(dir, `events-${ts.slice(0, 10)}.jsonl`);
  const line = JSON.stringify({ ts, event, ...sanitizeTelemetry(payload), environment: process.env.NODE_ENV === 'production' ? 'production' : 'local' }) + '\n';
  writeQueue = writeQueue
    .then(() => fs.promises.mkdir(dir, { recursive: true }))
    .then(() => fs.promises.appendFile(file, line, 'utf8'))
    .catch((err) => console.error('[telemetry]', err?.message || err));
  return writeQueue;
}

export function flushTelemetry() {
  return writeQueue;
}
