import assert from 'node:assert/strict';
import express from 'express';
import { test } from 'node:test';
import { BOSS_MONSTERS } from '../game/GameRoom.js';
import { QuestionBank, getI18nBundle, getLanguagesList } from '../game/QuestionBank.js';
import { RoomManager } from '../game/RoomManager.js';
import { registerI18nRoutes } from '../server.js';

function setupRoom(t, { language = 'pt', players = 3 } = {}) {
  const manager = new RoomManager(null);
  const room = manager.createRoom('host');
  t.after(() => manager.destroyRoom(room.code));
  room.updateSettings({
    preset: 'standard',
    bossInterval: 0,
    merchantInterval: 0,
    language
  });
  const createdPlayers = [];
  for (let i = 1; i <= players; i += 1) {
    createdPlayers.push(
      room.addPlayer({ socketId: `s${i}`, name: `P${i}`, avatar: i === 1 ? 'supla' : i === 2 ? 'xuxu' : 'betao' }).player
    );
  }
  room.startVetoPhase();
  room.finishVetoPhase();
  return { manager, room, players: createdPlayers };
}

function giveAndPlay(room, player, cardId, target = null, meta = {}) {
  const def = room.deck.getCardDef(cardId);
  assert.ok(def, `Carta ${cardId} deve existir`);
  const inst = room.deck.createInstance(def);
  player.hand.push(inst);
  return room.playCard(player.id, inst.instanceId, target?.id ?? null, meta);
}

test('settings.language valida 11 idiomas, expõe langMeta (dir=rtl para ar) e traduz pergunta/cartas mantendo room-recovery', (t) => {
  const bank = new QuestionBank();
  assert.strictEqual(bank.getSupportedLanguages().length, 11);

  // Preserva contrato de room-recovery: getQuestionInLanguage retorna null se tradução não existir
  const untranslated = {
    theme: 'Teste',
    question: 'Qual é a cor do céu?',
    options: ['Azul', 'Verde', 'Roxo', 'Cinza'],
    correctIndex: 0
  };
  assert.strictEqual(bank.getQuestionInLanguage(untranslated, 'en'), null);
  const resolvedFallback = bank.resolveQuestionForLanguage(untranslated, 'en');
  assert.strictEqual(resolvedFallback.question, untranslated.question);
  assert.strictEqual(resolvedFallback.langMeta.code, 'pt');

  const manager = new RoomManager(null);
  const room = manager.createRoom('host');
  t.after(() => manager.destroyRoom(room.code));
  const p1 = room.addPlayer({ socketId: 's1', name: 'P1', avatar: 'supla' }).player;
  room.addPlayer({ socketId: 's2', name: 'P2', avatar: 'xuxu' });

  // Em LOBBY, valida fallback e troca de idioma
  assert.strictEqual(room.getPublicState().language, 'pt');
  assert.strictEqual(room.getPublicState().langMeta.dir, 'ltr');

  // Código inválido cai em fallback 'pt'
  room.updateSettings({ language: 'xx_invalid' });
  assert.strictEqual(room.getPublicState().language, 'pt');

  // Troca para 'en', 'ja', 'ar'
  room.updateSettings({ language: 'en' });
  assert.strictEqual(room.getPublicState().language, 'en');
  assert.strictEqual(room.getPublicState().langMeta.speechLang, 'en-US');
  assert.strictEqual(room.getPublicState().langMeta.dir, 'ltr');

  room.updateSettings({ language: 'ja' });
  assert.strictEqual(room.getPublicState().language, 'ja');
  assert.strictEqual(room.getPublicState().langMeta.speechLang, 'ja-JP');
  assert.strictEqual(room.getPublicState().langMeta.dir, 'ltr');

  room.updateSettings({ language: 'ar', bossInterval: 0, merchantInterval: 0 });
  const arPublic = room.getPublicState();
  assert.strictEqual(arPublic.language, 'ar');
  assert.strictEqual(arPublic.langMeta.dir, 'rtl');
  assert.strictEqual(arPublic.langMeta.speechLang, 'ar-SA');

  room.startVetoPhase();
  room.finishVetoPhase();

  // Mão do jogador traduzida em árabe sem perder id nem mutar player.hand
  const iceInst = room.deck.createInstance(room.deck.getCardDef('arctic_ice'));
  p1.hand.push(iceInst);
  const arBundle = getI18nBundle('ar');
  const p1Private = room.getPrivateState(p1.id);
  const localizedCard = p1Private.hand.find(c => c.instanceId === iceInst.instanceId);
  assert.strictEqual(localizedCard.id, 'arctic_ice');
  assert.strictEqual(localizedCard.name, arBundle.cards.arctic_ice.name);
  assert.strictEqual(localizedCard.description, arBundle.cards.arctic_ice.description);
  assert.strictEqual(iceInst.name, room.deck.getCardDef('arctic_ice').name, 'Não muta carta em memória');

  // Pergunta enviada no publicState traduzida para o idioma da sala ('ar')
  room.startQuestionReadingPhase();
  room.startQuestionPhase();
  const expectedArQ = room.questionBank.getQuestionInLanguage(room.currentQuestion, 'ar');
  assert.ok(expectedArQ, 'Pergunta estática possui tradução árabe');
  const qState = room.getPublicState();
  assert.strictEqual(qState.question.question, expectedArQ.question);
  assert.deepStrictEqual(qState.question.options, expectedArQ.options);
  assert.strictEqual(qState.question.langMeta.code, 'ar');
  assert.strictEqual(qState.question.langMeta.dir, 'rtl');

  // Mercador localizado mantendo ID canônico
  room.startMerchantPhase();
  const merchState = room.getPublicState();
  assert.ok(Array.isArray(merchState.merchantStock) && merchState.merchantStock.length > 0);
  const firstOffer = merchState.merchantStock[0];
  assert.strictEqual(firstOffer.card.name, arBundle.cards[firstOffer.card.id].name);
});

