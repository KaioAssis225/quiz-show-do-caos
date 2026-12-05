import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { setTimeout as delay } from 'node:timers/promises';

const folder = dirname(fileURLToPath(import.meta.url));
const endpoint = 'https://generativelanguage.googleapis.com/v1beta/interactions';
const model = 'gemini-3.8-flash-tts';
const narratorPhases = new Map([
  ['Lobby', 'lobby'],
  ['Veto', 'veto'],
  ['Preparação', 'preparation'],
  ['Leitura da pergunta', 'question_reading'],
  ['Resposta e cronômetro', 'question'],
  ['Revelação', 'reveal'],
  ['Mercador e Tigrinho', 'merchant'],
  ['Entrada e apostas do minigame', 'minigame_bet'],
  ['Minigame em andamento', 'minigame_play'],
  ['Resultado do minigame', 'minigame_result'],
  ['Pódio', 'podium'],
]);

function readTakes(markdown) {
  const takes = new Map();
  let section;
  let casting;
  let phase;
  let direction;
  for (const rawLine of markdown.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line.startsWith('## ')) {
      section = line.slice(3);
      casting = section === 'Narrador' ? { voice: 'Puck', speaker: 'narrador' } : undefined;
      direction = section === 'Narrador'
        ? 'Apresentador +16 vaidoso, irônico e teatral na medida certa, sem gritar. Charme calmo e venenoso do ELE, postura de dono do palco do Caine e sarcasmo seco e casual do Cosmo. Dicção limpa e ritmo natural'
        : '';
      phase = undefined;
    }
    if (section === 'Narrador' && line.startsWith('### ')) {
      phase = narratorPhases.get(line.slice(4));
    }
    if (section === 'Chefões' && line.startsWith('### ')) {
      casting = undefined;
      phase = undefined;
      direction = '';
    }
    const profile = /^\*\*Voz Gemini\*\* `([A-Za-z]+)` · `([a-z_]+)`$/.exec(line);
    if (profile) {
      casting = { voice: profile[1], speaker: profile[2] };
    } else if (section === 'Chefões' && casting && !phase && line && !line.startsWith('**')) {
      direction = line;
    }
    if (line === '**Entrada e retorno**') phase = 'preparation';
    if (line === '**Resultado e saída**') phase = 'reveal';

    const row = /^\| `([a-z_]+-\d+)` \| .*? \| (.*?) \| “(.*?)” \|$/.exec(line);
    if (!row) {
      if (line.startsWith('| `')) throw new Error('Linha de gravação em formato inválido: ' + line);
      continue;
    }
    if (!casting || !phase) throw new Error('Voz ou fase ausente para ' + row[1]);
    const id = [casting.speaker, phase, row[1]].join('/');
    if (takes.has(id)) throw new Error('ID duplicado: ' + id);
    takes.set(id, {
      id,
      ...casting,
      text: row[3],
      style: ['Português do Brasil', direction, row[2]].filter(Boolean).join('. '),
      dynamic: /\{\{[^}]+\}\}/.test(row[3]),
    });
  }
  if (!takes.size) throw new Error('Nenhuma fala encontrada no roteiro.');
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
  const scriptPath = values.roteiro ?? join(folder, '06-roteiro-falas-quiz-do-caos.md');
  const allTakes = readTakes(await readFile(scriptPath, 'utf8'));
  const selection = values.only
    ? allTakes.filter(take => take.id === values.only || take.id.startsWith(values.only + '/'))
    : allTakes;
  if (!selection.length) throw new Error('Nenhuma fala corresponde ao filtro informado.');
  const fixed = selection.filter(take => !take.dynamic);
  console.log(`${fixed.length} falas fixas e ${selection.length - fixed.length} falas dinâmicas.`);
  if (values['dry-run'] || !fixed.length) return;

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) throw new Error('Configure GEMINI_API_KEY nesta sessão do terminal.');
  const output = values.output ? resolve(values.output) : join(folder, 'dublagem');
  for (const take of fixed) {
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
