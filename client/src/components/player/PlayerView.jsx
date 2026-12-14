import { ShowPanel } from '../common/ShowPanel.jsx';
import { usePhone, useIceTilt } from './usePhone.js';
import { MatchRecap } from '../common/MatchRecap.jsx';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { PLAYER_SESSION_KEY, readPlayerSession } from '../../utils/playerSession.js';
import { Award, Check, Eye, EyeOff, Sparkles, Trophy } from 'lucide-react';
import { useSocket } from '../../context/SocketContext.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { AVATARS } from '../../utils/avatars.js';
import { triggerShake, vibrateMobile } from '../../utils/feedback.js';
import { phaseToLighting } from '../../utils/lighting.js';
import { isReducedMotionActive } from '../../utils/reduceFx.js';
import { AvatarArt } from '../common/AvatarArt.jsx';
import '../common/matchFinale.css';
import { AudioMixerPopover, readRemoteAudioEnabled } from '../common/AudioMixerPopover.jsx';
import { BossRoundBanner } from '../common/BossRoundBanner.jsx';
import { CardArt, getCardFrameMeta } from '../common/CardArt.jsx';
import { CardBack } from '../common/CardBack.jsx';
import { CardPreviewTrigger } from '../common/CardPreviewTrigger.jsx';
import { CountdownBadge } from '../common/CountdownBadge.jsx';
import { DifficultyBadge } from '../common/DifficultyBadge.jsx';
import { FirstTimeTip } from '../common/FirstTimeTip.jsx';
import { RaceBar } from '../common/RaceBar.jsx';
import { TigrinhoPanel } from '../common/TigrinhoPanel.jsx';
import { MerchantDiscardDialog, MerchantPurchase } from '../common/MerchantPurchase.jsx';
import { MiniGameArena } from '../common/MiniGameArena.jsx';
import { hasSeenTip, markTipSeen } from '../../utils/seenTips.js';
import { MinigameInk } from './MinigameInk.jsx';
import { MinigameIce } from './MinigameIce.jsx';
import { MinigamePigeon } from './MinigamePigeon.jsx';
import { MinigamePopups } from './MinigamePopups.jsx';
import {
  ChaosSirenOverlay,
  CrackedScreenOverlay,
  FlashlightOverlay,
  TvStaticOverlay
} from './QuestionChaosOverlays.jsx';
import { useQuestionEffects } from './useQuestionEffects.js';
import {
  getActiveStatusBadges,
  getAllowedDirectorThemes,
  getEffectiveMerchantPrice,
  getNormalHandCards
} from './cardHelpers.js';
import { soundEngine } from '../../utils/soundEngine.js';
import { PlayerEntry, PlayerLobby } from '../menu/PlayerMenu.jsx';
import { isRoomCode, normalizeRoomCode } from '../../../../shared/roomCode.mjs';
import { MenuBack, MenuFrame, MenuStatus } from '../menu/MenuFrame.jsx';


const AWARD_ICONS = {
  top_saboteur: '😈',
  speed_king: '⚡',
  official_debtor: '💸',
  boss_survivor: '🐉',
  iron_shield: '🛡️',
  card_shark: '🦈',
  crowd_favorite: '🌟'
};

function getTargetSealIcon(targetType) {
  if (targetType === 'single') return '🎯';
  if (targetType === 'global') return '🌍';
  return '🙋';
}

function formatAwardDesc(t, award) {
  const raw = t(
    `awards.${award.awardId}.desc`,
    award.count != null ? { count: award.count } : null,
    ''
  );
  if (!raw) return '';
  if (award.count != null) return raw;
  return raw.replace(/\s*[(\uFF08][^)\uFF09]*\{count\}[^)\uFF09]*[)\uFF09]/g, '').trim();
}

