import { useEffect, useState } from 'react';
import { Bug, ChevronRight, Pause, Play, ShieldAlert, Sparkles, Trophy, Wand2 } from 'lucide-react';

const PHASES = [
  'VETO',
  'PREPARATION',
  'QUESTION_READING',
  'QUESTION',
  'REVEAL',
  'MERCHANT',
  'GAME_OVER'
];

const BOSSES = [
  { id: 'inflation_dragon', name: 'Dragão da Inflação' },
  { id: 'deadline_octopus', name: 'Polvo do Prazo' },
  { id: 'silence_phantom', name: 'Fantasma do Silêncio' },
  { id: 'casino_tycoon', name: 'Magnata do Cassino' },
  { id: 'chaos_hydra', name: 'Hidra do Caos' },
  { id: 'reverse_sphinx', name: 'Esfinge Invertida' },
  { id: 'mirror_jester', name: 'Bobo do Espelho' },
  { id: 'greedy_lion', name: 'Leão da Receita' },
  { id: 'purple_owl', name: 'A Coruja Roxa' }
];

const EVENTS = [
  'range_ball',
  'rps_md3',
  'blind_clock',
  'lowest_unique',
  'bomb_vaults'
];

const SAMPLE_CARDS = [
  'squid_ink',
  'arctic_ice',
  'shaky_buttons',
  'half_time',
  'double_points',
  'teflon_shield',
  'magic_mirror',
  'vip_bunker',
  'clean_wipe',
  'legend_divine_armor',
  'legend_zeus_fury',
  'legend_midas_touch',
  'legend_black_hole',
  'legend_chaos_button'
];

