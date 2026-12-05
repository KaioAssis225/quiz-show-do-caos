import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../../utils/soundEngine.js';

const STATIC_OFFSETS = [
  { x: 0, y: 0 },
  { x: 0, y: 0 },
  { x: 0, y: 0 },
  { x: 0, y: 0 }
];

function computeRemainingMs({
  active,
  untilMs,
  inQuestion,
  serverNow,
  questionEndTime,
  effectiveQuestionTime,
  enteredAt
}) {
  if (!inQuestion || !active || !untilMs || untilMs <= 0) return 0;
  const now = Date.now();
  const offset = serverNow ? now - serverNow : 0;
  const nowServer = now - offset;

  if (untilMs > 1e12) {
    return Math.max(0, untilMs - nowServer);
  }

  const questionStartServer =
    questionEndTime && effectiveQuestionTime
      ? questionEndTime - effectiveQuestionTime * 1000
      : enteredAt - offset;

  return Math.max(0, questionStartServer + untilMs - nowServer);
}

export function useQuestionEffects({
  socket,
  code,
  publicState,
  privateState,
  onError
}) {
  const phase = publicState?.phase;
  const round = publicState?.round;
  const roomCode = publicState?.code || code;
  const inQuestion = phase === 'QUESTION';
  const playerId = privateState?.playerId || null;
  const hasAnswered = privateState?.myAnswer !== null && privateState?.myAnswer !== undefined;
  const canInteractQuestion = Boolean(inQuestion && playerId && !hasAnswered);
  const phaseKey = `${roomCode || ''}:${round || 0}:${phase || ''}`;

  const enteredQuestionRef = useRef({ key: '', at: Date.now() });
  if (enteredQuestionRef.current.key !== phaseKey) {
    enteredQuestionRef.current = { key: phaseKey, at: Date.now() };
  }

  const [, setClockTick] = useState(0);
  const [runawayOffsets, setRunawayOffsets] = useState(STATIC_OFFSETS);
  const [flashlightPos, setFlashlightPos] = useState({ x: 50, y: 45 });
  const [slowCharge, setSlowCharge] = useState(null); // { optionIndex, startedAt, requiredMs }
  const [slowProgress, setSlowProgress] = useState(0);
  const [slippedOptionIdx, setSlippedOptionIdx] = useState(null);
  const [butterSlippedNotice, setButterSlippedNotice] = useState(false);
  const [secondChanceNotice, setSecondChanceNotice] = useState(false);

  const slowChargeTimerRef = useRef(null);
  const chargeSessionRef = useRef(0);

  const clearSlowCharge = useCallback(() => {
    chargeSessionRef.current += 1;
    if (slowChargeTimerRef.current) {
      clearTimeout(slowChargeTimerRef.current);
      slowChargeTimerRef.current = null;
    }
    setSlowCharge(null);
    setSlowProgress(0);
  }, []);

  // Reset transientes ao trocar de fase/rodada
  useEffect(() => {
    clearSlowCharge();
    setRunawayOffsets(STATIC_OFFSETS);
    setFlashlightPos({ x: 50, y: 45 });
    setSlippedOptionIdx(null);
    setButterSlippedNotice(false);
    setSecondChanceNotice(false);
  }, [phaseKey, clearSlowCharge]);

  // Fila determinística dos 4 overlays bloqueantes em QUESTION
  const showIce = Boolean(
    canInteractQuestion && privateState?.effects?.ice && !privateState?.effects?.iceCleared
  );
  const showInk = Boolean(
    canInteractQuestion && !showIce && privateState?.effects?.ink && !privateState?.effects?.inkCleared
  );
  const showPigeon = Boolean(
    canInteractQuestion &&
      !showIce &&
      !showInk &&
      privateState?.pigeon?.active &&
      !privateState?.pigeon?.cleared
  );
  const showPopups = Boolean(
    canInteractQuestion &&
      !showIce &&
      !showInk &&
      !showPigeon &&
      privateState?.fakePopups?.active &&
      !privateState?.fakePopups?.cleared
  );
  const isBlockedByOverlay = showIce || showInk || showPigeon || showPopups;

  // Limpa carregamento lento se bloqueado, já respondeu ou limpou via clean_wipe
  useEffect(() => {
    if (!canInteractQuestion || isBlockedByOverlay || !privateState?.slowMotion?.active) {
      clearSlowCharge();
    }
  }, [canInteractQuestion, isBlockedByOverlay, privateState?.slowMotion?.active, clearSlowCharge]);

  const flashlightRemainingMs = computeRemainingMs({
    active: canInteractQuestion && Boolean(privateState?.flashlight?.active),
    untilMs: privateState?.flashlight?.untilMs || 0,
    inQuestion,
    serverNow: publicState?.serverNow,
    questionEndTime: privateState?.questionEndTime,
    effectiveQuestionTime: privateState?.effectiveQuestionTime,
    enteredAt: enteredQuestionRef.current.at
  });

  const runawayRemainingMs = computeRemainingMs({
    active: canInteractQuestion && Boolean(privateState?.runaway?.active),
    untilMs: privateState?.runaway?.untilMs || 0,
    inQuestion,
    serverNow: publicState?.serverNow,
    questionEndTime: privateState?.questionEndTime,
    effectiveQuestionTime: privateState?.effectiveQuestionTime,
    enteredAt: enteredQuestionRef.current.at
  });

  const mirrorRemainingMs = computeRemainingMs({
    active: canInteractQuestion && Boolean(privateState?.mirrorRoom?.active),
    untilMs: privateState?.mirrorRoom?.untilMs || 0,
    inQuestion,
    serverNow: publicState?.serverNow,
    questionEndTime: privateState?.questionEndTime,
    effectiveQuestionTime: privateState?.effectiveQuestionTime,
    enteredAt: enteredQuestionRef.current.at
  });

  const studioBlackoutRemainingMs = computeRemainingMs({
    active: Boolean(publicState?.roundEffects?.studioBlackout),
    untilMs: publicState?.roundEffects?.studioBlackoutUntilMs || 0,
    inQuestion,
    serverNow: publicState?.serverNow,
    questionEndTime: privateState?.questionEndTime,
    effectiveQuestionTime: privateState?.effectiveQuestionTime,
    enteredAt: enteredQuestionRef.current.at
  });

  const flashlightActive = flashlightRemainingMs > 0;
  const runawayActive = runawayRemainingMs > 0;
  const mirrorRoomActive = mirrorRemainingMs > 0;
  const studioBlackoutActive = studioBlackoutRemainingMs > 0;

  // Despertadores exatos para expirar cada efeito temporizado no teto do servidor
  useEffect(() => {
    if (!inQuestion) return undefined;
    const timeouts = [];
    const positives = [
      flashlightRemainingMs,
      runawayRemainingMs,
      mirrorRemainingMs,
      studioBlackoutRemainingMs
    ].filter((ms) => ms > 0);

    for (const ms of positives) {
      timeouts.push(setTimeout(() => setClockTick((t) => t + 1), ms + 30));
    }

    let interval = null;
    if (positives.length > 0) {
      interval = setInterval(() => setClockTick((t) => t + 1), 250);
    }

    return () => {
      timeouts.forEach(clearTimeout);
      if (interval) clearInterval(interval);
    };
  }, [
    inQuestion,
    flashlightRemainingMs > 0,
    runawayRemainingMs > 0,
    mirrorRemainingMs > 0,
    studioBlackoutRemainingMs > 0,
    privateState?.flashlight?.untilMs,
    privateState?.runaway?.untilMs,
    privateState?.mirrorRoom?.untilMs,
    publicState?.roundEffects?.studioBlackoutUntilMs
  ]);

  // Movimento seguro dentro dos limites da grade para runaway_button
  useEffect(() => {
    if (!runawayActive || isBlockedByOverlay) {
      setRunawayOffsets(STATIC_OFFSETS);
      return undefined;
    }

    const stepOffsets = () => {
      setRunawayOffsets(
        Array.from({ length: 4 }, () => ({
          x: Math.round((Math.random() * 2 - 1) * 12),
          y: Math.round((Math.random() * 2 - 1) * 8)
        }))
      );
    };

    stepOffsets();
    const id = setInterval(stepOffsets, 450);
    return () => clearInterval(id);
  }, [runawayActive, isBlockedByOverlay]);

  // Progresso visual suave de slow_motion
  useEffect(() => {
    if (!slowCharge) return undefined;
    const id = setInterval(() => {
      const elapsed = Date.now() - slowCharge.startedAt;
      const pct = Math.min(100, Math.round((elapsed / slowCharge.requiredMs) * 100));
      setSlowProgress(pct);
    }, 35);
    return () => clearInterval(id);
  }, [slowCharge]);

  // Ordem das alternativas (shakyOrder + mirrorRoom degradado)
  const effectiveOptionOrder = useMemo(() => {
    const base = Array.isArray(privateState?.effects?.shakyOrder)
      ? privateState.effects.shakyOrder
      : [0, 1, 2, 3];
    if (
      mirrorRoomActive &&
      privateState?.mirrorRoom?.degraded &&
      Array.isArray(privateState?.mirrorRoom?.order)
    ) {
      return privateState.mirrorRoom.order.map((pos) => base[pos] ?? pos);
    }
    return base;
  }, [
    privateState?.effects?.shakyOrder,
    mirrorRoomActive,
    privateState?.mirrorRoom?.degraded,
    privateState?.mirrorRoom?.order
  ]);

  const shouldMirrorFlip = Boolean(
    mirrorRoomActive && !privateState?.mirrorRoom?.degraded
  );

  // Lanterna por pointer
  const handleFlashlightPointer = useCallback((e) => {
    if (!flashlightActive) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setFlashlightPos({ x, y });
  }, [flashlightActive]);

  const submitAnswerDirect = useCallback(
    (idx) => {
      if (!socket || !canInteractQuestion) return;
      onError?.('');
      soundEngine.playClick();
      socket.emit('player:answer', { code: roomCode, playerId, optionIndex: idx }, (res) => {
        if (res?.slipped) {
          soundEngine.playSabotage();
          clearSlowCharge();
          setSlippedOptionIdx(idx);
          setButterSlippedNotice(true);
          setTimeout(() => {
            setSlippedOptionIdx((cur) => (cur === idx ? null : cur));
          }, 480);
          return;
        }
        if (res?.secondChanceTriggered) {
          soundEngine.playWrong();
          clearSlowCharge();
          setSecondChanceNotice(true);
          return;
        }
        if (res?.error) {
          clearSlowCharge();
          soundEngine.playWrong();
          onError?.(res.error);
        }
      });
    },
    [socket, canInteractQuestion, roomCode, playerId, onError, clearSlowCharge]
  );

  const handleOptionClick = useCallback(
    (idx) => {
      if (!canInteractQuestion || isBlockedByOverlay) return;
      if (privateState?.effects?.eliminatedOptions?.includes(idx)) return;

      if (privateState?.slowMotion?.active) {
        if (slowCharge?.optionIndex === idx) return;

        onError?.('');
        soundEngine.playClick();
        clearSlowCharge();
        const sessionId = chargeSessionRef.current;
        const fallbackMs = privateState.slowMotion.requiredMs || 1400;
        const startedAt = Date.now();
        setSlowCharge({ optionIndex: idx, startedAt, requiredMs: fallbackMs });

        socket.emit('player:startSlowCharge', { code: roomCode, playerId, optionIndex: idx }, (res) => {
          if (chargeSessionRef.current !== sessionId) return;
          if (res?.error) {
            clearSlowCharge();
            soundEngine.playWrong();
            onError?.(res.error);
            return;
          }
          const reqMs = res?.requiredMs || fallbackMs;
          const elapsedSinceStart = Date.now() - startedAt;
          const waitMore = Math.max(50, reqMs + 50 - elapsedSinceStart);
          setSlowCharge({ optionIndex: idx, startedAt, requiredMs: reqMs });

          slowChargeTimerRef.current = setTimeout(() => {
            if (chargeSessionRef.current !== sessionId) return;
            submitAnswerDirect(idx);
          }, waitMore);
        });
        return;
      }

      submitAnswerDirect(idx);
    },
    [
      canInteractQuestion,
      isBlockedByOverlay,
      privateState?.effects?.eliminatedOptions,
      privateState?.slowMotion?.active,
      privateState?.slowMotion?.requiredMs,
      slowCharge?.optionIndex,
      onError,
      clearSlowCharge,
      socket,
      roomCode,
      playerId,
      submitAnswerDirect
    ]
  );

  const hasActiveVisualDebuff = Boolean(
    canInteractQuestion &&
      ((privateState?.effects?.ice && !privateState?.effects?.iceCleared) ||
        (privateState?.effects?.ink && !privateState?.effects?.inkCleared) ||
        (privateState?.pigeon?.active && !privateState?.pigeon?.cleared) ||
        (privateState?.fakePopups?.active && !privateState?.fakePopups?.cleared) ||
        flashlightActive ||
        runawayActive ||
        privateState?.cracked ||
        privateState?.tinyText ||
        privateState?.tvStatic ||
        privateState?.chaosSiren ||
        (privateState?.fakeHint !== null && privateState?.fakeHint !== undefined) ||
        (privateState?.butterFingers?.active && !privateState?.butterFingers?.slipped) ||
        privateState?.slowMotion?.active ||
        privateState?.effects?.shaky ||
        mirrorRoomActive ||
        privateState?.questionOverride?.reason === 'babel' ||
        (publicState?.roundEffects?.bossLanguage &&
          !privateState?.effects?.diplomaticImmunity &&
          !privateState?.effects?.divineArmor &&
          !privateState?.effects?.bossLanguageCleansed))
  );

  return {
    showIce,
    showInk,
    showPigeon,
    showPopups,
    isBlockedByOverlay,
    flashlightActive,
    flashlightRemainingMs,
    flashlightPos,
    handleFlashlightPointer,
    runawayActive,
    runawayOffsets: runawayActive && !isBlockedByOverlay ? runawayOffsets : STATIC_OFFSETS,
    mirrorRoomActive,
    mirrorRemainingMs,
    shouldMirrorFlip,
    studioBlackoutActive,
    studioBlackoutRemainingMs,
    effectiveOptionOrder,
    slowCharge,
    slowProgress,
    slippedOptionIdx,
    butterSlippedNotice,
    secondChanceNotice,
    hasActiveVisualDebuff,
    handleOptionClick
  };
}
