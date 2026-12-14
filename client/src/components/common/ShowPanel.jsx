import { useEffect, useRef, useState } from 'react';
import { Shield, Swords, Users, Zap, SmilePlus, WifiOff } from 'lucide-react';
import { useSocket } from '../../context/SocketContext.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import { soundEngine } from '../../utils/soundEngine.js';
import { AvatarArt } from './AvatarArt.jsx';
import { GroupHistory } from './GroupHistory.jsx';
import { NarratorStageBadge } from './NarratorStageBadge.jsx';
import './show.css';

const emotes = ['😂','😭','🤡','😎','👀','😡','🧠','👏'];
const byId = (room, id) => room.players.find(p => p.id === id);
export function highlight(room, event, t) {
  if (!event) return '';
  return t('show.' + event.kind, {
    a: byId(room, event.actor)?.name || '—',
    b: byId(room, event.other)?.name || '—',
    n: event.value
  });
}

export function ShowOptions({ room, change }) {
  const { t } = useI18n();
  const s = room.settings;
  return (
    <div className="show-options">
      <fieldset>
        <legend><Zap size={16} /> {t('show.intensity')}</legend>
        <div className="show-switches">
          {['low','normal','high'].map((id,i) => <button key={id} type="button"
            aria-pressed={s.intensity === id} onClick={() => change({ intensity: id })}>
            {t('show.' + id)} <small>×{[1,2,4][i]}</small>
          </button>)}
        </div>
        <p>{t('show.cap')}</p>
      </fieldset>
      <div className="show-toggles">
        {['teams','grandFinal','reactions','history'].map(key =>
          <label key={key}>
            <input type="checkbox" checked={Boolean(s[key])} disabled={key === 'grandFinal' && s.teams}
              onChange={e => change({ [key]: e.target.checked })} />
            {t('show.' + key)}
          </label>)}
      </div>
      {s.teams && <p>{t('show.rules')}</p>}
      {s.grandFinal && <p>{t('show.finalRules')}</p>}
      {s.history && <GroupHistory name={s.showName} />}
    </div>
  );
}

function ReactionToast({ room }) {
  const { socket } = useSocket();
  const [event, setEvent] = useState(null);
  useEffect(() => {
    let timer, lastSound = 0;
    const receive = event => {
      clearTimeout(timer);
      setEvent(event);
      if (Date.now() - lastSound > 2000) {
        soundEngine.playMicroSfx('click');
        lastSound = Date.now();
      }
      timer = setTimeout(() => setEvent(null), 2000);
    };
    socket?.on('party:reaction', receive);
    return () => { clearTimeout(timer); socket?.off('party:reaction', receive); };
  }, [socket]);
  const actor = event && byId(room, event.id);
  return actor ? <div key={event.id} className="show-toast" role="status">
    <AvatarArt character={actor} size="sm" />{actor.name} <span>{emotes[event.value]}</span>
  </div> : null;
}

function Reactions({ room }) {
  const { socket } = useSocket();
  const { t } = useI18n();
  const [ready, setReady] = useState(true);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  return <div className="show-reactions" role="group" aria-label={t('show.reactions')}>
    {emotes.map((icon,i) => <button key={icon} type="button" disabled={!ready || room.paused}
      onClick={() => {
        socket.emit('party:action', { action: 'react', value: i });
        setReady(false);
        timer.current = setTimeout(() => setReady(true), 3100);
      }}>{icon}</button>)}
  </div>;
}

