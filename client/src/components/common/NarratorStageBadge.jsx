import { useEffect, useState } from 'react';
import { isReducedMotionActive } from '../../utils/reduceFx.js';

export const NARRATOR_EXPRESSIONS = Object.freeze({
  apresentando: { sheet: 'narrador-sheet.webp', pos: '0% 0%', anim: 'narrator-anim-present', ring: 'border-amber-300/85' },
  deboche:      { sheet: 'narrador-sheet.webp', pos: '100% 0%', anim: 'narrator-anim-laugh', ring: 'border-fuchsia-400/90' },
  chocado:      { sheet: 'narrador-sheet.webp', pos: '0% 100%', anim: 'narrator-anim-shock', ring: 'border-cyan-300/90' },
  tenso:        { sheet: 'narrador-sheet.webp', pos: '100% 100%', anim: 'narrator-anim-tense', ring: 'border-red-400/90' },
  falando:      { sheet: 'narrador-sheet-2.webp', pos: '0% 0%', anim: 'narrator-anim-present', ring: 'border-amber-300/85' },
  aplaudindo:   { sheet: 'narrador-sheet-2.webp', pos: '100% 0%', anim: 'narrator-anim-clap', ring: 'border-emerald-300/90' },
  entediado:    { sheet: 'narrador-sheet-2.webp', pos: '0% 100%', anim: 'narrator-anim-bored', ring: 'border-slate-300/80' },
  malefico:     { sheet: 'narrador-sheet-2.webp', pos: '100% 100%', anim: 'narrator-anim-evil', ring: 'border-purple-400/90' }
});

// Sequência de frames (pose principal ↔ falando/reação) enquanto o Narrador está falando
const TALK_SEQUENCES = Object.freeze({
  apresentando: ['apresentando', 'falando'],
  deboche:      ['deboche', 'falando', 'deboche'],
  chocado:      ['chocado', 'chocado', 'falando'],
  tenso:        ['tenso', 'falando', 'tenso'],
  aplaudindo:   ['aplaudindo', 'falando', 'aplaudindo'],
  entediado:    ['entediado', 'entediado', 'falando'],
  malefico:     ['malefico', 'falando', 'malefico'],
  falando:      ['falando', 'apresentando']
});

export function resolveNarratorMood(publicState, subtitleText = '') {
  const txt = String(subtitleText || '').toLowerCase();
  if (/tokens|roboz[aã]o|teleprompter|lata-velha|cach[eê]/.test(txt)) {
    return 'entediado';
  }
  if (!publicState) return 'apresentando';

  if (publicState.phase === 'GAME_OVER') {
    return 'aplaudindo';
  }
  if (publicState.phase === 'MERCHANT' || publicState.phase === 'MINIGAME_BET') {
    return 'malefico';
  }
  if (publicState.phase === 'REVEAL' && publicState.lastReveal?.breakdown) {
    const breakdown = publicState.lastReveal.breakdown;
    const correctCount = breakdown.filter((b) => b.isCorrect).length;
    if (correctCount === 0) return 'deboche';
    if (breakdown.length >= 2 && correctCount === breakdown.length) return 'chocado';
    if (publicState.lastReveal.bossDefeated) return 'aplaudindo';
  }
  if (publicState.isBossRound || publicState.players?.some((p) => p.matchPoint)) {
    return 'tenso';
  }
  if (publicState.phase === 'MINIGAME_PLAY') {
    return 'tenso';
  }
  return 'apresentando';
}

export function NarratorStageBadge({
  speaker = '',
  text = '',
  publicState,
  speaking = true,
  className = 'size-12 md:size-14'
}) {
  const isRobozao = /roboz[aã]o/i.test(String(speaker || ''));
  const baseUrl = import.meta.env.BASE_URL;
  const primaryMood = resolveNarratorMood(publicState, text);
  const [frameIdx, setFrameIdx] = useState(0);

  useEffect(() => {
    setFrameIdx(0);
    if (isRobozao || !speaking || isReducedMotionActive()) return undefined;
    const seq = TALK_SEQUENCES[primaryMood] || TALK_SEQUENCES.apresentando;
    if (seq.length <= 1) return undefined;
    const timer = setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % seq.length);
    }, 260);
    return () => clearInterval(timer);
  }, [isRobozao, speaking, primaryMood, text]);

  if (isRobozao) {
    return (
      <img
        src={`${baseUrl}assets/narrator/robozao.webp`}
        alt="Robozão da Produção"
        width={64}
        height={64}
        loading="lazy"
        decoding="async"
        className={`${className} narrator-anim-robot shrink-0 rounded-xl border-2 border-cyan-300/90 bg-slate-950 object-cover shadow-lg`}
      />
    );
  }

  const seq = TALK_SEQUENCES[primaryMood] || TALK_SEQUENCES.apresentando;
  const activeKey = seq[frameIdx % seq.length] || primaryMood;
  const expr = NARRATOR_EXPRESSIONS[activeKey] || NARRATOR_EXPRESSIONS.apresentando;
  const primaryExpr = NARRATOR_EXPRESSIONS[primaryMood] || NARRATOR_EXPRESSIONS.apresentando;

  return (
    <div
      role="img"
      aria-label={`Narrador (${primaryMood})`}
      className={`${className} ${primaryExpr.anim} shrink-0 rounded-xl border-2 ${primaryExpr.ring} bg-slate-950 shadow-lg`}
      style={{
        backgroundImage: `url("${baseUrl}assets/narrator/${expr.sheet}")`,
        backgroundSize: '200% 200%',
        backgroundPosition: expr.pos,
        backgroundRepeat: 'no-repeat'
      }}
    />
  );
}
