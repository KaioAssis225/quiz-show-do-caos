import { useEffect, useRef, useState } from 'react';
import { Crown, ShoppingBag, Sparkles, Swords } from 'lucide-react';
import { useI18n } from '../../context/I18nContext.jsx';
import { getBossVisual } from '../../utils/bossVisuals.js';
import { isReducedMotionActive } from '../../utils/reduceFx.js';
import { AvatarArt } from './AvatarArt.jsx';

const MINIGAME_META = Object.freeze({
  odd_or_even: {
    title: 'ÍMPAR OU PAR',
    subtitle: 'Duelo 1x1 de sorte pura e aposta quente na mesa!'
  },
  tic_tac_toe: {
    title: 'JOGO DA VELHA TURBO',
    subtitle: 'Duelo relâmpago 1x1 — 5 segundos por jogada!'
  },
  two_or_one: {
    title: '2 OU 1',
    subtitle: 'Todos no palco! Quem ficar diferente leva tudo!'
  },
  rps_md3: {
    title: 'PEDRA, PAPEL E TESOURA',
    subtitle: 'Duelo Lendário valendo Carta Lendária!'
  },
  range_ball: {
    title: 'BOLA NA FAIXA',
    subtitle: 'Acerte o alvo secreto e fature a Lendária!'
  },
  blind_clock: {
    title: 'RELÓGIO CEGO',
    subtitle: 'Silêncio total no estúdio — pare o relógio na mente!'
  },
  lowest_unique: {
    title: 'MENOR NÚMERO ÚNICO',
    subtitle: 'Escolha o menor número sem empatar com ninguém!'
  },
  bomb_vaults: {
    title: 'COFRES DA BOMBA',
    subtitle: 'Abra o cofre certo e fuja da explosão!'
  }
});

/**
 * Stage entrance announcement for bosses, minigames and the merchant.
 */
