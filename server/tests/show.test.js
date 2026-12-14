process.env.TELEMETRY = 'off';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aggregate } from '../../tools/relatorio-ritmo.mjs';
import { RoomManager } from '../game/RoomManager.js';
import { handleSocial, recordAttack, winningTeam } from '../game/Show.js';

function setup(t, n, settings = {}) {
  const manager = new RoomManager(null);
  const r = manager.createRoom('host');
  t.after(() => manager.destroyRoom(r.code));
  const people = Array.from({length:n}, (_,i) => r.addPlayer({socketId:'s'+i, name:'P'+i}).player);
  r.updateSettings({ targetScore:500, merchantInterval:0, bossInterval:0, ...settings });
  return [r,people];
}

function play(r, people) {
  r.finishPreparationPhase();
  r.startQuestionPhase();
  for (const p of people) r.submitAnswer(p.id, r.currentQuestion.correctIndex);
  assert.equal(r.phase,'REVEAL');
  r.revealContinuation();
}

for (const n of [4,6,8]) test('Equipes de ' + n/2 + ' somam pontos, protegem aliados e reiniciam', t => {
  const [r,people] = setup(t,n,{ teams:true, grandFinal:true });
  assert.equal(r.startVetoPhase({skipVeto:true}).ok,true);
  const [a,b,c] = people;
  assert.equal(r.settings.grandFinal,false);
  assert.equal(r.series.enabled,false);
  assert.deepEqual(r.getPublicState().teams.map(x=>x.members.length),[n/2,n/2]);
  assert.ok(r.playCard(a.id,a.hand[0].instanceId,c.id).error);
  assert.equal(handleSocial(r,a.id,'shield',b.id),false);
  assert.equal(handleSocial(r,a.id,'shield',c.id),true);
  assert.equal(handleSocial(r,a.id,'shield',c.id),false);
  assert.equal(r.getPlayerEffects(c.id).shields,1);
  a.score = c.score = 230;
  play(r,people);
  assert.equal(r.winner.team,'A');
  assert.equal(r.winner.members.length,n/2);
  assert.equal(r.startRematch().ok,true);
  assert.equal(r.show.shields.size,0);
  assert.equal(r.show.moments.length,0);
});

test('Equipes recusam sala ímpar e reações respeitam preferências e intervalo', t => {
  const [r,[a,b]] = setup(t,5,{teams:true});
  assert.ok(r.startVetoPhase().error);
  for (const [intensity, cap] of [['low',1],['high',4],['normal',2]]) {
    r.updateSettings({intensity});
    assert.equal(r.settings.focusFireCap,cap);
  }
  r.updateSettings({teams:false,reactions:false});
  r.startVetoPhase({skipVeto:true});
  const react = v => handleSocial(r,a.id,'react',v);
  assert.equal(react(0),false);
  r.settings.reactions = true;
  assert.equal(react(8),false);
  assert.equal(react(7),true);
  assert.equal(react(0),false);
  a.matchTargets[b.id] = 3;
  recordAttack(r,a,b);
  recordAttack(r,a,b);
  assert.deepEqual(r.show.moments.map(m=>m.kind),['rivals']);
});

for (const result of ['vice','erros','fora']) test('Tudo ou Nada com ' + result, t => {
  const [r,people] = setup(t,3,{grandFinal:true});
  const [a,b,c] = people;
  r.startVetoPhase({skipVeto:true});
  a.score=490;
  b.score=result === 'fora' ? 0 : 430;
  play(r,people);
  if (result !== 'fora') {
    assert.equal(r.phase,'QUESTION_READING');
    assert.deepEqual(r.show.final,[a.id,b.id]);
    assert.equal(handleSocial(r,a.id,'cheer',a.id),false);
    assert.equal(handleSocial(r,c.id,'cheer',b.id),true);
    assert.equal(handleSocial(r,c.id,'cheer',a.id),false);
    r.startQuestionPhase();
    const correct = r.currentQuestion.correctIndex;
    assert.ok(r.submitAnswer(c.id,correct).error);
    r.submitAnswer(a.id,(correct+1)%4);
    r.submitAnswer(b.id,result === 'vice' ? correct : (correct+1)%4);
    assert.equal(r.phase,'REVEAL');
    r.revealContinuation();
  }
  assert.equal(r.phase,'GAME_OVER');
  assert.equal(r.winner.id,result === 'vice' ? b.id : a.id);
});


