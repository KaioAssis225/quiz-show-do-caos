// Match-scoped social state. Only public gameplay facts are sent to clients.
export function newShow() {
  return {
    moments: [], recoveries: new Map(), bestRound: null, lastKind: new Map(), reactions: new Map(), cheers: new Map(),
    shields: new Set(), final: null, serial: 0,
    stats: { revealMs: 0, reveals: 0, reactions: 0, waitMs: 0, waits: 0, cards: 0, readyMs: 0, readyCount: 0 }
  };
}

export function moment(room, kind, actor, other, value = 0) {
  const show = room.show;
  if (room.round - (show.lastKind.get(kind) ?? -10) < 2) return;
  show.lastKind.set(kind, room.round);
  show.moments.push({
    seq: ++show.serial, kind, round: room.round, actor: actor?.id, other: other?.id, value
  });
  if (show.moments.length > 40) show.moments.shift();
}

export function recordAttack(room, from, to) {
  const hits = from.matchTargets[to.id];
  const returns = to.matchTargets?.[from.id] || 0;
  if (hits === 3) moment(room, 'rivals', from, to, hits);
  else if (returns >= 2 && hits === 1) moment(room, 'revenge', from, to, returns);
  else if (hits === 1 && returns === 1) moment(room, 'duel', from, to);
}

export function recordRound(room, before, correct) {
  const players = [...room.players.values()].filter(p => p.connected || p.isBot);
  if (!players.length) return;
  const sorted = [...players].sort((a,b) => b.score - a.score);
  const [leader, second] = sorted;
  const prior = [...players].sort((a,b) => before.get(b.id) - before.get(a.id));
  for (const p of players) {
    const gain = p.score - before.get(p.id);
    if (gain > (room.show.bestRound?.value || 0)) {
      room.show.bestRound = { kind:'gain', actor:p.id, round:room.round, value:gain };
    }
  }
  if (second && leader.score > second.score) {
    const deficit = before.get(prior[0].id) - before.get(leader.id);
    if (deficit > (room.show.recoveries.get(leader.id) || 0)) room.show.recoveries.set(leader.id, deficit);
  }
  const slow = correct.filter(p => {
    const budget = room.getEffectiveQuestionTime(room.getPlayerEffects(p.id)) * 1000;
    return room.answers.get(p.id).elapsedMs >= budget - 1000;
  });
  if (second && leader.score > second.score && prior[0] !== leader && before.get(prior[0].id) > before.get(leader.id)) {
    moment(room, prior.at(-1) === leader ? 'comeback' : 'lead', leader, prior[0], leader.score - second.score);
  } else if (slow.length) {
    moment(room, 'last', slow[0]);
  } else if (!correct.length && room.answers.size === players.length) {
    moment(room, 'miss');
  } else {
    const hot = correct.find(p => p.correctStreak === 5);
    const cold = players.find(p => p.missStreak === 3);
    if (hot) moment(room, 'hot', hot);
    else if (cold) moment(room, 'cold', cold);
    else if (room.lastReveal?.bossDefeated && correct.length) moment(room, 'boss', correct[0]);
  }
  for (const p of players) {
    const answer = room.answers.get(p.id);
    if (p.isBot || !answer) continue;
    room.show.stats.waitMs += Math.max(0, room.roundPhaseDurationsMs.question - answer.elapsedMs);
    room.show.stats.waits++;
  }
}

export function assignTeams(room) {
  const active = [...room.players.values()].filter(p => p.connected || p.isBot);
  for (const p of room.players.values()) p.team = null;
  if (!room.settings.teams) return;
  active.forEach((p, i) => { p.team = i % 2 ? 'B' : 'A'; });
}

export function teamTable(room) {
  if (!room.settings.teams) return [];
  const players = [...room.players.values()];
  return ['A','B'].map(id => {
    const members = players.filter(p => p.team === id);
    return { id, members: members.map(p => p.id), score: members.reduce((sum,p) => sum + p.score, 0) };
  }).sort((a,b) => b.score - a.score);
}

