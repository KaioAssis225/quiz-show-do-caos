/**
 * Gerador de amostras de voz dos 13 Personagens — lê diretamente 07-roteiro-falas-personagens-quiz-do-caos.md
 * Uso:
 *   $env:GEMINI_API_KEY="sua-chave"
 *   node identidade-auditiva-projeto/gerar-personagens-gemini.mjs            # gera todos os 13 (take lobby_join-01)
 *   node identidade-auditiva-projeto/gerar-personagens-gemini.mjs betao lulu # gera apenas os listados
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const API_KEY = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
if (!API_KEY) {
  console.error('❌ Defina GEMINI_API_KEY antes de rodar.');
  process.exit(1);
}

const CASTING = {
  craque_filho: 'Orus',
  betao: 'Charon',
  lulu: 'Puck',
  serginho_caridoso: 'Fenrir',
  xuxu: 'Leda',
  menina_sandalia: 'Kore',
  gravida_itu: 'Aoede',
  mana_aria: 'Callirrhoe',
  sorrisao: 'Zephyr',
  cachorro_orelha: 'Achird',
  davi_britto: 'Sadachbia',
  chorao: 'Algenib',
  supla: 'Umbriel',
};

function parseCharacters(mdPath) {
  const lines = fs.readFileSync(mdPath, 'utf8').split(/\r?\n/);
  const chars = [];
  let cur = null;
  for (const raw of lines) {
    const line = raw.trim();
    if (line.startsWith('### ')) {
      if (cur) chars.push(cur);
      cur = { name: line.slice(4), id: '', personality: '', voiceDir: '', line: '' };
    } else if (cur && line.startsWith('**ID**')) {
      const m = /`([a-z_]+)`/.exec(line);
      if (m) cur.id = m[1];
    } else if (cur && line.startsWith('**Personalidade.**')) {
      cur.personality = line.replace('**Personalidade.**', '').trim();
    } else if (cur && line.startsWith('**Voz.**')) {
      cur.voiceDir = line.replace('**Voz.**', '').trim();
    } else if (cur && !cur.line && line.startsWith('| `lobby_join-01` |')) {
      const m = /“([^”]+)”/.exec(line);
      if (m) cur.line = m[1];
    }
  }
  if (cur) chars.push(cur);
  return chars.filter((c) => c.id && c.line);
}

function pcmToWav(pcmBuffer, sampleRate = 24000) {
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmBuffer.length, 40);
  return Buffer.concat([header, pcmBuffer]);
}

async function callTTS(model, voice, text, style) {
  const res = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': API_KEY },
    body: JSON.stringify({
      model,
      store: false,
      input: [
        {
          type: 'user_input',
          content: [
            {
              type: 'text',
              text,
              annotations: [{ type: 'speech_metadata', style }],
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: { speech_config: [{ voice }] },
    }),
  });
  if (!res.ok) {
    const err = new Error(`HTTP ${res.status}`);
    err.status = res.status;
    err.body = (await res.text()).slice(0, 160);
    throw err;
  }
  const { steps } = await res.json();
  const audio = steps
    ?.filter((step) => step.type === 'model_output')
    .flatMap((step) => step.content ?? [])
    .findLast((part) => part.type === 'audio');
  if (!audio?.data) throw new Error('Sem áudio na resposta');
  const buf = Buffer.from(audio.data, 'base64');
  return buf.toString('ascii', 0, 4) === 'RIFF' ? buf : pcmToWav(buf);
}

const OUT_DIR = path.join(__dirname, 'personagens-vozes');
fs.mkdirSync(OUT_DIR, { recursive: true });

const allChars = parseCharacters(path.join(__dirname, '07-roteiro-falas-personagens-quiz-do-caos.md'));
const only = process.argv.slice(2);
const targets = only.length ? allChars.filter((c) => only.includes(c.id)) : allChars;

const MODELS = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts', 'gemini-3.1-flash-tts-preview'];
let modelIdx = 0;

for (const c of targets) {
  const voice = CASTING[c.id] || 'Puck';
  const style = `Português do Brasil. Personagem ${c.name}. ${c.personality} ${c.voiceDir}`;
  const outPath = path.join(OUT_DIR, `${c.id}.wav`);
  let done = false;
  while (modelIdx < MODELS.length && !done) {
    const model = MODELS[modelIdx];
    try {
      const wav = await callTTS(model, voice, c.line, style);
      fs.writeFileSync(outPath, wav);
      console.log(`✅ ${c.id}.wav (${voice} · ${model}) — "${c.line}"`);
      done = true;
    } catch (e) {
      if (e.status === 429 && modelIdx < MODELS.length - 1) {
        modelIdx++;
      } else {
        console.error(`❌ ${c.id} (${voice}): ${e.message} ${e.body || ''}`);
        break;
      }
    }
  }
}
