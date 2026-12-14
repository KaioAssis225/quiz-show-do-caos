import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { CHARACTERS } from '../../shared/characters.mjs';
import {
  AUDIO_BUSES,
  AUDIO_CATEGORIES,
  AUDIO_ROLES,
  CROWD_CATEGORIES,
  DEFAULT_MIX,
  TRACK_PHASES,
  canPlayOnRole,
  dbToGain,
  mapEventToCrowdCategory,
  mapPhaseToTrackState,
  normalizeAudioRole,
  parseScriptLineIds,
  sliderToGain
} from '../../client/src/utils/audioMixerMath.js';
import {
  buildAudioManifestEntries,
  collectAudioSources
} from '../../tools/optimize-assets.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');

function readText(relPath) {
  return fs.readFileSync(path.join(REPO_ROOT, relPath), 'utf8');
}

function readJson(relPath) {
  return JSON.parse(readText(relPath));
}

function findEagerGlobLines(source) {
  const findings = [];
  const globPattern = /import\.meta\.glob\s*\(/g;
  let match;
  while ((match = globPattern.exec(source)) !== null) {
    let depth = 1;
    let cursor = match.index + match[0].length;
    while (cursor < source.length && depth > 0) {
      const ch = source[cursor];
      if (ch === '(') depth += 1;
      else if (ch === ')') depth -= 1;
      cursor += 1;
    }
    const callSnippet = source.slice(match.index, cursor);
    if (/\beager\s*:\s*true\b/.test(callSnippet)) {
      findings.push(callSnippet);
    }
  }
  return findings;
}

test('W3-T01: sliderToGain aplica curva quadrática e dbToGain converte decibéis com precisão', () => {
  assert.equal(sliderToGain(0), 0);
  assert.equal(sliderToGain(-0.2), 0);
  assert.equal(sliderToGain(NaN), 0);
  assert.equal(sliderToGain(0.5), 0.25);
  assert.equal(sliderToGain(1), 1);
  assert.equal(sliderToGain(1.5), 1);

  assert.equal(dbToGain(0), 1);
  assert.equal(dbToGain(-Infinity), 0);
  assert.ok(Math.abs(dbToGain(-9) - Math.pow(10, -9 / 20)) < 1e-12);
  assert.ok(Math.abs(dbToGain(-20) - 0.1) < 1e-12);

  // Mix padrão cobre todos os 5 buses
  for (const bus of AUDIO_BUSES) {
    assert.ok(DEFAULT_MIX[bus] >= 0 && DEFAULT_MIX[bus] <= 1, `DEFAULT_MIX.${bus} válido`);
  }
});

test('W3-T03: mapPhaseToTrackState cobre todas as 11 fases, isBossRound e blind_clock', () => {
  assert.equal(TRACK_PHASES.length, 11);

  const seenStates = new Set();
  for (const phase of TRACK_PHASES) {
    const res = mapPhaseToTrackState(phase);
    assert.ok(typeof res.state === 'string' && res.state.length > 0, `state definido para ${phase}`);
    assert.ok(typeof res.tempoBpm === 'number' && res.tempoBpm > 0, `BPM > 0 para ${phase}`);
    assert.ok(res.intensity > 0 && res.intensity <= 1, `intensity válida para ${phase}`);
    assert.ok(res.lowpassHz > 0, `lowpassHz > 0 para ${phase}`);
    assert.equal(res.muted, false, `${phase} padrão não vem mutada`);
    seenStates.add(res.state);
  }
  assert.equal(seenStates.size, 11, 'Cada uma das 11 fases tem um estado musical próprio');

  // Aceleração contínua em QUESTION conforme segundos restantes caem
  const qStart = mapPhaseToTrackState('QUESTION', { secondsLeft: 20, totalSeconds: 20 });
  const qUrgent = mapPhaseToTrackState('QUESTION', { secondsLeft: 2, totalSeconds: 20 });
  assert.ok(qUrgent.tempoBpm > qStart.tempoBpm, 'QUESTION acelera BPM nos segundos finais');
  assert.ok(qUrgent.intensity >= qStart.intensity);

  // Modo Chefão altera estados de rodada para faixas agressivas
  const bossPrep = mapPhaseToTrackState('PREPARATION', { isBossRound: true });
  assert.equal(bossPrep.state, 'boss_invasion');
  assert.equal(bossPrep.tempoBpm, 150);
  assert.equal(bossPrep.muted, false);

  const bossQuestion = mapPhaseToTrackState('QUESTION', { isBossRound: true });
  assert.equal(bossQuestion.state, 'boss_question');
  assert.ok(bossQuestion.tempoBpm >= 150);

  // Regra de Ouro do Relógio Cego (blind_clock)
  const blindClock = mapPhaseToTrackState('MINIGAME_PLAY', { minigameId: 'blind_clock' });
  assert.equal(blindClock.state, 'silent_clock');
  assert.equal(blindClock.muted, true);
  assert.equal(blindClock.tempoBpm, 0);
});

test('W3-T02: mapEventToCrowdCategory cobre as 5 categorias reais da plateia', () => {
  const expectedMappings = {
    correct: 'applause',
    podium: 'cheer',
    boss_defeated: 'cheer',
    tigrinho_win: 'cheer',
    sabotage_heavy: 'oooh',
    mirror: 'oooh',
    sudden_death: 'oooh',
    all_wrong: 'boo',
    tigrinho_loss: 'laugh',
    funny_fail: 'laugh'
  };

  const coveredCategories = new Set();
  for (const [eventType, expectedCategory] of Object.entries(expectedMappings)) {
    const mapped = mapEventToCrowdCategory(eventType);
    assert.equal(mapped, expectedCategory, `${eventType} deve mapear para ${expectedCategory}`);
    assert.ok(CROWD_CATEGORIES.includes(mapped));
    coveredCategories.add(mapped);
  }

  assert.deepStrictEqual([...coveredCategories].sort(), [...CROWD_CATEGORIES].sort());
  assert.equal(mapEventToCrowdCategory('unknown_event_xyz'), null);
});

test('W3-T04: matriz role x category bloqueia bgm/crowd/voice no phone e libera no tv e remote', () => {
  assert.deepStrictEqual(AUDIO_ROLES, ['tv', 'phone', 'remote']);
  assert.deepStrictEqual(AUDIO_CATEGORIES, ['bgm', 'crowd', 'voice', 'sfx', 'micro_sfx']);

  // TV permite todas as camadas
  for (const category of AUDIO_CATEGORIES) {
    assert.equal(canPlayOnRole('tv', category), true, `tv permite ${category}`);
  }

  // Phone bloqueia BGM, plateia e narrador; libera SFX e micro-SFX táteis
  assert.equal(canPlayOnRole('phone', 'bgm'), false);
  assert.equal(canPlayOnRole('phone', 'crowd'), false);
  assert.equal(canPlayOnRole('phone', 'voice'), false);
  assert.equal(canPlayOnRole('phone', 'sfx'), true);
  assert.equal(canPlayOnRole('phone', 'micro_sfx'), true);

  // Remote (Modo Solo/Discord, conforme doc 01) libera todas as camadas localmente
  for (const category of AUDIO_CATEGORIES) {
    assert.equal(canPlayOnRole('remote', category), true, `remote permite ${category}`);
  }

  // Aliases legados e fallback seguro para role desconhecido
  assert.equal(normalizeAudioRole('host'), 'tv');
  assert.equal(normalizeAudioRole('player'), 'phone');
  assert.equal(normalizeAudioRole('invalid_role'), 'phone');
  assert.equal(canPlayOnRole('invalid_role', 'bgm'), false);
});

test('W3-T02/T05: cobertura em disco dos 9 chefões, 12 personagens, 5 plateia-real e roteiros 06/07', () => {
  const bosses = readJson('server/data/bosses.json');
  assert.equal(bosses.length, 9);
  for (const boss of bosses) {
    const wavPath = path.join(REPO_ROOT, 'identidade-auditiva-projeto', 'chefoes-vozes', `${boss.id}.wav`);
    assert.ok(fs.existsSync(wavPath), `WAV do chefão ausente: ${boss.id}.wav`);
  }

  assert.equal(CHARACTERS.length, 12);
  for (const char of CHARACTERS) {
    const wavPath = path.join(REPO_ROOT, 'identidade-auditiva-projeto', 'personagens-vozes', `${char.id}.wav`);
    assert.ok(fs.existsSync(wavPath), `WAV do personagem ausente: ${char.id}.wav`);
  }

  const expectedCrowdFiles = [
    'crowd_applause.wav',
    'crowd_boo.mp3',
    'crowd_cheer.mp3',
    'crowd_laugh.wav',
    'crowd_oooh.mp3'
  ];
  for (const fileName of expectedCrowdFiles) {
    const crowdPath = path.join(REPO_ROOT, 'identidade-auditiva-projeto', 'plateia-real', fileName);
    assert.ok(fs.existsSync(crowdPath), `Arquivo de plateia ausente: ${fileName}`);
  }

  const script06 = readText('identidade-auditiva-projeto/06-roteiro-falas-quiz-do-caos.md');
  const script07 = readText('identidade-auditiva-projeto/07-roteiro-falas-personagens-quiz-do-caos.md');

  const ids06 = parseScriptLineIds(script06);
  const uniqueIds06 = parseScriptLineIds(script06, { unique: true });
  assert.equal(ids06.length, 609, 'Roteiro 06 tem 609 takes');
  assert.equal(uniqueIds06.length, 261, 'Roteiro 06 tem 261 IDs únicos');
  assert.ok(ids06.includes('welcome-01'));
  assert.ok(ids06.includes('robozao_intro-01'));
  assert.ok(ids06.includes('mg_odd_or_even-01'));
  assert.ok(ids06.includes('mg_bomb_vaults-02'));
  assert.ok(ids06.includes('final_open-01'));
  assert.ok(ids06.includes('teams_win-02'));
  assert.ok(ids06.includes('recap_open-01'));
  assert.ok(ids06.includes('go-01'));
  assert.ok(ids06.includes('one_correct-01'));

  const ids07 = parseScriptLineIds(script07);
  const uniqueIds07 = parseScriptLineIds(script07, { unique: true });
  assert.equal(ids07.length, 576, 'Roteiro 07 tem 576 takes fixos (12 x 48)');
  assert.equal(uniqueIds07.length, 48, 'Roteiro 07 tem 48 cue IDs por personagem');
  assert.ok(ids07.includes('lobby_join-01'));
  assert.ok(ids07.includes('solo_correct-02'));
  assert.ok(ids07.includes('match_loss-03'));
});

test('W3-T01/T05: soundEngine.js e voiceHost.js têm 0 eager: true e preservam toda a API pública', () => {
  const soundEngineSrc = readText('client/src/utils/soundEngine.js');
  const voiceHostSrc = readText('client/src/utils/voiceHost.js');

  assert.deepStrictEqual(findEagerGlobLines(soundEngineSrc), [], '0 eager: true em soundEngine.js');
  assert.deepStrictEqual(findEagerGlobLines(voiceHostSrc), [], '0 eager: true em voiceHost.js');

  assert.ok(soundEngineSrc.includes('plateia-real/'), 'soundEngine.js importa plateia-real via lazy glob');
  assert.ok(voiceHostSrc.includes('chefoes-vozes/*.wav'), 'voiceHost.js importa chefoes-vozes via lazy glob');
  assert.ok(voiceHostSrc.includes('personagens-vozes/*.wav'), 'voiceHost.js importa personagens-vozes via lazy glob');
  assert.ok(voiceHostSrc.includes('dublagem/**/*.wav'), 'voiceHost.js inclui glob opcional de dublagem');

  // Verifica métodos obrigatórios preservados e novos em soundEngine.js
  for (const symbol of [
    'init(',
    'toggleMute(',
    'get muted(',
    'tone(',
    'playClick(',
    'playCardPlay(',
    'playSabotage(',
    'playCorrect(',
    'playWrong(',
    'playBossSiren(',
    'playMerchant(',
    'playVictory(',
    'getMix(',
    'setChannelVolume(',
    'togglePhoneSound(',
    'isPhoneSoundEnabled(',
    'setRole(',
    'getRole(',
    'duckBGM(',
    'unduckBGM(',
    'playCardStinger(',
    'playBossEvent(',
    'playUrgentTick(',
    'playTigrinhoSpin(',
    'playMatchPoint(',
    'playShield(',
    'playMicroSfx(',
    'playCrowd(',
    'setPhaseMusic(',
    'muteBGMForBlindClock(',
    'connectVoiceElement('
  ]) {
    assert.ok(soundEngineSrc.includes(symbol), `soundEngine.js deve expor ${symbol}`);
  }

  // Verifica integração e API de voiceHost.js
  for (const symbol of [
    'toggle(',
    'stop(',
    'playBoss(',
    'playCharacter(',
    'playCue(',
    'speak(',
    'prefetchBoss(',
    'prefetchCharacter(',
    'getSubtitlesEnabled(',
    'setSubtitlesEnabled(',
    'onSubtitle(',
    'soundEngine.connectVoiceElement',
    'soundEngine.duckBGM',
    'soundEngine.unduckBGM',
    'qdc.subtitles'
  ]) {
    assert.ok(voiceHostSrc.includes(symbol), `voiceHost.js deve expor/integrar ${symbol}`);
  }
});

test('tools/check-dist-size.mjs e tools/optimize-assets.mjs tratam áudio lazy e ausência de ffmpeg com segurança', () => {
  const checkDistSrc = readText('tools/check-dist-size.mjs');
  for (const ext of ['.wav', '.mp3', '.ogg', '.opus']) {
    assert.ok(checkDistSrc.includes(`'${ext}'`), `check-dist-size.mjs deve excluir ${ext} do limite < 12 MB`);
  }

  const audioSources = collectAudioSources(REPO_ROOT);
  assert.equal(audioSources.length, 26, '26 fontes reais de áudio (9 chefões + 12 personagens + 5 plateia)');

  const entries = buildAudioManifestEntries({
    rootDir: REPO_ROOT,
    ffmpegAvailable: false,
    dryRun: true
  });
  assert.equal(entries.length, 26);
  for (const entry of entries) {
    assert.equal(entry.kind, 'audio');
    assert.equal(entry.qa_status, 'passed');
    assert.ok(entry.bytes > 0);
  }

  const dryRunProc = spawnSync(
    process.execPath,
    ['tools/optimize-assets.mjs', '--audio-only', '--dry-run'],
    { cwd: REPO_ROOT, encoding: 'utf8' }
  );
  assert.equal(dryRunProc.status, 0, `optimize-assets.mjs --audio-only --dry-run deve sair com 0: ${dryRunProc.stderr}`);
});