test('Ritmo usa tempos individuais e Pronto só conta uma vez', t => {
  const [r,players] = setup(t,4);
  r.startVetoPhase({skipVeto:true});
  const real = Date.now;
  let now = real();
  t.mock.method(Date,'now',()=>now);
  r.prepStartAt=now;
  for (const p of players) {
    now+=1000;
    r.markReady(p.id);
    r.markReady(p.id);
  }
  assert.equal(r.show.stats.readyCount,4);
  assert.equal(r.show.stats.readyMs,10000);
  assert.equal(r.phase,'QUESTION_READING');
  now+=6000;
  r.startQuestionPhase();
  for (const [i,p] of players.entries()) {
    now+=[2000,2000,2000,4000][i];
    r.submitAnswer(p.id,r.currentQuestion.correctIndex);
  }
  assert.equal(r.phase,'REVEAL');
  assert.equal(r.show.stats.waits,4);
  assert.equal(r.show.stats.waitMs,18000);
  assert.equal(r.roundPhaseDurationsMs.preparation,4000);
  assert.equal(r.roundPhaseDurationsMs.reading,6000);
  assert.equal(r.roundPhaseDurationsMs.question,10000);
  now+=8000;
  r.revealContinuation();
  assert.equal(r.show.stats.revealMs,8000);
});

test('Retorno conta D1 a D7 com janela fechada e separa ambiente, sem expor dispositivos', () => {
  const start = (room_id,day,host_device_hash,environment='production') => ({
    environment,room_id,host_device_hash,match_index:1,ts:'2026-01-'+String(day).padStart(2,'0')+'T18:00:00Z',event:'match_started'
  });
  const events = [
    start('r1',1,'secret'),start('r2',8,'secret'),start('r3',1,'same'),start('r4',1,'same'),
    start('r5',8,'tooNew'),start('r6',1,'localOnly','local'),start('r7',2,null),
    {...start('r1',1,'secret'),event:'match_over',duration_s:30,experience:{waitMs:18000,waits:4}}
  ];
  const stats=aggregate(events,'production',Date.parse('2026-01-09T12:00:00Z'));
  assert.equal(stats.iniciadas,6);
  assert.equal(stats.concluidas,1);
  assert.equal(stats.mediasSegundos.esperaAposResponder,4.5);
  assert.equal(stats.anfitrioesElegiveis,2);
  assert.equal(stats.proporcaoRetorno,0.5);
  assert.equal(JSON.stringify(stats).includes('secret'),false);
  assert.equal(aggregate([]).proporcaoRetorno,null);
});

test('Dois acertos na final decidem pelo tempo e a revanche remove votos e finalistas', t => {
  const [r,players] = setup(t,3,{grandFinal:true});
  const [a,b,c] = players;
  r.startVetoPhase({skipVeto:true});
  a.score=490;
  b.score=420;
  play(r,players);
  assert.equal(r.getEffectiveQuestionTime(),12);
  assert.equal(r.lastReveal,null);
  r.startQuestionPhase();
  handleSocial(r,c.id,'cheer',a.id);
  r.questionStartTime -= 1500;
  r.submitAnswer(b.id,r.currentQuestion.correctIndex);
  r.questionStartTime -= 1000;
  r.submitAnswer(a.id,r.currentQuestion.correctIndex);
  r.revealContinuation();
  assert.equal(r.winner.id,b.id);
  assert.ok(b.score > a.score);
  assert.equal(r.startRematch().ok,true);
  assert.equal(r.show.final,null);
  assert.equal(r.show.cheers.size,0);
});

test('Empate na soma das equipes deixa a partida aberta', t => {
  const [r,players] = setup(t,4,{teams:true});
  r.startVetoPhase({skipVeto:true});
  for (const p of players) p.score=270;
  assert.equal(winningTeam(r),null);
  players[1].score++;
  assert.equal(winningTeam(r).id,'B');
});