test('mirror_room entra automaticamente em modo degradado em salas ar e ja (não-latinos)', (t) => {
  for (const lang of ['ar', 'ja']) {
    const { room, players: [p1, p2] } = setupRoom(t, { language: lang, players: 2 });
    assert.strictEqual(giveAndPlay(room, p1, 'mirror_room').ok, true);
    room.startQuestionReadingPhase();
    room.startQuestionPhase();

    const p2Priv = room.getPrivateState(p2.id);
    assert.strictEqual(p2Priv.mirrorRoom.active, true, `mirrorRoom ativo em sala ${lang}`);
    assert.strictEqual(p2Priv.mirrorRoom.degraded, true, `mirrorRoom degradado em sala ${lang}`);
    assert.deepStrictEqual(p2Priv.mirrorRoom.order, [1, 0, 3, 2]);
  }

  // Em sala latina ('en'), mirror_room mantém espelho textual sem degradar order para [1,0,3,2]
  const { room: enRoom, players: [e1, e2] } = setupRoom(t, { language: 'en', players: 2 });
  assert.strictEqual(giveAndPlay(enRoom, e1, 'mirror_room').ok, true);
  enRoom.startQuestionReadingPhase();
  enRoom.startQuestionPhase();
  const e2Priv = enRoom.getPrivateState(e2.id);
  assert.strictEqual(e2Priv.mirrorRoom.active, true);
  assert.strictEqual(e2Priv.mirrorRoom.degraded, false);
  assert.strictEqual(e2Priv.mirrorRoom.order, null);
});

test('Torre de Babel sinaliza quando só pode embaralhar as alternativas', (t) => {
  const { room, players: [attacker, target] } = setupRoom(t, { players: 2 });
  room.currentQuestion = { question: 'Qual é o mês?', options: ['Maio', 'Verão', 'Domingo', 'Primavera'], correctIndex: 0 };

  assert.ok(giveAndPlay(room, attacker, 'babel_curse', target).ok);
  room.startQuestionReadingPhase();
  const reading = room.getPrivateState(target.id);
  assert.strictEqual(reading.effects.babelFallback, true);
  assert.strictEqual(reading.questionOverride, null);

  room.startQuestionPhase();
  assert.strictEqual(room.getPrivateState(target.id).effects.shakyOrder.length, 4);
  assert.ok(giveAndPlay(room, target, 'clean_wipe').ok);
  assert.strictEqual(room.getPrivateState(target.id).effects.babelFallback, false);
});

