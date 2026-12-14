import { useEffect, useRef, useState } from 'react';
import { vibrateMobile } from '../../utils/feedback.js';

export function usePhone(room, state, joined) {
  const touch = useRef(null);
  const [tilt, setTilt] = useState(false);
  const [denied, setDenied] = useState(false);
  const playing = joined && room && !['LOBBY','GAME_OVER'].includes(room.phase);
  const active = room?.phase === 'QUESTION' && !room.paused && state?.myAnswer == null &&
    (!room.final || room.final.includes(state?.playerId));
  const end = state?.questionEndTime;
  const clock = useRef(0);
  clock.current = room?.serverNow;

  useEffect(() => {
    if (!playing || !navigator.wakeLock) return;
    let lock, cancelled = false;
    async function acquire() {
      if (document.hidden || (lock && !lock.released)) return;
      try {
        lock = await navigator.wakeLock.request('screen');
        if (cancelled) await lock.release();
      } catch { /* OS power-saving settings take precedence. */ }
    }
    acquire();
    document.addEventListener('visibilitychange', acquire);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', acquire);
      lock?.release().catch(() => {});
    };
  }, [playing]);

  useEffect(() => {
    if (!active || !end) return;
    const ms = end - clock.current;
    const timers = [3000, 2000, 1000].filter(t => ms > t).map(t =>
      setTimeout(() => { if (!document.hidden) vibrateMobile(24); }, ms - t));
    return () => timers.forEach(clearTimeout);
  }, [active, end]);

  useEffect(() => {
    if (state?.myAnswer != null) vibrateMobile(35);
  }, [state?.myAnswer]);

  const attacked = room?.phase === 'QUESTION' && [state?.effects?.ice, state?.effects?.ink,
    state?.effects?.pigeon, state?.tinyText, state?.effects?.halfTime, state?.effects?.shaky].some(Boolean);
  useEffect(() => { if (attacked) vibrateMobile([55, 35, 55]); }, [attacked]);

  const ice = active && state?.effects?.ice && !state?.effects?.iceCleared;
  async function enableTilt() {
    try {
      const ask = window.DeviceOrientationEvent?.requestPermission;
      if (ask && await ask.call(window.DeviceOrientationEvent) !== 'granted') return setDenied(true);
      setTilt(true);
    } catch { setDenied(true); }
  }
  function swipe(onPlay) {
    return {
      onTouchStart: e => { touch.current = e.touches.length === 1 ? e.touches[0] : null; },
      onTouchCancel: () => { touch.current = null; },
      onTouchEnd: e => {
        const start = touch.current, finish = e.changedTouches[0];
        touch.current = null;
        if (!start || !finish) return;
        if (start.clientY - finish.clientY > 70 && Math.abs(start.clientX - finish.clientX) < 36) onPlay();
      }
    };
  }
  return { swipe, ice, tilt, denied, enableTilt };
}

export function useIceTilt(enabled, hit) {
  const callback = useRef(hit);
  callback.current = hit;
  useEffect(() => {
    if (!enabled) return;
    let last = 0, side = 0;
    const onMove = ({ gamma }) => {
      if (document.hidden || !Number.isFinite(gamma) || Math.abs(gamma) < 18 ||
          Math.sign(gamma) === side || Date.now() - last < 180) return;
      last = Date.now();
      side = Math.sign(gamma);
      callback.current();
    };
    window.addEventListener('deviceorientation', onMove);
    return () => window.removeEventListener('deviceorientation', onMove);
  }, [enabled]);
}