export function PlayerView({ demo = false, initialCode = '', onBack }) {
  const { socket, connected, connectionId, publicState, setPublicState, privateState, setPrivateState } = useSocket();
  const { language, t, tTheme, tCard, syncRoomLanguage, reduceFx, toggleReduceFx } = useI18n();
  const { account, token: authToken } = useAuth();

  const [codeInput, setCodeInput] = useState(() => normalizeRoomCode(initialCode));
  const [codeTouched, setCodeTouched] = useState(false);
  const [nameInput, setNameInput] = useState(() => account?.displayName || '');

  useEffect(() => {
    if (account?.displayName && !nameInput.trim()) {
      setNameInput(account.displayName);
    }
  }, [account?.displayName]);
  const [selectedAvatar, setSelectedAvatar] = useState(AVATARS[0]);
  const [joined, setJoined] = useState(false);
  const phone = usePhone(publicState, privateState, joined);
  const watching = Boolean(publicState?.final && !publicState.final.includes(privateState?.playerId));
  const [errorMsg, setErrorMsg] = useState('');
  const currentSession = useRef(null);
  const playerRootRef = useRef(null);
  const prevHandIdsRef = useRef(new Set());
  const prevRevealKeyRef = useRef('');
  const prevMyAnswerRef = useRef(null);
  const prevSabotageRoundKeyRef = useRef('');
  const prevButterNoticeRef = useRef(false);

  // Estados de interação por fase
  const [vetoSelected, setVetoSelected] = useState([]);
  const [selectedCardId, setSelectedCardId] = useState(null);
  const [selectedTargetId, setSelectedTargetId] = useState(null);
  const [selectedDirectorTheme, setSelectedDirectorTheme] = useState('');
  const [selectedCloneSourceId, setSelectedCloneSourceId] = useState('');
  const [pendingBuyStockId, setPendingBuyStockId] = useState(null);
  const [selectedDiscardIds, setSelectedDiscardIds] = useState([]);
  const pendingOfferSold = publicState?.merchantStock?.some(
    (offer) => offer.stockId === pendingBuyStockId && offer.sold
  );
  useEffect(() => {
    if (pendingOfferSold) {
      setPendingBuyStockId(null);
      setSelectedDiscardIds([]);
    }
  }, [pendingOfferSold]);
  const [merchantTab, setMerchantTab] = useState('cards'); // 'cards' | 'tigrinho'
  const [focusedMerchantStockId, setFocusedMerchantStockId] = useState(null);
  const [flipInCardIds, setFlipInCardIds] = useState([]);
  const [readySent, setReadySent] = useState(false);
  const [targetSaturatedShake, setTargetSaturatedShake] = useState(false);
  const [dismissedTips, setDismissedTips] = useState({});

  useEffect(() => {
    if (publicState?.phase === 'MERCHANT' || publicState?.phase === 'GAME_OVER') {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [publicState?.phase]);

  const shouldShowTip = useCallback(
    (tipId) => Boolean(tipId && !dismissedTips[tipId] && !hasSeenTip(tipId)),
    [dismissedTips]
  );

  const dismissTip = useCallback((tipId) => {
    markTipSeen(tipId);
    setDismissedTips((prev) => ({ ...prev, [tipId]: true }));
  }, []);

  const formatServerError = useCallback(
    (err) => {
      if (err === 'paused') return t('errors.paused', null, 'A partida está pausada.');
      if (err === 'targetSaturated') {
        return t(
          'errors.targetSaturated',
          null,
          'Alvo blindado! Máximo de 2 sabotagens diretas por rodada atingido.'
        );
      }
      return err;
    },
    [t]
  );

  const triggerSaturatedFeedback = useCallback(() => {
    setTargetSaturatedShake(true);
    setErrorMsg(
      t(
        'errors.targetSaturated',
        null,
        'Alvo blindado! Máximo de 2 sabotagens diretas por rodada atingido.'
      )
    );
    soundEngine.playMicroSfx('ui_denied');
    setTimeout(() => setTargetSaturatedShake(false), 450);
  }, [t]);

  // Dual-screen audio role ('phone' by default, 'remote' if saved in localStorage)
  useEffect(() => {
    soundEngine.setRole(readRemoteAudioEnabled() ? 'remote' : 'phone');
    return () => {
      soundEngine.setTensionLevel(0);
      soundEngine.stopTigrinhoSpin();
      soundEngine.stopBGM(180);
    };
  }, []);

  // Keep adaptive phase track state synced (muted on 'phone', audible if user enables 'remote')
  useEffect(() => {
    if (!joined || !publicState?.phase) {
      soundEngine.setTensionLevel(0);
      soundEngine.stopBGM(180);
      return undefined;
    }
    if (publicState.phase !== 'QUESTION') {
      soundEngine.setTensionLevel(0);
    }
    const isBlindClockPlay =
      publicState.phase === 'MINIGAME_PLAY' && publicState.miniGame?.type === 'blind_clock';
    soundEngine.setPhaseMusic(publicState.phase, {
      isBossRound: Boolean(publicState.isBossRound),
      minigameId: isBlindClockPlay ? undefined : publicState.miniGame?.type
    });
    if (isBlindClockPlay) {
      const blindTimer = setTimeout(() => {
        soundEngine.muteBGMForBlindClock();
      }, 1800);
      return () => clearTimeout(blindTimer);
    }
    return undefined;
  }, [joined, publicState?.phase, publicState?.isBossRound, publicState?.miniGame?.type]);

  const demoConnection = useRef(null);
  useEffect(() => {
    if (!demo || !socket || !connectionId || demoConnection.current === connectionId) return;
    demoConnection.current = connectionId;
    socket.timeout(8000).emit('player:demo', { language }, (err, res) => {
      if (socket.id !== connectionId) return;
      if (err || !res?.ok) {
        setErrorMsg(t('error'));
        return;
      }
      setPublicState(res.publicState);
      setPrivateState(res.privateState);
      setJoined(true);
    });
  }, [demo, socket, connectionId, language, t, setPublicState, setPrivateState]);

  // O token restaura a identidade sempre que a conexão muda.
  useEffect(() => {
    if (demo || !socket || !connectionId) return;
    const saved = currentSession.current || readPlayerSession();
    const targetCode = normalizeRoomCode(initialCode);
    if (!isRoomCode(saved?.code) || !saved?.token || (!currentSession.current && targetCode && saved.code !== targetCode)) {
      setJoined(false);
      return;
    }

    let active = true;
    socket.emit('player:join', { code: saved.code, token: saved.token, authToken }, (res) => {
      if (!active || socket.id !== connectionId) return;
      if (res?.ok) {
        currentSession.current = saved;
        setCodeInput(res.code);
        setPublicState(res.publicState);
        setPrivateState(res.privateState);
        setJoined(true);
        setErrorMsg('');
      } else {
        currentSession.current = null;
        localStorage.removeItem(PLAYER_SESSION_KEY);
        setPublicState(null);
        setPrivateState(null);
        setJoined(false);
        setErrorMsg(res?.errorKey ? t(res.errorKey, res.errorParams) : res?.error || t('lobby.sessionExpired'));
      }
    });
    return () => { active = false; };
  }, [demo, socket, connectionId, initialCode, setPublicState, setPrivateState, t]);

  // Sincroniza idioma exibido com o idioma da sala quando conectado
  useEffect(() => {
    if (joined && publicState?.language) {
      syncRoomLanguage(publicState.language);
    } else if (!joined) {
      syncRoomLanguage(null);
    }
  }, [joined, publicState?.language, syncRoomLanguage]);

  useEffect(() => () => syncRoomLanguage(null), [syncRoomLanguage]);

  // Limpa modais pendentes de compra e estado Pronto se trocar de fase/rodada
  useEffect(() => {
    setReadySent(false);
    setErrorMsg('');
    if (publicState?.phase !== 'MERCHANT') {
      setPendingBuyStockId(null);
      setSelectedDiscardIds([]);
    }
  }, [publicState?.code, publicState?.round, publicState?.phase]);

  const handleQuestionError = useCallback(
    (msg) => {
      if (msg) {
        soundEngine.playMicroSfx('ui_denied');
        setErrorMsg(formatServerError(msg));
      } else {
        setErrorMsg('');
      }
    },
    [formatServerError]
  );

  const qEffects = useQuestionEffects({
    socket,
    code: publicState?.code || codeInput,
    publicState,
    privateState,
    onError: handleQuestionError
  });

  // Micro-SFX: tactile lock when answer transitions from null -> selected in QUESTION
  useEffect(() => {
    const curAnswer = privateState?.myAnswer ?? null;
    const prevAnswer = prevMyAnswerRef.current;
    prevMyAnswerRef.current = curAnswer;
    if (
      joined &&
      publicState?.phase === 'QUESTION' &&
      prevAnswer === null &&
      curAnswer !== null
    ) {
      soundEngine.playMicroSfx('answer_lock');
    }
  }, [joined, publicState?.phase, privateState?.myAnswer]);

  // Micro-SFX: sabotage impact when receiving active debuffs or butter-fingers slip
  useEffect(() => {
    if (!joined) {
      prevSabotageRoundKeyRef.current = '';
      return;
    }
    const phase = publicState?.phase;
    if (phase !== 'QUESTION_READING' && phase !== 'QUESTION') {
      prevButterNoticeRef.current = false;
      return;
    }
    const hasPreSabotage = Boolean(
      privateState?.effects?.ice ||
        privateState?.effects?.ink ||
        privateState?.pigeon?.active ||
        privateState?.fakePopups?.active
    );
    const sabotageKey = `${publicState?.code || ''}:${publicState?.round || 0}`;
    if ((hasPreSabotage || qEffects.hasActiveVisualDebuff) && prevSabotageRoundKeyRef.current !== sabotageKey) {
      prevSabotageRoundKeyRef.current = sabotageKey;
      soundEngine.playMicroSfx('sabotage_hit');
    }
  }, [
    joined,
    publicState?.code,
    publicState?.round,
    publicState?.phase,
    privateState?.effects?.ice,
    privateState?.effects?.ink,
    privateState?.pigeon?.active,
    privateState?.fakePopups?.active,
    qEffects.hasActiveVisualDebuff
  ]);

  useEffect(() => {
    if (qEffects.butterSlippedNotice && !prevButterNoticeRef.current) {
      soundEngine.playMicroSfx('sabotage_hit');
    }
    prevButterNoticeRef.current = Boolean(qEffects.butterSlippedNotice);
  }, [qEffects.butterSlippedNotice]);

  const handleReady = useCallback(() => {
    if (!socket || !joined || readySent) return;
    if (publicState?.phase !== 'PREPARATION' && publicState?.phase !== 'MERCHANT') return;
    if (publicState?.paused) {
      soundEngine.playMicroSfx('ui_denied');
      setErrorMsg(t('pace.errPaused', null, 'A partida está pausada no momento.'));
      return;
    }
    soundEngine.playMicroSfx('click');
    socket.emit('player:ready', {}, (res) => {
      if (res?.error) {
        soundEngine.playMicroSfx('ui_denied');
        setErrorMsg(formatServerError(res.error));
        return;
      }
      setReadySent(true);
    });
  }, [socket, joined, readySent, publicState?.phase, publicState?.paused, t, formatServerError]);

  useEffect(() => {
    if (!joined) return undefined;
    if (publicState?.phase !== 'PREPARATION' && publicState?.phase !== 'MERCHANT') return undefined;
    const onKeyDown = (e) => {
      if (e.key !== 'Enter' || e.isComposing || pendingBuyStockId) return;
      const tag = e.target?.tagName?.toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return;
      e.preventDefault();
      handleReady();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [joined, publicState?.phase, pendingBuyStockId, handleReady]);

  // Atalhos de teclado 1–4 em QUESTION e Espaço no Relógio Cego
  useEffect(() => {
    if (!joined) return undefined;
    const onKeyDown = (e) => {
      if (e.defaultPrevented || e.isComposing || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
      const target = e.target;
      const tag = target?.tagName?.toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable || target?.closest?.('[role="dialog"], dialog')) return;

      if (
        publicState?.phase === 'QUESTION' &&
        !watching && !qEffects.isBlockedByOverlay &&
        privateState?.myAnswer === null &&
        ['1', '2', '3', '4'].includes(e.key)
      ) {
        const visualIdx = Number(e.key) - 1;
        const origIdx = qEffects.effectiveOptionOrder?.[visualIdx];
        if (origIdx !== undefined && !privateState?.effects?.eliminatedOptions?.includes(origIdx)) {
          e.preventDefault();
          qEffects.handleOptionClick(origIdx);
        }
      } else if (
        (e.code === 'Space' || e.key === ' ') &&
        publicState?.phase === 'MINIGAME_PLAY' &&
        publicState?.miniGame?.type === 'blind_clock' &&
        publicState?.miniGame?.participants?.includes(privateState?.playerId) &&
        !privateState?.miniGame?.myChoice
      ) {
        e.preventDefault();
        soundEngine.playMicroSfx('click');
        socket?.emit('player:miniGameBlindClock', {});
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    joined,
    publicState?.phase,
    publicState?.miniGame?.type,
    publicState?.miniGame?.participants,
    privateState?.playerId,
    privateState?.myAnswer,
    privateState?.effects?.eliminatedOptions,
    privateState?.miniGame?.myChoice,
    qEffects,
    socket
  ]);

  // CardBack flip ao receber novas cartas (Troca-Troca ou compra no Mercador)
  useEffect(() => {
    const handList = privateState?.hand || [];
    const nextIds = new Set(handList.map((c) => c.instanceId));
    const prevIds = prevHandIdsRef.current;
    const isInitialLoad = prevIds.size === 0;
    const hasSwapInFeed = Boolean(
      publicState?.battleFeed?.some((ev) => ev?.cardId === 'hand_swap')
    );

    if (!isInitialLoad && !isReducedMotionActive() && (publicState?.phase === 'MERCHANT' || hasSwapInFeed || publicState?.phase === 'PREPARATION')) {
      const added = handList
        .filter((c) => c.instanceId && !prevIds.has(c.instanceId))
        .map((c) => c.instanceId);
      if (added.length > 0 && (publicState?.phase === 'MERCHANT' || hasSwapInFeed)) {
        setFlipInCardIds(added);
        const timer = setTimeout(() => setFlipInCardIds([]), 420);
        prevHandIdsRef.current = nextIds;
        return () => clearTimeout(timer);
      }
    }

    prevHandIdsRef.current = nextIds;
    return undefined;
  }, [privateState?.hand, publicState?.phase, publicState?.battleFeed]);

  // Shake & vibração tátil no REVEAL
  useEffect(() => {
    if (publicState?.phase !== 'REVEAL' || !publicState?.lastReveal) return;
    const key = `${publicState.code}:${publicState.round}`;
    if (prevRevealKeyRef.current === key) return;
    prevRevealKeyRef.current = key;
    const myRes = publicState.lastReveal.breakdown?.find((b) => b.playerId === privateState?.playerId);
    if (!myRes) return;
    if (myRes.isCorrect) {
      triggerShake('small', playerRootRef.current);
      vibrateMobile(30);
    } else {
      triggerShake('medium', playerRootRef.current);
      vibrateMobile([40, 30, 40]);
    }
  }, [publicState?.phase, publicState?.code, publicState?.round, publicState?.lastReveal, privateState?.playerId]);

  const handleJoin = (e) => {
    e.preventDefault();
    setErrorMsg('');
    setCodeTouched(true);
    const code = normalizeRoomCode(codeInput);
    if (!isRoomCode(code)) {
      soundEngine.playMicroSfx('ui_denied');
      e.currentTarget.elements.roomCode?.focus();
      return;
    }
    if (!socket || !connected) {
      soundEngine.playMicroSfx('ui_denied');
      setErrorMsg(t('lobby.connectionLost'));
      return;
    }
    if (!nameInput.trim()) {
      soundEngine.playMicroSfx('ui_denied');
      setErrorMsg(t('lobby.fillCodeAndName'));
      return;
    }
    soundEngine.playMicroSfx('click');
    socket.emit(
      'player:join',
      {
        code,
        name: nameInput.trim(),
        avatar: selectedAvatar.id,
        color: selectedAvatar.color,
        authToken
      },
      (res) => {
        if (socket.id !== connectionId) return;
        if (res?.error) {
          soundEngine.playMicroSfx('ui_denied');
          setErrorMsg(res.errorKey ? t(res.errorKey, res.errorParams) : res.error);
          return;
        }
        currentSession.current = { code: res.code, token: res.token };
        localStorage.setItem(PLAYER_SESSION_KEY, JSON.stringify(currentSession.current));
        setPublicState(res.publicState);
        setPrivateState(res.privateState);
        setJoined(true);
      }
    );
  };

  const leaveSession = () => {
    currentSession.current = null;
    localStorage.removeItem(PLAYER_SESSION_KEY);
    syncRoomLanguage(null);
    setJoined(false);
    setPublicState(null);
    setPrivateState(null);
    onBack();
  };

  useIceTilt(phone.ice && phone.tilt, () => socket.emit('player:hitIce', {}));

  if (demo && (!joined || !connected || !privateState || !publicState)) {
    return <MenuFrame><main className="caos-wrap"><MenuBack onBack={onBack} />
      <p role="status">{errorMsg || t('loading')}</p></main></MenuFrame>;
  }

  if (joined && (!connected || !publicState || !privateState)) {
    return (
      <MenuFrame>
        <main className="caos-wrap caos-entry">
          <div className="caos-panel caos-wait">
            <h1>{t('common.reconnectingRoom')}</h1>
            <MenuStatus>{t('common.waitingConnection')}</MenuStatus>
            <MenuBack onBack={leaveSession} />
          </div>
        </main>
      </MenuFrame>
    );
  }

  if (!joined || !publicState || !privateState) {
    return (
      <PlayerEntry onBack={onBack} connected={connected} code={codeInput}
        setCode={(value) => { setCodeInput(value); setErrorMsg(''); }}
        onCodeBlur={() => { if (codeInput) setCodeTouched(true); }}
        codeError={codeTouched && !isRoomCode(normalizeRoomCode(codeInput)) ? t('menu.playerEntry.codeFormat') : ''}
        name={nameInput} setName={setNameInput} avatar={selectedAvatar} setAvatar={setSelectedAvatar}
        error={errorMsg} onJoin={handleJoin} />
    );
  }

  const code = publicState.code;
  const me = publicState.players.find((p) => p.id === privateState.playerId);
  const rivals = publicState.players.filter((p) => p.id !== privateState.playerId && (!me?.team || p.team !== me.team));
  const hand = privateState.hand || [];
  const normalHand = getNormalHandCards(hand);
  const legendaryCount = hand.length - normalHand.length;
  const focusFireCap = publicState.settings?.focusFireCap ?? 2;
  const activeCard = hand.find((c) => c.instanceId === selectedCardId) || hand[0] || null;
  const activeTargetId =
    rivals.find(r => r.id === selectedTargetId)?.id ||
    rivals.find((r) => !(focusFireCap > 0 && (r.incomingSingleCount || 0) >= focusFireCap))?.id ||
    rivals[0]?.id ||
    null;
  const currentTarget = rivals.find((rival) => rival.id === activeTargetId);
  const canPlayCardsNow = publicState.phase === 'PREPARATION';
  const inMatchPhases = ['PREPARATION', 'QUESTION_READING', 'QUESTION', 'REVEAL', 'MERCHANT'].includes(publicState.phase);

  const allowedDirectorThemes = getAllowedDirectorThemes(publicState);
  const resolvedDirectorTheme = allowedDirectorThemes.includes(selectedDirectorTheme)
    ? selectedDirectorTheme
    : allowedDirectorThemes[0] || '';

  const cloneCandidates = activeCard?.id === 'legend_clone_card'
    ? normalHand.filter((c) => c.instanceId !== activeCard.instanceId)
    : [];
  const resolvedCloneSourceId = cloneCandidates.some((c) => c.instanceId === selectedCloneSourceId)
    ? selectedCloneSourceId
    : [...cloneCandidates].sort((a, b) => (b.cost || 0) - (a.cost || 0))[0]?.instanceId || '';

  const isCardPlayableNow = (card) => {
    if (!card) return false;
    if (publicState.phase === 'PREPARATION') return true;
    if (publicState.phase === 'QUESTION' && card.id === 'clean_wipe') return true;
    if (publicState.phase === 'MERCHANT' && (card.id === 'merchant_coupon' || card.id === 'legend_midas_touch')) {
      return true;
    }
    return false;
  };

  const handleToggleVeto = (theme) => {
    if (publicState.paused) return;
    soundEngine.playMicroSfx('click');
    setVetoSelected((prev) => {
      const next = prev.includes(theme)
        ? prev.filter((t) => t !== theme)
        : prev.length >= 2
          ? [prev[1], theme]
          : [...prev, theme];
      socket?.emit('player:vetoDraft', { themes: next });
      return next;
    });
  };

  const handleConfirmVeto = () => {
    if (publicState.paused) return;
    soundEngine.playMicroSfx('card_throw');
    socket.emit('player:veto', { code, playerId: privateState.playerId, themes: vetoSelected });
  };

  const handlePlayCard = (cardToPlay = activeCard, customMeta = null) => {
    if (!cardToPlay || !isCardPlayableNow(cardToPlay)) return;
    setErrorMsg('');

    if (publicState?.paused) {
      setErrorMsg(t('errors.paused', null, 'A partida está pausada.'));
      soundEngine.playMicroSfx('ui_denied');
      return;
    }

    if (cardToPlay.targetType === 'single' && focusFireCap > 0) {
      const targetPlayer = rivals.find((r) => r.id === activeTargetId);
      if (targetPlayer && (targetPlayer.incomingSingleCount || 0) >= focusFireCap) {
        triggerSaturatedFeedback();
        return;
      }
    }

    let meta = customMeta || {};
    if (!customMeta) {
      if (cardToPlay.id === 'legend_director_remote' && resolvedDirectorTheme) {
        meta = { theme: resolvedDirectorTheme };
      } else if (cardToPlay.id === 'legend_clone_card' && resolvedCloneSourceId) {
        meta = { sourceCardInstanceId: resolvedCloneSourceId };
      }
    }

    socket.emit(
      'player:playCard',
      {
        code,
        playerId: privateState.playerId,
        instanceId: cardToPlay.instanceId,
        targetId: cardToPlay.targetType === 'single' ? activeTargetId : null,
        meta
      },
      (res) => {
        if (res?.error) {
          if (res.error === 'targetSaturated') {
            triggerSaturatedFeedback();
          } else {
            setErrorMsg(formatServerError(res.error));
            soundEngine.playMicroSfx('ui_denied');
          }
        } else {
          soundEngine.playMicroSfx('card_throw');
          const tier =
            cardToPlay.isLegendary || cardToPlay.targetType === 'global'
              ? 'large'
              : cardToPlay.targetType === 'single'
                ? 'medium'
                : 'small';
          triggerShake(tier, playerRootRef.current);
          vibrateMobile(cardToPlay.isLegendary ? [30, 20, 45] : 25);
          setSelectedCardId(null);
        }
      }
    );
  };

  const handleHitIce = () => {
    const currentHits = Number(privateState?.effects?.iceHits) || 0;
    const nextStep = Math.min(5, currentHits + 1);
    soundEngine.playMicroSfx('ice_tap', { step: nextStep, broken: nextStep >= 5 });
    vibrateMobile(20);
    socket.emit('player:hitIce', { code, playerId: privateState.playerId });
  };

  const handleClearInk = (done) => {
    soundEngine.playMicroSfx('ink_scrub');
    socket.timeout(2000).emit('player:clearInk', {}, (error, result) => {
      done(!error && result?.ok);
      if (result?.error) handleQuestionError(result.error);
    });
  };

  const handleShooPigeon = (cb) => {
    soundEngine.playMicroSfx('click');
    socket.emit('player:shooPigeon', {}, (res) => {
      if (res?.error) soundEngine.playMicroSfx('ui_denied');
      cb?.(res);
    });
  };

  const handleClosePopup = (cb) => {
    soundEngine.playMicroSfx('click');
    socket.emit('player:closePopup', {}, (res) => {
      if (res?.error) soundEngine.playMicroSfx('ui_denied');
      cb?.(res);
    });
  };

  const neededMerchantDiscards =
    privateState.neededMerchantDiscards ?? Math.max(0, normalHand.length - 4);

  const handleBuyCard = (stockId, discardIdsInput = null) => {
    setFocusedMerchantStockId(stockId);
    setErrorMsg('');
    const discardIds = Array.isArray(discardIdsInput)
      ? discardIdsInput
      : discardIdsInput
        ? [discardIdsInput]
        : [];

    if (neededMerchantDiscards > 0 && discardIds.length < neededMerchantDiscards) {
      soundEngine.playMicroSfx('click');
      setSelectedDiscardIds([]);
      setPendingBuyStockId(stockId);
      return;
    }

    socket.emit(
      'player:buyCard',
      {
        code,
        playerId: privateState.playerId,
        stockId,
        discardInstanceIds: discardIds.length > 0 ? discardIds : undefined,
        discardInstanceId: discardIds.length === 1 ? discardIds[0] : undefined
      },
      (res) => {
        setPendingBuyStockId(null);
        setSelectedDiscardIds([]);
        if (res?.error) {
          setErrorMsg(formatServerError(res.error));
          soundEngine.playMicroSfx('ui_denied');
        } else {
          soundEngine.playMicroSfx('merchant_buy');
        }
      }
    );
  };

  const handleToggleDiscardPick = (instanceId) => {
    soundEngine.playMicroSfx('click');
    if (neededMerchantDiscards <= 1) {
      handleBuyCard(pendingBuyStockId, [instanceId]);
      return;
    }
    setSelectedDiscardIds((prev) => {
      if (prev.includes(instanceId)) {
        return prev.filter((id) => id !== instanceId);
      }
      if (prev.length >= neededMerchantDiscards) {
        return [...prev.slice(1), instanceId];
      }
      return [...prev, instanceId];
    });
  };

  if (publicState.phase === 'LOBBY') {
    return <PlayerLobby player={me} code={code} players={publicState.players.length}
      targetScore={publicState.settings.targetScore} error={errorMsg} onLeave={leaveSession} />;
  }

  const btnColors = [
    'from-red-500 to-rose-700 border-rose-300',
    'from-blue-500 to-indigo-700 border-sky-300',
    'from-amber-400 to-orange-600 border-yellow-200 text-black',
    'from-emerald-500 to-green-700 border-emerald-300'
  ];

  const isTttTurn = publicState.phase === 'MINIGAME_PLAY' && publicState.miniGame?.type === 'tic_tac_toe';
  const cleanWipeCard = hand.find((c) => c.id === 'clean_wipe');
  const merchantCouponCard = hand.find((c) => c.id === 'merchant_coupon');
  const midasCard = hand.find((c) => c.id === 'legend_midas_touch');
  const statusBadges = getActiveStatusBadges(privateState, t, tCard, publicState);
  const ptsAbbr = t('common.ptsAbbr');

  const activeLighting = phaseToLighting(publicState.phase, publicState.isBossRound);
  const activeBossId = activeLighting === 'boss' ? publicState.currentBoss?.id : null;
  const focusedMerchantOffer =
    publicState.merchantStock?.find((item) => item.stockId === focusedMerchantStockId) ||
    publicState.merchantStock?.[0] ||
    null;

  const isHotStreakLocked =
    activeCard?.id === 'hot_streak' && (privateState.correctStreak || 0) < 1;
  const isDirectorLocked =
    activeCard?.id === 'legend_director_remote' && Boolean(publicState.roundEffects?.directorRemoteUsed);
  const isBunkerTargetLocked =
    activeCard?.targetType === 'single' && Boolean(privateState.effects?.vipBunker);
  const playBlockedInPrep = Boolean(
    publicState.paused || isHotStreakLocked || isDirectorLocked || isBunkerTargetLocked ||
    (activeCard?.targetType === 'single' && (!currentTarget ||
      (focusFireCap > 0 && (currentTarget.incomingSingleCount || 0) >= focusFireCap)))
  );
  const preparationCard = canPlayCardsNow && activeCard ? tCard(activeCard) : null;

  const secondChanceBanner =
    qEffects.secondChanceNotice ||
    (publicState.phase === 'QUESTION' &&
    privateState.secondChance?.used &&
    privateState.myAnswer === null)
      ? t('effects.secondChanceOps')
      : '';

  return (
    <div
      ref={playerRootRef}
      data-lighting={activeLighting}
      data-boss={activeBossId || undefined}
      data-show-final={publicState.final && publicState.phase !== 'GAME_OVER' ? 'true' : undefined}
      data-player-phase={publicState.phase}
      className="min-h-screen flex flex-col items-center p-3 md:p-5"
      style={{
        paddingTop: 'max(12px, env(safe-area-inset-top))',
        paddingRight: 'max(12px, env(safe-area-inset-right))',
        paddingLeft: 'max(12px, env(safe-area-inset-left))',
        paddingBottom: 'calc(12px + env(safe-area-inset-bottom))'
      }}
    >
      <div className="w-full max-w-5xl flex-1 flex flex-col studio-panel border-3 border-[var(--gold-show)] rounded-3xl overflow-clip shadow-2xl relative">
        {demo && (
          <div className="flex items-center justify-between px-3 py-1 text-sm font-black text-yellow-200">
            <span>{t('party.practice')} · {publicState.round}/3</span>
            <button type="button" className="caos-top-link" onClick={onBack}>{t('common.menuInitial')}</button>
          </div>
        )}
        {/* Header Unificado (PC & Celular) */}
        <div className="player-phase-header bg-black/60 px-4 py-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--studio-border)]">
          <div className="player-question-identity flex items-center gap-2.5">
            <AvatarArt character={me} mood={me?.mood} size="md" />
            <div>
              <div className="text-sm md:text-base font-black leading-none flex items-center gap-1.5 flex-wrap">
                {me?.name}
                {me?.winStreak >= 2 && <span className="px-1.5 py-0.5 rounded bg-orange-600 text-xs font-black">🔥 x{me.winStreak}</span>}
                {(publicState.round || 0) >= 3 && me?.missStreak >= 3 && (
                  <span className="px-1.5 py-0.5 rounded bg-sky-600 text-xs font-black">
                    🥶 {t('badges.coldZicado')}
                  </span>
                )}
                {me?.sabotageCount >= 2 && <span className="px-1.5 py-0.5 rounded bg-fuchsia-700 text-xs font-black">😈</span>}
                {(privateState.duelCount || 0) > 0 && (
                  <span className="px-1.5 py-0.5 rounded bg-rose-700 text-xs font-black tabular-nums">⚔️ {privateState.duelCount}</span>
                )}
              </div>
              <div className="text-xs font-bold text-cyan-300 flex items-center gap-1.5 flex-wrap mt-0.5 tabular-nums">
                {!demo && <span>{publicState.settings.showName || publicState.langMeta?.flag} {t('badges.roomGoal', { code, score: publicState.settings.targetScore })}</span>}
                {!demo && publicState.settings?.deckMode === 'ladder' && publicState.round > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-indigo-700 border border-cyan-300 text-xs font-black text-cyan-100">
                    🎭 {t('act.badge', { act: publicState.currentAct || 1 }, `Ato ${publicState.currentAct || 1}/3`)}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {publicState.phase !== 'GAME_OVER' && (
              <CountdownBadge
                endTime={
                  publicState.phase === 'QUESTION' && privateState.questionEndTime
                    ? privateState.questionEndTime
                    : isTttTurn ? publicState.miniGame.turnEndTime : publicState.phaseEndTime
                }
                serverNow={publicState.serverNow}
                paused={Boolean(publicState.paused)}
                pausedRemainingMs={publicState.pausedRemainingMs}
                phase={publicState.phase}
                urgentSound={publicState.phase === 'QUESTION'}
                announceUrgency={publicState.phase === 'QUESTION' && privateState.myAnswer == null}
              />
            )}
            {privateState.inDebt && (
              <span className="px-2 py-0.5 rounded bg-red-600 border border-yellow-300 text-xs font-black -rotate-6">
                {t('badges.inDebtShort')}
              </span>
            )}
            <span
              className={`px-3 py-1 rounded-full text-sm font-black tabular-nums ${
                privateState.score < 0 ? 'bg-red-600 text-white' : 'bg-yellow-400 text-black'
              }`}
            >
              {privateState.score} {ptsAbbr}
            </span>
            <AudioMixerPopover mode="phone" />
            <button
              type="button"
              onClick={() => {
                soundEngine.playMicroSfx('click');
                toggleReduceFx();
              }}
              title={t('a11y.reduceFxToggle', null, 'Reduzir efeitos')}
              aria-label={t('a11y.reduceFxToggle', null, 'Reduzir efeitos')}
              aria-pressed={Boolean(reduceFx)}
              className={`p-2 rounded-xl border cursor-pointer ${
                reduceFx
                  ? 'bg-yellow-400/20 border-yellow-300 text-yellow-200'
                  : 'bg-white/10 hover:bg-white/20 border-white/25 text-white'
              }`}
            >
              {reduceFx ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {publicState.round === 1 && ['QUESTION_READING', 'REVEAL'].includes(publicState.phase) &&
          shouldShowTip('guide' + publicState.phase) && (
            <FirstTimeTip className="mx-3 mt-2" text={t(publicState.phase === 'REVEAL' ? 'party.guideScore' : 'party.guideQuiz')}
              onDismiss={() => dismissTip('guide' + publicState.phase)} />
          )}
        <ShowPanel room={publicState} me={me} ready={readySent} />
        {phone.ice && !phone.denied && window.DeviceOrientationEvent && (
          <button type="button" className="show-notice" disabled={phone.tilt} onClick={phone.enableTilt}>
            {t(phone.tilt ? 'show.tiltHelp' : 'show.tilt')}
          </button>
        )}
        {/* Barra de Corrida & Match Point */}
        {!demo && !me?.team && !publicState.final && publicState.phase !== 'LOBBY' && publicState.phase !== 'GAME_OVER' && me && (
          <div className="player-race-section px-4 py-2 bg-black/35 border-b border-white/10 space-y-1.5">
            <div className="player-race-progress"><RaceBar player={me} targetScore={publicState.settings.targetScore} /></div>
            {me.matchPoint && (
              <div className="match-point-flash px-3 py-1 rounded-xl bg-gradient-to-r from-amber-500 to-red-600 border border-yellow-200 text-xs font-black text-white text-center">
                🔥 {t('race.matchPointBanner', null, 'A 1 ACERTO DE VENCER!')}
              </div>
            )}
          </div>
        )}

        <span className="sr-only" role="status">
          {publicState.phase === 'QUESTION' && privateState.myAnswer == null
            ? t('ux.answerNow', null, 'Agora responda.')
            : ''}
        </span>

        {/* Toast Desbloqueio de Ato */}
        {publicState.phase === 'REVEAL' && publicState.actUnlocked && (
          <div className="mx-4 mt-3 p-3 rounded-2xl bg-gradient-to-r from-indigo-900 via-fuchsia-900 to-amber-900 border-2 border-yellow-300 shadow-lg space-y-2">
            <div className="text-xs font-black text-yellow-200 text-center">
              ✨ {t('act.newCardsToast', null, 'Novas cartas no baralho!')} ·{' '}
              {publicState.actUnlocked.act === 3
                ? t('act.unlock3', null, 'ATO 3 — CAOS TOTAL! Cartas de virada extrema liberadas!')
                : t('act.unlock2', null, 'ATO 2 DESBLOQUEADO! Novas cartas táticas entraram no baralho!')}
            </div>
            {Array.isArray(publicState.actUnlocked.newCardIds) &&
              publicState.actUnlocked.newCardIds.length > 0 && (
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  {publicState.actUnlocked.newCardIds.slice(0, 3).map((cardId) => {
                    const localized = tCard({ id: cardId, name: cardId });
                    return (
                      <span
                        key={cardId}
                        className="inline-flex items-center gap-1.5 px-2 py-1 rounded-xl bg-black/55 border border-yellow-300/60 text-xs font-black text-white"
                      >
                        <CardArt card={{ id: cardId }} className="w-7 shrink-0" />
                        <span>{localized.name}</span>
                      </span>
                    );
                  })}
                </div>
              )}
          </div>
        )}

        {/* Banner de Pausa */}
        {publicState.paused && (
          <div
            role="status"
            className="mx-4 mt-3 p-3 rounded-2xl bg-amber-950/95 border-2 border-amber-300 text-center space-y-1 shadow-lg"
          >
            <div className="text-sm font-black text-amber-300">
              ⏸ {t('pace.pausedOverlay', null, 'PARTIDA PAUSADA')}
            </div>
            <div className="text-xs font-bold text-white/85">
              {t('pace.pausedSubtitle', null, 'O anfitrião pausou o cronômetro. Aguarde para continuar!')}
            </div>
          </div>
        )}

        {/* Barra de Erro/Aviso */}
        {errorMsg && (
          <div role="alert" className="mx-4 mt-3 p-2.5 rounded-xl bg-red-600/95 border border-yellow-300 text-xs font-black text-center">
            ⚠️ {errorMsg}
          </div>
        )}

        {/* ==================== ÁREA PRINCIPAL (2 COLUNAS NO PC, EMPILHADO NO CELULAR) ==================== */}
        <div className={`player-phase-layout flex-1 p-4 grid gap-4 ${inMatchPhases ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'}`}>

          {/* COLUNA ESQUERDA / PRINCIPAL: Ação da Fase Atual */}
          <div className={`player-phase-main ${inMatchPhases ? 'lg:col-span-7' : ''} flex flex-col justify-between relative min-h-[380px]`}>
            {/* VETO DE TEMAS */}
            {publicState.phase === 'VETO' && (() => {
              const vetoThemesList =
                Array.isArray(publicState.vetoThemes) && publicState.vetoThemes.length > 0
                  ? publicState.vetoThemes
                  : publicState.themes;
              const vetoSubmitted = Boolean(privateState.myVetoSubmitted || privateState.myVetoVotes?.length > 0);
              const vetoDisabled = publicState.paused || vetoSubmitted;
              return (
              <div className="player-veto-content flex-1 flex flex-col justify-between gap-4 max-w-2xl mx-auto w-full">
                <div className="text-center space-y-1">
                  <div className="text-xl font-black text-yellow-300">🚫 {t('veto.playerHeadline')}</div>
                  <div className="text-xs text-white/80">{t('veto.playerSubheadline')}</div>
                  <div className="inline-block px-2.5 py-0.5 rounded-full bg-black/45 border border-cyan-300/50 text-xs font-black text-cyan-200">
                    ⚡ {t('veto.fastPoolHint', { count: vetoThemesList.length }, `Veto rápido · ${vetoThemesList.length} temas em disputa`)}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 max-h-[55vh] overflow-y-auto pr-1 py-2">
                  {vetoThemesList.map((theme) => {
                    const picked = vetoSelected.includes(theme);
                    const votes = publicState.vetoCounts?.[theme] || 0;
                    const highlighted = picked || votes > 0;
                    const voteLabel = votes === 1 ? t('veto.voteSingular') : t('veto.votePlural');
                    const badgeLabel = picked
                      ? [t('veto.selectionLabel'), votes > 0 && votes].filter(Boolean).join(' · ')
                      : `${votes} ${voteLabel}`;
                    return (
                      <button
                        type="button"
                        key={theme}
                        aria-pressed={picked}
                        disabled={vetoDisabled}
                        onClick={() => handleToggleVeto(theme)}
                        className={`relative p-3 rounded-2xl border-2 text-xs md:text-sm font-black transition cursor-pointer ${
                          picked
                            ? 'bg-red-700/85 border-yellow-300 text-white shadow-lg'
                            : votes > 0
                              ? 'bg-amber-900/55 border-amber-300/70 text-amber-100'
                              : 'bg-white/10 border-white/20 text-white/85 hover:bg-white/15'
                        }`}
                      >
                        {highlighted && (
                          <span
                            className={`pointer-events-none absolute -top-2 right-1.5 rounded border border-white px-1.5 py-0.5 text-xs font-black text-white shadow ${
                              picked ? 'bg-red-600' : 'bg-amber-600'
                            }`}
                          >
                            {badgeLabel}
                          </span>
                        )}
                        {picked ? '❌ ' : ''}{tTheme(theme)}
                      </button>
                    );
                  })}
                </div>

                <div className="player-veto-actions">
                  <button
                    type="button"
                    onClick={handleConfirmVeto}
                    disabled={vetoDisabled}
                    className={`w-full py-4 rounded-2xl font-black text-base border-2 transition cursor-pointer disabled:opacity-70 disabled:cursor-default ${
                      vetoSubmitted
                        ? 'bg-emerald-600 border-white text-white'
                        : 'bg-yellow-400 text-black border-white shadow-xl active:scale-95'
                    }`}
                  >
                    {vetoSubmitted
                      ? `✓ ${t('veto.vetoSentWaiting')}`
                      : vetoSelected.length === 0
                        ? t('veto.skipVote')
                        : t('veto.confirmVeto', { count: vetoSelected.length })}
                  </button>
                </div>
              </div>
              );
            })()}

            {/* PREPARAÇÃO / ALVOS & MÃO EM LEQUE */}
            {publicState.phase === 'PREPARATION' && (
              <div className="flex-1 flex flex-col sm:justify-between gap-2 sm:gap-3">
                <div className="studio-panel-warm border-2 border-yellow-300 rounded-2xl p-2 sm:p-3.5 text-center shadow-lg">
                  <div className="flex items-center justify-center gap-2 flex-wrap">
                    <span className="text-sm font-black uppercase">⚡ {t('preparation.playerSabotageHeader')}</span>
                    <span className="hidden sm:inline px-2 py-0.5 rounded-full bg-yellow-400 text-black text-xs font-black uppercase">
                      {t('veto.winnerThemeBadge', null, 'TEMA ESCOLHIDO')}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-yellow-200 mt-0.5">
                    {t('preparation.nextThemeInline')} <span className="underline">{tTheme(publicState.currentTheme)}</span>
                  </div>
                </div>
                <BossRoundBanner state={publicState} variant="compact" />
                {activeCard?.targetType === 'single' && shouldShowTip('firstTargetCard') ? (
                  <FirstTimeTip
                    text={t('party.guideCard')}
                    onDismiss={() => dismissTip('firstTargetCard')}
                  />
                ) : publicState.isBossRound && shouldShowTip('firstBoss') ? (
                  <FirstTimeTip
                    text={t('tips.firstBoss', null, 'Dica de Chefão: acertar a pergunta rende o dobro do pote e ativa a maldição especial deste chefe!')}
                    onDismiss={() => dismissTip('firstBoss')}
                  />
                ) : null}

                {/* Leque horizontal com scroll snap (5:7 full-bleed sem cápsula dupla) */}
                {hand.length > 0 ? (
                  <div className={`space-y-1 sm:space-y-3 ${targetSaturatedShake ? 'shake-hit' : ''}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-black text-yellow-300">
                          🃏 {t('preparation.playerHandHeader', { count: normalHand.length })}
                          {legendaryCount > 0 ? ` (+✨${legendaryCount})` : ''}
                        </span>
                        {privateState.handCap && privateState.handCap.freeCap < privateState.handCap.maxNormal && (
                          <span className="rounded-full border border-white/25 bg-black/50 px-2 py-0.5 text-xs font-extrabold text-white/85 tabular-nums">
                            {normalHand.length >= privateState.handCap.maxNormal
                              ? `🛒 ${normalHand.length}/${privateState.handCap.maxNormal}`
                              : `+${privateState.handCap.cardsPerRound}/rodada · máx. ${privateState.handCap.freeCap} (5ª 🛒)`}
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-bold text-fuchsia-200">{selectedCardId ? t('show.swipe') : t('preparation.clickToSelect')}</span>
                    </div>

                    <div className="flex items-end gap-2.5 overflow-x-auto snap-x snap-mandatory pt-4 pb-1 sm:pt-7 sm:pb-2 px-2">
                      {hand.map((rawCard) => {
                        const c = tCard(rawCard);
                        const isSelected = activeCard?.instanceId === c.instanceId;
                        const isFlippingIn = flipInCardIds.includes(c.instanceId);
                        const frame = getCardFrameMeta(c);
                        const previewTargetName =
                          c.targetType === 'single'
                            ? rivals.find((r) => r.id === activeTargetId)?.name || ''
                            : '';
                        return (
                          <CardPreviewTrigger
                            key={c.instanceId}
                            card={c}
                            targetName={previewTargetName}
                            className="snap-center"
                          >
                            <button
                              type="button"
                              aria-label={c.name}
                              aria-pressed={isSelected}
                              style={{ touchAction: selectedCardId === c.instanceId ? 'pan-x' : 'auto' }}
                              {...(selectedCardId === c.instanceId && !playBlockedInPrep && !readySent
                                ? phone.swipe(() => handlePlayCard(c)) : {})}
                              onClick={() => {
                                soundEngine.playMicroSfx('click');
                                setSelectedCardId(c.instanceId);
                              }}
                              className="relative shrink-0 cursor-pointer focus-visible:outline-none"
                            >
                              <CardArt
                                card={c}
                                selected={isSelected}
                                isLegendary={c.isLegendary}
                                flipped={isFlippingIn}
                                alt={c.name}
                                className="w-24 sm:w-28"
                              />
                              <span
                                aria-hidden="true"
                                className={`pointer-events-none absolute top-1.5 right-1.5 z-30 flex size-6 items-center justify-center rounded-full border text-xs shadow ${frame.badgeClass}`}
                              >
                                {frame.seal}
                              </span>
                            </button>
                          </CardPreviewTrigger>
                        );
                      })}
                    </div>

                    {/* Único painel de inspeção abaixo do leque + indicação clara de quem recebe */}
                    {activeCard && (() => {
                      const localizedActive = tCard(activeCard);
                      const frame = getCardFrameMeta(localizedActive);
                      const resolvedTarget = rivals.find((r) => r.id === activeTargetId) || null;
                      return (
                        <div className={`studio-panel rounded-2xl border-2 p-2 space-y-1 sm:p-4 sm:space-y-2.5 shadow-xl ${frame.panelClass}`}>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="text-base md:text-lg font-black text-yellow-300">
                              {frame.seal} {localizedActive.name}
                            </div>
                            <span className={`px-2.5 py-0.5 rounded-full border text-xs font-black uppercase ${frame.badgeClass}`}>
                              {localizedActive.attributeLabel} ·{' '}
                              {localizedActive.targetType === 'single'
                                ? t('badges.targetSingle')
                                : localizedActive.targetType === 'global'
                                  ? t('badges.targetGlobal')
                                  : t('badges.targetSelf')}
                            </span>
                          </div>
                          <p className="text-xs md:text-sm text-white/95 leading-snug font-bold">
                            {localizedActive.description}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-black/50 px-3 py-2 text-xs font-black">
                            {localizedActive.targetType === 'single' ? (
                              <>
                                <span className="inline-flex items-center gap-1 text-white/85">
                                  <AvatarArt character={me} mood={me?.mood} size="xs" />
                                  <span>{me?.name}</span>
                                </span>
                                <span aria-hidden="true" className="text-rose-300">➔ 🎯</span>
                                {resolvedTarget ? (
                                  <span className="inline-flex items-center gap-1.5 text-rose-200">
                                    <AvatarArt character={resolvedTarget} mood={resolvedTarget.mood} size="xs" />
                                    <span>{resolvedTarget.name}</span>
                                  </span>
                                ) : (
                                  <span className="text-amber-200">{t('preparation.selectTarget')}</span>
                                )}
                              </>
                            ) : localizedActive.targetType === 'global' ? (
                              <span className="text-fuchsia-200">
                                🌍 {t('badges.targetGlobal')} — {t('preparation.title')}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-emerald-200">
                                <AvatarArt character={me} mood={me?.mood} size="xs" />
                                <span>🙋 {t('badges.targetSelf')} ({me?.name})</span>
                              </span>
                            )}
                          </div>

                          {isHotStreakLocked && (
                            <div className="px-3 py-2 rounded-xl bg-black/75 border border-yellow-300 text-xs font-black text-yellow-200">
                              🔥 {localizedActive.name} ({privateState.correctStreak || 0})
                            </div>
                          )}

                          {isBunkerTargetLocked && (
                            <div className="px-3 py-2 rounded-xl bg-black/75 border border-sky-300 text-xs font-black text-sky-200">
                              🚪 {t('preparation.vipBunkerLockHint')}
                            </div>
                          )}

                          {localizedActive.id === 'legend_director_remote' && (
                            <div className="bg-black/55 border border-yellow-300/70 rounded-xl p-2.5 space-y-2">
                              <div className="text-xs font-black text-yellow-300">
                                {isDirectorLocked
                                  ? t('cardModals.directorRemoteTitle')
                                  : `🎬 ${t('cardModals.directorRemoteDesc')}`}
                              </div>
                              {!isDirectorLocked && (
                                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                                  {allowedDirectorThemes.map((themeKey) => (
                                    <button
                                      key={themeKey}
                                      type="button"
                                      onClick={() => {
                                        soundEngine.playMicroSfx('click');
                                        setSelectedDirectorTheme(themeKey);
                                      }}
                                      className={`px-2.5 py-1 rounded-lg text-xs font-black border cursor-pointer transition ${
                                        resolvedDirectorTheme === themeKey
                                          ? 'bg-yellow-400 text-black border-white'
                                          : 'bg-white/15 text-white border-white/25 hover:bg-white/25'
                                      }`}
                                    >
                                      {tTheme(themeKey)}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}

                          {localizedActive.id === 'legend_clone_card' && (
                            <div className="bg-black/55 border border-yellow-300/70 rounded-xl p-2.5 space-y-2">
                              <div className="text-xs font-black text-yellow-300">
                                🧬 {t('cardModals.cloneCardDesc')}
                              </div>
                              {cloneCandidates.length === 0 ? (
                                <div className="text-xs font-bold text-white/80">
                                  {t('cardModals.cloneNoNormalCards')}
                                </div>
                              ) : (
                                <div className="grid grid-cols-2 gap-1.5 max-h-32 overflow-y-auto">
                                  {cloneCandidates.map((rawCand) => {
                                    const cand = tCard(rawCand);
                                    return (
                                      <button
                                        key={cand.instanceId}
                                        type="button"
                                        onClick={() => {
                                          soundEngine.playMicroSfx('click');
                                          setSelectedCloneSourceId(cand.instanceId);
                                        }}
                                        className={`p-1.5 rounded-lg text-xs font-black border flex items-center gap-1.5 text-left cursor-pointer ${
                                          resolvedCloneSourceId === cand.instanceId
                                            ? 'bg-yellow-400 text-black border-white'
                                            : 'bg-white/15 text-white border-white/25 hover:bg-white/25'
                                        }`}
                                      >
                                        <CardArt card={cand} interactiveTilt={false} className="w-6 shrink-0" />
                                        <span className="truncate">{cand.name}</span>
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          )}

                        </div>
                      );
                    })()}
                  </div>
                ) : (
                  <div className="rounded-2xl p-6 bg-black/40 border-2 border-dashed border-white/25 text-center text-sm font-bold text-white/75">
                    🃏 {t('preparation.allCardsPlayed')}
                  </div>
                )}

                {activeCard?.targetType === 'single' && (
                  <div className="bg-black/45 border-2 border-red-400/50 rounded-2xl p-3">
                    <div className="text-xs font-black text-yellow-300 mb-2">
                      {currentTarget
                        ? t('ux.currentTarget', { name: currentTarget.name }, 'Alvo atual: {name}')
                        : t('preparation.selectTarget')}
                    </div>
                    <div className="max-h-36 overflow-y-auto grid grid-cols-2 md:grid-cols-3 gap-2">
                      {rivals.map((r) => {
                        const incoming = r.incomingSingleCount || 0;
                        const isSaturated =
                          activeCard?.targetType === 'single' &&
                          focusFireCap > 0 &&
                          incoming >= focusFireCap;
                        const showCapBadge = focusFireCap > 0 && (incoming > 0 || isSaturated);
                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => {
                              if (isSaturated) {
                                triggerSaturatedFeedback();
                                return;
                              }
                              soundEngine.playMicroSfx('click');
                              setSelectedTargetId(r.id);
                            }}
                            className={`flex items-center justify-between gap-1.5 py-1.5 px-2 rounded-xl text-xs text-left font-black border-2 transition min-w-0 cursor-pointer ${
                              isSaturated
                                ? 'bg-slate-800/75 border-slate-500 text-white/55 opacity-65'
                                : activeTargetId === r.id
                                  ? 'bg-red-600 border-yellow-300 text-white shadow-lg scale-[1.02]'
                                  : 'bg-white/10 border-white/20 text-white/80 hover:bg-white/15'
                            }`}
                          >
                            <span className="flex items-center gap-1.5 min-w-0">
                              <AvatarArt character={r} mood={r.mood} size="xs" />
                              <span className="truncate tabular-nums">{activeTargetId === r.id && !isSaturated ? '🎯 ' : ''}{r.name} ({r.score})</span>
                            </span>
                            {showCapBadge && (
                              <span className="shrink-0 px-1.5 py-0.5 rounded bg-black/55 text-xs font-black tabular-nums">
                                🛡 {incoming}/{focusFireCap}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div
                  className="player-preparation-actions z-20 space-y-1.5 rounded-t-2xl bg-slate-950/95 pt-2"
                  style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom))' }}
                >
                  {(publicState.readyTotal || 0) > 0 && (
                    <div className="text-center text-xs font-black text-emerald-200 tabular-nums">
                      {t(
                        'pace.readyCount',
                        { ready: publicState.readyCount || 0, total: publicState.readyTotal || 0 },
                        `Prontos ${publicState.readyCount || 0}/${publicState.readyTotal || 0}`
                      )}
                    </div>
                  )}
                  <div className="player-preparation-buttons">
                    {preparationCard && (
                       <button
                         type="button"
                         onClick={() => handlePlayCard(activeCard)}
                         disabled={playBlockedInPrep || readySent}
                         className="min-h-[48px] min-w-0 rounded-xl border-2 border-white bg-rose-600 px-2 py-1.5 text-sm font-black text-white enabled:hover:bg-rose-500 disabled:bg-slate-800 disabled:text-white/65"
                       >
                         {preparationCard.targetType === 'single' && currentTarget
                           ? t('ux.fireAt', { card: preparationCard.name, name: currentTarget.name }, 'Jogar {card} em {name}')
                           : preparationCard.id === 'legend_director_remote' && resolvedDirectorTheme
                             ? '🔥 ' + preparationCard.name + ' (' + tTheme(resolvedDirectorTheme) + ')'
                             : t('preparation.fireCardNow', { card: preparationCard.name })}
                       </button>
                    )}
                    <button
                      type="button"
                      disabled={readySent || Boolean(publicState.paused)}
                      onClick={handleReady}
                      className={`w-full min-h-[56px] rounded-2xl font-black text-base border-2 border-white shadow-xl flex items-center justify-center gap-2 transition ${
                        readySent
                          ? 'bg-emerald-700/85 text-emerald-100 cursor-default'
                          : 'bg-gradient-to-r from-emerald-500 to-green-600 hover:brightness-110 text-black active:scale-95 cursor-pointer'
                      }`}
                    >
                      <Check className="w-5 h-5" aria-hidden="true" />
                      {readySent
                        ? t(
                            'pace.waitingOthers',
                            { count: Math.max(0, (publicState.readyTotal || 0) - (publicState.readyCount || 0)) },
                            `Pronto! Aguardando ${Math.max(0, (publicState.readyTotal || 0) - (publicState.readyCount || 0))}...`
                          )
                        : t('pace.readyBtn', null, 'PRONTO ✓')}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* LEITURA DA PERGUNTA (ANTES DE ABRIR ALTERNATIVAS E SABOTAGENS) */}
            {publicState.phase === 'QUESTION_READING' && publicState.question && (() => {
              const qOver = privateState.questionOverride;
              const displayQuestion = qOver?.question || publicState.question.question;
              const langMeta = qOver?.langMeta || publicState.question.langMeta;
              const roomLangCode = publicState.language || 'pt';
              const isForeign = langMeta && langMeta.code !== roomLangCode;
              return (
              <div className="flex-1 flex flex-col justify-center gap-4">
                <BossRoundBanner state={publicState} variant="compact" />
                <div
                  dir={langMeta?.dir || 'ltr'}
                  className="player-question-prompt studio-panel-focus border-3 border-yellow-400 rounded-2xl p-5 text-center shadow-xl"
                >
                  <div className="flex items-center justify-center gap-2 mb-2 flex-wrap">
                    <span className="text-xs font-black uppercase text-yellow-300">
                      🎙️ {tTheme(publicState.question.theme)} — {t('question.readPrompt')}
                    </span>
                    <DifficultyBadge difficulty={publicState.question.difficulty} />
                    {isForeign && (
                      <span className="px-2.5 py-0.5 rounded-full bg-purple-700 border border-fuchsia-300 text-xs font-black">
                        {langMeta.flag} {langMeta.nativeName}
                      </span>
                    )}
                    {privateState.effects?.babelFallback && (
                  <div className="px-3 py-1.5 rounded-xl bg-purple-700 border border-fuchsia-300 text-xs font-black text-center">
                    🗣️ {t('question.babelFallback')}
                  </div>
                )}

                {qOver?.reason === 'immunity' && (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-700 border border-emerald-300 text-xs font-black">
                        🕊️ {t('question.immunityTranslatedTag', { lang: langMeta?.nativeName || 'PT-BR' })}
                      </span>
                    )}
                    {qOver?.reason === 'clean_wipe' && (
                      <span className="px-2.5 py-0.5 rounded-full bg-teal-700 border border-teal-300 text-xs font-black">
                        🧽 {t('question.immunityTranslatedTag', { lang: langMeta?.nativeName || 'PT-BR' })}
                      </span>
                    )}
                  </div>
                  <div className="text-lg md:text-2xl font-black leading-snug">{displayQuestion}</div>
                </div>

                {(privateState.effects?.ice ||
                  privateState.effects?.ink ||
                  privateState.pigeon?.active ||
                  privateState.fakePopups?.active) && (
                  <div className="px-4 py-2.5 rounded-2xl bg-red-700/90 border-2 border-yellow-300 text-xs font-black text-center animate-bounce">
                    🚨 {t('question.sabotagedPreAlert')}
                  </div>
                )}

                <div className="py-3 px-4 rounded-2xl bg-blue-950/80 border-2 border-cyan-400 text-center text-xs md:text-sm font-black text-cyan-200 animate-pulse">
                  🔒 {t('question.optionsLockedPlayer')}
                </div>
              </div>
              );
            })()}

            {/* PERGUNTA */}
            {publicState.phase === 'QUESTION' && publicState.question && (() => {
              const qOver = privateState.questionOverride;
              const displayQuestion = qOver?.question || publicState.question.question;
              const displayOptions = qOver?.options || publicState.question.options;
              const langMeta = qOver?.langMeta || publicState.question.langMeta;
              const roomLangCode = publicState.language || 'pt';
              const isForeign = langMeta && langMeta.code !== roomLangCode;
              const tinyActive = Boolean(privateState.tinyText && privateState.myAnswer === null);
              const crackedActive = Boolean(privateState.cracked && privateState.myAnswer === null);
              const tvStaticActive = Boolean(privateState.tvStatic && privateState.myAnswer === null);
              const chaosSirenActive = Boolean(privateState.chaosSiren && privateState.myAnswer === null);

              return (
              <div className="flex-1 flex flex-col justify-between gap-2.5 relative">
                {/* Botão de ação rápida Pano de Microfibra (sempre acima dos overlays!) */}
                {cleanWipeCard && qEffects.hasActiveVisualDebuff && privateState.myAnswer === null && (
                  <button
                    type="button"
                    onClick={() => handlePlayCard(cleanWipeCard)}
                    className="relative z-50 w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-teal-400 via-cyan-300 to-emerald-400 text-slate-950 font-black text-xs sm:text-sm border-2 border-white shadow-xl active:scale-95 transition cursor-pointer"
                  >
                    🧽 {t('effects.cleanWipeBtn')}
                  </button>
                )}

                <BossRoundBanner state={publicState} variant="compact" />

                {qOver?.reason === 'babel' && isForeign && (
                  <div className="px-3 py-1.5 rounded-xl bg-purple-700 border-2 border-fuchsia-300 text-xs font-black text-center animate-pulse">
                    🗣️ {t('question.babelBanner', { lang: `${langMeta.flag} ${langMeta.nativeName}` })}
                  </div>
                )}

                {privateState.effects?.babelFallback && (
                  <div className="px-3 py-1.5 rounded-xl bg-purple-700 border border-fuchsia-300 text-xs font-black text-center">
                    🗣️ {t('question.babelFallback')}
                  </div>
                )}

                {qOver?.reason === 'immunity' && (
                  <div className="px-3 py-1.5 rounded-xl bg-emerald-700 border border-emerald-300 text-xs font-black text-center">
                    🕊️ {t('question.immunityOwlBanner')}
                  </div>
                )}

                {qOver?.reason === 'clean_wipe' && (
                  <div className="px-3 py-1.5 rounded-xl bg-teal-700 border border-teal-300 text-xs font-black text-center">
                    🧽 {t('effects.cleanWipeUsed')}
                  </div>
                )}

                {privateState.effects?.halfTime && (
                  <div className="px-3 py-1.5 rounded-xl bg-orange-600 border border-yellow-300 text-xs font-black text-center animate-pulse">
                    ⏳ {t('question.halfTimeBanner')}
                  </div>
                )}

                {privateState.hostWhisper && (
                  <div className="px-3 py-2 rounded-xl bg-gradient-to-r from-fuchsia-700 to-indigo-700 border-2 border-yellow-300 text-xs font-black text-center shadow-lg">
                    🎙️ {t('effects.hostWhisperTitle')} {privateState.hostWhisper}
                  </div>
                )}

                {qEffects.butterSlippedNotice && privateState.myAnswer === null && (
                  <div className="px-3 py-2 rounded-xl bg-amber-400 text-black border-2 border-white text-xs font-black text-center shadow animate-bounce">
                    🧈 {t('effects.butterFingersSlip')}
                  </div>
                )}

                {secondChanceBanner && (
                  <div className="px-3 py-2 rounded-xl bg-lime-400 text-black border-2 border-white text-xs font-black text-center shadow">
                    🔄 {secondChanceBanner}
                  </div>
                )}

                {privateState.slowMotion?.active && privateState.myAnswer === null && (
                  <div className="px-3 py-1.5 rounded-xl bg-amber-900/90 border border-amber-300 text-xs font-black text-amber-200 text-center">
                    🐌 {t('effects.slowMotionHint')}
                  </div>
                )}

                {(qEffects.flashlightActive || qEffects.mirrorRoomActive || privateState.nerdPeek) && (
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    {qEffects.flashlightActive && (
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-900 border border-yellow-300 text-xs font-black text-yellow-300">
                        🔦 {t('effects.flashlightTitle')} ({Math.ceil(qEffects.flashlightRemainingMs / 1000)}{t('secondsAbbr')})
                      </span>
                    )}
                    {qEffects.mirrorRoomActive && (
                      <span className="px-2.5 py-0.5 rounded-full bg-fuchsia-900 border border-fuchsia-300 text-xs font-black text-fuchsia-100">
                        🪞 {t('effects.mirrorRoomBanner')} ({Math.ceil(qEffects.mirrorRemainingMs / 1000)}{t('secondsAbbr')})
                      </span>
                    )}
                    {privateState.nerdPeek && (
                      <span className="px-2.5 py-0.5 rounded-full bg-violet-800 border border-violet-300 text-xs font-black text-white">
                        🤓 {t('effects.nerdPeekTitle')} {t('effects.nerdPeekVotes', { count: privateState.nerdPeek.totalVotes })}
                      </span>
                    )}
                  </div>
                )}

                {/* Palco da Pergunta + Opções + Overlays */}
                <div
                  inert={Boolean(publicState.paused)}
                  onPointerDown={qEffects.handleFlashlightPointer}
                  onPointerMove={(e) => {
                    qEffects.handleFlashlightPointer(e);
                    if (qEffects.showInk && e.buttons > 0) {
                      soundEngine.playMicroSfx('ink_scrub');
                    }
                  }}
                  onTouchMove={() => {
                    if (qEffects.showInk) {
                      soundEngine.playMicroSfx('ink_scrub');
                    }
                  }}
                  className="player-question-area relative flex-1 flex flex-col justify-between gap-3 rounded-2xl min-h-[290px]"
                >
                  <div
                    className={`flex-1 flex flex-col justify-between gap-3 transition-transform ${
                      crackedActive ? 'translate-x-0.5 -translate-y-0.5 rotate-[0.35deg]' : ''
                    }`}
                  >
                    <div
                      dir={langMeta?.dir || 'ltr'}
                      className="player-question-prompt studio-panel-focus border-2 border-yellow-400 rounded-2xl p-4 text-center"
                    >
                      <div className="flex items-center justify-center gap-2 mb-1 flex-wrap">
                        <span className="text-xs font-black uppercase text-yellow-300">{tTheme(publicState.question.theme)}</span>
                        <DifficultyBadge difficulty={publicState.question.difficulty} />
                        {isForeign && (
                          <span className="px-2 py-0.5 rounded-full bg-purple-700 border border-fuchsia-300 text-xs font-black">
                            {langMeta.flag} {langMeta.nativeName}
                          </span>
                        )}
                      </div>
                      <div className={`${tinyActive ? 'sabotage-tiny-text' : 'text-base md:text-lg leading-snug'} font-black`}>
                        {displayQuestion}
                      </div>
                    </div>

                    <div
                      dir={langMeta?.dir || 'ltr'}
                      style={{
                        touchAction: qEffects.flashlightActive ? 'none' : undefined,
                        transform: qEffects.shouldMirrorFlip ? 'scaleX(-1)' : undefined
                      }}
                      className={`player-question-options grid grid-cols-1 md:grid-cols-2 gap-2.5 flex-1 overflow-hidden ${
                        qEffects.runawayActive ? 'p-2.5' : ''
                      }`}
                    >
                      {qEffects.effectiveOptionOrder.map((origIdx, visualPos) => {
                        const eliminated = privateState.effects?.eliminatedOptions?.includes(origIdx);
                        const picked = privateState.myAnswer === origIdx;
                        const isFakeHint =
                          privateState.fakeHint !== null &&
                          privateState.fakeHint !== undefined &&
                          origIdx === privateState.fakeHint &&
                          !eliminated &&
                          privateState.myAnswer === null;
                        const nerdPct = privateState.nerdPeek
                          ? privateState.nerdPeek.percentages?.[origIdx] ?? 0
                          : null;
                        const isSlowCharging = qEffects.slowCharge?.optionIndex === origIdx;
                        const isSlipped = qEffects.slippedOptionIdx === origIdx;
                        const runOffset = qEffects.runawayOffsets[visualPos] || { x: 0, y: 0 };

                        const hasPickedAny = privateState.myAnswer !== null && privateState.myAnswer !== undefined;
                        return (
                          <button
                            key={origIdx}
                            type="button"
                            disabled={watching || eliminated || hasPickedAny}
                            onClick={() => qEffects.handleOptionClick(origIdx)}
                            style={{
                              transform: qEffects.runawayActive
                                ? `translate(${runOffset.x}px, ${runOffset.y}px)`
                                : undefined
                            }}
                            className={`player-question-option relative overflow-hidden w-full min-h-[52px] min-w-[44px] py-3 px-4 rounded-2xl bg-gradient-to-b ${btnColors[visualPos]} border-2 font-black flex items-center justify-between gap-2 shadow-lg transition ${
                              eliminated
                                ? 'opacity-20 line-through cursor-not-allowed'
                                : hasPickedAny
                                  ? picked
                                    ? 'cursor-default ring-4 ring-yellow-300 scale-[1.02]'
                                    : 'cursor-default opacity-75'
                                  : 'cursor-pointer active:scale-95 hover:brightness-110'
                            } ${
                              isFakeHint ? 'ring-4 ring-lime-300 shadow-[0_0_22px_rgba(163,230,53,0.95)] animate-pulse' : ''
                            } ${isSlipped ? 'butter-slip' : ''}`}
                          >
                            {/* Barra de progresso Câmera Lenta */}
                            {isSlowCharging && (
                              <div
                                aria-hidden="true"
                                className="absolute inset-y-0 left-0 bg-yellow-200/40 pointer-events-none transition-[width] duration-75"
                                style={{ width: `${qEffects.slowProgress}%` }}
                              />
                            )}

                            {/* Barra anônima Cola do Nerd */}
                            {nerdPct !== null && (
                              <div
                                aria-hidden="true"
                                className="absolute bottom-0 left-0 h-1.5 bg-white/80 pointer-events-none transition-all duration-200"
                                style={{ width: `${nerdPct}%` }}
                              />
                            )}

                            <span className="relative z-10 flex items-center gap-2.5 min-w-0">
                              <span className="w-8 h-8 rounded-lg bg-black/30 text-white flex items-center justify-center text-sm font-black shrink-0 tabular-nums">
                                {visualPos + 1}
                              </span>
                              <span className={`text-left break-words ${tinyActive ? 'sabotage-tiny-text' : 'text-sm md:text-base'}`}>
                                {displayOptions[origIdx]}
                              </span>
                            </span>

                            <span className="relative z-10 flex flex-col items-end gap-1 shrink-0">
                              {picked && (
                                <span className="px-2 py-0.5 rounded bg-yellow-300 text-slate-950 text-xs font-black shadow">
                                   <span aria-hidden="true">✓</span> <span className="player-answer-choice-label">{t('ux.yourChoice', null, 'Sua escolha')}</span>
                                 </span>
                              )}
                              {isFakeHint && (
                                <span className="px-1.5 py-0.5 rounded bg-lime-300 text-slate-950 text-xs font-black uppercase shadow">
                                  💡 {t('effects.fakeHintTag')}
                                </span>
                              )}
                              {isSlowCharging && (
                                <span className="px-1.5 py-0.5 rounded bg-black/75 text-yellow-300 text-xs font-black tabular-nums">
                                  🐌 {qEffects.slowProgress}%
                                </span>
                              )}
                              {nerdPct !== null && (
                                <span className="px-1.5 py-0.5 rounded bg-black/65 text-cyan-200 text-xs font-black tabular-nums">
                                  {nerdPct}%
                                </span>
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Overlays Visuais Não-Bloqueantes */}
                  {qEffects.flashlightActive && <FlashlightOverlay pos={qEffects.flashlightPos} />}
                  {crackedActive && <CrackedScreenOverlay />}
                  {tvStaticActive && <TvStaticOverlay />}
                  {chaosSirenActive && <ChaosSirenOverlay />}

                  {/* Fila Determinística de Overlays Bloqueantes: 1º Gelo -> 2º Tinta -> 3º Pombo -> 4º Pop-ups */}
                  {qEffects.showIce && (
                    <MinigameIce serverHits={privateState.effects?.iceHits || 0} onHit={handleHitIce} />
                  )}
                   {qEffects.showInk && (
                     <MinigameInk
                       onCleared={handleClearInk}
                       onRestoreFocus={() => playerRootRef.current?.querySelector('.player-question-option:enabled')?.focus({ preventScroll: true })}
                     />
                   )}
                  {qEffects.showPigeon && (
                    <MinigamePigeon hits={privateState.pigeon?.hits || 0} onShoo={handleShooPigeon} />
                  )}
                  {qEffects.showPopups && (
                    <MinigamePopups closed={privateState.fakePopups?.closed || 0} onClosePopup={handleClosePopup} />
                  )}
                </div>

                {privateState.myAnswer !== null && (
                  <div role="status" className="player-answer-confirmation py-2.5 rounded-xl bg-emerald-600/90 border border-white text-center text-xs font-black">
                    ✓ {t('question.answerSentWaiting')}
                  </div>
                )}
              </div>
              );
            })()}

            {/* REVELAÇÃO */}
            {publicState.phase === 'REVEAL' && publicState.lastReveal && (
              <div className="flex-1 flex flex-col items-center justify-center text-center gap-3.5">
                <BossRoundBanner state={publicState} variant="compact" />
                {(() => {
                  const myRes = publicState.lastReveal.breakdown.find((b) => b.playerId === privateState.playerId);
                  const reactionMood = myRes?.isCorrect
                    ? 'feliz'
                    : myRes?.riggedSaved
                      ? 'neutro'
                      : me?.mood || 'triste';
                  const revealOptions = privateState.questionOverride?.options || publicState.question?.options || [];
                  const correctIdx = publicState.lastReveal.correctIndex;
                  return (
                    <>
                      <div className={`transition-transform ${myRes?.isCorrect ? 'pop-in' : 'scale-95 opacity-85'}`}>
                        <AvatarArt character={me} mood={reactionMood} size="xl" />
                      </div>
                      <h2 className="text-3xl font-black text-yellow-300 telop-text">
                        {watching ? t('show.grandFinal') : myRes?.isCorrect
                          ? t('reveal.youGotIt')
                          : myRes?.riggedSaved
                            ? t('reveal.riggedJudgeTitle')
                            : t('reveal.youMissed')}
                      </h2>
                      <div
                        className={`px-6 py-2.5 rounded-2xl text-2xl font-black border-2 border-white tabular-nums ${
                          (myRes?.delta || 0) > 0
                            ? 'bg-emerald-600'
                            : (myRes?.delta || 0) < 0
                              ? 'bg-red-700 opacity-85'
                              : 'bg-slate-700 opacity-85'
                        }`}
                      >
                        {(myRes?.delta || 0) >= 0 ? `+${myRes?.delta || 0}` : myRes?.delta} {ptsAbbr}
                      </div>
                      {myRes?.notes?.length > 0 && (
                        <div className="text-sm font-black text-amber-200">{myRes.notes.join(' • ')}</div>
                      )}
                      {revealOptions.length > 0 ? (
                        <div className="w-full max-w-lg grid grid-cols-1 sm:grid-cols-2 gap-2 text-left">
                          {revealOptions.map((optText, idx) => {
                            const isCorrectOpt = idx === correctIdx;
                            const isMyPick = myRes?.optionIndex === idx;
                            return (
                              <div
                                key={idx}
                                className={`rounded-xl border-2 px-3 py-2 flex items-center justify-between gap-2 text-xs font-black ${
                                  isCorrectOpt
                                    ? 'bg-emerald-800/85 border-emerald-300 text-white ring-2 ring-emerald-300'
                                    : isMyPick
                                      ? 'bg-rose-900/85 border-rose-300 text-rose-100 ring-2 ring-rose-300'
                                      : 'bg-slate-900/75 border-white/25 text-white/90'
                                }`}
                              >
                                <span className="flex items-center gap-2 min-w-0">
                                  <span className="w-6 h-6 rounded-md bg-black/40 flex items-center justify-center shrink-0 tabular-nums">
                                    {idx + 1}
                                  </span>
                                  <span className="break-words">{optText}</span>
                                </span>
                                {(isCorrectOpt || isMyPick) && (
                                  <span
                                    className={`shrink-0 px-1.5 py-0.5 rounded text-xs font-black ${
                                      isCorrectOpt ? 'bg-emerald-200 text-slate-950' : 'bg-rose-200 text-slate-950'
                                    }`}
                                  >
                                    {isCorrectOpt
                                      ? isMyPick
                                        ? '✓ Correta · Sua'
                                        : '✓ Correta'
                                      : '✗ Sua escolha'}
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="text-sm font-bold text-white/80">
                          {t('reveal.correctAnswerPrefix')} <span className="text-emerald-300 font-black">{publicState.lastReveal.correctText}</span>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            )}

            {/* MINIGAMES DE APOSTA E DUELO (2 OU 1 / ÍMPAR OU PAR / JOGO DA VELHA) */}
            {(publicState.phase === 'MINIGAME_BET' ||
              publicState.phase === 'MINIGAME_PLAY' ||
              publicState.phase === 'MINIGAME_REVEAL') && (
              <div className="flex-1 flex flex-col gap-2.5">
                {publicState.phase === 'MINIGAME_BET' && shouldShowTip('firstDuel') && (
                  <FirstTimeTip
                    text={t('tips.firstDuel', null, 'Dica de Duelo: os duelistas definem o pote e a plateia pode apostar em quem vai vencer!')}
                    onDismiss={() => dismissTip('firstDuel')}
                  />
                )}
                <MiniGameArena
                  socket={socket}
                  publicState={publicState}
                  privateState={privateState}
                  isHostScreen={false}
                />
              </div>
            )}

            {/* O MERCADOR MISTERIOSO (+ ABA TIGRINHO) */}
            {publicState.phase === 'MERCHANT' && (
              <div className="player-merchant-content flex flex-col gap-3 relative">
                {/* Abas Mercador vs Tigrinho */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => { soundEngine.playMicroSfx('click'); setMerchantTab('cards'); }}
                    aria-pressed={merchantTab === 'cards'}
                    className={`min-h-11 py-2.5 rounded-xl font-black text-sm border transition cursor-pointer ${
                      merchantTab === 'cards'
                        ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-black border-white shadow-lg'
                        : 'bg-black/45 text-amber-200 border-amber-500/40 hover:bg-black/65'
                    }`}
                  >
                    🏪 {t('merchant.tabCards')}
                  </button>
                  <button
                    type="button"
                    onClick={() => { soundEngine.playMicroSfx('click'); setMerchantTab('tigrinho'); }}
                    aria-pressed={merchantTab === 'tigrinho'}
                    className={`min-h-11 py-2.5 rounded-xl font-black text-sm border transition cursor-pointer ${
                      merchantTab === 'tigrinho'
                        ? 'bg-gradient-to-r from-orange-500 via-amber-400 to-yellow-300 text-black border-white shadow-lg'
                        : 'bg-black/45 text-orange-200 border-orange-500/40 hover:bg-black/65'
                    }`}
                  >
                    🐯 {t('merchant.tabTigrinho')}
                  </button>
                </div>

                {merchantTab === 'tigrinho' ? (
                  <TigrinhoPanel
                    socket={socket}
                    publicTigrinho={publicState.tigrinho}
                    requireQuizClose={['ladder', 'classic_18'].includes(publicState.settings?.deckMode)}
                    privateTigrinho={privateState.tigrinho}
                    playerScore={privateState.score}
                    inDebt={privateState.inDebt}
                    canPlay={true}
                    paused={publicState.paused}
                    players={publicState.players}
                  />
                ) : (
                  <>
                    {(publicState.merchantInflation === 2 ||
                      privateState.merchantCouponActive ||
                      privateState.underdogActive ||
                      (privateState.midasFreeBuys || 0) > 0) && (
                      <div className="flex flex-wrap justify-center gap-1.5">
                        {publicState.merchantInflation === 2 && (
                          <span className="px-2.5 py-0.5 rounded-full bg-red-600 text-white border border-white text-xs font-black">
                            📈 {t('merchant.inflationBanner')}
                          </span>
                        )}
                        {privateState.merchantCouponActive && (
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white border border-white text-xs font-black">
                            🎟️ {t('merchant.couponBadge')}
                          </span>
                        )}
                        {privateState.underdogActive &&
                          !privateState.merchantCouponActive &&
                          !(privateState.midasFreeBuys > 0) && (
                          <span className="px-2.5 py-0.5 rounded-full bg-sky-700 text-white border border-white text-xs font-black">
                            🛟 {t('badges.underdogDiscount', null, '-25% Lanterna')}
                          </span>
                        )}
                        {(privateState.midasFreeBuys || 0) > 0 && (
                          <span className="px-2.5 py-0.5 rounded-full bg-black text-yellow-300 border border-white text-xs font-black">
                            ✋ {t('effects.statusMidasFree', { count: privateState.midasFreeBuys })}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Ativação rápida de Vale-Desconto & Mão de Midas diretamente na loja */}
                    {((merchantCouponCard && !privateState.merchantCouponActive) || midasCard) && (
                      <div className="flex flex-wrap gap-2">
                        {merchantCouponCard && !privateState.merchantCouponActive && (
                          <button
                            type="button"
                            onClick={() => handlePlayCard(merchantCouponCard)}
                            className="flex-1 py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs border-2 border-white shadow cursor-pointer active:scale-95"
                          >
                            🎟️ {t('merchant.playCouponHere')}
                          </button>
                        )}
                        {midasCard && (
                          <button
                            type="button"
                            onClick={() => handlePlayCard(midasCard)}
                            className="flex-1 py-2 px-3 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-black text-xs border-2 border-white shadow cursor-pointer active:scale-95"
                          >
                            ✋ {t('merchant.playMidasHere')}
                          </button>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-4 gap-1.5 sm:gap-3">
                      {publicState.merchantStock.map((item) => {
                        const card = tCard(item.card);
                        const effectiveCost = getEffectiveMerchantPrice(item, privateState);
                        const needsCredit = effectiveCost > 0 && privateState.score < effectiveCost;
                        const blocked = needsCredit && privateState.inDebt;
                        const hasDiscount = effectiveCost < item.cost;
                        const hasInflation = publicState.merchantInflation === 2 && item.baseCost && item.cost > item.baseCost;
                        const isFocused = focusedMerchantOffer?.stockId === item.stockId;

                        return (
                          <CardPreviewTrigger
                            key={item.stockId}
                            card={card}
                            disabled={Boolean(item.sold)}
                            className="min-w-0"
                          >
                            <button
                              type="button"
                              aria-label={`${card.name} — ${effectiveCost} ${ptsAbbr}`}
                              aria-pressed={isFocused}
                              onClick={() => {
                                soundEngine.playMicroSfx('click');
                                setFocusedMerchantStockId(item.stockId);
                              }}
                              className="flex w-full min-w-0 flex-col items-center gap-1.5 rounded-lg cursor-pointer focus-visible:outline-2 focus-visible:outline-yellow-300"
                            >
                              <div className="relative w-full max-w-28">
                                <CardArt
                                  card={card}
                                  flipped={Boolean(item.sold)}
                                  selected={isFocused && !item.sold}
                                  liftOnSelect={false}
                                  loading="eager"
                                  isLegendary={card.isLegendary}
                                  alt={card.name}
                                  className="w-full"
                                />
                                {item.sold && (
                                  <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-xl bg-black/55 p-1">
                                    <span className="stamp-anim px-2 py-0.5 bg-red-600 border border-white text-white font-black text-xs tracking-wider shadow">
                                      {t('merchant.soldBadge')}
                                    </span>
                                  </div>
                                )}
                              </div>

                              {item.sold ? (
                                <span className="px-2 py-0.5 rounded bg-red-600 border border-white text-xs font-black">
                                  {t('merchant.soldBadge')}
                                </span>
                              ) : blocked ? (
                                <span className="px-2 py-0.5 rounded bg-black/80 text-red-400 text-xs font-black">
                                  {t('badges.inDebtShort')}
                                </span>
                              ) : needsCredit ? (
                                <span className="px-1 py-0.5 rounded-lg bg-red-700 border border-yellow-300 text-center text-xs font-black leading-tight tabular-nums">
                                  💳 {t('merchant.creditWithCost', { cost: effectiveCost, fee: publicState.merchantCreditFee })}
                                </span>
                              ) : (
                                <div className="flex flex-col items-center gap-0.5">
                                  {(hasDiscount || hasInflation) && (
                                    <span className="text-xs font-black line-through opacity-80 bg-black/40 px-1.5 rounded tabular-nums">
                                      {hasDiscount ? item.cost : item.baseCost} {ptsAbbr}
                                    </span>
                                  )}
                                  <span
                                    className={`px-1.5 py-0.5 rounded-lg text-center text-xs font-black tabular-nums ${
                                      effectiveCost === 0
                                        ? 'bg-emerald-400 text-black border border-white'
                                        : 'bg-yellow-400 text-black'
                                    }`}
                                  >
                                    {effectiveCost === 0
                                      ? `✋ ${t('merchant.freeBadge')}`
                                      : `${privateState.merchantCouponActive ? '🎟️ ' : ''}${effectiveCost} ${ptsAbbr}`}
                                  </span>
                                </div>
                              )}
                            </button>
                          </CardPreviewTrigger>
                        );
                      })}
                    </div>

                    {/* Painel único de inspeção da carta do Mercador + botão Comprar */}
                    {focusedMerchantOffer && (() => {
                      const focusedCard = tCard(focusedMerchantOffer.card);
                      const fCost = getEffectiveMerchantPrice(focusedMerchantOffer, privateState);
                      return (
                        <div className="studio-panel rounded-2xl border-2 border-yellow-400/75 p-3.5 space-y-2.5 shadow-xl">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="text-base font-black text-yellow-300">
                              {getTargetSealIcon(focusedCard.targetType)} {focusedCard.name}
                            </div>
                            <span className="px-2.5 py-0.5 rounded-full bg-black/55 text-xs font-black uppercase text-cyan-200">
                              {focusedCard.attributeLabel}
                            </span>
                          </div>
                          <p className="text-xs md:text-sm text-white/95 leading-snug font-bold">
                            {focusedCard.description}
                          </p>
                          <div className="player-merchant-purchase">
                            <MerchantPurchase cost={fCost} score={privateState.score}
                              creditFee={publicState.merchantCreditFee} inDebt={privateState.inDebt}
                              sold={focusedMerchantOffer.sold} paused={publicState.paused}
                              onBuy={() => handleBuyCard(focusedMerchantOffer.stockId)} />
                          </div>
                        </div>
                      );
                    })()}

                    {pendingBuyStockId && (
                      <MerchantDiscardDialog
                        title={t('merchant.handFullTitle')}
                        onCancel={() => {
                          setPendingBuyStockId(null);
                          setSelectedDiscardIds([]);
                        }}
                      >
                        <div className="text-center">
                          <div className="text-base font-black text-yellow-300">
                            🃏 {t('merchant.handFullTitle')} ({normalHand.length}/5)
                          </div>
                          <div className="text-xs text-white/80">
                            {t('merchant.handFullDesc')}
                          </div>
                        </div>
                        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                          {normalHand.map((rawCard) => {
                            const c = tCard(rawCard);
                            const picked = selectedDiscardIds.includes(c.instanceId);
                            return (
                              <button
                                key={c.instanceId}
                                type="button"
                                aria-pressed={neededMerchantDiscards > 1 ? picked : undefined}
                                onClick={() => handleToggleDiscardPick(c.instanceId)}
                                className={`w-full p-2.5 rounded-xl bg-gradient-to-r ${c.color} border-2 flex items-center justify-between text-xs font-black cursor-pointer transition ${
                                  picked ? 'ring-4 ring-yellow-300 border-white scale-[1.01]' : ''
                                }`}
                              >
                                <span className="flex items-center gap-2 min-w-0">
                                  <CardArt card={c} interactiveTilt={false} className="w-8 shrink-0" />
                                  <span className="truncate">{c.name}</span>
                                </span>
                                <span className="bg-black/60 px-2 py-0.5 rounded text-xs shrink-0">
                                  {neededMerchantDiscards === 1
                                    ? t('merchant.discardBtn')
                                    : picked
                                      ? '✓'
                                      : t('merchant.discardBtn')}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                        {neededMerchantDiscards > 1 && (
                          <button
                            type="button"
                            disabled={selectedDiscardIds.length < neededMerchantDiscards}
                            onClick={() => handleBuyCard(pendingBuyStockId, selectedDiscardIds)}
                            className={`py-2.5 rounded-xl font-black text-xs border-2 transition ${
                              selectedDiscardIds.length >= neededMerchantDiscards
                                ? 'bg-yellow-400 text-black border-white cursor-pointer'
                                : 'bg-white/10 text-white/40 border-white/20 cursor-not-allowed'
                            }`}
                          >
                            🗑️ {t('merchant.discardBtn')} ({selectedDiscardIds.length}/{neededMerchantDiscards})
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setPendingBuyStockId(null);
                            setSelectedDiscardIds([]);
                          }}
                          className="py-2 rounded-xl bg-white/15 text-xs font-black cursor-pointer"
                        >
                          {t('merchant.cancelBuy')}
                        </button>
                      </MerchantDiscardDialog>
                    )}
                  </>
                )}

                {shouldShowTip('firstMerchant') && (
                  <FirstTimeTip
                    text={t('tips.firstMerchant', null, 'Dica: gaste seus pontos em cartas ou arrisque no Tigrinho — se ficar sem pontos suficientes, dá para pegar 1 carta no fiado!')}
                    onDismiss={() => dismissTip('firstMerchant')}
                  />
                )}

                <div className="space-y-1.5 pt-1" style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom))' }}>
                  {(publicState.readyTotal || 0) > 0 && (
                    <div className="text-center text-xs font-black text-emerald-200">
                      {t(
                        'pace.readyCount',
                        { ready: publicState.readyCount || 0, total: publicState.readyTotal || 0 },
                        `Prontos ${publicState.readyCount || 0}/${publicState.readyTotal || 0}`
                      )}
                    </div>
                  )}
                  <button
                    type="button"
                    disabled={readySent || Boolean(publicState.paused)}
                    onClick={handleReady}
                    className={`w-full min-h-[56px] rounded-2xl font-black text-base border-2 border-white shadow-xl flex items-center justify-center gap-2 transition ${
                      readySent
                        ? 'bg-emerald-700/85 text-emerald-100 cursor-default'
                        : 'bg-gradient-to-r from-emerald-500 to-green-600 hover:brightness-110 text-black active:scale-95 cursor-pointer'
                    }`}
                  >
                    <Check className="w-5 h-5" />
                    {readySent
                      ? t(
                          'pace.waitingOthers',
                          { count: Math.max(0, (publicState.readyTotal || 0) - (publicState.readyCount || 0)) },
                          `Pronto! Aguardando ${Math.max(0, (publicState.readyTotal || 0) - (publicState.readyCount || 0))}...`
                        )
                      : t('pace.readyBtn', null, 'PRONTO ✓')}
                  </button>
                </div>
              </div>
            )}

            {/* GAME OVER */}
            {publicState.phase === 'GAME_OVER' && (() => {
              const myRank = me?.team ? publicState.teams.findIndex(team => team.id === me.team) + 1
                : 1 + publicState.players.filter(p => p.score > privateState.score).length;
              const myAwards = (publicState.nightAwards || []).filter(
                (a) => a.playerId === privateState.playerId
              );
              const series = publicState.series;
              const myCupWins = series?.enabled ? series.wins?.[privateState.playerId] || 0 : 0;
              const cupChampion = series?.finished && publicState.players.find(p => p.id === series.champion);
              const isWinner = publicState.winner?.members?.includes(privateState.playerId) || publicState.winner?.id === privateState.playerId;

              return (
              <div
                className="flex-1 flex flex-col items-center justify-center text-center gap-4 py-8"
                style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom))' }}
              >
                {cupChampion && (
                  <div role="status" className="rounded-2xl border border-yellow-300 bg-amber-950 px-4 py-3 text-sm font-black text-yellow-200">
                    🏆 {t('cup.championStamp')} · {cupChampion.name}
                    <p className="mt-1 text-xs">{t('cup.seriesFinished')}</p>
                  </div>
                )}
                {isWinner ? (
                  <section className="match-finale match-finale--phone">
                    <div className="match-finale__lights" aria-hidden="true" />
                    <div className="match-finale__portrait">
                      <Trophy className="match-finale__trophy" aria-hidden="true" />
                      <AvatarArt character={me} mood="feliz" className="match-finale__avatar" />
                    </div>
                    <h2 className="match-finale__title">{t('gameOver.youAreChampion')}</h2>
                    <div className="match-finale__score tabular-nums">
                      {t('gameOver.yourFinalScore', { score: privateState.score })}
                    </div>
                  </section>
                ) : (
                  <>
                    <AvatarArt character={me} mood={me?.mood} size="xl" />
                    <h2 className="text-3xl font-black text-yellow-300 telop-text">
                      {publicState.winner?.tied ? t('party.tie') : t('gameOver.championBanner', { name: publicState.winner?.name })}
                    </h2>
                  </>
                )}

                <div className="flex flex-wrap items-center justify-center gap-2">
                  <span className="px-4 py-1.5 rounded-full bg-indigo-800 border border-cyan-300 text-sm font-black text-white tabular-nums">
                    {t('gameOver.yourRank', { rank: myRank }, `Sua colocação: #${myRank}`)}
                  </span>
                  {series?.enabled && (
                    <span className="px-4 py-1.5 rounded-full bg-amber-800/80 border border-yellow-300 text-sm font-black text-yellow-200 tabular-nums">
                      {t('cup.roundProgress', { match: series.matchIndex || 1, bestOf: series.bestOf || 3 }, `Partida ${series.matchIndex || 1}/${series.bestOf || 3}`)}
                      {myCupWins > 0 ? ` · ${t('cup.standLabel', { wins: myCupWins }, `${myCupWins}🏆`)}` : ''}
                    </span>
                  )}
                </div>

                {!isWinner && (
                  <div className="text-xl font-black tabular-nums">{t('gameOver.yourFinalScore', { score: privateState.score })}</div>
                )}

                <MatchRecap room={publicState} playerId={privateState.playerId} />
                {myAwards.length > 0 && (
                  <div className="w-full max-w-md space-y-2">
                    {myAwards.map((award) => {
                      const awardTitle = t(`awards.${award.awardId}.title`, null, award.awardId);
                      const awardDesc = formatAwardDesc(t, award);
                      return (
                        <div
                          key={award.awardId}
                          className="studio-panel rounded-2xl border-2 border-fuchsia-400 p-3 space-y-1 shadow-lg"
                        >
                          <div className="flex items-center justify-center gap-1.5 text-sm font-black text-yellow-300">
                            <Award className="w-4 h-4" aria-hidden="true" />
                            <span aria-hidden="true">{AWARD_ICONS[award.awardId] || '🏅'}</span>
                            <span>{t('gameOver.yourAward', { award: awardTitle }, `Prêmio da Noite: ${awardTitle}`)}</span>
                          </div>
                          {awardDesc && <div className="text-xs text-white/80">{awardDesc}</div>}
                        </div>
                      );
                    })}
                  </div>
                )}

                {!demo && <p className="text-xs text-white/75">{t('gameOver.waitHostRestart')}</p>}

                <a
                  href="/?mode=host&host=1&source=guest_cta"
                  onClick={() => {
                    try {
                      sessionStorage.removeItem('quiz_caos_host_session_v1');
                    } catch {
                      // Ignore storage errors
                    }
                  }}
                  className="mt-1 inline-flex items-center justify-center gap-2 min-h-[52px] px-6 py-3 rounded-2xl bg-gradient-to-r from-yellow-400 to-amber-500 border-2 border-white text-black font-black text-base shadow-xl hover:brightness-110 transition"
                >
                  <Sparkles className="w-5 h-5" aria-hidden="true" />
                  {t('gameOver.guestHostCta', null, 'Seja o Host da próxima!')}
                </a>
              </div>
              );
            })()}
          </div>

          {/* COLUNA DIREITA / PAINEL VISUAL PERMANENTE DAS CARTAS & STATUS (PC + CELULAR) */}
          {inMatchPhases && (
            <aside
              className={`lg:col-span-5 studio-panel border-2 border-[var(--studio-border)] rounded-2xl p-3.5 flex-col justify-between gap-3 ${
                publicState.phase === 'QUESTION' ||
                (publicState.phase === 'PREPARATION' && !publicState.battleFeed?.length && !statusBadges.length)
                  ? 'hidden lg:flex' : 'flex'
              }`}
            >
              {publicState.phase !== 'PREPARATION' ? (
                <>
                  <div className="flex items-center justify-between border-b border-white/15 pb-2">
                    <div>
                      <div className="text-sm font-black text-yellow-300 flex items-center gap-1.5 flex-wrap">
                        🃏 {t('preparation.playerHandHeader', { count: normalHand.length })}
                        {legendaryCount > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-yellow-400 text-black text-xs font-black">
                            +✨{legendaryCount}
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-bold text-fuchsia-200">
                        {publicState.phase === 'MERCHANT'
                          ? `🎟️ ${t('merchant.playCouponHere')} / ✋ ${t('merchant.playMidasHere')}`
                          : publicState.phase === 'QUESTION'
                            ? `🧽 ${t('effects.cleanWipeBtn')}`
                            : `🔒 ${t('preparation.visibleToPlan', { seconds: publicState.settings.prepTime })}`}
                      </div>
                    </div>
                  </div>

                  {hand.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center p-6 border-2 border-dashed border-white/20 rounded-xl text-xs font-bold text-white/60">
                      {t('preparation.noCardsWaitMerchant')}
                    </div>
                  ) : (
                    <div className="space-y-3 flex-1">
                      <div className="flex items-end gap-2.5 overflow-x-auto snap-x snap-mandatory pt-6 pb-2 px-1">
                        {hand.map((rawCard) => {
                          const c = tCard(rawCard);
                          const isSelected = activeCard?.instanceId === c.instanceId;
                          const isFlippingIn = flipInCardIds.includes(c.instanceId);
                          const merchantPlayable =
                            publicState.phase === 'MERCHANT' &&
                            ((c.id === 'merchant_coupon' && !privateState.merchantCouponActive) ||
                              c.id === 'legend_midas_touch');
                          const questionPlayable =
                            publicState.phase === 'QUESTION' &&
                            c.id === 'clean_wipe' &&
                            qEffects.hasActiveVisualDebuff &&
                            privateState.myAnswer === null;

                          return (
                            <button
                              key={c.instanceId}
                              type="button"
                              aria-label={c.name}
                              aria-pressed={isSelected}
                              onClick={() => {
                                soundEngine.playMicroSfx('click');
                                if (merchantPlayable || questionPlayable) {
                                  handlePlayCard(rawCard);
                                  return;
                                }
                                setSelectedCardId(c.instanceId);
                              }}
                              className="relative snap-center shrink-0 cursor-pointer focus-visible:outline-none"
                            >
                              <CardArt
                                card={c}
                                selected={isSelected}
                                isLegendary={c.isLegendary}
                                flipped={isFlippingIn}
                                alt={c.name}
                                className={`w-20 sm:w-24 ${merchantPlayable || questionPlayable ? 'ring-3 ring-emerald-300 rounded-xl' : ''}`}
                              />
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute top-1 right-1 z-30 flex size-6 items-center justify-center rounded-full border border-white/60 bg-black/80 text-xs shadow"
                              >
                                {merchantPlayable ? '⚡' : questionPlayable ? '🧽' : getTargetSealIcon(c.targetType)}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {activeCard && (() => {
                        const localizedActive = tCard(activeCard);
                        const merchantPlayable =
                          publicState.phase === 'MERCHANT' &&
                          ((localizedActive.id === 'merchant_coupon' && !privateState.merchantCouponActive) ||
                            localizedActive.id === 'legend_midas_touch');
                        const questionPlayable =
                          publicState.phase === 'QUESTION' &&
                          localizedActive.id === 'clean_wipe' &&
                          qEffects.hasActiveVisualDebuff &&
                          privateState.myAnswer === null;
                        return (
                          <div className="rounded-xl border border-yellow-400/50 bg-black/45 p-3 space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-sm font-black text-yellow-300">
                                {getTargetSealIcon(localizedActive.targetType)} {localizedActive.name}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-black/60 text-xs font-black text-cyan-200">
                                {localizedActive.attributeLabel}
                              </span>
                            </div>
                            <p className="text-xs md:text-sm text-white/90 leading-snug font-bold">
                              {localizedActive.description}
                            </p>
                            {(merchantPlayable || questionPlayable) && (
                              <button
                                type="button"
                                onClick={() => handlePlayCard(activeCard)}
                                className="w-full py-2 rounded-lg bg-emerald-400 text-black text-xs font-black cursor-pointer"
                              >
                                {questionPlayable ? `🧽 ${t('effects.cleanWipeBtn')}` : `⚡ ${t('preparation.playCard')}`}
                              </button>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-2 flex-1" aria-live="polite">
                  <div className="text-xs font-black uppercase text-yellow-300">
                    💥 {t('preparation.battleFeedHeader')}
                  </div>
                  {publicState.battleFeed?.length > 0 ? (
                    <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                      {publicState.battleFeed.map((ev) => (
                        <div
                          key={ev.id}
                          className="pop-in flex items-center gap-2 rounded-xl border border-yellow-300/45 bg-black/50 px-3 py-2 text-xs font-bold text-white"
                        >
                          {ev.cardId === 'hand_swap' && <CardBack className="w-6 shrink-0" />}
                          <span>{ev.text}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-white/15 bg-black/35 p-3 text-center text-xs font-bold text-white/65">
                      {t('preparation.emptyFeed')} 🔪
                    </div>
                  )}
                </div>
              )}

              {/* Efeitos ativos em você nesta rodada (100% de getPlayerEffects via getActiveStatusBadges) */}
              <div
                className="bg-indigo-950/70 border border-white/15 rounded-xl p-2.5 text-xs font-bold flex flex-wrap gap-1.5 items-center"
                style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom))' }}
              >
                <span className="text-cyan-300 font-black">{t('preparation.yourStatuses')}</span>
                {statusBadges.length > 0 ? (
                  statusBadges.map((b) => (
                    <span key={b.label} className={`px-2 py-0.5 rounded text-xs font-black ${b.tone}`}>
                      {b.label}
                    </span>
                  ))
                ) : (
                  <span className="text-white/60 text-xs">{t('preparation.noActiveBuffs')}</span>
                )}
              </div>
              <div className="text-center text-xs text-white/60 font-bold">
                {t('a11y.keyboardShortcutsHint', null, 'Atalhos: 1–4 responde · Espaço quebra gelo/para relógio · Enter = Pronto')}
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
