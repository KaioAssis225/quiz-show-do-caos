import { Replay } from './ShowPanel.jsx';
import { GroupHistory } from './GroupHistory.jsx';
import { useState } from 'react';
import { Download, Share2, Swords } from 'lucide-react';
import { useI18n } from '../../context/I18nContext.jsx';
import { useSocket } from '../../context/SocketContext.jsx';

function recapLines(room, t) {
  const name = id => room.players.find(p => p.id === id)?.name;
  const rows = room.recap || [];
  const lines = [];
  const duel = rows.flatMap(row => Object.entries(row.targets || {}).map(([to, count]) =>
    ({ from: row.id, to, count }))).filter(d => name(d.to)).sort((a, b) => b.count - a.count)[0];
  if (duel) lines.push(t('party.rivalry', { from: name(duel.from), to: name(duel.to), n: duel.count }));
  const best = [...rows].sort((a, b) => b.correct - a.correct || a.answered - b.answered)[0];
  if (best?.correct) lines.push(t('party.hits', { name: name(best.id), n: best.correct, total: room.round }));
  const attacks = [...rows].sort((a, b) => b.sabotages - a.sabotages)[0];
  if (attacks?.sabotages) lines.push(t('awards.top_saboteur.title') + ' · ' + name(attacks.id) + ' × ' + attacks.sabotages);
  return lines;
}

function resultImage(title, winner, lines, footer) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1080;
  const ctx = canvas.getContext('2d');
  const glow = ctx.createRadialGradient(540, 240, 10, 540, 240, 890);
  glow.addColorStop(0, '#53306f');
  glow.addColorStop(1, '#090d26');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1080, 1080);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 5;
  ctx.strokeRect(40, 40, 1000, 1000);
  ctx.textAlign = 'center';
  const label = (value, y, size, color = '#fff') => {
    ctx.fillStyle = color;
    ctx.font = '900 ' + size + 'px system-ui';
    ctx.fillText(value, 540, y, 888);
  };
  label(title, 155, 48, '#67e8f9');
  label('★   ★   ★', 250, 44, '#facc15');
  label(winner.name, 382, 100);
  label(winner.score + ' PTS', 480, 74, '#facc15');
  lines.forEach((line, i) => label(line, 610 + i * 86, 38));
  label(footer, 950, 36, '#67e8f9');
  return canvas;
}

export function MatchRecap({ room, playerId, host = false }) {
  const { t } = useI18n();
  const { socket } = useSocket();
  const [notice, setNotice] = useState('');
  const title = room.settings.showName || t('common.brandName');
  const winner = room.winner.tied ? { ...room.winner, name: t('party.tie') } : room.winner;
  const lines = recapLines(room, t);
  const footer = t('common.brandName') + ' · ' + t('round') + ' ' + room.round;
  const challenges = room.challenges || {};
  const rivals = room.players.filter(p => !p.isBot && p.connected && p.id !== playerId);
  const challenge = targetId => {
    socket.timeout(4000).emit('player:challenge', { targetId }, (err, res) => {
      setNotice(err || !res?.ok ? t('error') : '');
    });
  };
  const download = () => {
    const link = document.createElement('a');
    link.download = 'quiz-do-caos.png';
    link.href = resultImage(title, winner, lines, footer).toDataURL();
    link.click();
  };
  const share = async () => {
    const text = [title, winner.tied ? winner.name : t('gameOver.championBanner', { name: winner.name }),
      room.winner.score + ' ' + t('common.ptsAbbr'), ...lines, t('gameOver.rematch')].join('\n');
    const url = window.location.origin + '/';
    if (!navigator.share) {
      window.open('https://wa.me/?text=' + encodeURIComponent(text + '\n' + url), '_blank', 'noopener,noreferrer');
      return;
    }
    try {
      const data = { text, url };
      if (navigator.canShare) {
        const blob = await new Promise(resolve => resultImage(title, winner, lines, footer).toBlob(resolve));
        if (blob) {
          const files = [new File([blob], 'quiz-do-caos.png', { type: 'image/png' })];
          if (navigator.canShare({ files })) data.files = files;
        }
      }
      await navigator.share(data);
    } catch (err) {
      if (err.name !== 'AbortError') setNotice(t('error'));
    }
  };

  return (
    <section className="party-recap" aria-label={t('party.recap')}>
      <h3>{t('party.recap')} · {t('round')} {room.round}</h3>
      {lines.map(line => <p key={line}>{line}</p>)}
      <Replay room={room} />
      <div className="party-controls">
        <button type="button" onClick={download}><Download size={16} /> PNG</button>
        <button type="button" onClick={share}><Share2 size={16} /> {t('party.share')}</button>
      </div>
      {host && room.settings.history && !room.demo && <GroupHistory name={room.settings.showName} room={room} />}
      <div aria-live="polite">
        {room.players.filter(p => p.connected && challenges[p.id]).map(p => {
          const target = room.players.find(r => r.id === challenges[p.id] && r.connected);
          if (!target) return null;
          const accepted = challenges[target.id] === p.id;
          if (accepted && p.id > target.id) return null;
          return <p key={p.id}>{accepted ? '✓ ' : ''}{p.name} {accepted ? '↔' : '→'} {target.name}</p>;
        })}
        {notice}
      </div>
      {!room.demo && playerId && rivals.length > 0 && (
        <div className="party-controls">
          <strong>{t('party.challenge')}</strong>
          {rivals.map(r => <button type="button" key={r.id} onClick={() => challenge(r.id)}
            aria-pressed={challenges[playerId] === r.id}>
            <Swords size={16} />{r.name}
          </button>)}
        </div>
      )}
    </section>
  );
}
