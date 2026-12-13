import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { setTimeout as delay } from 'node:timers/promises';

const folder = dirname(fileURLToPath(import.meta.url));
const endpoint = 'https://generativelanguage.googleapis.com/v1beta/interactions';
const model = 'gemini-3.8-flash-tts';

const CASTING = {
  craque_filho: 'Orus',
  betao: 'Charon',
  lulu: 'Puck',
  serginho_caridoso: 'Fenrir',
  xuxu: 'Leda',
  menina_sandalia: 'Kore',
  gravida_itu: 'Aoede',
  mana_aria: 'Callirrhoe',
  cachorro_orelha: 'Achird',
  davi_britto: 'Sadachbia',
  chorao: 'Algenib',
  supla: 'Umbriel',
};

const PHASE_MAP = new Map([
  ['Lobby', 'lobby'],
  ['Preparação', 'preparation'],
  ['Revelação', 'reveal'],
  ['Cartas e defesa', 'intervention'],
  ['Resultado do minigame', 'minigame_reveal'],
  ['Minigame', 'minigame_reveal'],
  ['Pódio', 'game_over'],
]);

function readCharacterTakes(markdown) {
  const takes = new Map();
  let charId = '';
  let voice = '';
  let personality = '';
  let voiceDir = '';
  let phase = '';

  for (const rawLine of markdown.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line.startsWith('### ')) {
      charId = '';
      voice = '';
      personality = '';
      voiceDir = '';
      phase = '';
      continue;
    }
    if (line.startsWith('**ID**')) {
      const m = /`([a-z_]+)`/.exec(line);
      if (m) {
        charId = m[1];
        voice = CASTING[charId] || '';
        if (!voice) throw new Error('Personagem sem voz no CASTING: ' + charId);
      }
      continue;
    }
    if (line.startsWith('**Personalidade.**')) {
      personality = line.replace('**Personalidade.**', '').trim();
      continue;
    }
    if (line.startsWith('**Voz.**')) {
      voiceDir = line.replace('**Voz.**', '').trim();
      continue;
    }
    if (line.startsWith('#### ')) {
      phase = PHASE_MAP.get(line.slice(5).trim()) || '';
      continue;
    }

    const row = /^\| `([a-z_]+-\d+)` \| .*? \| (.*?) \| “(.*?)” \|$/.exec(line);
    if (!row) {
      if (line.startsWith('| `')) throw new Error('Linha de gravação em formato inválido: ' + line);
      continue;
    }
    if (!charId || !voice || !phase) {
      throw new Error(`Personagem/fase ausente para ${row[1]} (charId=${charId}, phase=${phase})`);
    }
    const id = ['personagens', charId, phase, row[1]].join('/');
    if (takes.has(id)) throw new Error('ID duplicado: ' + id);
    takes.set(id, {
      id,
      speaker: charId,
      voice,
      text: row[3],
      style: ['Português do Brasil', personality, voiceDir, row[2]].filter(Boolean).join('. '),
    });
  }
  if (!takes.size) throw new Error('Nenhuma fala encontrada no roteiro de personagens.');
  return [...takes.values()];
}

function isWav(buffer) {
  return buffer.length > 44 && buffer.toString('ascii', 0, 4) === 'RIFF'
    && buffer.toString('ascii', 8, 12) === 'WAVE'
    && buffer.readUInt32LE(4) + 8 === buffer.length;
}

async function synthesize(take, apiKey) {
  const body = JSON.stringify({
    model,
    store: false,
    input: [{
      type: 'user_input',
      content: [{
        type: 'text',
        text: take.text,
        annotations: [{ type: 'speech_metadata', style: take.style }],
      }],
    }],
    response_format: { type: 'audio' },
    generation_config: { speech_config: [{ voice: take.voice }] },
  });
  for (let attempt = 0; attempt < 3; attempt++) {
    let response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body,
        signal: AbortSignal.timeout(60_000),
      });
    } catch (err) {
      if (attempt === 2) throw err;
      await delay(3000 * (attempt + 1));
      continue;
    }
    if (response.ok) {
      const { steps } = await response.json();
      const audio = steps?.filter(step => step.type === 'model_output')
        .flatMap(step => step.content ?? [])
        .findLast(part => part.type === 'audio');
      const wav = Buffer.from(audio?.data ?? '', 'base64');
      if (!isWav(wav)) throw new Error('O Gemini não retornou um WAV completo.');
      return wav;
    }
    if ((response.status !== 429 && response.status < 500) || attempt === 2) {
      throw new Error('Gemini retornou HTTP ' + response.status + '.');
    }
    const retryAfter = Number(response.headers.get('Retry-After'));
    if (retryAfter > 60) {
      throw new Error(`Cota diária atingida (Retry-After: ${retryAfter}s).`);
    }
    await delay(Math.max((retryAfter || 0) * 1000, 4000 * (attempt + 1)));
  }
}

async function saveTake(take, output, apiKey) {
  const destination = join(output, take.id + '.wav');
  const existing = await readFile(destination).catch(error => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  if (existing) {
    if (!isWav(existing)) throw new Error('WAV existente inválido: ' + destination);
    return false;
  }

  const wav = await synthesize(take, apiKey);
  const temporary = destination + '.' + process.pid + '.tmp';
  await mkdir(dirname(destination), { recursive: true });
  try {
    await writeFile(temporary, wav, { flag: 'wx' });
    await rename(temporary, destination);
  } finally {
    await rm(temporary, { force: true });
  }
  return true;
}

async function main() {
  const { values } = parseArgs({
    options: {
      'dry-run': { type: 'boolean' },
      only: { type: 'string' },
      output: { type: 'string' },
      roteiro: { type: 'string' },
    },
  });
  const scriptPath = values.roteiro ?? join(folder, '07-roteiro-falas-personagens-quiz-do-caos.md');
  const allTakes = readCharacterTakes(await readFile(scriptPath, 'utf8'));
  const selection = values.only
    ? allTakes.filter(take => take.speaker === values.only || take.id === values.only || take.id.startsWith(values.only + '/'))
    : allTakes;
  if (!selection.length) throw new Error('Nenhuma fala corresponde ao filtro informado.');
  console.log(`${selection.length} falas fixas de personagens.`);
  if (values['dry-run']) return;

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) throw new Error('Configure GEMINI_API_KEY nesta sessão do terminal.');
  const output = values.output ? resolve(values.output) : join(folder, 'dublagem');
  for (const take of selection) {
    try {
      const created = await saveTake(take, output, apiKey);
      console.log((created ? 'Gravado ' : 'Já gravado ') + take.id);
    } catch (error) {
      throw new Error(take.id + ': ' + (error.cause?.code ?? error.message));
    }
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