export function winningTeam(room) {
  const [first, second] = teamTable(room);
  if (!first || first.score < room.settings.targetScore || first.score <= second.score) return null;
  return { id: first.id, team: first.id, members: first.members, score: first.score, name: first.members.map(id => room.players.get(id).name).join(' + ') };
}

export function handleSocial(room, id, action, value) {
  const sender = room.players.get(id);
  const { show, phase } = room;
  if (!sender?.connected || room.paused || room.destroyed || ['LOBBY','GAME_OVER'].includes(phase)) return false;
  if (action === 'react') {
    if (!Number.isInteger(value) || value < 0 || value >= 8 || !room.settings.reactions) return false;
    const now = Date.now();
    if (now - (show.reactions.get(id) || 0) < 3000) return false;
    show.reactions.set(id, now);
    show.stats.reactions++;
    room.io?.to(room.code).emit('party:reaction', { id, value });
    return true;
  }
  if (action === 'cheer') {
    if (!show.final || !['QUESTION_READING','QUESTION'].includes(phase) ||
        show.final.includes(id) || !show.final.includes(value) || show.cheers.has(id)) return false;
    show.cheers.set(id, value);
  } else if (action === 'shield') {
    const ally = room.players.get(value);
    if (phase !== 'PREPARATION' || !sender.team || sender.team !== ally?.team ||
        (!ally.connected && !ally.isBot) || id === value || show.shields.has(id)) return false;
    show.shields.add(id);
    room.getPlayerEffects(value).shields++;
    moment(room, 'ally', sender, ally);
  } else return false;
  room.broadcastState();
  return true;
}

export function startFinal(room, leaders) {
  room.show.final = leaders.map(p => p.id);
  room.round++;
  room.isBossRound = false;
  room.currentBoss = null;
  room.actUnlocked = null;
  room.currentTheme = room.questionBank.pickNextTheme();
  room.currentQuestion = null;
  room.lastReveal = null;
  room.battleFeed = [];
  room.questionStartTime = null;
  room.answers.clear();
  room.roundEffects = room.createEmptyRoundEffects();
  room.roundPhaseDurationsMs = { preparation: 0, reading: 0, question: 0, reveal: 0 };
  room.startQuestionReadingPhase();
}

// Fastest correct finalist wins. If neither gets it right the prior leader keeps the win.
export function settleFinal(room) {
  const finalists = room.show.final.map(id => room.players.get(id)).filter(Boolean);
  const q = room.currentQuestion;
  const right = p => room.answers.get(p.id)?.optionIndex === q.correctIndex;
  const best = finalists.filter(right).sort((a,b) => room.answers.get(a.id).elapsedMs - room.answers.get(b.id).elapsedMs)[0];
  const winner = best || finalists[0];
  const question = room.questionBank.resolveQuestionForLanguage(q, room.getRoomLanguage());
  const bonus = best ? Math.max(100, finalists[0].score - winner.score + 1) : 0;
  room.lastReveal = {
    correctIndex: q.correctIndex, correctText: question.options[q.correctIndex],
    stolenEvents: [], bossDefeated: false, bossQuorum: 0,
    breakdown: finalists.map(p => {
      const answer = room.answers.get(p.id);
      const delta = p === winner ? bonus : 0;
      const oldScore = p.score;
      p.score += delta;
      if (right(p)) room.ensureSeriesPlayerStats(p.id).totalCorrect += 1;
      if (answer) p.matchAnswered = (p.matchAnswered || 0) + 1;
      if (right(p)) p.matchCorrect = (p.matchCorrect || 0) + 1;
      return { playerId: p.id, name: p.name, answered: Boolean(answer), oldScore, newScore: p.score, delta, isCorrect: right(p),
        optionIndex: answer?.optionIndex ?? null, elapsedMs: answer?.elapsedMs ?? null, notes: [] };
    })
  };
  moment(room, 'final', winner, null, winner.score);
  room.revealContinuation = () => {
    if (room.phase === 'REVEAL' && !room.destroyed) room.finishGame(winner);
  };
  room.setPhaseTimer(6, room.revealContinuation);
  room.broadcastState();
}
