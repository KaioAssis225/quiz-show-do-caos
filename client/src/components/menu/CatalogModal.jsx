import { useEffect, useMemo, useRef, useState } from 'react';
import { Crown, Layers, Sparkles, Volume2, X } from 'lucide-react';
import { CardArt } from '../common/CardArt.jsx';
import { getBossVisual } from '../../utils/bossVisuals.js';
import { soundEngine } from '../../utils/soundEngine.js';
import { voiceHost } from '../../utils/voiceHost.js';

const CARD_FILTERS = [
  { id: 'all', label: 'Todas' },
  { id: 'sabotage', label: 'Sabotagem' },
  { id: 'buff', label: 'Conhecimento' },
  { id: 'defense', label: 'Defesa' },
  { id: 'global', label: 'Caos Global' },
  { id: 'legendary', label: 'Lendárias' }
];

function getCardFilterBucket(card) {
  if (card?.isLegendary) return 'legendary';
  const cat = String(card?.category || card?.type || '').toLowerCase();
  if (cat.includes('sabot')) return 'sabotage';
  if (cat.includes('def')) return 'defense';
  if (cat.includes('glob') || cat.includes('caos') || cat.includes('chaos')) return 'global';
  return 'buff';
}

export function CatalogModal({ mode, onClose }) {
  const dialogRef = useRef(null);
  const [catalog, setCatalog] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (mode) {
      setFilter('all');
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [mode]);

  useEffect(() => {
    if (!mode || catalog) return undefined;
    let cancelled = false;
    setLoading(true);
    setError(false);
    fetch('/api/catalog')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;
        if (data?.ok) {
          setCatalog({
            cards: [
              ...(data.cards || []).map((c) => ({ ...c, isLegendary: false })),
              ...(data.legendaryCards || []).map((c) => ({ ...c, isLegendary: true }))
            ],
            bosses: data.bosses || []
          });
        } else {
          setError(true);
        }
      })
      .catch(() => {
        if (!cancelled) setError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [mode, catalog]);

  const filteredCards = useMemo(() => {
    const list = catalog?.cards || [];
    if (filter === 'all') return list;
    return list.filter((c) => getCardFilterBucket(c) === filter);
  }, [catalog, filter]);

  const handleClose = () => {
    soundEngine.playClick();
    onClose?.();
  };

  const handlePlayBossVoice = (boss) => {
    soundEngine.init();
    soundEngine.setRole('tv');
    voiceHost.playBoss(boss, boss.tagline || boss.name);
  };

  return (
    <dialog
      ref={dialogRef}
      className="caos-dialog caos-catalog-dialog"
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) handleClose();
      }}
    >
      <div className="caos-dialog-head">
        <div className="flex items-center gap-2">
          {mode === 'bosses' ? (
            <Crown size={20} className="text-amber-300" aria-hidden="true" />
          ) : (
            <Layers size={20} className="text-cyan-300" aria-hidden="true" />
          )}
          <h2>
            {mode === 'bosses'
              ? `Os ${catalog?.bosses?.length || 9} Chefões do Caos`
              : `Coleção de Cartas (${catalog?.cards?.length || 63})`}
          </h2>
        </div>
        <button type="button" className="caos-icon-button" onClick={handleClose} aria-label="Fechar">
          <X size={18} />
        </button>
      </div>

      {loading && (
        <p className="py-10 text-center text-sm font-bold text-slate-300">Carregando coleção...</p>
      )}
      {error && (
        <p className="py-10 text-center text-sm font-bold text-rose-300">Não foi possível carregar o catálogo.</p>
      )}

      {!loading && !error && catalog && mode === 'cards' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filtrar cartas">
            {CARD_FILTERS.map((f) => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    soundEngine.playClick();
                    setFilter(f.id);
                  }}
                  className={`rounded-full border px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                    active
                      ? 'border-amber-300 bg-amber-400/20 text-amber-200'
                      : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          <div className="caos-catalog-grid-cards">
            {filteredCards.map((card) => (
              <article
                key={card.id}
                className={`flex flex-col gap-2 rounded-2xl border p-2.5 transition ${
                  card.isLegendary
                    ? 'border-amber-400/60 bg-amber-950/25'
                    : 'border-white/10 bg-white/[0.04]'
                }`}
              >
                <div className="relative mx-auto w-full max-w-[140px]">
                  <CardArt card={card} size="md" className="w-full" />
                  {card.isLegendary && (
                    <span className="absolute top-1.5 right-1.5 inline-flex items-center gap-0.5 rounded-full bg-amber-400 px-1.5 py-0.5 text-xs font-black text-slate-950 shadow">
                      <Sparkles size={11} aria-hidden="true" /> Lendária
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-start justify-between gap-1.5">
                    <h3 className="text-xs font-black text-white leading-tight">{card.name}</h3>
                    {Number.isFinite(card.cost) && card.cost > 0 && (
                      <span className="shrink-0 rounded bg-black/50 px-1.5 py-0.5 text-xs font-black text-amber-300 tabular-nums">
                        {card.cost} PTS
                      </span>
                    )}
                  </div>
                  <p className="text-xs leading-snug text-slate-300">{card.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {!loading && !error && catalog && mode === 'bosses' && (
        <div className="caos-catalog-grid-bosses">
          {catalog.bosses.map((boss) => {
            const visual = getBossVisual(boss.id);
            return (
              <article
                key={boss.id}
                className="flex flex-col gap-3 rounded-2xl border-2 p-3.5 shadow-lg"
                style={{
                  borderColor: visual.border,
                  background: visual.bgTint
                }}
              >
                <div className="flex items-center gap-3">
                  <img
                    src={`/assets/bosses/${boss.id}@627.webp`}
                    alt={boss.name}
                    loading="lazy"
                    className="size-20 shrink-0 rounded-xl border border-white/20 bg-black/30 object-cover shadow-md"
                  />
                  <div className="min-w-0 flex-1">
                    <span className="inline-block rounded-full bg-black/45 px-2 py-0.5 text-xs font-extrabold text-amber-200">
                      {visual.label}
                    </span>
                    <h3 className="mt-1 text-sm font-black text-white leading-tight">{boss.name}</h3>
                    <p className="mt-0.5 text-xs italic text-white/80">“{boss.tagline}”</p>
                  </div>
                </div>
                <div className="rounded-xl border border-white/15 bg-black/40 p-2.5 text-xs">
                  <strong className="block font-black text-amber-300">⚡ {boss.powerName}</strong>
                  <p className="mt-0.5 leading-snug text-slate-100">{boss.powerDesc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handlePlayBossVoice(boss)}
                  className="inline-flex items-center justify-center gap-1.5 self-start rounded-lg border border-white/25 bg-black/45 px-2.5 py-1.5 text-xs font-black text-white transition hover:bg-black/70 cursor-pointer"
                >
                  <Volume2 size={14} aria-hidden="true" /> Ouvir voz do chefão
                </button>
              </article>
            );
          })}
        </div>
      )}
    </dialog>
  );
}