test('purple_owl e babel_curse em sala "en" nunca sorteiam "en", aceitam "pt", e imunidade/clean_wipe devolvem em "en"', (t) => {
  const bank = new QuestionBank();
  const sampleQ = bank.drawQuestion();
  assert.strictEqual(typeof sampleQ.baseIndex, 'number');

  // Pool estrangeiro em sala 'en' exclui 'en' e inclui 'pt'
  const foreignFromEn = bank.getAvailableForeignLanguages('en');
  assert.ok(!foreignFromEn.includes('en'), 'Pool de idioma estrangeiro em sala "en" nunca contém "en"');
  assert.ok(foreignFromEn.includes('pt'), 'Português passa a ser idioma estrangeiro válido em sala "en"');

  const drawnLangs = new Set();
  for (let i = 0; i < 80; i += 1) {
    const picked = bank.pickRandomForeignLanguage(sampleQ, 'en');
    assert.notStrictEqual(picked, 'en');
    assert.ok(picked);
    drawnLangs.add(picked);
  }
  assert.ok(drawnLangs.size >= 2);

  // Babel Curse + Host Whisper em sala 'en'
  const { room, players: [p1, p2, p3] } = setupRoom(t, { language: 'en', players: 3 });
  assert.strictEqual(giveAndPlay(room, p1, 'babel_curse', p2).ok, true);
  assert.strictEqual(giveAndPlay(room, p2, 'host_whisper').ok, true);
  room.startQuestionReadingPhase();
  room.startQuestionPhase();

  const p2Fx = room.getPlayerEffects(p2.id);
  assert.ok(p2Fx.babelLang && p2Fx.babelLang !== 'AUTO');
  assert.notStrictEqual(p2Fx.babelLang, 'en', 'babel_curse em sala "en" não pode sortear "en"');

  const p2Priv = room.getPrivateState(p2.id);
  assert.strictEqual(p2Priv.questionOverride.reason, 'babel');
  assert.strictEqual(p2Priv.questionOverride.langMeta.code, p2Fx.babelLang);
  assert.ok(p2Priv.hostWhisper, 'host_whisper deve gerar pista no idioma exibido');

  const displayedForP2 = room.getDisplayedQuestionForPlayer(p2.id);
  const expectedWhisper = room.computeHostWhisperHint(
    displayedForP2.options,
    room.currentQuestion.correctIndex,
    'en'
  );
  assert.strictEqual(p2Priv.hostWhisper, expectedWhisper);

  // Purple Owl em sala 'en': sem defesa vê bossLanguage != 'en'; imunidade e clean_wipe veem 'en'
  room.startPreparationPhase();
  room.isBossRound = true;
  room.currentBoss = BOSS_MONSTERS.find(b => b.id === 'purple_owl');
  assert.ok(room.currentBoss, 'purple_owl deve existir em bosses.json');

  assert.strictEqual(giveAndPlay(room, p1, 'diplomatic_immunity').ok, true);
  room.startQuestionReadingPhase();

  const bossLang = room.roundEffects.bossLanguage;
  assert.ok(bossLang && bossLang !== 'en', 'A Coruja Roxa em sala "en" nunca sorteia "en"');

  const readingPublic = room.getPublicState();
  assert.strictEqual(readingPublic.question.isBossTranslated, true);
  assert.strictEqual(readingPublic.question.langMeta.code, bossLang);

  const enResolved = room.questionBank.resolveQuestionForLanguage(room.currentQuestion, 'en');
  const p1Reading = room.getPrivateState(p1.id);
  assert.strictEqual(p1Reading.questionOverride.reason, 'immunity');
  assert.strictEqual(p1Reading.questionOverride.langMeta.code, 'en');
  assert.strictEqual(p1Reading.questionOverride.question, enResolved.question);

  // P3 sem defesa recebe questionOverride=null (vê pergunta pública traduzida para bossLang)
  assert.strictEqual(room.getPrivateState(p3.id).questionOverride, null);

  room.startQuestionPhase();
  // P2 usa clean_wipe ao vivo para limpar idioma da Coruja e restaurar idioma da sala ('en')
  assert.strictEqual(giveAndPlay(room, p2, 'clean_wipe').ok, true);
  const p2Cleaned = room.getPrivateState(p2.id);
  assert.strictEqual(p2Cleaned.questionOverride.reason, 'clean_wipe');
  assert.strictEqual(p2Cleaned.questionOverride.langMeta.code, 'en');
  assert.strictEqual(p2Cleaned.questionOverride.question, enResolved.question);

  // Finaliza pergunta -> REVEAL mostra pergunta original e resposta correta no idioma da sala ('en')
  const correctIdx = room.currentQuestion.correctIndex;
  room.submitAnswer(p1.id, correctIdx);
  room.submitAnswer(p2.id, correctIdx);
  room.submitAnswer(p3.id, correctIdx);
  assert.strictEqual(room.phase, 'REVEAL');

  const revealPublic = room.getPublicState();
  assert.strictEqual(revealPublic.question.originalLangMeta.code, 'en');
  assert.strictEqual(revealPublic.question.originalQuestion, enResolved.question);
  assert.strictEqual(revealPublic.lastReveal.correctText, enResolved.options[correctIdx]);
});

test('rotas HTTP /api/i18n/languages e /api/i18n/:lang servem os 11 idiomas com fallback em pt', async (t) => {
  const testApp = express();
  registerI18nRoutes(testApp);

  const srv = await new Promise((resolve) => {
    const listener = testApp.listen(0, '127.0.0.1', () => resolve(listener));
  });
  t.after(() => new Promise(resolve => srv.close(resolve)));

  const { port } = srv.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  const langsRes = await fetch(`${baseUrl}/api/i18n/languages`);
  assert.strictEqual(langsRes.status, 200);
  const langsJson = await langsRes.json();
  assert.strictEqual(langsJson.length, getLanguagesList().length);
  assert.strictEqual(langsJson.length, 11);
  assert.ok(langsJson.some(l => l.code === 'ar' && l.dir === 'rtl'));

  const arRes = await fetch(`${baseUrl}/api/i18n/ar`);
  assert.strictEqual(arRes.status, 200);
  const arBundle = await arRes.json();
  assert.strictEqual(arBundle.langMeta.code, 'ar');
  assert.strictEqual(arBundle.langMeta.dir, 'rtl');
  assert.strictEqual(Object.keys(arBundle.themes).length, 20);
  assert.strictEqual(Object.keys(arBundle.cards).length, 63);
  assert.ok(arBundle.ui?.common?.brandName);

  const fallbackRes = await fetch(`${baseUrl}/api/i18n/not_a_real_lang`);
  assert.strictEqual(fallbackRes.status, 200);
  const fallbackBundle = await fallbackRes.json();
  assert.strictEqual(fallbackBundle.langMeta.code, 'pt');
});