export function DebugDrawer({ socket, publicState }) {
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState('PREPARATION');
  const [bossId, setBossId] = useState(BOSSES[0].id);
  const [eventType, setEventType] = useState(EVENTS[0]);
  const [playerId, setPlayerId] = useState('');
  const [cardId, setCardId] = useState('squid_ink');
  const [score, setScore] = useState('500');
  const [lastMsg, setLastMsg] = useState('');

  const players = publicState?.players || [];
  const activePlayerId = playerId || players[0]?.id || '';

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === 'd') {
        event.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const emitDebug = (eventName, payload) => {
    if (!socket) return;
    socket.emit(eventName, payload, (res) => {
      setLastMsg(res?.error ? `Erro: ${res.error}` : `OK: ${eventName}`);
    });
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Abrir Dev Debug Drawer (Ctrl+Shift+D)"
        className="fixed bottom-4 right-4 z-[90] flex items-center gap-1.5 rounded-full border-2 border-amber-300 bg-slate-950/95 px-3 py-1.5 text-xs font-black text-amber-300 shadow-xl hover:bg-slate-900 cursor-pointer"
      >
        <Bug size={14} /> DEV
      </button>
    );
  }

  return (
    <aside
      aria-label="Dev Debug Drawer"
      className="fixed top-4 right-4 z-[90] w-80 max-h-[90vh] overflow-y-auto rounded-2xl border-2 border-amber-300 bg-slate-950/95 p-4 text-xs text-white shadow-2xl"
    >
      <div className="mb-3 flex items-center justify-between border-b border-white/15 pb-2">
        <span className="flex items-center gap-1.5 font-black uppercase tracking-wider text-amber-300">
          <Bug size={15} /> Dev Debug Drawer
        </span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-lg border border-white/20 px-2 py-1 text-xs font-black hover:bg-white/10 cursor-pointer"
        >
          <ChevronRight size={14} />
        </button>
      </div>

      <div className="space-y-3">
        <div>
          <label className="mb-1 block font-bold text-white/80">Fase</label>
          <div className="flex gap-1.5">
            <select
              value={phase}
              onChange={(e) => setPhase(e.target.value)}
              className="flex-1 rounded-lg border border-white/25 bg-black/60 px-2 py-1.5 text-xs text-white"
            >
              {PHASES.map((ph) => (
                <option key={ph} value={ph}>{ph}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => emitDebug('debug:forcePhase', { phase })}
              className="rounded-lg bg-amber-400 px-2.5 py-1.5 font-black text-black cursor-pointer"
            >
              Ir
            </button>
          </div>
        </div>

        <div>
          <label className="mb-1 block font-bold text-white/80">Invocar Chefão</label>
          <div className="flex gap-1.5">
            <select
              value={bossId}
              onChange={(e) => setBossId(e.target.value)}
              className="flex-1 rounded-lg border border-white/25 bg-black/60 px-2 py-1.5 text-xs text-white"
            >
              {BOSSES.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => emitDebug('debug:summonBoss', { bossId })}
              className="rounded-lg bg-red-500 px-2.5 py-1.5 font-black text-white cursor-pointer"
            >
              <ShieldAlert size={14} />
            </button>
          </div>
        </div>

        <div>
          <label className="mb-1 block font-bold text-white/80">Evento Lendário</label>
          <div className="flex gap-1.5">
            <select
              value={eventType}
              onChange={(e) => setEventType(e.target.value)}
              className="flex-1 rounded-lg border border-white/25 bg-black/60 px-2 py-1.5 text-xs text-white"
            >
              {EVENTS.map((ev) => (
                <option key={ev} value={ev}>{ev}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => emitDebug('debug:triggerEvent', { type: eventType })}
              className="rounded-lg bg-fuchsia-500 px-2.5 py-1.5 font-black text-white cursor-pointer"
            >
              <Sparkles size={14} />
            </button>
          </div>
        </div>

        <div className="border-t border-white/15 pt-2">
          <label className="mb-1 block font-bold text-white/80">Jogador Alvo</label>
          <select
            value={activePlayerId}
            onChange={(e) => setPlayerId(e.target.value)}
            className="w-full rounded-lg border border-white/25 bg-black/60 px-2 py-1.5 text-xs text-white"
          >
            {players.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.score} pts)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block font-bold text-white/80">Dar Carta (ID)</label>
          <div className="flex gap-1.5">
            <input
              list="dev-card-ids"
              value={cardId}
              onChange={(e) => setCardId(e.target.value)}
              className="flex-1 rounded-lg border border-white/25 bg-black/60 px-2 py-1.5 text-xs text-white"
              placeholder="id da carta"
            />
            <datalist id="dev-card-ids">
              {SAMPLE_CARDS.map((id) => (
                <option key={id} value={id} />
              ))}
            </datalist>
            <button
              type="button"
              onClick={() => emitDebug('debug:giveCard', { playerId: activePlayerId, cardId: cardId.trim() })}
              className="rounded-lg bg-cyan-400 px-2.5 py-1.5 font-black text-black cursor-pointer"
            >
              <Wand2 size={14} />
            </button>
          </div>
        </div>

        <div>
          <label className="mb-1 block font-bold text-white/80">Definir Pontuação</label>
          <div className="flex gap-1.5">
            <input
              type="number"
              value={score}
              onChange={(e) => setScore(e.target.value)}
              className="flex-1 rounded-lg border border-white/25 bg-black/60 px-2 py-1.5 text-xs text-white"
            />
            <button
              type="button"
              onClick={() => emitDebug('debug:setScore', { playerId: activePlayerId, score: Number(score) })}
              className="rounded-lg bg-emerald-400 px-2.5 py-1.5 font-black text-black cursor-pointer"
            >
              <Trophy size={14} />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-white/15 pt-2">
          <button
            type="button"
            onClick={() => emitDebug('debug:freezeTimer', { freeze: !publicState?.paused })}
            className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-white/25 bg-white/10 px-2.5 py-1.5 font-black hover:bg-white/20 cursor-pointer"
          >
            {publicState?.paused ? <Play size={13} /> : <Pause size={13} />}
            {publicState?.paused ? 'Retomar Timer' : 'Congelar Timer'}
          </button>
          <div className="flex gap-1">
            {[1, 2, 3].map((act) => (
              <button
                key={act}
                type="button"
                onClick={() => emitDebug('debug:setAct', { act })}
                className={`rounded-lg px-2 py-1.5 font-black cursor-pointer ${
                  publicState?.currentAct === act
                    ? 'bg-amber-400 text-black'
                    : 'border border-white/25 bg-white/10 text-white'
                }`}
              >
                A{act}
              </button>
            ))}
          </div>
        </div>

        {lastMsg && (
          <div className="rounded-lg border border-white/15 bg-black/60 px-2 py-1 text-xs text-amber-200">
            {lastMsg}
          </div>
        )}
      </div>
    </aside>
  );
}
