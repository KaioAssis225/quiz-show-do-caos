import React, { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../context/I18nContext.jsx';
import { soundEngine } from '../../utils/soundEngine.js';

export function CountdownBadge({
  endTime,
  serverNow,
  paused = false,
  pausedRemainingMs = 0,
  phase = '',
  urgentSound = false,
  announceUrgency = false
}) {
  const { t } = useI18n();
  const [secondsLeft, setSecondsLeft] = useState(0);
  const lastTickSecRef = useRef(null);

  useEffect(() => {
    lastTickSecRef.current = null;
    if (paused) {
      setSecondsLeft(Math.max(0, Math.ceil((Number(pausedRemainingMs) || 0) / 1000)));
      return undefined;
    }
    if (!endTime) {
      setSecondsLeft(0);
      return undefined;
    }
    const offset = serverNow ? Date.now() - serverNow : 0;

    const update = () => {
      const remaining = Math.max(0, Math.ceil((endTime - (Date.now() - offset)) / 1000));
      setSecondsLeft(remaining);
    };

    update();
    const id = setInterval(update, 250);
    return () => clearInterval(id);
  }, [endTime, serverNow, paused, pausedRemainingMs]);

  const isQuestion = phase === 'QUESTION';
  const soundActive = Boolean(urgentSound || isQuestion);

  useEffect(() => {
    if (!soundActive) {
      lastTickSecRef.current = null;
      return undefined;
    }

    const canEmitAudio = !paused && soundEngine.getRole() !== 'phone';
    const inUrgentWindow = !paused && secondsLeft <= 5 && secondsLeft >= 1;

    if (inUrgentWindow && canEmitAudio) {
      if (isQuestion) {
        soundEngine.setTensionLevel(1);
      }
      if (lastTickSecRef.current !== secondsLeft) {
        lastTickSecRef.current = secondsLeft;
        soundEngine.playUrgentTick(secondsLeft);
      }
    } else {
      if (secondsLeft > 5 || secondsLeft <= 0 || paused) {
        lastTickSecRef.current = null;
      }
      if (isQuestion) {
        soundEngine.setTensionLevel(0);
      }
    }

    return undefined;
  }, [soundActive, isQuestion, paused, secondsLeft]);

  useEffect(() => {
    if (!isQuestion) return undefined;
    return () => soundEngine.setTensionLevel(0);
  }, [isQuestion]);

  const urgent = !paused && secondsLeft > 0 && secondsLeft <= 5;

  return (
    <>
      <div
        role="timer"
        aria-label={t('ux.clock', null, 'Tempo restante')}
        className={`px-4 py-1.5 rounded-2xl border-3 font-black text-xl md:text-2xl tabular-nums telop-text transition-transform ${
          paused
            ? 'bg-gradient-to-b from-slate-700 to-slate-900 border-amber-300 text-amber-200'
            : urgent
              ? 'bg-gradient-to-b from-red-500 to-red-800 border-yellow-300 scale-110 glow-pulse'
              : 'bg-gradient-to-b from-amber-500 to-red-700 border-yellow-300'
        }`}
      >
        {paused ? '⏸' : '⏱'} {secondsLeft}s
      </div>
      {announceUrgency && (
        <span role="status" className="sr-only">
          {urgent && secondsLeft === 5 ? t('ux.fiveSeconds', null, 'Faltam cinco segundos.') : ''}
        </span>
      )}
    </>
  );
}
