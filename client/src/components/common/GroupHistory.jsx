import { useEffect, useState } from 'react';
import { useI18n } from '../../context/I18nContext.jsx';

const keyFor = name => 'qdc.history.v1.' + JSON.stringify((name || '').trim().toLowerCase());
export function readHistory(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved)) return saved.filter(m => Array.isArray(m?.rows) &&
      m.rows.every(p => typeof p?.name === 'string' && Array.isArray(p.targets) && p.targets.every(Array.isArray))).slice(0,60);
  } catch { /* Storage can be disabled. */ }
  return [];
}

export function GroupHistory({ name, room }) {
  const { t } = useI18n();
  const key = keyFor(name);
  const [matches, setMatches] = useState([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const records = readHistory(key);
    let erased;
    try { erased = localStorage.getItem(key + ':removed'); } catch { setFailed(true); }
    if (room && erased !== String(room.finishedAt) && !records.some(m => m.id === room.finishedAt)) {
      const people = room.players.filter(p => !p.isBot);
      const rows = people.map(p => {
        const stats = room.recap.find(r => r.id === p.id);
        const targets = people.filter(other => stats?.targets?.[other.id])
          .map(other => [other.name, stats.targets[other.id]]);
        return { name: p.name, avatar: p.avatar, score: p.score, comeback: stats?.comeback || 0, correct: stats?.correct || 0,
          answered: stats?.answered || 0, attacks: stats?.sabotages || 0, targets,
          win: room.winner.id === p.id || room.winner.members?.includes(p.id) };
      });
      records.unshift({ id: room.finishedAt, winner: room.winner.name, rows });
      records.splice(60);
      try { localStorage.setItem(key, JSON.stringify(records)); localStorage.removeItem(key + ':removed'); } catch { setFailed(true); }
    }
    setMatches(records);
  }, [key, room]);

  const board = new Map();
  for (const match of matches) {
    for (const p of match.rows) {
      const row = board.get(p.name) || { name: p.name, wins: 0, score: -Infinity, comeback: 0, correct: 0,
        answered: 0, attacks: 0, rivals: new Map(), avatars: new Map(), streak: 0, best: 0 };
      row.wins += p.win ? 1 : 0;
      row.streak = p.win ? row.streak + 1 : 0;
      row.best = Math.max(row.best, row.streak);
      row.comeback = Math.max(row.comeback,p.comeback || 0);
      row.score = Math.max(row.score, p.score);
      row.correct += p.correct;
      row.answered += p.answered;
      row.attacks += p.attacks;
      row.avatars.set(p.avatar, (row.avatars.get(p.avatar) || 0) + 1);
      for (const [name,count] of p.targets) row.rivals.set(name,(row.rivals.get(name) || 0) + count);
      board.set(p.name,row);
    }
  }
  const mostFrequent = map => [...map].sort((a,b) => b[1] - a[1])[0]?.[0] || '—';
  return <details className="show-history">
    <summary>{t('show.history')} · {name || t('common.brandName')} ({matches.length})</summary>
    <p>{t('show.local')}</p>
    {failed && <p role="alert">{t('error')}</p>}
    {matches.length > 0 && <>
      <p>🏆 {t('gameOver.championBanner', {name: matches[0].winner})}</p>
      {[...board.values()].sort((a,b) => b.wins - a.wins || b.score - a.score).map(p =>
        <div key={p.name}><b>{p.name}</b> · {t('ranking.wins')} {p.wins} · {t('ranking.accuracy')} {p.answered ? Math.round(p.correct/p.answered*100)+'%' : '—'}
          <br/>★ {p.score} {t('common.ptsAbbr')} · 🔥 {p.best} · 🎯 {p.attacks} → {mostFrequent(p.rivals)} · {mostFrequent(p.avatars).replaceAll('_',' ')}
          {p.comeback > 0 && <><br/>{t('show.recovery')} · {p.comeback} {t('common.ptsAbbr')}</>}
        </div>)}
      <button type="button" onClick={() => {
        if (!window.confirm(t('show.clear'))) return;
        try { localStorage.removeItem(key);
          if (room) localStorage.setItem(key + ':removed', String(room.finishedAt));
          setMatches([]); } catch { setFailed(true); }
      }}>{t('show.clear')}</button>
    </>}
  </details>;
}
