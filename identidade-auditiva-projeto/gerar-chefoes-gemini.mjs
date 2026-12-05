/**
 * Gerador das 9 vozes únicas e ácidas dos Chefões — Gemini 3.8 Flash TTS
 * Uso:
 *   $env:GEMINI_API_KEY="sua-chave"
 *   node identidade-auditiva-projeto/gerar-chefoes-gemini.mjs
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

const OUT_DIR = path.join(__dirname, 'chefoes-vozes');
fs.mkdirSync(OUT_DIR, { recursive: true });

const BOSSES = [
  {
    id: 'inflation_dragon',
    voice: 'Fenrir',
    prompt:
      'Fale em português do Brasil com voz grave, arrogante e debochada de dragão banqueiro ganancioso rindo da cara dos jogadores: Seu salário subiu dois por cento? Que fofo! Agora o cafezinho tá cinquenta reais e seus pontos acabaram de desvalorizar!',
  },
  {
    id: 'deadline_octopus',
    voice: 'Kore',
    prompt:
      'Fale em português do Brasil com voz rápida, neurótica, agitada e ácida de chefe desesperada por prazos: Tique-taque, meu bem! Isso era pra ontem! Se piscar, perdeu o prazo e eu corto seu tempo pela metade!',
  },
  {
    id: 'wifi_hydra',
    voice: 'Puck',
    prompt:
      'Fale em português do Brasil com voz sarcástica, zombeteira e irritante de troll da internet: Ih, caiu o sinal bem na sua vez? Que peninha! Vai lá reiniciar o roteador enquanto eu travo a sua tela inteira!',
  },
  {
    id: 'yeti_freeze',
    voice: 'Algenib',
    prompt:
      'Fale em português do Brasil com voz muito grave, cavernosa, lenta e debochada de monstro gigante de gelo: Frio na barriga? Calma, campeão... vai congelar muito mais quando seus botões virarem pedra de gelo!',
  },
  {
    id: 'tax_lion',
    voice: 'Charon',
    prompt:
      'Fale em português do Brasil com voz solene, fria, burocrática e implacável de fiscal da Receita Federal: Boa noite, contribuinte! Cadê a nota fiscal desses pontinhos aí? Caiu na malha fina... trinta por cento é meu!',
  },
  {
    id: 'chaos_joker',
    voice: 'Puck',
    prompt:
      'Fale em português do Brasil com voz maníaca, esganiçada, teatral e maluca de palhaço do caos rindo: Hihihi! Gostou da sua mãozinha linda? Pois é, embaralhei tudo! Boa sorte tentando descobrir o que sobrou!',
  },
  {
    id: 'sudden_judge',
    voice: 'Orus',
    prompt:
      'Fale em português do Brasil com voz severa, autoritária e seca de juiz de tribunal batendo o martelo: Ordem no auditório! Sem choro, sem recurso e sem segunda chance! Errou? Condenado à derrota imediata!',
  },
  {
    id: 'casino_tycoon',
    voice: 'Umbriel',
    prompt:
      'Fale em português do Brasil com voz malandra, sedutora e debochada de dono de cassino milionário: Bem-vindos à minha mesa, queridos! A casa sempre ganha... mas aposta tudo aí, vai que hoje você dá sorte!',
  },
  {
    id: 'purple_owl',
    voice: 'Aoede',
    prompt:
      'Fale em português do Brasil com voz docemente fofa, mas extremamente passivo-agressiva e ameaçadora, estilo mascote psicopata de aplicativo de idiomas: Oi, sumido! Vi que você pulou sua lição de hoje... que triste, né? Agora responde em outro idioma... ou sua ofensiva já era!',
  },
];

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

async function generateBoss(b) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-tts:generateContent?key=${API_KEY}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: b.prompt }] }],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: b.voice } } },
      },
    }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 180)}`);
  const json = await res.json();
  const data = json.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData?.data;
  if (!data) throw new Error('Sem áudio na resposta');
  fs.writeFileSync(path.join(OUT_DIR, `${b.id}.wav`), pcmToWav(Buffer.from(data, 'base64')));
  console.log(`✅ ${b.id}.wav (${b.voice})`);
}

// Filtro opcional: node gerar-chefoes-gemini.mjs purple_owl
const only = process.argv.slice(2);
const TARGETS = only.length ? BOSSES.filter((b) => only.includes(b.id)) : BOSSES;

// Gera em lotes de 3 para terminar rapidinho
for (let i = 0; i < TARGETS.length; i += 3) {
  const batch = TARGETS.slice(i, i + 3);
  await Promise.all(
    batch.map((b) =>
      generateBoss(b).catch((err) => console.error(`❌ ${b.id}:`, err.message))
    )
  );
}