export function StageStingerOverlay({ publicState, compact = false }) {
  const { t } = useI18n();
  const [stinger, setStinger] = useState(null);
  const lastKeyRef = useRef(null);

  const phase = publicState?.phase;
  const round = publicState?.round;
  const code = publicState?.code;
  const isBossRound = Boolean(publicState?.isBossRound);
  const bossId = publicState?.currentBoss?.id || '';
  const miniGameType = publicState?.miniGame?.type || '';
  const miniGameLegendary = Boolean(publicState?.miniGame?.isLegendaryEvent);

  useEffect(() => {
    if (!publicState || !phase) {
      setStinger(null);
      return undefined;
    }

    let next = null;
    let stingerKey = null;
    let durationMs = 2600;

    if (phase === 'PREPARATION' && isBossRound && publicState.currentBoss) {
      stingerKey = `${code}:R${round}:BOSS:${bossId}`;
      next = {
        kind: 'boss',
        boss: publicState.currentBoss
      };
      durationMs = 2800;
    } else if (
      (phase === 'MINIGAME_BET' ||
        (phase === 'MINIGAME_PLAY' && miniGameType !== 'blind_clock')) &&
      publicState.miniGame
    ) {
      stingerKey = `${code}:R${round}:MG:${miniGameType}`;
      next = {
        kind: 'minigame',
        miniGame: publicState.miniGame,
        players: publicState.players || []
      };
      durationMs = phase === 'MINIGAME_BET' ? 2400 : 1800;
    } else if (phase === 'MERCHANT') {
      stingerKey = `${code}:R${round}:MERCHANT`;
      next = {
        kind: 'merchant'
      };
      durationMs = 2000;
    } else if (phase === 'QUESTION_READING' && Array.isArray(publicState.final) && publicState.final.length === 2) {
      stingerKey = `${code}:R${round}:GRAND_FINAL`;
      next = {
        kind: 'grand_final',
        finalists: publicState.final,
        players: publicState.players || []
      };
      durationMs = 2400;
    }

    if (!stingerKey || !next) {
      setStinger(null);
      return undefined;
    }

    if (lastKeyRef.current === stingerKey) {
      return undefined;
    }
    lastKeyRef.current = stingerKey;

    const finalDuration = isReducedMotionActive() ? Math.min(1200, durationMs) : durationMs;
    setStinger({ ...next, key: stingerKey, durationMs: finalDuration });
  }, [
    code,
    round,
    phase,
    isBossRound,
    bossId,
    miniGameType,
    miniGameLegendary,
    publicState
  ]);

  useEffect(() => {
    if (!stinger) return undefined;

    const timer = setTimeout(() => setStinger(null), stinger.durationMs);
    return () => clearTimeout(timer);
  }, [stinger]);

  if (!stinger) return null;

  const dismiss = () => setStinger(null);

  if (compact) {
    const label = stinger.kind === 'boss'
      ? t('bosses.' + stinger.boss.id + '.name', null, stinger.boss.name)
      : stinger.kind === 'minigame'
        ? t('minigame.names.' + stinger.miniGame.type, null, MINIGAME_META[stinger.miniGame.type]?.title || stinger.miniGame.name)
        : stinger.kind === 'grand_final'
          ? t('show.grandFinal', null, 'Tudo ou Nada')
          : t('race.segmentMerchant', null, 'Mercador');
    return (
      <div className="pointer-events-none fixed inset-x-3 top-20 z-40 flex justify-end">
        <div role="status" className="max-w-[18rem] rounded-xl border-2 border-amber-300 bg-slate-950/95 px-3 py-2 text-sm font-black text-amber-100 shadow-lg">
          {label}
        </div>
      </div>
    );
  }

  if (stinger.kind === 'boss') {
    const boss = stinger.boss;
    const visual = getBossVisual(boss.id);
    const bossName = t(`bosses.${boss.id}.name`, null, boss.name);
    const bossPowerName = t(`bosses.${boss.id}.powerName`, null, boss.powerName);
    const bossPowerDesc = t(`bosses.${boss.id}.powerDesc`, null, boss.powerDesc);
    const portraitUrl = `${import.meta.env.BASE_URL}assets/bosses/${encodeURIComponent(boss.id)}.webp`;

    return (
      <div
        role="status"
        aria-live="polite"

        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-md animate-in fade-in duration-200"
      >
        <div
          className="relative flex w-full max-w-2xl flex-col items-center gap-4 overflow-hidden rounded-3xl border-4 p-6 text-center shadow-2xl md:p-8"
          style={{
            background: visual.bgTint,
            borderColor: visual.border,
            boxShadow: `0 0 60px ${visual.border}`
          }}
        >
          <button
            type="button"
            onClick={dismiss}
            className="self-end rounded-lg border border-white/35 bg-slate-950 px-2.5 py-1 text-xs font-bold text-white"
          >
            {t('ux.skipStinger', null, 'Pular vinheta')}
          </button>
          <div className="inline-flex items-center gap-2 rounded-full border-2 border-white/30 bg-black/50 px-4 py-1 text-xs font-black tracking-widest text-yellow-300 uppercase">
            <Crown size={16} aria-hidden="true" />
            <span>{t('question.bossQuestion', null, 'RODADA DE CHEFÃO')}</span>
          </div>

          <div
            className="size-36 shrink-0 rounded-2xl border-4 border-white/40 bg-black/40 shadow-2xl md:size-44"
            style={{
              backgroundImage: `url("${portraitUrl}")`,
              backgroundSize: '200% 200%',
              backgroundPosition: '0% 0%',
              backgroundRepeat: 'no-repeat'
            }}
            aria-hidden="true"
          />

          <div className="space-y-1.5">
            <h2 className="text-3xl font-black tracking-tight text-white drop-shadow md:text-5xl">
              {bossName}
            </h2>
            <p className="text-base font-black tracking-wide text-yellow-300 uppercase md:text-lg">
              {bossPowerName}
            </p>
            {bossPowerDesc && (
              <p className="mx-auto max-w-lg text-sm font-semibold text-white/90 md:text-base">
                {bossPowerDesc}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (stinger.kind === 'minigame') {
    const mg = stinger.miniGame;
    const isLegendary = Boolean(mg.isLegendaryEvent);
    const meta = MINIGAME_META[mg.type] || {
      title: String(mg.name || mg.type || 'MINIGAME').toUpperCase(),
      subtitle: 'Preparem-se no palco!'
    };
    const challengerId = mg.challenger?.id || mg.challengerId;
    const defenderId = mg.defender?.id || mg.targetId;
    const challenger = (stinger.players || []).find((p) => p.id === challengerId) || mg.challenger || null;
    const target = (stinger.players || []).find((p) => p.id === defenderId) || mg.defender || null;

    return (
      <div
        role="status"
        aria-live="polite"

        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-md animate-in fade-in duration-200"
      >
        <div
          className={`relative flex w-full max-w-2xl flex-col items-center gap-4 overflow-hidden rounded-3xl border-4 p-6 text-center shadow-2xl md:p-8 ${
            isLegendary
              ? 'border-amber-400 bg-gradient-to-b from-amber-950/95 via-purple-950/95 to-slate-950/95'
              : 'border-cyan-400 bg-gradient-to-b from-indigo-950/95 via-purple-950/95 to-slate-950/95'
          }`}
        >
          <button
            type="button"
            onClick={dismiss}
            className="self-end rounded-lg border border-white/35 bg-slate-950 px-2.5 py-1 text-xs font-bold text-white"
          >
            {t('ux.skipStinger', null, 'Pular vinheta')}
          </button>
          <div className="inline-flex items-center gap-2 rounded-full border-2 border-white/25 bg-black/50 px-4 py-1 text-xs font-black tracking-widest text-amber-300 uppercase">
            {isLegendary ? (
              <Sparkles size={16} aria-hidden="true" />
            ) : (
              <Swords size={16} aria-hidden="true" />
            )}
            <span>{isLegendary ? 'EVENTO LENDÁRIO' : 'MOMENTO DE DUELO'}</span>
          </div>

          <h2 className="text-3xl font-black tracking-tight text-white drop-shadow md:text-5xl">
            {meta.title}
          </h2>

          {challenger && target && (
            <div className="flex items-center justify-center gap-5 py-1">
              <div className="flex flex-col items-center gap-1.5">
                <AvatarArt character={challenger} mood="maldoso" className="size-20 md:size-24" />
                <span className="max-w-32 truncate text-sm font-black text-white">
                  {challenger.name}
                </span>
              </div>
              <span className="text-3xl font-black italic text-amber-300 drop-shadow md:text-4xl">
                VS
              </span>
              <div className="flex flex-col items-center gap-1.5">
                <AvatarArt character={target} mood="maldoso" className="size-20 md:size-24" />
                <span className="max-w-32 truncate text-sm font-black text-white">
                  {target.name}
                </span>
              </div>
            </div>
          )}

          <p className="max-w-lg text-sm font-semibold text-white/90 md:text-base">
            {meta.subtitle}
          </p>
        </div>
      </div>
    );
  }

  if (stinger.kind === 'grand_final') {
    const [p1, p2] = (stinger.finalists || []).map((id) =>
      stinger.players.find((p) => p.id === id)
    );
    return (
      <div
        role="status"
        aria-live="polite"
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 px-4 backdrop-blur-md animate-in fade-in duration-200"
      >
        <div
          className="relative flex w-full max-w-2xl flex-col items-center gap-4 overflow-hidden rounded-3xl border-4 border-amber-300 bg-gradient-to-b from-fuchsia-950/95 via-purple-950/95 to-slate-950/95 p-6 text-center shadow-2xl md:p-8"
          style={{ boxShadow: '0 0 70px rgba(251, 191, 36, 0.55)' }}
        >
          <button
            type="button"
            onClick={dismiss}
            className="self-end rounded-lg border border-white/35 bg-slate-950 px-2.5 py-1 text-xs font-bold text-white"
          >
            {t('ux.skipStinger', null, 'Pular vinheta')}
          </button>
          <div className="inline-flex items-center gap-2 rounded-full border-2 border-amber-300/60 bg-black/50 px-4 py-1 text-xs font-black tracking-widest text-amber-300 uppercase">
            <Sparkles size={16} aria-hidden="true" />
            <span>{t('show.grandFinal', null, 'TUDO OU NADA')}</span>
          </div>
          <h2 className="text-3xl font-black tracking-tight text-amber-200 drop-shadow md:text-5xl">
            {t('show.grandFinal', null, 'TUDO OU NADA')}
          </h2>
          {p1 && p2 && (
            <div className="flex items-center justify-center gap-5 py-1">
              <div className="flex flex-col items-center gap-1.5">
                <AvatarArt character={p1} mood="maldoso" className="size-20 md:size-24" />
                <span className="max-w-32 truncate text-sm font-black text-white">{p1.name}</span>
                <span className="text-xs font-extrabold text-amber-300 tabular-nums">{p1.score} pts</span>
              </div>
              <span className="text-3xl font-black italic text-amber-300 drop-shadow md:text-4xl">
                VS
              </span>
              <div className="flex flex-col items-center gap-1.5">
                <AvatarArt character={p2} mood="maldoso" className="size-20 md:size-24" />
                <span className="max-w-32 truncate text-sm font-black text-white">{p2.name}</span>
                <span className="text-xs font-extrabold text-amber-300 tabular-nums">{p2.score} pts</span>
              </div>
            </div>
          )}
          <p className="max-w-lg text-sm font-semibold text-amber-100/95 md:text-base">
            {t('show.finalRules', null, '12 segundos · Sem cartas · Quem acertar primeiro leva o troféu!')}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"

      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div className="relative flex w-full max-w-xl flex-col items-center gap-3 overflow-hidden rounded-3xl border-4 border-amber-400 bg-gradient-to-b from-amber-950/95 via-slate-900/95 to-black/95 p-6 text-center shadow-2xl md:p-8">
          <button
            type="button"
            onClick={dismiss}
            className="self-end rounded-lg border border-white/35 bg-slate-950 px-2.5 py-1 text-xs font-bold text-white"
          >
            {t('ux.skipStinger', null, 'Pular vinheta')}
          </button>
        <div className="inline-flex items-center gap-2 rounded-full border-2 border-amber-300/40 bg-black/50 px-4 py-1 text-xs font-black tracking-widest text-amber-300 uppercase">
          <ShoppingBag size={16} aria-hidden="true" />
          <span>PAUSA COMERCIAL</span>
        </div>
        <h2 className="text-3xl font-black tracking-tight text-amber-300 drop-shadow md:text-5xl">
          MERCADOR DO CAOS
        </h2>
        <p className="max-w-md text-sm font-semibold text-white/90 md:text-base">
          Banca aberta! Cartas raras, descontos e Tigrinho liberados!
        </p>
      </div>
    </div>
  );
}
