/**
 * Gerador de amostras de voz via Gemini TTS (gemini-3.8-flash-tts)
 * Uso:
 *   $env:GEMINI_API_KEY="sua-chave-aqui"
 *   node identidade-auditiva-projeto/gerar-vozes-gemini.mjs
 *
 * Gera arquivos WAV em identidade-auditiva-projeto/vozes-teste/ para ouvir no preview-audios.html
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const API_KEY = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

if (!API_KEY) {
  console.error('❌ Defina GEMINI_API_KEY antes de rodar. Ex: $env:GEMINI_API_KEY="AIza..."');
  process.exit(1);
}

const OUT_DIR = path.join(__dirname, 'vozes-teste');
fs.mkdirSync(OUT_DIR, { recursive: true });

const SAMPLES = [
  {
    id: 'narrador-ptbr',
    voice: 'Puck',
    prompt:
      'Fale em português do Brasil como apresentador eufórico de um programa de auditório digital. Sorriso audível e pausa seca antes da piada. Baixe a energia e leia a pergunta com dicção limpa. Texto: Estamos ao vivo! A abertura de hoje foi ensaiada três vezes. No meu pensamento. Qual é a capital da Austrália?',
  },
  {
    id: 'narrador-chefao',
    voice: 'Algenib',
    prompt:
      'Fale em português do Brasil como apresentador de programa ao vivo. Comece em falso suspense, faça uma pausa curta e sorria ao anunciar a convidada, como se a invasão estivesse programada. Texto: Interrompemos a programação! A Coruja Roxa invadiu o estúdio. A aula de idiomas era surpresa. Inclusive pra produção!',
  },
  {
    id: 'narradora-feminina',
    voice: 'Aoede',
    prompt:
      'Fale em português do Brasil como apresentadora de um programa de auditório digital. Sorriso na voz, suspense de brincadeira e pausa seca antes da última frase. Texto: Temos alguém na meta! Segura o troféu, produção. Ele ainda não aprendeu a esperar.',
  },
  {
    id: 'coruja-japones',
    voice: 'Puck',
    prompt:
      'Speak in Japanese with dramatic, playful Japanese TV game show host energy: 世界で最もタイムゾーンが多い国はどこですか？',
  },
];

function pcmToWav(pcmBuffer, sampleRate = 24000, channels = 1, bitsPerSample = 16) {
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmBuffer.length, 40);
  return Buffer.concat([header, pcmBuffer]);
}

async function generateOne({ id, voice, prompt }) {
  console.log(`🎙️ Gerando ${id} (voz: ${voice})...`);
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-tts:generateContent?key=${API_KEY}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } },
        },
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${await res.text()}`);
  }

  const json = await res.json();
  const part = json.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  if (!part) throw new Error('Resposta sem áudio inlineData');

  const pcm = Buffer.from(part.inlineData.data, 'base64');
  const wav = pcmToWav(pcm, 24000, 1, 16);
  const outPath = path.join(OUT_DIR, `${id}.wav`);
  fs.writeFileSync(outPath, wav);
  console.log(`✅ Salvo: ${outPath}`);
}

for (const sample of SAMPLES) {
  try {
    await generateOne(sample);
  } catch (err) {
    console.error(`❌ Erro em ${sample.id}:`, err.message);
  }
}
