const MOOD_POSITIONS = Object.freeze({
  apresentando: '0% 0%',
  deboche: '100% 0%',
  chocado: '0% 100%',
  tenso: '100% 100%'
});

export function resolveNarratorMood(publicState) {
  if (!publicState) return 'apresentando';
  if (publicState.isBossRound || publicState.players?.some((p) => p.matchPoint)) {
    return 'tenso';
  }
  if (publicState.phase === 'REVEAL' && publicState.lastReveal?.breakdown) {
    const breakdown = publicState.lastReveal.breakdown;
    const correctCount = breakdown.filter((b) => b.isCorrect).length;
    if (correctCount === 0) return 'deboche';
    if (breakdown.length >= 2 && correctCount === breakdown.length) return 'chocado';
  }
  if (publicState.phase === 'MINIGAME_BET' || publicState.phase === 'MINIGAME_PLAY') {
    return 'tenso';
  }
  return 'apresentando';
}

export function NarratorStageBadge({ speaker = '', publicState, className = 'size-12 md:size-14' }) {
  const isRobozao = /roboz[aã]o/i.test(String(speaker || ''));
  const baseUrl = import.meta.env.BASE_URL;

  if (isRobozao) {
    return (
      <img
        src={`${baseUrl}assets/narrator/robozao.webp`}
        alt="Robozão da Produção"
        width={64}
        height={64}
        loading="lazy"
        decoding="async"
        className={`${className} shrink-0 rounded-xl border-2 border-cyan-300/80 bg-slate-950 object-cover shadow-lg`}
      />
    );
  }

  const mood = resolveNarratorMood(publicState);
  const bgPosition = MOOD_POSITIONS[mood] || MOOD_POSITIONS.apresentando;

  return (
    <div
      role="img"
      aria-label="Narrador do Quiz do Caos"
      className={`${className} shrink-0 rounded-xl border-2 border-amber-300/80 bg-slate-950 shadow-lg`}
      style={{
        backgroundImage: `url("${baseUrl}assets/narrator/narrador-sheet.webp")`,
        backgroundSize: '200% 200%',
        backgroundPosition: bgPosition,
        backgroundRepeat: 'no-repeat'
      }}
    />
  );
}