export function ShowPanel({ room, me, host = false, ready = false }) {
  const { t } = useI18n();
  const { socket } = useSocket();
  const [weak, setWeak] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const phase = room.phase;
  useEffect(() => {
    if (!socket || host) return;
    let active = true;
    const timer = setInterval(() => {
      if (document.hidden || !socket.connected) return;
      const start = performance.now();
      socket.timeout(2500).emit('party:ping', err => {
        if (active) setWeak(Boolean(err) || performance.now() - start > 900);
      });
    }, 8000);
    return () => { active = false; clearInterval(timer); };
  }, [socket, host]);
  if (phase === 'GAME_OVER' || phase === 'LOBBY') return null;
  const final = room.final;
  const watching = final && me && !final.includes(me.id);
  const canCheer = watching && !room.cheers[me.id] && phase !== 'REVEAL';
  const isWaiting = me && ((phase === 'QUESTION' && me.hasAnswered) || watching || (phase === 'PREPARATION' && ready) ||
    phase === 'REVEAL' || phase === 'MINIGAME_REVEAL' || (phase === 'VETO' && me.hasVotedVeto));
  const showReactions = room.settings.reactions && !room.demo;
  const event = room.spotlight;
  const displayEvent = event?.round === room.round && ['PREPARATION','REVEAL'].includes(phase);
  const send = (action, value) => socket.emit('party:action', { action, value });
  const eligible = final || room.players.filter(p => p.connected || p.isBot).map(p => p.id);
  return <>
    {weak && <div className="show-notice" role="status"><WifiOff size={16}/>{t('show.weak')}</div>}
    {room.teams.length > 0 && <div className="show-teams">
      {room.teams.map(team => <div key={team.id} data-team={team.id}>
        <strong>{team.id} · {team.score} / {room.settings.targetScore}</strong>
        {(host || phase === 'PREPARATION') && <small>{team.members.map(id => byId(room,id)?.name).join(' · ')}</small>}
        {me?.team === team.id && <b>{t('ranking.you')}</b>}
      </div>)}
    </div>}
    {me?.team && phase === 'PREPARATION' && !me.shieldUsed && (
      <div className="show-shields"><Shield size={16}/>{t('show.protect')}
        {room.players.filter(p => p.team === me.team && p.id !== me.id && (p.connected || p.isBot)).map(p =>
          <button type="button" disabled={room.paused} key={p.id} onClick={() => send('shield',p.id)}>{p.name}</button>)}
      </div>
    )}
    {final && <div className="show-final">
      <strong><Swords size={17}/> {t('show.grandFinal')}</strong>
      {canCheer && <span>{t('show.cheer')}</span>}
      {final.map(id => <button key={id} type="button" disabled={!canCheer || room.paused}
        aria-pressed={room.cheers[me?.id] === id} onClick={() => send('cheer',id)}>
        {byId(room,id)?.name} · ♥ {Object.values(room.cheers).filter(v => v === id).length}
      </button>)}
    </div>}
    {displayEvent && <div className="show-notice" data-spotlight-kind={event.kind} role="status">★ {highlight(room,event,t)}</div>}
    {isWaiting && phase === 'QUESTION' && <div className="show-notice">
      <Users size={16}/> {eligible.filter(id => byId(room,id)?.hasAnswered).length}/{eligible.length} · {t('show.answers')}
    </div>}
    {showReactions && host && <ReactionToast room={room}/>}
    {showReactions && isWaiting && <div className="show-wait">
      <button type="button" aria-expanded={expanded} onClick={() => setExpanded(v => !v)}>
        <SmilePlus size={18}/> {t('show.reactions')}
      </button>
      {expanded && <Reactions room={room}/>}
    </div>}
  </>;
}

export function Replay({ room }) {
  const { t } = useI18n();
  const [index, setIndex] = useState(-1);
  const clips = [...(room.moments || [])];
  if (room.bestRound) clips.push(room.bestRound);
  clips.sort((a,b) => a.round - b.round);
  clips.splice(0, Math.max(0, clips.length - 4));
  const total = clips.length + 1;
  useEffect(() => {
    if (index < 0) return;
    const timer = setTimeout(() => setIndex(index === total - 1 ? -1 : index + 1), 12000 / total);
    return () => clearTimeout(timer);
  }, [index, total]);
  const clip = clips[index];
  const actor = byId(room, clip ? clip.actor : room.winner.id);
  return <>
    <button type="button" className="show-replay-btn" onClick={() => setIndex(index < 0 ? 0 : -1)}>
      {index < 0 ? '▶ ' + t('show.replay') : '■ ' + t('close')}
    </button>
    {index >= 0 && <div key={index} className="show-replay" role="status">
      <div className="flex items-center gap-2">
        <NarratorStageBadge forcedMood="claquete_recap" speaking className="size-11" />
        <small>{index + 1}/{total} · {clip ? t('round') + ' ' + clip.round : t('gameOver.title')}</small>
      </div>
      {actor && <AvatarArt character={actor} mood="feliz" size="lg" />}
      <strong>{clip ? highlight(room,clip,t) : room.winner.tied ? t('party.tie') :
        t('gameOver.championBanner',{ name: room.winner.name })}</strong>
    </div>}
  </>;
}
