import { ShowPanel, highlight } from '../common/ShowPanel.jsx';
import { MatchRecap } from '../common/MatchRecap.jsx';
import React, { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Award, Check, Eye, EyeOff, Pause, Play, Volume2, VolumeX, Mic, MicOff, Sparkles, SkipForward, RotateCcw, Trophy, Zap } from 'lucide-react';
import { useSocket } from '../../context/SocketContext.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import { AvatarArt } from '../common/AvatarArt.jsx';
import { AudioMixerPopover } from '../common/AudioMixerPopover.jsx';
import { BossRoundBanner } from '../common/BossRoundBanner.jsx';
import { CardArt, getCardFrameMeta } from '../common/CardArt.jsx';
import { CardBack } from '../common/CardBack.jsx';
import { CardCutIn } from '../common/CardCutIn.jsx';
import { NarratorStageBadge } from '../common/NarratorStageBadge.jsx';
import { StageStingerOverlay } from '../common/StageStingerOverlay.jsx';
import { CardPreviewTrigger } from '../common/CardPreviewTrigger.jsx';
import { CountdownBadge } from '../common/CountdownBadge.jsx';
import { DifficultyBadge } from '../common/DifficultyBadge.jsx';
import { RaceBar } from '../common/RaceBar.jsx';
import { TigrinhoPanel } from '../common/TigrinhoPanel.jsx';
import { MerchantDiscardDialog, MerchantPurchase } from '../common/MerchantPurchase.jsx';
import { MiniGameArena } from '../common/MiniGameArena.jsx';
import { StudioStage } from './StudioStage.jsx';
import { MinigameIce } from '../player/MinigameIce.jsx';
import { MinigameInk } from '../player/MinigameInk.jsx';
import { MinigamePigeon } from '../player/MinigamePigeon.jsx';
import { MinigamePopups } from '../player/MinigamePopups.jsx';
import {
  ChaosSirenOverlay,
  CrackedScreenOverlay,
  FlashlightOverlay,
  StudioBlackoutOverlay,
  TvStaticOverlay
} from '../player/QuestionChaosOverlays.jsx';
import { useQuestionEffects } from '../player/useQuestionEffects.js';
import {
  getAllowedDirectorThemes,
  getEffectiveMerchantPrice,
  getNormalHandCards
} from '../player/cardHelpers.js';
import { AVATARS } from '../../utils/avatars.js';
import { orderPodium, triggerShake } from '../../utils/feedback.js';
import { phaseToLighting } from '../../utils/lighting.js';
import { isReducedMotionActive } from '../../utils/reduceFx.js';
import {
  applyMatchResult,
  computeUnlockedPackages,
  getOrCreateHostDeviceId,
  loadHostProgress
} from '../../utils/hostProgress.js';
import { HostLobby } from '../menu/HostLobby.jsx';
import { MenuFrame, MenuStatus } from '../menu/MenuFrame.jsx';
import { soundEngine } from '../../utils/soundEngine.js';
import { voiceHost } from '../../utils/voiceHost.js';
import { pickNarratorCue, resolvePreparationCueGroup } from '../../utils/narratorCues.js';
import '../common/matchFinale.css';

const HOST_SESSION_KEY = 'quiz_caos_host_session_v1';

const DevDebugDrawer = import.meta.env.DEV
  ? lazy(() => import('./DebugDrawer.jsx').then((m) => ({ default: m.DebugDrawer })))
  : null;

const DEFENSE_CARD_IDS = new Set([
  'teflon_shield',
  'magic_mirror',
  'diplomatic_immunity',
  'clean_wipe',
  'lightning_rod',
  'shady_lawyer',
  'vip_bunker',
  'decoy_card',
  'hand_lock'
]);

const BUFF_CARD_IDS = new Set([
  'oracle_5050',
  'double_points',
  'error_insurance',
  'quick_bonus',
  'nerd_peek',
  'extra_time',
  'second_chance',
  'xray_scan',
  'high_roller',
  'host_whisper',
  'hot_streak',
  'merchant_coupon'
]);

const CHAOS_CARD_IDS = new Set([
  'sudden_death',
  'robin_hood',
  'hand_swap',
  'studio_blackout',
  'money_rain',
  'musical_chairs',
  'hyper_inflation',
  'mirror_room',
  'time_bomb'
]);

const HEAVY_SABOTAGE_CARD_IDS = new Set([
  'mirror_room',
  'sudden_death',
  'legend_zeus_fury',
  'legend_leader_meteor',
  'legend_black_hole',
  'time_bomb'
]);

function resolveCardFamily(item) {
  const cardId = item?.cardId || '';
  if (cardId.startsWith('legend_')) return 'lendaria';
  if (item?.type === 'shield' || item?.type === 'reflect' || DEFENSE_CARD_IDS.has(cardId)) {
    return 'defesa';
  }
  if (BUFF_CARD_IDS.has(cardId)) return 'conhecimento';
  if (item?.type === 'chaos' || CHAOS_CARD_IDS.has(cardId)) return 'caos';
  if (item?.type === 'attack') return 'trapaca';
  return 'conhecimento';
}

function resolveSubtitleSpeaker(rawSpeaker, publicState, t) {
  if (!rawSpeaker || rawSpeaker === 'Narrador' || rawSpeaker === 'narrator' || rawSpeaker === 'narrador') {
    return t('audio.captionSpeakerHost');
  }
  const boss = publicState?.currentBoss;
  if (boss && (rawSpeaker === boss.id || rawSpeaker === boss.name)) {
    return t(`bosses.${boss.id}.name`, null, boss.name);
  }
  const matchedPlayer = publicState?.players?.find(
    (p) => (p.characterId || p.avatar) === rawSpeaker || p.name === rawSpeaker
  );
  if (matchedPlayer) {
    return matchedPlayer.name;
  }
  return rawSpeaker;
}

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

function getSegmentBadgeMeta(kind, t) {
  switch (kind) {
    case 'boss':
      return { icon: '🐉', label: t('race.segmentBoss', null, 'Chefão'), cls: 'bg-red-800/80 border-red-300 text-red-100' };
    case 'merchant':
      return { icon: '🎩', label: t('race.segmentMerchant', null, 'Mercador'), cls: 'bg-amber-800/80 border-amber-300 text-amber-100' };
    case 'duel':
      return { icon: '⚔️', label: t('race.segmentDuel', null, 'Duelo'), cls: 'bg-rose-800/80 border-rose-300 text-rose-100' };
    case 'legendary':
      return { icon: '🌟', label: t('race.segmentLegendary', null, 'Lendário'), cls: 'bg-yellow-500/25 border-yellow-300 text-yellow-200' };
    default:
      return { icon: '❓', label: t('race.segmentNormal', null, 'Quiz'), cls: 'bg-blue-900/70 border-cyan-300/60 text-cyan-100' };
  }
}

function getGlobalRoundEffectBadges(publicState, t, tCard) {
  const re = publicState?.roundEffects || {};
  const pts = t('common.ptsAbbr');
  const cardLabel = (id, fallback) => tCard({ id, name: fallback }).name.toUpperCase();
  const badges = [];
  if (re.suddenDeath || publicState?.suddenDeath) {
    badges.push({ label: `💀 ${cardLabel('sudden_death', 'MORTE SÚBITA')} (-150 ${pts})`, cls: 'bg-purple-800 border-fuchsia-300 text-white' });
  }
  if (re.studioBlackout) {
    badges.push({ label: `💡 ${cardLabel('studio_blackout', 'APAGÃO NO ESTÚDIO')}`, cls: 'bg-slate-900 border-yellow-300 text-yellow-300' });
  }
  if (re.moneyRain) {
    badges.push({ label: `💸 ${cardLabel('money_rain', 'CHUVA DE DINHEIRO')} (+100 ${pts})`, cls: 'bg-emerald-700 border-emerald-200 text-white' });
  }
  if (re.musicalChairs) {
    badges.push({ label: `🪑 ${cardLabel('musical_chairs', 'CADEIRA MUSICAL')}`, cls: 'bg-amber-700 border-amber-200 text-white' });
  }
  if (re.mirrorRoom) {
    badges.push({ label: `🪞 ${cardLabel('mirror_room', 'MODO ESPELHO')}`, cls: 'bg-fuchsia-800 border-pink-300 text-white' });
  }
  if (re.timeBomb) {
    badges.push({ label: `💣 ${cardLabel('time_bomb', 'BOMBA-RELÓGIO')} (2X)`, cls: 'bg-red-700 border-orange-300 text-white' });
  }
  if (re.privateShowOwnerId) {
    const owner = publicState?.players?.find((p) => p.id === re.privateShowOwnerId);
    badges.push({
      label: `🎤 ${cardLabel('legend_private_show', 'SHOW PRIVADO')} (${owner ? owner.name : 'VIP'})`,
      cls: 'bg-indigo-700 border-yellow-300 text-yellow-200'
    });
  }
  if (publicState?.inflationPending) {
    badges.push({
      label: `📈 ${t('merchant.inflationBanner')}`,
      cls: 'bg-rose-800 border-rose-200 text-white'
    });
  }
  return badges;
}

export function HostView({ initialSource = 'menu', onBack }) {
  const { socket, connectionId, publicState, setPublicState, privateState, setPrivateState } = useSocket();
  const { preferredLanguage, t, tTheme, tCard, syncRoomLanguage, getLanguageMeta, reduceFx, toggleReduceFx } = useI18n();
  const [qrUrl, setQrUrl] = useState('');
  const [joinUrl, setJoinUrl] = useState('');
  const [muted, setMuted] = useState(soundEngine.muted);
  const [voiceOn, setVoiceOn] = useState(voiceHost.enabled);
  const [subtitle, setSubtitle] = useState(() => voiceHost.getCurrentSubtitle());
  const [statusMsg, setStatusMsg] = useState('');
  const prevPhaseRef = useRef(null);
  const pendingInitLangRef = useRef(preferredLanguage !== 'pt' ? preferredLanguage : null);
  const initialSourceRef = useRef(initialSource || 'menu');
  const seenAudioFeedIdsRef = useRef(new Set());
  const feedAudioInitRef = useRef(false);
  const seenLobbyPlayerIdsRef = useRef(new Set());
  const lobbyAudioInitRef = useRef(false);
  const lastCharVoiceAtRef = useRef(0);
  const prevMatchPointIdsRef = useRef(new Set());
  const seenTigrinhoSpinIdsRef = useRef(new Set());
  const tigrinhoSpinInitRef = useRef(false);
  const tigrinhoSpinTimersRef = useRef([]);
  const revealAudioTimerRef = useRef(null);

  // Progresso persistente do Host (W1-T06) & Revanche / Ritmo
  const [hostProgress, setHostProgress] = useState(() => loadHostProgress());
  const [newlyUnlockedPackages, setNewlyUnlockedPackages] = useState([]);
  const [hostReadySent, setHostReadySent] = useState(false);
  const [targetSaturatedShake, setTargetSaturatedShake] = useState(false);
  const [showRematchActions, setShowRematchActions] = useState(false);
  const rematchBtnRef = useRef(null);
  const defeatedBossIdsRef = useRef(new Set());
  const seenCardIdsRef = useRef(new Set());
  const matchResultRecordedRef = useRef(false);

  // Refs & estados de coreografia 2.5D (Stage shake, FLIP, REVEAL 3 tempos)
  const stageContainerRef = useRef(null);
  const benchRefs = useRef(new Map());
  const prevBenchTops = useRef(new Map());
  const [revealStage, setRevealStage] = useState('t2'); // 't0' | 't1' | 't2'
  const [cameraPunch, setCameraPunch] = useState(false);
  const [odometerProgress, setOdometerProgress] = useState(1);
  const [focusedMerchantStockId, setFocusedMerchantStockId] = useState(null);

  // Estado para o próprio Host entrar como jogador NA MESMA TELA!
  const [hostPlayerName, setHostPlayerName] = useState('');
  const [hostAvatar, setHostAvatar] = useState(AVATARS[0]);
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
  const [playerActionMsg, setPlayerActionMsg] = useState('');
  const [hostMerchantTab, setHostMerchantTab] = useState('cards'); // 'cards' | 'tigrinho'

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

  const triggerHostSaturatedFeedback = useCallback(() => {
    setTargetSaturatedShake(true);
    setPlayerActionMsg(
      `⚠️ ${t(
        'errors.targetSaturated',
        null,
        'Alvo blindado! Máximo de 2 sabotagens diretas por rodada atingido.'
      )}`
    );
    soundEngine.playWrong();
    setTimeout(() => setTargetSaturatedShake(false), 450);
  }, [t]);

  const roomCode = publicState?.code;
  useEffect(() => {
    setQrUrl('');
    setJoinUrl('');
    if (!roomCode) return;

    const params = new URLSearchParams({ code: roomCode });
    if (import.meta.env.DEV && window.location.port) params.set('port', window.location.port);
    const request = new AbortController();
    fetch(`/api/qr?${params}`, { signal: request.signal })
      .then((r) => r.json())
      .then((d) => {
        if (request.signal.aborted) return;
        if (d.dataUrl) setQrUrl(d.dataUrl);
        if (d.joinUrl) setJoinUrl(d.joinUrl);
      })
      .catch(() => {});
    return () => request.abort();
  }, [roomCode]);

  // Restaura a sala sempre que o Socket.IO abre uma nova conexão.
  useEffect(() => {
    if (!socket || !connectionId) return;
    let active = true;
    const isCurrent = () => active && socket.id === connectionId;

    const createFreshRoom = () => {
      const hostDeviceId = getOrCreateHostDeviceId();
      const progress = loadHostProgress();
      setHostProgress(progress);
      const unlockedPackages = computeUnlockedPackages(progress);
      const uiLang = pendingInitLangRef.current || preferredLanguage || 'pt';
      socket.emit(
        'host:createRoom',
        {
          hostDeviceId,
          source: initialSourceRef.current,
          settings: { streamer: localStorage.getItem('qdc.streamer') === 'true' },
          uiLang,
          unlockedPackages
        },
        (res) => {
          if (!isCurrent() || !res?.ok) return;
          sessionStorage.setItem(HOST_SESSION_KEY, JSON.stringify({ code: res.code, hostToken: res.hostToken }));
          setPublicState(res.publicState);
          setPrivateState(null);
          if (pendingInitLangRef.current) {
            socket.emit('host:updateSettings', {
              code: res.code,
              settings: { language: pendingInitLangRef.current }
            });
            syncRoomLanguage(pendingInitLangRef.current);
          }
        }
      );
    };

    let saved;
    try {
      saved = JSON.parse(sessionStorage.getItem(HOST_SESSION_KEY) || 'null');
    } catch {
      sessionStorage.removeItem(HOST_SESSION_KEY);
    }

    if (saved?.code && saved?.hostToken) {
      socket.emit('host:rejoin', saved, (res) => {
        if (!isCurrent()) return;
        if (res?.ok) {
          pendingInitLangRef.current = null;
          setPublicState(res.publicState);
          setPrivateState(res.privateState);
          syncRoomLanguage(res.publicState?.language || 'pt');
        } else {
          sessionStorage.removeItem(HOST_SESSION_KEY);
          createFreshRoom();
        }
      });
    } else {
      createFreshRoom();
    }
    return () => { active = false; };
  }, [socket, connectionId, setPublicState, setPrivateState, syncRoomLanguage]);

  // Sincroniza idioma da sala com o contexto i18n
  useEffect(() => {
    if (!publicState?.language) return;
    if (pendingInitLangRef.current) {
      if (publicState.language === pendingInitLangRef.current) {
        pendingInitLangRef.current = null;
        syncRoomLanguage(publicState.language);
      }
    } else {
      syncRoomLanguage(publicState.language);
    }
  }, [publicState?.language, syncRoomLanguage]);

  useEffect(() => () => syncRoomLanguage(null), [syncRoomLanguage]);

  // Dual-screen role ('tv'), subtitle subscription, and unmount audio cleanup
  useEffect(() => {
    soundEngine.setRole('tv');
    setSubtitle(voiceHost.getCurrentSubtitle());
    const unsubSubtitle = voiceHost.onSubtitle((next) => setSubtitle(next));
    return () => {
      unsubSubtitle();
      for (const id of tigrinhoSpinTimersRef.current) clearTimeout(id);
      tigrinhoSpinTimersRef.current = [];
      soundEngine.setTensionLevel(0);
      soundEngine.stopTigrinhoSpin();
      soundEngine.stopBGM(250);
      soundEngine.resetDucking();
      voiceHost.stop();
    };
  }, []);

  // Adaptive BGM across all 11 phases + blind_clock 1800ms silence rule
  useEffect(() => {
    if (!publicState?.phase) {
      soundEngine.setTensionLevel(0);
      soundEngine.stopBGM(250);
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
  }, [publicState?.phase, publicState?.isBossRound, publicState?.miniGame?.type]);

  // Crescendo contínuo de volume + BPM durante o cronômetro da pergunta (QUESTION)
  useEffect(() => {
    if (publicState?.phase !== 'QUESTION' || !publicState?.phaseEndTime || publicState?.paused) {
      return undefined;
    }
    const clockOffset = (publicState.serverNow || Date.now()) - Date.now();
    const totalSeconds = Math.max(5, Number(publicState.settings?.questionTime) || 20);
    const tick = () => {
      const remainingSec = Math.max(0, (publicState.phaseEndTime - (Date.now() + clockOffset)) / 1000);
      soundEngine.updateQuestionProgress(remainingSec, totalSeconds);
    };
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [publicState?.phase, publicState?.phaseEndTime, publicState?.serverNow, publicState?.paused, publicState?.settings?.questionTime]);

  // Card stingers & heavy sabotage crowd reaction on new battleFeed entries
  useEffect(() => {
    const feed = publicState?.battleFeed;
    if (!Array.isArray(feed)) return;
    if (!feedAudioInitRef.current) {
      feedAudioInitRef.current = true;
      for (const ev of feed) {
        if (ev?.id) seenAudioFeedIdsRef.current.add(ev.id);
      }
      return;
    }

    const newItems = [];
    for (let i = feed.length - 1; i >= 0; i -= 1) {
      const ev = feed[i];
      if (!ev?.id || seenAudioFeedIdsRef.current.has(ev.id)) continue;
      seenAudioFeedIdsRef.current.add(ev.id);
      newItems.push(ev);
    }
    if (seenAudioFeedIdsRef.current.size > 200) {
      seenAudioFeedIdsRef.current = new Set(Array.from(seenAudioFeedIdsRef.current).slice(-100));
    }

    for (const item of newItems) {
      if (item.cardId) {
        soundEngine.playCardStinger(resolveCardFamily(item), item.cardId);
      }
      if (HEAVY_SABOTAGE_CARD_IDS.has(item.cardId) || item.type === 'reflect') {
        soundEngine.playCrowd('sabotage_heavy');
      }
    }

    // Dublagem dos 12 personagens em sabotagens e defesas (PT, com cooldown e sem atropelar fala ativa)
    if (
      (publicState?.language || 'pt') === 'pt' &&
      !publicState?.paused &&
      !voiceHost.clip &&
      newItems.length > 0 &&
      Date.now() - lastCharVoiceAtRef.current >= 3800
    ) {
      const players = publicState?.players || [];
      const findChar = (pid) => {
        const pl = players.find((p) => p.id === pid);
        const cid = pl?.characterId || pl?.avatar;
        return pl && cid ? { pl, cid } : null;
      };
      const latest = newItems[newItems.length - 1];
      const family = resolveCardFamily(latest);
      let pick = null;
      if (latest.type === 'reflect' || latest.type === 'block' || family === 'defense') {
        const defTarget = findChar(latest.type === 'reflect' || latest.type === 'block' ? latest.targetId : latest.authorId);
        if (defTarget) pick = { ...defTarget, prefix: 'defense_success' };
      } else if (family === 'sabotage') {
        const victim = latest.targetId ? findChar(latest.targetId) : null;
        const attacker = latest.authorId ? findChar(latest.authorId) : null;
        if (victim && attacker) {
          pick = Math.random() < 0.5
            ? { ...victim, prefix: 'sabotage_received' }
            : { ...attacker, prefix: 'sabotage_applied' };
        } else if (victim) {
          pick = { ...victim, prefix: 'sabotage_received' };
        } else if (attacker) {
          pick = { ...attacker, prefix: 'sabotage_applied' };
        }
      }
      if (
        pick &&
        voiceHost.hasDubbing({ speaker: `personagens/${pick.cid}`, phase: 'intervention', prefix: pick.prefix })
      ) {
        lastCharVoiceAtRef.current = Date.now();
        voiceHost.playDubbing({
          speaker: `personagens/${pick.cid}`,
          phase: 'intervention',
          prefix: pick.prefix,
          displaySpeaker: pick.pl.name,
          subtitleText: '',
          language: 'pt-BR'
        });
      }
    }
  }, [publicState?.battleFeed, publicState?.language, publicState?.paused, publicState?.players]);

  // Dublagem de entrada no Lobby (lobby_join) quando um novo personagem entra na sala
  useEffect(() => {
    const players = publicState?.players;
    if (!Array.isArray(players)) return;
    if (publicState?.phase !== 'LOBBY') {
      lobbyAudioInitRef.current = false;
      seenLobbyPlayerIdsRef.current = new Set(players.map((p) => p.id));
      return;
    }
    if (!lobbyAudioInitRef.current) {
      lobbyAudioInitRef.current = true;
      seenLobbyPlayerIdsRef.current = new Set(players.map((p) => p.id));
      return;
    }
    const newlyJoined = players.filter((p) => p?.id && !seenLobbyPlayerIdsRef.current.has(p.id));
    for (const p of newlyJoined) seenLobbyPlayerIdsRef.current.add(p.id);
    if (
      newlyJoined.length === 0 ||
      (publicState?.language || 'pt') !== 'pt' ||
      voiceHost.clip ||
      Date.now() - lastCharVoiceAtRef.current < 2800
    ) {
      return;
    }
    const joined = newlyJoined[newlyJoined.length - 1];
    const cid = joined.characterId || joined.avatar;
    if (cid && voiceHost.hasDubbing({ speaker: `personagens/${cid}`, phase: 'lobby', prefix: 'lobby_join' })) {
      lastCharVoiceAtRef.current = Date.now();
      voiceHost.playDubbing({
        speaker: `personagens/${cid}`,
        phase: 'lobby',
        prefix: 'lobby_join',
        displaySpeaker: joined.name,
        subtitleText: '',
        language: 'pt-BR'
      });
    }
  }, [publicState?.phase, publicState?.players, publicState?.language]);

  // Crowd reaction on Telão for remote Tigrinho spins (players on mobile / bots)
  useEffect(() => {
    if (publicState?.phase !== 'MERCHANT') {
      tigrinhoSpinInitRef.current = false;
      seenTigrinhoSpinIdsRef.current.clear();
      for (const id of tigrinhoSpinTimersRef.current) clearTimeout(id);
      tigrinhoSpinTimersRef.current = [];
      return;
    }
    const spins = publicState?.tigrinho?.recentSpins;
    if (!Array.isArray(spins)) return;
    if (!tigrinhoSpinInitRef.current) {
      tigrinhoSpinInitRef.current = true;
      for (const sp of spins) {
        if (sp?.id) seenTigrinhoSpinIdsRef.current.add(sp.id);
      }
      return;
    }
    for (const sp of spins) {
      if (!sp?.id || seenTigrinhoSpinIdsRef.current.has(sp.id)) continue;
      seenTigrinhoSpinIdsRef.current.add(sp.id);
      if (sp.playerId && sp.playerId === privateState?.playerId) continue;
      const delayMs = isReducedMotionActive() ? 350 : 3200;
      const timer = setTimeout(() => {
        soundEngine.playCrowd(sp.won ? 'tigrinho_win' : 'tigrinho_loss');
      }, delayMs);
      tigrinhoSpinTimersRef.current.push(timer);
    }
  }, [publicState?.phase, publicState?.tigrinho?.recentSpins, privateState?.playerId]);

  // Sons e narração do apresentador em transições de fase
  useEffect(() => {
    if (!publicState) {
      if (revealAudioTimerRef.current) {
        clearTimeout(revealAudioTimerRef.current);
        revealAudioTimerRef.current = null;
      }
      voiceHost.stop();
      return;
    }
    const prevKey = prevPhaseRef.current;
    const phaseKey = `${publicState.code}:${publicState.round}:${publicState.phase}`;
    if (prevKey === phaseKey) return;
    prevPhaseRef.current = phaseKey;
    if (revealAudioTimerRef.current) {
      clearTimeout(revealAudioTimerRef.current);
      revealAudioTimerRef.current = null;
    }

    const roomLang = publicState.language || 'pt';
    const roomSpeechLang =
      publicState.langMeta?.speechLang || getLanguageMeta(roomLang)?.speechLang || 'pt-BR';
    const hasNarratorWav = (lineId) =>
      voiceHost.hasCue({ lang: 'pt', speaker: 'narrador', lineId });
    const playNarratorCueGroup = (groupKey, fallbackOverride = '', subtitlePrefix = '') => {
      const cue = pickNarratorCue(groupKey, hasNarratorWav);
      const text = cue?.text || fallbackOverride;
      if (!cue) {
        return voiceHost.speak(text, { language: roomSpeechLang });
      }
      return voiceHost.playCue({
        lang: 'pt',
        speaker: 'narrador',
        lineId: cue.id,
        fallbackText: subtitlePrefix ? `${subtitlePrefix}${text}` : text
      });
    };

    switch (publicState.phase) {
      case 'LOBBY':
        voiceHost.stop();
        prevMatchPointIdsRef.current = new Set();
        if (roomLang === 'pt') {
          const isRematch = Boolean(prevKey && prevKey.endsWith(':GAME_OVER'));
          playNarratorCueGroup(isRematch ? 'rematch' : 'welcome');
        }
        break;
      case 'VETO':
        voiceHost.stop();
        prevMatchPointIdsRef.current = new Set();
        soundEngine.playClick();
        if (roomLang === 'pt') {
          playNarratorCueGroup('veto_open');
        } else {
          voiceHost.speak(t('veto.hostHeadline'), { language: roomSpeechLang });
        }
        break;
      case 'PREPARATION':
        voiceHost.stop();
        if (publicState.isBossRound) {
          const boss = publicState.currentBoss;
          if (boss?.id) {
            voiceHost.prefetchBoss(boss.id);
            soundEngine.playBossEvent(boss.id, 'ameaca');
          } else {
            soundEngine.playBossSiren();
          }
          const bossName = boss ? t(`bosses.${boss.id}.name`, null, boss.name) : '';
          const bossPowerName = boss ? t(`bosses.${boss.id}.powerName`, null, boss.powerName) : '';
          const announcement = boss
            ? roomLang === 'pt'
              ? `${bossName} entrou no palco! Poder: ${bossPowerName}.`
              : `${bossName}! ${bossPowerName}!`
            : t('question.bossQuestion');
          if (roomLang === 'pt' && boss?.id && voiceHost.hasDubbing({ speaker: boss.id, phase: 'preparation', prefix: 'first_entry' })) {
            const topRatio = (publicState.players || []).reduce(
              (m, p) => Math.max(m, (Number(p.score) || 0) / Math.max(1, publicState.settings?.targetScore || 2000)),
              0
            );
            const entryPrefix =
              topRatio >= 0.7 && voiceHost.hasDubbing({ speaker: boss.id, phase: 'preparation', prefix: 'late_entry' })
                ? 'late_entry'
                : 'first_entry';
            voiceHost.playDubbing({
              speaker: boss.id,
              phase: 'preparation',
              prefix: entryPrefix,
              displaySpeaker: bossName,
              subtitleText: announcement,
              fallbackText: announcement,
              language: roomSpeechLang
            });
          } else {
            voiceHost.playBoss(boss, announcement, { language: roomSpeechLang });
          }
        } else {
          soundEngine.playCardPlay();
          const themeLabel = tTheme(publicState.currentTheme);
          if (roomLang === 'pt') {
            const prepSecs =
              publicState.phaseEndTime && publicState.serverNow
                ? Math.max(1, Math.round((publicState.phaseEndTime - publicState.serverNow) / 1000))
                : publicState.settings.prepTime;
            if (prepSecs <= 4) {
              voiceHost.speak(`Tema ${themeLabel}! Vai logo.`, { language: roomSpeechLang });
            } else {
              const prepGroup =
                (publicState.round || 1) === 1 &&
                publicState.settings?.teams &&
                hasNarratorWav('teams_start-01')
                  ? 'teams_start'
                  : resolvePreparationCueGroup(publicState);
              playNarratorCueGroup(prepGroup, '', `Tema: ${themeLabel} · `);
            }
          } else {
            voiceHost.speak(`${t('preparation.nextThemeInline')} ${themeLabel}`, {
              language: roomSpeechLang
            });
          }
        }
        break;
      case 'QUESTION_READING':
        if (publicState.final) soundEngine.playMatchPoint();
        voiceHost.stop();
        soundEngine.playClick();
        if (publicState.question?.question) {
          const questionLang = publicState.question.lang || roomLang;
          const questionSpeechLang = publicState.question.langMeta?.speechLang || roomSpeechLang;
          let introCue = null;
          if (roomLang === 'pt') {
            if (publicState.final && hasNarratorWav('final_open-01')) {
              introCue = pickNarratorCue('final_open', hasNarratorWav);
            } else {
              const hasRobozaoWav = [1, 2, 3, 4, 5].some((n) =>
                hasNarratorWav(`robozao_intro-0${n}`)
              );
              const isFirstRound = (publicState.round || 1) === 1;
              if (hasRobozaoWav && (isFirstRound || Math.random() < 0.35)) {
                introCue = pickNarratorCue('robozao_intro', hasNarratorWav);
              } else if (isFirstRound || Math.random() < 0.4) {
                introCue = pickNarratorCue('suspense_intro', hasNarratorWav);
              }
            }
          }
          const readingRound = publicState.round;
          voiceHost
            .playRobozaoQuestion(publicState.question.question, {
              lang: questionLang,
              speechLang: questionSpeechLang,
              introCue,
              speaker: '🤖 Robozão'
            })
            .then((played) => {
              if (!played) return;
              setTimeout(() => {
                socket?.emit('host:readingComplete', { round: readingRound });
              }, 260);
            })
            .catch(() => {});
        }
        break;
      case 'MINIGAME_BET':
        voiceHost.stop();
        soundEngine.playCardPlay();
        if (roomLang === 'pt') {
          const isGroupBet = publicState.miniGame?.type === 'two_or_one' || publicState.miniGame?.isLegendaryEvent;
          playNarratorCueGroup(isGroupBet ? 'group_bet' : 'duel_bet');
        } else {
          voiceHost.speak(t('minigame.betPhaseSub'), { language: roomSpeechLang });
        }
        break;
      case 'MINIGAME_PLAY': {
        voiceHost.stop();
        soundEngine.playCardPlay();
        const mgType = publicState.miniGame?.type;
        if (roomLang === 'pt' && mgType) {
          playNarratorCueGroup(`mg_${mgType}`);
        }
        break;
      }
      case 'MINIGAME_REVEAL': {
        voiceHost.stop();
        soundEngine.playCorrect();
        if (roomLang === 'pt') {
          const mgRes = publicState.miniGame?.result;
          const winnerPlayer = mgRes?.winnerId
            ? (publicState.players || []).find((p) => p.id === mgRes.winnerId)
            : null;
          const winnerCharId = winnerPlayer?.characterId || winnerPlayer?.avatar;
          const summary = mgRes?.summary || '';
          if (
            winnerCharId &&
            voiceHost.hasDubbing({ speaker: `personagens/${winnerCharId}`, phase: 'minigame_reveal', prefix: 'minigame_win' })
          ) {
            voiceHost.playDubbing({
              speaker: `personagens/${winnerCharId}`,
              phase: 'minigame_reveal',
              prefix: 'minigame_win',
              displaySpeaker: winnerPlayer.name,
              subtitleText: summary || `${winnerPlayer.name} venceu o minigame!`,
              language: roomSpeechLang
            });
          } else if (mgRes?.isDraw) {
            playNarratorCueGroup('duel_draw', summary, summary ? `${summary} · ` : '');
          } else {
            playNarratorCueGroup('minigame_result', summary, summary ? `${summary} · ` : '');
          }
        } else {
          voiceHost.speak(
            t(
              publicState.miniGame?.isLegendaryEvent
                ? 'minigame.revealSubLegendary'
                : 'minigame.revealSubDuel'
            ),
            { language: roomSpeechLang }
          );
        }
        break;
      }
      case 'QUESTION':
        // Não interrompe a leitura da pergunta se o narrador ainda estiver concluindo a frase
        soundEngine.playCardPlay();
        break;
      case 'REVEAL': {
        voiceHost.stop();
        soundEngine.playClick();
        const reveal = publicState.lastReveal;
        const someoneCorrect = Boolean(reveal?.breakdown?.some((r) => r.isCorrect));
        const maxStreak = (publicState.players || []).reduce(
          (max, p) => Math.max(max, Number(p.winStreak) || 0),
          0
        );
        const bossId = publicState.currentBoss?.id;
        const isBossDefeated = Boolean(
          publicState.isBossRound &&
            (typeof reveal?.bossDefeated === 'boolean' ? reveal.bossDefeated : someoneCorrect)
        );

        const currentMatchPointIds = (publicState.players || [])
          .filter((p) => p.matchPoint)
          .map((p) => p.id);
        const newlyReachedMatchPoint = currentMatchPointIds.some(
          (id) => !prevMatchPointIdsRef.current.has(id)
        );
        prevMatchPointIdsRef.current = new Set(currentMatchPointIds);

        const revealDelayMs = isReducedMotionActive() ? 0 : 500;
        const fireRevealAudio = () => {
          revealAudioTimerRef.current = null;
          if (someoneCorrect) {
            soundEngine.playCorrect(maxStreak);
            soundEngine.playCrowd(isBossDefeated ? 'boss_defeated' : 'correct');
            if (publicState.isBossRound && bossId) {
              soundEngine.playBossEvent(bossId, isBossDefeated ? 'derrotado' : 'vitoria');
            }
          } else {
            soundEngine.playWrong();
            soundEngine.playCrowd('all_wrong');
            if (publicState.isBossRound && bossId) {
              soundEngine.playBossEvent(bossId, 'vitoria');
            }
          }

          if (newlyReachedMatchPoint) {
            soundEngine.playMatchPoint();
          }

          if (!reveal?.correctText) return;
          if (publicState.spotlight?.round === publicState.round) {
            const spotText = highlight(publicState, publicState.spotlight, t);
            const spotCueMap = {
              rivals: 'show_rivals',
              revenge: 'show_rivals',
              duel: 'show_rivals',
              comeback: 'show_comeback',
              last: 'show_last_sec',
              hot: 'show_hot_streak',
              cold: 'show_cold_streak',
              ally: 'ally_shield'
            };
            const spotGroup = spotCueMap[publicState.spotlight.kind];
            if (roomLang === 'pt' && spotGroup) {
              const spotCue = pickNarratorCue(spotGroup, hasNarratorWav);
              if (spotCue && hasNarratorWav(spotCue.id)) {
                voiceHost.playCue({
                  lang: 'pt',
                  speaker: 'narrador',
                  lineId: spotCue.id,
                  fallbackText: `${spotText} · ${spotCue.text}`
                });
                return;
              }
            }
            voiceHost.speak(spotText, { language: roomSpeechLang });
            return;
          }

          if (roomLang === 'pt') {
            const breakdown = reveal.breakdown || [];
            const answeredAny = breakdown.some((result) => result.answered);
            const correctCount = breakdown.filter((result) => result.isCorrect).length;
            let revealCueGroup = 'mixed';
            if (correctCount === 0) {
              revealCueGroup = answeredAny ? 'zero_correct' : 'no_answers';
            } else if (correctCount === 1 && breakdown.length >= 2) {
              revealCueGroup = 'one_correct';
            } else if (correctCount === breakdown.length && breakdown.length >= 2) {
              revealCueGroup = 'all_correct';
            }

            if (publicState.isBossRound && bossId && voiceHost.hasDubbing({ speaker: bossId, phase: 'reveal', prefix: revealCueGroup })) {
              const bossName = publicState.currentBoss
                ? t(`bosses.${bossId}.name`, null, publicState.currentBoss.name)
                : 'Chefão';
              voiceHost.playDubbing({
                speaker: bossId,
                phase: 'reveal',
                prefix: revealCueGroup,
                displaySpeaker: bossName,
                subtitleText: `Resposta: ${reveal.correctText}`,
                fallbackText: `No telão: a resposta era ${reveal.correctText}.`,
                language: roomSpeechLang
              });
            } else {
              const soloWinner =
                correctCount === 1 && breakdown.length >= 2
                  ? publicState.players?.find((p) => p.id === breakdown.find((r) => r.isCorrect)?.playerId)
                  : null;
              const streakHero =
                !soloWinner && correctCount >= 1
                  ? publicState.players?.find((p) => p.correctStreak === 3 && breakdown.some((r) => r.playerId === p.id && r.isCorrect))
                  : null;
              const charHero = soloWinner || (streakHero && Math.random() < 0.5 ? streakHero : null);
              const charHeroId = charHero?.characterId || charHero?.avatar;
              const charPrefix = soloWinner ? 'solo_correct' : 'streak_three';

              if (
                charHero &&
                charHeroId &&
                voiceHost.hasDubbing({ speaker: `personagens/${charHeroId}`, phase: 'reveal', prefix: charPrefix })
              ) {
                voiceHost.playDubbing({
                  speaker: `personagens/${charHeroId}`,
                  phase: 'reveal',
                  prefix: charPrefix,
                  displaySpeaker: charHero.name,
                  subtitleText: `Resposta: ${reveal.correctText}`,
                  fallbackText: `No telão: a resposta era ${reveal.correctText}.`,
                  language: roomSpeechLang
                });
              } else {
                const recordedCue = pickNarratorCue(revealCueGroup, hasNarratorWav);
                if (recordedCue && hasNarratorWav(recordedCue.id)) {
                  voiceHost.playCue({
                    lang: 'pt',
                    speaker: 'narrador',
                    lineId: recordedCue.id,
                    fallbackText: `Resposta: ${reveal.correctText} · ${recordedCue.text}`
                  });
                } else {
                  voiceHost.speak(`No telão: a resposta era ${reveal.correctText}.`, {
                    language: roomSpeechLang
                  });
                }
              }
            }
          } else {
            voiceHost.speak(`${t('reveal.correctAnswerPrefix')} ${reveal.correctText}`, {
              language: roomSpeechLang
            });
          }
        };

        if (revealDelayMs > 0) {
          revealAudioTimerRef.current = setTimeout(fireRevealAudio, revealDelayMs);
        } else {
          fireRevealAudio();
        }
        break;
      }
      case 'MERCHANT':
        voiceHost.stop();
        soundEngine.playMerchant();
        if (roomLang === 'pt') {
          playNarratorCueGroup('merchant_open');
        } else {
          voiceHost.speak(t('merchant.openedTitle'), { language: roomSpeechLang });
        }
        break;
      case 'GAME_OVER': {
        voiceHost.stop();
        soundEngine.playVictory();
        soundEngine.playCrowd('podium');
        const champion = publicState.winner;
        if (champion) {
          const charId = champion.characterId || champion.avatar;
          const winFallback =
            roomLang === 'pt'
              ? `${champion.name} venceu o Quiz do Caos! Palmas, seus invejosos!`
              : t('gameOver.chaosChampionTitle', { name: champion.name });
          if (
            roomLang === 'pt' &&
            publicState.settings?.teams &&
            champion.team &&
            hasNarratorWav('teams_win-01')
          ) {
            playNarratorCueGroup('teams_win', winFallback, `🏆 ${champion.name} · `);
          } else if (
            roomLang === 'pt' &&
            publicState.final &&
            (hasNarratorWav('final_upset-01') || hasNarratorWav('final_hold-01'))
          ) {
            const isUpset = publicState.final[1] && champion.id === publicState.final[1];
            const finalGroup = isUpset && hasNarratorWav('final_upset-01') ? 'final_upset' : 'final_hold';
            playNarratorCueGroup(finalGroup, winFallback, `🏆 ${champion.name} · `);
          } else if (
            roomLang === 'pt' &&
            charId &&
            voiceHost.hasDubbing({ speaker: `personagens/${charId}`, phase: 'game_over', prefix: 'match_win' })
          ) {
            voiceHost.playDubbing({
              speaker: `personagens/${charId}`,
              phase: 'game_over',
              prefix: 'match_win',
              displaySpeaker: champion.name,
              subtitleText: winFallback,
              fallbackText: winFallback,
              language: roomSpeechLang
            });
          } else if (roomLang === 'pt') {
            playNarratorCueGroup('winner_intro', winFallback, `🏆 ${champion.name} · `);
          } else if (charId) {
            voiceHost.playCharacter(charId, winFallback, { language: roomSpeechLang });
          } else {
            voiceHost.speak(winFallback, { language: roomSpeechLang });
          }
        }
        break;
      }
      default:
        break;
    }
  }, [publicState, getLanguageMeta, t, tTheme]);

  useEffect(() => {
    if (publicState?.phase !== 'MERCHANT') {
      setPendingBuyStockId(null);
      setSelectedDiscardIds([]);
    }
  }, [publicState?.phase]);

  // Reset de Pronto por fase/rodada
  useEffect(() => {
    setHostReadySent(false);
    setPlayerActionMsg('');
  }, [publicState?.code, publicState?.round, publicState?.phase]);

  // REVEAL em 3 tempos: t0 (0..500ms suspense) -> t1 (500ms camera punch + shake + confetti) -> t2 (580..1380ms odometer)
  useEffect(() => {
    if (publicState?.phase !== 'REVEAL') {
      setRevealStage('t2');
      setCameraPunch(false);
      setOdometerProgress(1);
      return undefined;
    }

    const bossDefeated =
      Boolean(publicState.isBossRound) &&
      Boolean(
        typeof publicState.lastReveal?.bossDefeated === 'boolean'
          ? publicState.lastReveal.bossDefeated
          : publicState.lastReveal?.breakdown?.some((r) => r.isCorrect)
      );

    if (isReducedMotionActive()) {
      setRevealStage('t2');
      setCameraPunch(false);
      setOdometerProgress(1);
      return undefined;
    }

    setRevealStage('t0');
    setCameraPunch(false);
    setOdometerProgress(0);

    let rafId = null;
    let punchOffTimer = null;

    const t1Timer = setTimeout(() => {
      setRevealStage('t1');
      setCameraPunch(true);
      triggerShake('medium', stageContainerRef.current);
      if (bossDefeated) {
        confetti({ particleCount: 110, spread: 85, origin: { y: 0.55 } });
      }
      punchOffTimer = setTimeout(() => setCameraPunch(false), 320);
    }, 500);

    const t2Timer = setTimeout(() => {
      setRevealStage('t2');
      const startAt = performance.now();
      const durationMs = 800;
      const step = (now) => {
        const raw = Math.min(1, (now - startAt) / durationMs);
        const eased = 1 - Math.pow(1 - raw, 3);
        setOdometerProgress(eased);
        if (raw < 1) {
          rafId = requestAnimationFrame(step);
        }
      };
      rafId = requestAnimationFrame(step);
    }, 580);

    return () => {
      clearTimeout(t1Timer);
      clearTimeout(t2Timer);
      if (punchOffTimer) clearTimeout(punchOffTimer);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [publicState?.phase, publicState?.round, publicState?.isBossRound, publicState?.lastReveal]);

  const isFinale = publicState?.phase === 'GAME_OVER';
  const isCupFinale = Boolean(publicState?.series?.finished && publicState.series.champion);

  useEffect(() => {
    if (!isFinale || isReducedMotionActive()) return undefined;

    const timer = setTimeout(() => {
      if (isReducedMotionActive()) return;

      const burst = {
        particleCount: isCupFinale ? 92 : 68,
        spread: 64,
        startVelocity: 38,
        colors: ['#ffd369', '#fff0b4', '#ff7846', '#b99aff', '#73dfff'],
        disableForReducedMotion: true
      };
      confetti({ ...burst, angle: 65, origin: { x: 0.12, y: 0.64 } });
      confetti({ ...burst, angle: 115, origin: { x: 0.88, y: 0.64 } });
    }, 800);

    return () => clearTimeout(timer);
  }, [isFinale, isCupFinale]);

  // Rastreia chefões derrotados / cartas vistas e salva resultado da partida no GAME_OVER
  useEffect(() => {
    if (!publicState) return;
    if (publicState.phase !== 'GAME_OVER') {
      matchResultRecordedRef.current = false;
    }
    if (publicState.phase === 'LOBBY' || publicState.phase === 'VETO') {
      defeatedBossIdsRef.current = new Set();
      seenCardIdsRef.current = new Set();
      setNewlyUnlockedPackages([]);
    }
    if (
      publicState.phase === 'REVEAL' &&
      publicState.isBossRound &&
      publicState.currentBoss?.id &&
      (typeof publicState.lastReveal?.bossDefeated === 'boolean'
        ? publicState.lastReveal.bossDefeated
        : publicState.lastReveal?.breakdown?.some((r) => r.isCorrect))
    ) {
      defeatedBossIdsRef.current.add(publicState.currentBoss.id);
    }
    for (const card of privateState?.hand || []) {
      if (card?.id) seenCardIdsRef.current.add(card.id);
    }
    for (const item of publicState.merchantStock || []) {
      if (item?.card?.id) seenCardIdsRef.current.add(item.card.id);
    }
    if (publicState.phase === 'GAME_OVER' && !matchResultRecordedRef.current) {
      matchResultRecordedRef.current = true;
      const updated = applyMatchResult(publicState, {
        defeatedBossIds: [...defeatedBossIdsRef.current],
        seenCardIds: [...seenCardIdsRef.current]
      });
      setHostProgress(updated);
      setNewlyUnlockedPackages(updated.newlyUnlockedPackages || []);
      defeatedBossIdsRef.current = new Set();
      seenCardIdsRef.current = new Set();
    }
  }, [publicState, privateState?.hand]);

  // Sincroniza pacotes recém-desbloqueados com a sala ao voltar ao Lobby
  useEffect(() => {
    if (!socket || publicState?.phase !== 'LOBBY') return;
    const localUnlocked = computeUnlockedPackages(hostProgress);
    const roomUnlocked = new Set(publicState?.settings?.unlockedPackages || []);
    const hasMissing = localUnlocked.some((pkg) => !roomUnlocked.has(pkg));
    if (hasMissing) {
      socket.emit('host:updateSettings', {
        code: publicState.code,
        settings: { unlockedPackages: localUnlocked }
      });
    }
  }, [socket, publicState?.phase, publicState?.code, publicState?.settings?.unlockedPackages, hostProgress]);

  // Botão REVANCHE aparece 1.5s após entrar em GAME_OVER com foco no teclado
  useEffect(() => {
    if (publicState?.phase !== 'GAME_OVER') {
      setShowRematchActions(false);
      return undefined;
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    setShowRematchActions(false);
    const timer = setTimeout(() => setShowRematchActions(true), 1500);
    return () => clearTimeout(timer);
  }, [publicState?.phase]);

  useEffect(() => {
    if (showRematchActions && rematchBtnRef.current) {
      rematchBtnRef.current.focus({ preventScroll: true });
    }
  }, [showRematchActions]);

  const hostPlayerFromPublic = publicState?.players?.find((p) => p.id === privateState?.playerId);
  const qEffects = useQuestionEffects({
    socket,
    code: publicState?.code,
    publicState,
    privateState: hostPlayerFromPublic ? privateState : null,
    onError: (msg) => setPlayerActionMsg(msg ? `⚠️ ${formatServerError(msg)}` : '')
  });

  const handleHostReady = useCallback(() => {
    if (!socket || !hostPlayerFromPublic || hostReadySent) return;
    if (publicState?.phase !== 'PREPARATION' && publicState?.phase !== 'MERCHANT') return;
    if (publicState?.paused) {
      setPlayerActionMsg(`⚠️ ${t('pace.errPaused', null, 'A partida está pausada no momento.')}`);
      return;
    }
    soundEngine.playClick();
    socket.emit('player:ready', {}, (res) => {
      if (res?.error) {
        setPlayerActionMsg(`⚠️ ${formatServerError(res.error)}`);
        return;
      }
      setHostReadySent(true);
    });
  }, [socket, hostPlayerFromPublic, hostReadySent, publicState?.phase, publicState?.paused, t, formatServerError]);

  useEffect(() => {
    if (!hostPlayerFromPublic) return undefined;
    if (publicState?.phase !== 'PREPARATION' && publicState?.phase !== 'MERCHANT') return undefined;
    const onKeyDown = (e) => {
      if (e.key !== 'Enter' || e.isComposing || pendingBuyStockId) return;
      const tag = e.target?.tagName?.toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return;
      e.preventDefault();
      handleHostReady();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hostPlayerFromPublic, publicState?.phase, pendingBuyStockId, handleHostReady]);

  // Atalhos de teclado 1–4 em QUESTION e Espaço no Relógio Cego (quando Host joga na mesma tela)
  useEffect(() => {
    if (!hostPlayerFromPublic) return undefined;
    const onKeyDown = (e) => {
      if (e.isComposing || e.repeat) return;
      const target = e.target;
      const tag = target?.tagName?.toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return;

      if (
        publicState?.phase === 'QUESTION' &&
        (!publicState.final || publicState.final.includes(privateState?.playerId)) &&
        !qEffects.isBlockedByOverlay &&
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
        soundEngine.playClick();
        socket?.emit('player:miniGameBlindClock', {});
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    hostPlayerFromPublic,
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

  // FLIP suave das bancadas do placar quando há reordenação (ex.: REVEAL)
  const playerOrderKey = (publicState?.players || [])
    .slice()
    .sort((a, b) => b.score - a.score)
    .map((p) => p.id)
    .join(',');

  useLayoutEffect(() => {
    if (isReducedMotionActive()) {
      prevBenchTops.current.clear();
      return;
    }
    const nextTops = new Map();
    for (const [id, el] of benchRefs.current.entries()) {
      if (!el) continue;
      const top = el.getBoundingClientRect().top;
      nextTops.set(id, top);
      const prevTop = prevBenchTops.current.get(id);
      if (typeof prevTop === 'number') {
        const deltaY = prevTop - top;
        if (Math.abs(deltaY) > 1) {
          el.style.transition = 'none';
          el.style.transform = `translateY(${deltaY}px)`;
          void el.getBoundingClientRect();
          requestAnimationFrame(() => {
            if (!el) return;
            el.style.transition = 'transform 460ms cubic-bezier(0.22, 1, 0.36, 1)';
            el.style.transform = '';
          });
        }
      }
    }
    prevBenchTops.current = nextTops;
  }, [playerOrderKey, publicState?.phase]);

  const handleCutInStart = useCallback((ev) => {
    if (
      ev?.isLegendary ||
      ev?.cardId?.startsWith('legend_') ||
      ev?.type === 'global' ||
      ev?.targetType === 'global'
    ) {
      triggerShake('large', stageContainerRef.current);
    } else if (ev?.targetId) {
      triggerShake('medium', stageContainerRef.current);
    } else {
      triggerShake('small', stageContainerRef.current);
    }
  }, []);

  if (!publicState) {
    return (
      <MenuFrame onBack={onBack}>
        <main className="caos-wrap caos-entry">
          <div className="caos-panel caos-wait">
            <h1>{t('common.openingScreen')}</h1>
            <MenuStatus>{connectionId ? t('common.preparingRoom') : t('common.connectingServer')}</MenuStatus>
          </div>
        </main>
      </MenuFrame>
    );
  }

  const code = publicState.code;
  const sortedPlayers = [...publicState.players].sort((a, b) => b.score - a.score);
  const hostPlayer = hostPlayerFromPublic;
  const isHostPlaying = Boolean(hostPlayer && (!publicState.final || publicState.final.includes(hostPlayer.id)));
  const myHand = privateState?.hand || [];
  const normalHand = getNormalHandCards(myHand);
  const rivals = isHostPlaying ? publicState.players.filter((p) => p.id !== privateState.playerId && (!hostPlayer.team || p.team !== hostPlayer.team)) : [];
  const focusFireCap = publicState.settings?.focusFireCap ?? 2;
  const activeCard = myHand.find((c) => c.instanceId === selectedCardId) || myHand[0] || null;
  const activeTargetId =
    selectedTargetId ||
    rivals.find((r) => !(focusFireCap > 0 && (r.incomingSingleCount || 0) >= focusFireCap))?.id ||
    rivals[0]?.id ||
    null;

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

  const handleHostJoinAsPlayer = (e) => {
    e.preventDefault();
    const clean = hostPlayerName.trim() || 'Host';
    soundEngine.playClick();
    socket.emit(
      'player:join',
      {
        code,
        name: clean,
        avatar: hostAvatar.id,
        color: hostAvatar.color
      },
      (res) => {
        if (res?.error) {
          setStatusMsg(`⚠️ ${res.error}`);
          return;
        }
        setPublicState(res.publicState);
        setPrivateState(res.privateState);
        setStatusMsg(`✅ ${t('lobby.hostJoinedNotice', { name: clean })}`);
      }
    );
  };

  const hostVetoSubmitted = Boolean(privateState?.myVetoSubmitted || privateState?.myVetoVotes?.length > 0);
  const hostVetoDisabled = publicState?.paused || hostVetoSubmitted;
  const handleHostToggleVeto = (theme) => {
    if (!isHostPlaying || hostVetoDisabled) return;
    soundEngine.playClick();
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

  const handleHostConfirmVeto = () => {
    if (!isHostPlaying || hostVetoDisabled) return;
    soundEngine.playCardPlay();
    socket.emit('player:veto', { code, playerId: privateState.playerId, themes: vetoSelected });
  };

  const handleHostPlayCard = (cardToPlay = activeCard) => {
    if (!isHostPlaying || !cardToPlay) return;
    setPlayerActionMsg('');

    if (publicState?.paused) {
      setPlayerActionMsg(`⚠️ ${t('errors.paused', null, 'A partida está pausada.')}`);
      soundEngine.playWrong();
      return;
    }

    if (cardToPlay.targetType === 'single' && focusFireCap > 0) {
      const targetPlayer = rivals.find((r) => r.id === activeTargetId);
      if (targetPlayer && (targetPlayer.incomingSingleCount || 0) >= focusFireCap) {
        triggerHostSaturatedFeedback();
        return;
      }
    }

    const meta = {};
    if (cardToPlay.id === 'legend_director_remote' && resolvedDirectorTheme) {
      meta.theme = resolvedDirectorTheme;
    } else if (cardToPlay.id === 'legend_clone_card' && resolvedCloneSourceId) {
      meta.sourceCardInstanceId = resolvedCloneSourceId;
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
            triggerHostSaturatedFeedback();
          } else {
            setPlayerActionMsg(`⚠️ ${formatServerError(res.error)}`);
            soundEngine.playWrong();
          }
        } else {
          soundEngine.playCardPlay();
          setSelectedCardId(null);
        }
      }
    );
  };

  const neededMerchantDiscards =
    privateState?.neededMerchantDiscards ?? Math.max(0, normalHand.length - 4);

  const handleHostBuyCard = (stockId, discardIdsInput = null) => {
    if (!isHostPlaying) return;
    setFocusedMerchantStockId(stockId);
    setPlayerActionMsg('');
    const discardIds = Array.isArray(discardIdsInput)
      ? discardIdsInput
      : discardIdsInput
        ? [discardIdsInput]
        : [];

    if (neededMerchantDiscards > 0 && discardIds.length < neededMerchantDiscards) {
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
          setPlayerActionMsg(`⚠️ ${formatServerError(res.error)}`);
          soundEngine.playWrong();
        } else {
          soundEngine.playMerchant();
        }
      }
    );
  };

  const handleHostToggleDiscardPick = (instanceId) => {
    soundEngine.playClick();
    if (neededMerchantDiscards <= 1) {
      handleHostBuyCard(pendingBuyStockId, [instanceId]);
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

  const updateSettings = (patch) => {
    soundEngine.playClick();
    socket.emit('host:updateSettings', { code, settings: patch });
  };

  const handleImportJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        const list = Array.isArray(parsed) ? parsed : parsed.questions || [];
        socket.emit('host:importQuestions', { code, questions: list }, (res) => {
          setStatusMsg(res?.added ? `✅ ${t('lobby.questionsImported', { count: res.added })}` : `⚠️ ${t('lobby.importNoValid')}`);
        });
      } catch {
        setStatusMsg(`❌ ${t('lobby.importInvalidJson')}`);
      }
    };
    reader.readAsText(file);
  };

  const handleStartGame = () => {
    socket.emit('host:startGame', { code }, (res) => {
      if (res?.error) setStatusMsg(`⚠️ ${res.error}`);
      else setStatusMsg('');
    });
  };

  if (publicState.phase === 'LOBBY') {
    return (
      <HostLobby
        room={publicState}
        invite={{ qrUrl, joinUrl }}
        hostEntry={{ player: hostPlayer, name: hostPlayerName, setName: setHostPlayerName, avatar: hostAvatar, setAvatar: setHostAvatar, onJoin: handleHostJoinAsPlayer }}
        audio={{
          muted, voiceOn,
          toggleSound: () => setMuted(soundEngine.toggleMute()),
          toggleVoice: () => setVoiceOn(voiceHost.toggle())
        }}
        status={statusMsg}
        hostProgress={hostProgress}
        onBack={onBack}
        onAddBot={() => { soundEngine.playClick(); socket.emit('host:addBot', { code }); }}
        onRemovePlayer={(playerId, onlyIfDisconnected) => socket.emit('host:removePlayer', { code, playerId, onlyIfDisconnected })}
        onStart={handleStartGame}
        onSettings={updateSettings}
        onImport={handleImportJson}
        onGeminiSave={(geminiApiKey) => {
          updateSettings({ geminiApiKey });
          setStatusMsg(geminiApiKey ? t('lobby.geminiKeySaved') : t('lobby.geminiKeyCleared'));
        }}
      />
    );
  }

  const isBoss = publicState.isBossRound && ['PREPARATION', 'QUESTION_READING', 'QUESTION', 'REVEAL'].includes(publicState.phase);
  const globalEffectBadges = getGlobalRoundEffectBadges(publicState, t, tCard);
  const ptsAbbr = t('common.ptsAbbr');

  const hostCleanWipeCard = isHostPlaying ? myHand.find((c) => c.id === 'clean_wipe') : null;
  const hostCouponCard = isHostPlaying ? myHand.find((c) => c.id === 'merchant_coupon') : null;
  const hostMidasCard = isHostPlaying ? myHand.find((c) => c.id === 'legend_midas_touch') : null;
  const isHostHotStreakLocked =
    activeCard?.id === 'hot_streak' && (privateState?.correctStreak || 0) < 1;
  const isHostDirectorLocked =
    activeCard?.id === 'legend_director_remote' && Boolean(publicState.roundEffects?.directorRemoteUsed);
  const isHostBunkerLocked =
    activeCard?.targetType === 'single' && Boolean(privateState?.effects?.vipBunker);
  const hostPrepBlocked = isHostHotStreakLocked || isHostDirectorLocked || isHostBunkerLocked;

  const hostSecondChanceBanner =
    qEffects.secondChanceNotice ||
    (isHostPlaying &&
    publicState.phase === 'QUESTION' &&
    privateState?.secondChance?.used &&
    privateState?.myAnswer === null)
      ? t('effects.secondChanceOps')
      : '';

  const activeLighting = phaseToLighting(publicState.phase, publicState.isBossRound);
  const activeBossId = activeLighting === 'boss' ? publicState.currentBoss?.id : null;
  const answering = publicState.phase === 'QUESTION';
  const questionOnStage = answering || publicState.phase === 'QUESTION_READING' || publicState.phase === 'REVEAL';
  const minigameOnStage = publicState.phase.startsWith('MINIGAME_');
  const compactStage = questionOnStage || minigameOnStage;
  const isTttTurn = publicState.phase === 'MINIGAME_PLAY' && publicState.miniGame?.type === 'tic_tac_toe';
  const showRaceBar = !publicState.settings.teams && !publicState.final && (!compactStage || publicState.phase === 'REVEAL');
  const focusedMerchantOffer =
    publicState.merchantStock?.find((item) => item.stockId === focusedMerchantStockId) ||
    publicState.merchantStock?.[0] ||
    null;

  return (
    <StudioStage
      lighting={activeLighting}
      phase={publicState.phase}
      isBossRound={publicState.isBossRound}
      bossId={activeBossId}
      overlaySlot={
        <>
          <StageStingerOverlay publicState={publicState} compact={!publicState.paused || Boolean(hostPlayerFromPublic)} />
          <CardCutIn
            battleFeed={publicState.battleFeed}
            players={publicState.players}
            onCutInStart={handleCutInStart}
          />
        </>
      }
    >
      <div
        ref={stageContainerRef}
        data-show-final={publicState.final && !isFinale ? "true" : undefined}
        data-host-phase={publicState.phase}
        className={`flex-1 text-white p-4 md:p-6 flex flex-col ${compactStage ? 'gap-3' : 'justify-between gap-4'} ${
          cameraPunch ? 'camera-punch' : ''
        } ${qEffects.studioBlackoutActive ? 'bg-slate-950/85' : ''}`}
      >
      {/* ==================== TOP BAR DO AUDITÓRIO ==================== */}
      <header className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--studio-border)]">
        <div className="flex items-center gap-3 flex-wrap">
          <button
            type="button"
            onClick={onBack}
            aria-label={t('common.backToMainMenu')}
            className="inline-flex items-center gap-2.5 cursor-pointer hover:opacity-90 transition"
          >
            <span className="caos-mark">
              <Zap size={19} fill="currentColor" aria-hidden="true" />
            </span>
            <span className="font-display font-black text-lg md:text-2xl tracking-wider uppercase text-[var(--caos-text)]">
              {publicState.settings.showName || t('common.brandName')}
            </span>
          </button>

          {publicState.round > 0 && (
            <span className="studio-chip px-3 py-1 rounded-full border border-[var(--caos-gold)] text-xs md:text-sm font-black uppercase shadow tabular-nums">
              {t('badges.roundGoal', { round: publicState.round, score: publicState.settings.targetScore })}
            </span>
          )}

          {publicState.settings?.deckMode === 'ladder' && publicState.round > 0 && (
            <span className="studio-chip px-2.5 py-1 rounded-full border border-[var(--neon-cyan)] text-xs font-black text-[var(--neon-cyan)] shadow">
              🎭 {t('act.badge', { act: publicState.currentAct || 1 }, `Ato ${publicState.currentAct || 1}/3`)}
            </span>
          )}

          {(publicState.phase === 'PREPARATION' || publicState.phase === 'MERCHANT') &&
            (publicState.readyTotal || 0) > 0 && (
              <span className="px-2.5 py-1 rounded-full bg-emerald-700/80 border border-emerald-300 text-xs font-black text-emerald-100 shadow tabular-nums">
                ✓ {t('pace.readyCount', { ready: publicState.readyCount || 0, total: publicState.readyTotal || 0 }, `Prontos ${publicState.readyCount || 0}/${publicState.readyTotal || 0}`)}
              </span>
            )}

          {publicState.settings.hasGeminiKey && (
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/25 border border-emerald-300 text-emerald-200 text-xs font-black flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" /> {t('badges.aiTag')}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="studio-chip px-4 py-1.5 rounded-2xl border-2 border-[var(--neon-cyan)] text-sm md:text-base font-black tracking-widest text-[var(--neon-cyan)] tabular-nums">
            {publicState.settings.streamer ? t('party.stream') : <>
              {publicState.langMeta?.flag} {t('badges.roomLabel')} <span className="text-[var(--gold-show)] text-lg">{code}</span>
            </>}
          </div>

          {publicState.phase !== 'GAME_OVER' && (
            <>
              <CountdownBadge
                endTime={isTttTurn ? publicState.miniGame.turnEndTime : publicState.phaseEndTime}
                serverNow={publicState.serverNow}
                paused={Boolean(publicState.paused)}
                pausedRemainingMs={publicState.pausedRemainingMs}
                phase={publicState.phase}
                urgentSound={publicState.phase === 'QUESTION'}
              />
              <button
                type="button"
                onClick={() => socket.emit(publicState.paused ? 'host:resume' : 'host:pause', { code })}
                title={publicState.paused ? t('pace.resumeBtn', null, 'Retomar') : t('pace.pauseBtn', null, 'Pausar')}
                aria-label={publicState.paused ? t('pace.resumeBtn', null, 'Retomar') : t('pace.pauseBtn', null, 'Pausar')}
                className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 cursor-pointer flex items-center gap-1.5 text-xs font-black"
              >
                {publicState.paused ? (
                  <Play className="w-4 h-4 text-emerald-300" aria-hidden="true" />
                ) : (
                  <Pause className="w-4 h-4 text-amber-300" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">
                  {publicState.paused ? t('pace.resumeBtn', null, 'Retomar') : t('pace.pauseBtn', null, 'Pausar')}
                </span>
              </button>
              <button
                type="button"
                onClick={() => socket.emit('host:skipPhase', { code })}
                title={t('common.skipPhase')}
                aria-label={t('common.skipPhase')}
                className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 cursor-pointer"
              >
                <SkipForward className="w-5 h-5" aria-hidden="true" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setMuted(soundEngine.toggleMute())}
            className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 cursor-pointer"
            title={t('common.soundEffects')}
            aria-label={t('common.soundEffects')}
            aria-pressed={!muted}
          >
            {muted ? <VolumeX className="w-5 h-5 text-red-400" aria-hidden="true" /> : <Volume2 className="w-5 h-5 text-yellow-300" aria-hidden="true" />}
          </button>

          <button
            type="button"
            onClick={() => setVoiceOn(voiceHost.toggle())}
            className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 cursor-pointer"
            title={t('common.hostVoice')}
            aria-label={t('common.hostVoice')}
            aria-pressed={voiceOn}
          >
            {voiceOn ? <Mic className="w-5 h-5 text-emerald-300" aria-hidden="true" /> : <MicOff className="w-5 h-5 text-red-400" aria-hidden="true" />}
          </button>

          <AudioMixerPopover mode="tv" />

          <button
            type="button"
            onClick={() => toggleReduceFx()}
            className={`p-2.5 rounded-xl border cursor-pointer ${
              reduceFx
                ? 'bg-yellow-400/20 border-yellow-300 text-yellow-200'
                : 'bg-white/10 hover:bg-white/20 border-white/25 text-white'
            }`}
            title={t('a11y.reduceFxToggle', null, 'Reduzir efeitos')}
            aria-label={t('a11y.reduceFxToggle', null, 'Reduzir efeitos')}
            aria-pressed={Boolean(reduceFx)}
          >
            {reduceFx ? <EyeOff className="w-5 h-5" aria-hidden="true" /> : <Eye className="w-5 h-5" aria-hidden="true" />}
          </button>
        </div>
      </header>
      <ShowPanel room={publicState} me={hostPlayer} host ready={hostReadySent} />

      {(subtitle?.visible || (voiceOn && voiceHost.getSubtitlesEnabled())) && (
        <div role="status" aria-live="polite" className="grid min-h-14 place-items-center">
          {subtitle?.visible && subtitle.text && (
            <div className="studio-panel flex w-full max-w-5xl items-center gap-3 rounded-2xl border border-[var(--studio-border)] px-3 py-1.5 text-left text-sm leading-snug font-semibold text-[var(--studio-text)] md:text-base">
              <NarratorStageBadge
                speaker={subtitle.speaker}
                text={subtitle.text}
                publicState={publicState}
                speaking={Boolean(subtitle?.visible)}
              />
              <div className="min-w-0 flex-1">
                <span className="font-black text-[var(--gold-show)]">
                  {resolveSubtitleSpeaker(subtitle.speaker, publicState, t)}:{' '}
                </span>
                {subtitle.text}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== FASE: VETO DE TEMAS ==================== */}
      {publicState.phase === 'VETO' && (() => {
        const vetoThemesList =
          Array.isArray(publicState.vetoThemes) && publicState.vetoThemes.length > 0
            ? publicState.vetoThemes
            : publicState.themes;
        return (
        <main className="flex-1 flex flex-col justify-center items-center gap-5">
          <div className="text-center">
            <div className="inline-flex items-center gap-2 flex-wrap justify-center mb-2">
              <span className="inline-block px-4 py-1 rounded-full bg-red-600 border-2 border-yellow-300 text-xs font-black uppercase">
                🚫 {t('veto.preMatchBadge')}
              </span>
              <span className="inline-block px-3 py-1 rounded-full bg-black/55 border border-cyan-300/60 text-xs font-black text-cyan-200">
                ⚡ {t('veto.fastPoolHint', { count: vetoThemesList.length }, `Veto rápido · ${vetoThemesList.length} temas em disputa`)}
              </span>
            </div>
            <h1 className="text-3xl md:text-5xl font-black telop-text">{t('veto.hostHeadline')}</h1>
            <p className="text-sm text-cyan-200 font-bold mt-1">{t('veto.hostSubheadline')}</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 w-full max-w-5xl max-h-[58vh] overflow-y-auto pr-1 py-2">
            {vetoThemesList.map((theme) => {
              const votes = publicState.vetoCounts[theme] || 0;
              const pickedByHost = vetoSelected.includes(theme);
              const isReceded = votes > 0;
              return (
                <button
                  type="button"
                  key={theme}
                  aria-pressed={isHostPlaying ? pickedByHost : undefined}
                  disabled={!isHostPlaying || hostVetoDisabled}
                  onClick={() => handleHostToggleVeto(theme)}
                  className={`relative rounded-2xl p-3.5 border-3 text-center transition shadow-xl ${
                    isHostPlaying ? 'cursor-pointer hover:scale-[1.03]' : 'cursor-default'
                  } ${
                    isReceded
                      ? 'veto-receded bg-gradient-to-b from-red-700/85 to-rose-950 border-red-400'
                      : pickedByHost
                        ? 'bg-gradient-to-b from-red-600 to-rose-900 border-yellow-300 ring-4 ring-yellow-300 scale-[1.03]'
                        : 'studio-panel border-[var(--studio-border)]'
                  }`}
                >
                  {isReceded && (
                    <span className="stamp-anim pointer-events-none absolute -top-2 right-2 z-10 rounded-md border border-white bg-red-600 px-2 py-0.5 text-xs font-black uppercase text-white shadow">
                      {t('veto.vetoedStamp', null, 'VETADO!')}
                    </span>
                  )}
                  <div className="text-sm md:text-base font-black line-clamp-2">{pickedByHost ? '❌ ' : ''}{tTheme(theme)}</div>
                  <div className="mt-2 inline-block px-2.5 py-0.5 rounded-full bg-black/50 text-yellow-300 text-xs font-black tabular-nums">
                    {votes} {votes === 1 ? t('veto.voteSingular') : t('veto.votePlural')}
                  </div>
                </button>
              );
            })}
          </div>

          {isHostPlaying && (
            <button
              type="button"
              onClick={handleHostConfirmVeto}
              disabled={hostVetoDisabled}
              className={`px-8 py-3 rounded-2xl font-black text-base border-2 transition cursor-pointer ${
                hostVetoSubmitted
                  ? 'bg-emerald-600 border-white text-white opacity-80'
                  : 'bg-yellow-400 hover:bg-yellow-300 text-black border-white shadow-xl'
              }`}
            >
              {hostVetoSubmitted
                ? `✓ ${t('veto.myVetoSent')}`
                : t('veto.confirmMyVeto', { count: vetoSelected.length })}
            </button>
          )}

          <div className="flex flex-wrap gap-2 justify-center">
            {publicState.players.map((p) => (
              <span
                key={p.id}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black border-2 ${
                  p.hasVotedVeto ? 'bg-emerald-500 border-white text-black' : 'bg-black/40 border-white/25 text-white/70'
                }`}
              >
                <AvatarArt character={p} mood={p.mood} size="xs" />
                {p.name} {p.hasVotedVeto ? t('veto.votedTag') : '...'}
              </span>
            ))}
          </div>
        </main>
        );
      })()}

      {/* ==================== FASE: FASES EM GAME (PREP / MINIGAMES / READING / QUESTION / REVEAL / MERCHANT) ==================== */}
      {['PREPARATION', 'MINIGAME_BET', 'MINIGAME_PLAY', 'MINIGAME_REVEAL', 'QUESTION_READING', 'QUESTION', 'REVEAL', 'MERCHANT'].includes(publicState.phase) && (
        <div className={`flex flex-col gap-3 ${compactStage ? '' : 'flex-1'}`}>
          {/* Escaleta do Programa + Match Point + Desbloqueio de Ato */}
          {(publicState.upcomingSegments?.length > 0 ||
            publicState.players.some((p) => p.matchPoint) ||
            (publicState.phase === 'REVEAL' && publicState.actUnlocked)) && (
            <div className="host-round-rundown flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-black/45 border border-yellow-400/35">
              {publicState.upcomingSegments?.length > 0 && (
                <div className="host-upcoming-segments flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-black uppercase tracking-wider text-yellow-300">
                    🎬 {t('race.upcomingTitle', null, 'Escaleta')}:
                  </span>
                  {publicState.upcomingSegments.map((seg) => {
                    const meta = getSegmentBadgeMeta(seg.kind, t);
                    return (
                      <span
                        key={`${seg.round}-${seg.kind}`}
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-xs font-black ${meta.cls}`}
                      >
                        <span>{meta.icon}</span>
                        <span>R{seg.round}</span>
                        <span>· {meta.label}</span>
                      </span>
                    );
                  })}
                </div>
              )}

              <div className="host-round-rundown-status flex items-center gap-2 flex-wrap ml-auto">
                {publicState.players.some((p) => p.matchPoint) && (
                  <span className="match-point-flash px-3 py-1 rounded-full bg-gradient-to-r from-amber-400 to-red-600 border-2 border-white text-xs font-black text-white shadow">
                    🔥 {t('race.matchPointBanner', null, 'A 1 ACERTO DE VENCER!')}
                  </span>
                )}
              </div>
            </div>
          )}

              {publicState.phase === 'REVEAL' && publicState.actUnlocked && (
            <div className="stamp-anim rounded-2xl border-2 border-yellow-300 bg-gradient-to-r from-indigo-900 via-fuchsia-900 to-amber-900 px-4 py-2.5 shadow-xl flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm md:text-base font-black text-yellow-200">
                ⚡{' '}
                {publicState.actUnlocked.act === 3
                  ? t('act.unlock3', null, 'ATO 3 — CAOS TOTAL! Cartas de virada extrema liberadas!')
                  : t('act.unlock2', null, 'ATO 2 DESBLOQUEADO! Novas cartas táticas entraram no baralho!')}
              </div>
              {Array.isArray(publicState.actUnlocked.newCardIds) &&
                publicState.actUnlocked.newCardIds.length > 0 && (
                  <div className="flex items-center gap-2 flex-wrap">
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

        <main className={compactStage
          ? 'order-first flex w-full max-w-5xl self-center flex-col-reverse gap-3'
          : 'grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 items-stretch'}>
          {/* Placar Lateral */}
          <aside className={compactStage
            ? 'host-question-scoreboard grid grid-cols-2 gap-2 sm:grid-cols-4'
            : 'lg:col-span-4 flex flex-col gap-2.5 justify-center'}>
            <div className="col-span-full text-xs font-black uppercase tracking-widest text-yellow-300 text-center">
              🏆 {t('badges.liveScoreboard', { score: publicState.settings.targetScore })}
            </div>

            {sortedPlayers.map((p, idx) => {
              const isFire = p.winStreak >= 2;
              const isCold = (publicState.round || 0) >= 3 && p.missStreak >= 3;
              const isVillain = p.sabotageCount >= 2;
              const auraClass = isFire ? 'aura-fire border-orange-400' : isCold ? 'aura-ice border-cyan-300' : isVillain ? 'aura-villain border-fuchsia-400' : '';
              const revealEntry =
                publicState.phase === 'REVEAL'
                  ? publicState.lastReveal?.breakdown?.find((b) => b.playerId === p.id)
                  : null;
              const displayedScore =
                revealEntry && odometerProgress < 1
                  ? Math.round(p.score - (revealEntry.delta || 0) + (revealEntry.delta || 0) * odometerProgress)
                  : p.score;
              const revealDelta = Math.round((revealEntry?.delta || 0) * odometerProgress);

              return (
              <div
                key={p.id}
                ref={(el) => {
                  if (el) benchRefs.current.set(p.id, el);
                  else benchRefs.current.delete(p.id);
                }}
                className={`studio-bench min-w-0 flex flex-col rounded-2xl border-2 transition ${compactStage ? 'p-2' : 'gap-2 p-3'} ${auraClass} ${
                  p.inDebt
                    ? 'bg-red-950/85 border-red-500'
                    : idx === 0
                      ? 'studio-panel-warm border-yellow-400'
                      : 'studio-panel'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="relative shrink-0">
                    <AvatarArt character={p} mood={p.mood} size={compactStage ? 'xs' : 'md'} />
                    {isFire && <span className="absolute -top-1.5 -right-1.5 text-sm animate-bounce" aria-hidden="true">🔥</span>}
                    {isCold && !isFire && <span className="absolute -top-1.5 -right-1.5 text-sm" aria-hidden="true">🧊</span>}
                    {isVillain && !isFire && !isCold && <span className="absolute -top-1.5 -right-1.5 text-sm" aria-hidden="true">😈</span>}
                  </div>
                  <div className="host-score-copy min-w-0">
                    <div className="host-score-name text-base md:text-lg font-black truncate flex items-center gap-1.5">
                      {idx === 0 && p.score > 0 && <span aria-hidden="true">👑</span>}
                      <span className="truncate" title={p.name}>{p.name}</span>
                      {!compactStage && p.isBot && p.botArchetype && (
                        <span className="px-1.5 py-0.5 rounded bg-black/50 text-xs font-bold text-cyan-200">
                          {t(`bots.archetypes.${p.botArchetype}`, null, p.botArchetype)}
                        </span>
                      )}
                    </div>
                    <div className="host-score-values flex min-w-0 items-center flex-wrap gap-1.5 mt-0.5">
                      <span className={`text-base md:text-xl font-black tabular-nums ${displayedScore < 0 ? 'text-red-400' : 'text-yellow-300'}`}>
                        {displayedScore} {ptsAbbr}
                      </span>
                      {!compactStage && <span className="text-xs font-black text-cyan-300 tabular-nums">🃏{p.handCount}</span>}
                      {!compactStage && <>
                      {(p.duelCount || 0) > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-rose-800/80 text-xs font-black tabular-nums">⚔️{p.duelCount}</span>
                      )}
                      {isFire && <span className="px-1.5 py-0.5 rounded bg-orange-600 text-xs font-black">🔥 {t('badges.fireStreak', { count: p.winStreak })}</span>}
                      {isCold && <span className="px-1.5 py-0.5 rounded bg-sky-600 text-xs font-black">🥶 {t('badges.coldZicado')}</span>}
                      {p.underdogActive && <span className="px-1.5 py-0.5 rounded bg-sky-700 text-xs font-black">🛟 {t('badges.underdogDiscount', null, '-25% Lanterna')}</span>}
                      {isVillain && <span className="px-1.5 py-0.5 rounded bg-fuchsia-700 text-xs font-black">😈 {t('badges.villain')}</span>}
                      </>}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1">
                  {!compactStage && p.inDebt && (
                    <span className="px-2 py-0.5 rounded bg-red-600 border border-yellow-300 text-xs font-black -rotate-6">
                      {t('badges.inDebt')}
                    </span>
                  )}
                  {publicState.phase === 'QUESTION' && (
                    <span
                      aria-label={p.hasAnswered ? t('a11y.answerLocked') : undefined}
                      title={p.hasAnswered ? t('a11y.answerLocked') : undefined}
                      className={`px-1.5 py-0.5 rounded-full text-xs font-black border ${
                        p.hasAnswered
                          ? 'bg-emerald-500 border-white text-black'
                          : 'bg-amber-500/25 border-amber-300 text-amber-200 animate-pulse'
                      }`}
                    >
                      {p.hasAnswered ? '✓' : '…'}
                    </span>
                  )}
                </div>
                </div>
                {revealEntry && revealStage !== 't0' && (
                  <div className="host-compact-reveal-delta items-center gap-1 text-xs font-bold" title={revealEntry.notes.join(' ')}>
                    <span className={revealDelta < 0 ? 'text-red-300' : revealDelta > 0 ? 'text-emerald-300' : 'text-white/75'}>
                      {revealDelta >= 0 ? '+' : ''}{revealDelta} {ptsAbbr}
                    </span>
                    {revealEntry.riggedSaved && <span>⚖️ {t('reveal.riggedJudgeTitle')}</span>}
                    <span className="sr-only">{revealEntry.notes.join(' ')}</span>
                  </div>
                )}
                {showRaceBar && (
                  <div className="host-score-progress">
                    <RaceBar player={p} targetScore={publicState.settings.targetScore} compact />
                  </div>
                )}
              </div>
              );
            })}
          </aside>

          {/* Palco Principal Direito */}
          <section className={compactStage
            ? 'min-w-0 flex flex-col gap-3'
            : `lg:col-span-8 min-w-0 flex flex-col gap-4 ${publicState.phase === 'MERCHANT' ? 'self-start' : 'justify-between'}`}>
            {/* SUBFASE: PREPARAÇÃO / SABOTAGEM */}
            {publicState.phase === 'PREPARATION' && (
              <div className="flex-1 studio-panel-warm border-3 rounded-3xl p-6 flex flex-col justify-between shadow-2xl">
                <div className="text-center">
                  {isBoss && <div className="mb-3"><BossRoundBanner state={publicState} /></div>}
                  <div className="flex items-center justify-center gap-2 flex-wrap">
                    <span className="text-xs font-black uppercase text-yellow-300 tracking-widest">{t('preparation.nextThemeHeader')}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-yellow-400 text-black text-xs font-black uppercase shadow">
                      ✨ {t('veto.winnerThemeBadge', null, 'TEMA ESCOLHIDO')}
                    </span>
                  </div>
                  <div className="text-4xl md:text-5xl font-black telop-text mt-1 text-[var(--gold-show)]">{tTheme(publicState.currentTheme)}!</div>
                  {Array.isArray(publicState.bannedThemes) && publicState.bannedThemes.length > 0 && (
                    <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                      {publicState.bannedThemes.map((banned) => (
                        <span
                          key={banned}
                          className="veto-receded inline-flex items-center gap-1.5 rounded-full border border-red-400 bg-red-950/80 px-2.5 py-0.5 text-xs font-black text-red-200"
                        >
                          <span className="stamp-anim rounded bg-red-600 px-1 text-xs font-black text-white">
                            {t('veto.vetoedStamp', null, 'VETADO!')}
                          </span>
                          <span className="line-through">{tTheme(banned)}</span>
                        </span>
                      ))}
                    </div>
                  )}
                  <p className="text-sm text-fuchsia-200 font-bold mt-2">
                    ⚡ {t('preparation.hostSabotageHint')}
                  </p>
                </div>

                {globalEffectBadges.length > 0 && (
                  <div className="flex flex-wrap justify-center gap-2 my-2">
                    {globalEffectBadges.map((b) => (
                      <span key={b.label} className={`px-3 py-1 rounded-full border text-xs font-black shadow ${b.cls}`}>
                        {b.label}
                      </span>
                    ))}
                  </div>
                )}

                <div className="my-3 space-y-2 max-h-44 overflow-y-auto" aria-live="polite">
                  <div className="text-xs font-black uppercase text-yellow-300">💥 {t('preparation.battleFeedHeader')}</div>
                  {publicState.battleFeed.length === 0 ? (
                    <div className="p-3 rounded-2xl bg-black/35 border border-white/15 text-center text-sm font-bold text-white/60">
                      {t('preparation.emptyFeed')} 🔪
                    </div>
                  ) : (
                    publicState.battleFeed.map((ev) => (
                      <div
                        key={ev.id}
                        className="pop-in flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-red-700/90 to-fuchsia-900/90 border-2 border-yellow-300 font-black text-sm shadow-lg"
                      >
                        {ev.cardId === 'hand_swap' && <CardBack className="w-7 shrink-0" />}
                        <span>{ev.text}</span>
                      </div>
                    ))
                  )}
                </div>

                {/* PAINEL DE CARTAS DO HOST-JOGADOR NA MESMA TELA */}
                {isHostPlaying && (
                  <div className={`mt-2 studio-panel border-2 border-yellow-400 rounded-2xl p-3.5 space-y-3 ${targetSaturatedShake ? 'shake-hit' : ''}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-black text-yellow-300">
                        🃏 {t('preparation.hostHandHeader', { count: normalHand.length })}
                        {myHand.length > normalHand.length ? ` (+✨${myHand.length - normalHand.length})` : ''}
                      </span>
                      {activeCard?.targetType === 'single' && (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-black text-red-300">{t('preparation.targetLabel')}</span>
                          {rivals.map((r) => {
                            const incoming = r.incomingSingleCount || 0;
                            const isSaturated = focusFireCap > 0 && incoming >= focusFireCap;
                            return (
                              <button
                                key={r.id}
                                type="button"
                                onClick={() => {
                                  if (isSaturated) {
                                    triggerHostSaturatedFeedback();
                                    return;
                                  }
                                  setSelectedTargetId(r.id);
                                }}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-black border cursor-pointer ${
                                  isSaturated
                                    ? 'bg-slate-800/80 border-slate-500 text-white/50 opacity-70'
                                    : activeTargetId === r.id
                                      ? 'bg-red-600 border-yellow-300 text-white'
                                      : 'bg-white/10 border-white/20 text-white/75'
                                }`}
                              >
                                <AvatarArt character={r} mood={r.mood} size="xs" />
                                <span>{r.name}</span>
                                {focusFireCap > 0 && (incoming > 0 || isSaturated) && (
                                  <span className="px-1 py-0.5 rounded bg-black/55 text-xs tabular-nums">
                                    🛡 {incoming}/{focusFireCap}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {playerActionMsg && <div role="alert" className="text-xs font-black text-red-300">{playerActionMsg}</div>}

                    {/* Cartas 5:7 full-bleed com contorno por tipo e preview no hover/segurar */}
                    <div className="flex items-end justify-center gap-3 overflow-x-auto pt-4 pb-2 px-1">
                      {myHand.map((rawCard) => {
                        const c = tCard(rawCard);
                        const sel = activeCard?.instanceId === c.instanceId;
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
                          >
                            <button
                              type="button"
                              aria-label={c.name}
                              aria-pressed={sel}
                              onClick={() => { soundEngine.playClick(); setSelectedCardId(c.instanceId); }}
                              className="relative shrink-0 cursor-pointer focus-visible:outline-none"
                            >
                              <CardArt
                                card={c}
                                selected={sel}
                                isLegendary={c.isLegendary}
                                alt={c.name}
                                className="w-24 md:w-28"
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

                    {/* Painel único de inspeção da carta selecionada + indicação clara de quem recebe */}
                    {activeCard && (() => {
                      const localizedActive = tCard(activeCard);
                      const frame = getCardFrameMeta(localizedActive);
                      const resolvedTarget = rivals.find((r) => r.id === activeTargetId) || null;
                      return (
                        <div className={`rounded-xl border-2 p-3 space-y-2 ${frame.panelClass}`}>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="text-sm font-black text-yellow-300">
                              {frame.seal} {localizedActive.name}
                            </div>
                            <span className={`rounded-full border px-2.5 py-0.5 text-xs font-black ${frame.badgeClass}`}>
                              {localizedActive.attributeLabel} ·{' '}
                              {localizedActive.targetType === 'single'
                                ? t('badges.targetSingle')
                                : localizedActive.targetType === 'global'
                                  ? t('badges.targetGlobal')
                                  : t('badges.targetSelf')}
                            </span>
                          </div>
                          <p className="text-xs md:text-sm font-bold text-white/90 leading-snug">
                            {localizedActive.description}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 rounded-lg bg-black/50 px-2.5 py-1.5 text-xs font-black">
                            {localizedActive.targetType === 'single' ? (
                              <>
                                <span className="text-rose-200">{t('preparation.targetLabel')}</span>
                                {resolvedTarget ? (
                                  <span className="inline-flex items-center gap-1.5 text-white">
                                    <AvatarArt character={resolvedTarget} mood={resolvedTarget.mood} size="xs" />
                                    <span>🎯 {resolvedTarget.name}</span>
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
                                <AvatarArt character={hostPlayer} mood={hostPlayer?.mood} size="xs" />
                                <span>🙋 {t('badges.targetSelf')} ({hostPlayer?.name})</span>
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })()}

                    {activeCard?.id === 'legend_director_remote' && (
                      <div className="bg-black/60 border border-yellow-300/60 rounded-xl p-2.5 space-y-1.5">
                        <div className="text-xs font-black text-yellow-300">
                          {isHostDirectorLocked ? t('cardModals.directorRemoteTitle') : t('cardModals.directorRemoteDesc')}
                        </div>
                        {!isHostDirectorLocked && (
                          <div className="flex flex-wrap gap-1.5">
                            {allowedDirectorThemes.map((themeKey) => (
                              <button
                                key={themeKey}
                                type="button"
                                onClick={() => setSelectedDirectorTheme(themeKey)}
                                className={`px-2 py-0.5 rounded-lg text-xs font-black border cursor-pointer ${
                                  resolvedDirectorTheme === themeKey
                                    ? 'bg-yellow-400 text-black border-white'
                                    : 'bg-white/10 text-white border-white/25'
                                }`}
                              >
                                {tTheme(themeKey)}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {activeCard?.id === 'legend_clone_card' && (
                      <div className="bg-black/60 border border-yellow-300/60 rounded-xl p-2.5 space-y-1.5">
                        <div className="text-xs font-black text-yellow-300">🧬 {t('cardModals.cloneCardDesc')}</div>
                        {cloneCandidates.length === 0 ? (
                          <div className="text-xs text-white/75">{t('cardModals.cloneNoNormalCards')}</div>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {cloneCandidates.map((rawCand) => {
                              const cand = tCard(rawCand);
                              return (
                                <button
                                  key={cand.instanceId}
                                  type="button"
                                  onClick={() => setSelectedCloneSourceId(cand.instanceId)}
                                  className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-black border cursor-pointer ${
                                    resolvedCloneSourceId === cand.instanceId
                                      ? 'bg-yellow-400 text-black border-white'
                                      : 'bg-white/10 text-white border-white/25'
                                  }`}
                                >
                                  <CardArt card={cand} interactiveTilt={false} className="w-6 shrink-0" />
                                  <span>{cand.name}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {isHostHotStreakLocked && (
                      <div className="text-xs font-black text-yellow-200 bg-black/70 px-3 py-1.5 rounded-xl border border-yellow-300">
                        🔥 {tCard(activeCard).name} ({privateState?.correctStreak || 0})
                      </div>
                    )}

                    {isHostBunkerLocked && (
                      <div className="text-xs font-black text-sky-200 bg-black/70 px-3 py-1.5 rounded-xl border border-sky-300">
                        🚪 {t('preparation.vipBunkerLockHint')}
                      </div>
                    )}

                    {activeCard && (() => {
                      const localizedActive = tCard(activeCard);
                      return (
                        <button
                          type="button"
                          onClick={() => handleHostPlayCard(activeCard)}
                          disabled={hostPrepBlocked}
                          className={`w-full py-2.5 rounded-xl font-black text-sm border-2 border-white shadow ${
                            hostPrepBlocked
                              ? 'bg-slate-800 text-white/55 cursor-not-allowed'
                              : 'bg-yellow-400 hover:bg-yellow-300 text-black cursor-pointer'
                          }`}
                        >
                          {hostPrepBlocked
                            ? `🔒 ${localizedActive.name}`
                            : activeCard.targetType === 'single'
                              ? `🔥 ${t('preparation.playCardOnTarget', {
                                  card: localizedActive.name.toUpperCase(),
                                  target: rivals.find((r) => r.id === activeTargetId)?.name || t('preparation.defaultTarget')
                                })}`
                              : `🔥 ${t('preparation.playCardNow', { card: localizedActive.name.toUpperCase() })}`}
                        </button>
                      );
                    })()}

                    <button
                      type="button"
                      disabled={hostReadySent || Boolean(publicState.paused)}
                      onClick={handleHostReady}
                      className={`w-full min-h-[56px] rounded-xl font-black text-sm border-2 border-white shadow flex items-center justify-center gap-2 transition ${
                        hostReadySent
                          ? 'bg-emerald-700/80 text-emerald-100 cursor-default'
                          : 'bg-gradient-to-r from-emerald-500 to-green-600 hover:brightness-110 text-black cursor-pointer'
                      }`}
                    >
                      <Check className="w-5 h-5" aria-hidden="true" />
                      {hostReadySent
                        ? t(
                            'pace.waitingOthers',
                            { count: Math.max(0, (publicState.readyTotal || 0) - (publicState.readyCount || 0)) },
                            `Pronto! Aguardando ${Math.max(0, (publicState.readyTotal || 0) - (publicState.readyCount || 0))}...`
                          )
                        : t('pace.readyBtn', null, 'PRONTO ✓')}
                    </button>

                    <div className="text-center text-xs font-bold text-white/65">
                      {t('a11y.keyboardShortcutsHint', null, 'Atalhos: 1–4 responde · Espaço quebra gelo/para relógio · Enter = Pronto')}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* SUBFASE: LEITURA DA PERGUNTA (APRESENTADOR LENDO — ALTERNATIVAS TRANCADAS) */}
            {publicState.phase === 'QUESTION_READING' && publicState.question && (
              <div className="flex flex-col gap-3">
                <BossRoundBanner state={publicState} variant="compact" />

                {globalEffectBadges.length > 0 && (
                  <div className="flex flex-wrap justify-center gap-2">
                    {globalEffectBadges.map((b) => (
                      <span key={b.label} className={`px-3 py-1 rounded-full border text-xs font-black shadow ${b.cls}`}>
                        {b.label}
                      </span>
                    ))}
                  </div>
                )}

                <div
                  dir={publicState.question.langMeta?.dir || 'ltr'}
                  className="relative studio-panel-focus border-4 rounded-3xl p-8 md:p-10 shadow-2xl flex items-center justify-center text-center min-h-[220px]"
                >
                  <div className="absolute -top-3.5 left-5 flex items-center gap-2 flex-wrap">
                    <span className="px-3.5 py-1 rounded-full bg-yellow-400 text-black text-xs font-black uppercase shadow">
                      🎙️ {tTheme(publicState.question.theme)} — {t('question.listenPrompt')}
                    </span>
                    <DifficultyBadge difficulty={publicState.question.difficulty} />
                    {publicState.question.isBossTranslated && publicState.question.langMeta && (
                      <span className="px-3 py-1 rounded-full bg-purple-700 border border-fuchsia-300 text-xs font-black shadow">
                        🦉 {publicState.question.langMeta.flag} {publicState.question.langMeta.nativeName}
                      </span>
                    )}
                  </div>
                  <h2 className="question-prompt-text text-2xl md:text-4xl font-black leading-snug telop-text">
                    {publicState.question.question}
                  </h2>
                </div>

                <div className="py-4 px-5 rounded-2xl bg-black/55 border-2 border-cyan-400 text-center text-sm md:text-base font-black text-cyan-200 animate-pulse">
                  🔒 {t('question.optionsLockedHost')}
                </div>
              </div>
            )}

            {/* SUBFASE: PERGUNTA & REVELAÇÃO */}
            {(publicState.phase === 'QUESTION' || publicState.phase === 'REVEAL') && publicState.question && (() => {
              const inQuestion = publicState.phase === 'QUESTION';
              const qOver = isHostPlaying ? privateState?.questionOverride : null;
              const displayQuestion = qOver?.question || publicState.question.question;
              const displayOptions = qOver?.options || publicState.question.options;
              const langMeta = qOver?.langMeta || publicState.question.langMeta;
              const origLangMeta = publicState.question.originalLangMeta || publicState.langMeta;

              const tinyActive = Boolean(inQuestion && isHostPlaying && privateState?.tinyText && privateState?.myAnswer === null);
              const crackedActive = Boolean(inQuestion && isHostPlaying && privateState?.cracked && privateState?.myAnswer === null);
              const tvStaticActive = Boolean(inQuestion && isHostPlaying && privateState?.tvStatic && privateState?.myAnswer === null);
              const chaosSirenActive = Boolean(inQuestion && isHostPlaying && privateState?.chaosSiren && privateState?.myAnswer === null);

              return (
              <div className="flex flex-col gap-3 relative">
                {inQuestion && isHostPlaying && hostCleanWipeCard && qEffects.hasActiveVisualDebuff && privateState?.myAnswer === null && (
                  <button
                    type="button"
                    onClick={() => handleHostPlayCard(hostCleanWipeCard)}
                    className="relative z-50 w-full py-2.5 px-4 rounded-2xl bg-gradient-to-r from-teal-400 via-cyan-300 to-emerald-400 text-slate-950 font-black text-sm border-2 border-white shadow-xl active:scale-95 transition cursor-pointer"
                  >
                    🧽 {t('effects.cleanWipeBtn')}
                  </button>
                )}

                <BossRoundBanner state={publicState} variant="compact" />

                {globalEffectBadges.length > 0 && (
                  <div className="flex flex-wrap justify-center gap-2">
                    {globalEffectBadges.map((b) => (
                      <span key={b.label} className={`px-3 py-1 rounded-full border text-xs font-black shadow animate-pulse ${b.cls}`}>
                        {b.label}
                      </span>
                    ))}
                  </div>
                )}

                {inQuestion && isHostPlaying && (
                  <div className="space-y-1.5">
                    {privateState?.questionEndTime && privateState.questionEndTime !== publicState.phaseEndTime && (
                      <div className="flex items-center justify-center gap-2">
                        <span className="text-xs font-black text-cyan-200">⏱️ {t('timeRemaining')}:</span>
                        <CountdownBadge
                          endTime={privateState.questionEndTime}
                          serverNow={publicState.serverNow}
                          paused={Boolean(publicState.paused)}
                          pausedRemainingMs={publicState.pausedRemainingMs}
                        />
                      </div>
                    )}
                    {privateState?.hostWhisper && (
                      <div className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-fuchsia-700 to-indigo-700 border-2 border-yellow-300 text-xs font-black text-center">
                        🎙️ {t('effects.hostWhisperTitle')} {privateState.hostWhisper}
                      </div>
                    )}
                    {qEffects.butterSlippedNotice && privateState?.myAnswer === null && (
                      <div className="px-3 py-1.5 rounded-xl bg-amber-400 text-black border-2 border-white text-xs font-black text-center animate-bounce">
                        🧈 {t('effects.butterFingersSlip')}
                      </div>
                    )}
                    {hostSecondChanceBanner && (
                      <div className="px-3 py-1.5 rounded-xl bg-lime-400 text-black border-2 border-white text-xs font-black text-center">
                        🔄 {hostSecondChanceBanner}
                      </div>
                    )}
                    {privateState?.slowMotion?.active && privateState?.myAnswer === null && (
                      <div className="px-3 py-1 rounded-xl bg-amber-900/90 border border-amber-300 text-xs font-black text-amber-200 text-center">
                        🐌 {t('effects.slowMotionHint')}
                      </div>
                    )}
                    {privateState?.nerdPeek && (
                      <div className="text-center text-xs font-black text-violet-200">
                        🤓 {t('effects.nerdPeekTitle')} {t('effects.nerdPeekVotes', { count: privateState.nerdPeek.totalVotes })}
                      </div>
                    )}
                  </div>
                )}

                {isHostPlaying && privateState?.effects?.babelFallback && (
                  <div className="px-3 py-1.5 rounded-xl bg-purple-700 border border-fuchsia-300 text-xs font-black text-center">
                    🗣️ {t('question.babelFallback')}
                  </div>
                )}

                {/* Palco da Pergunta + Opções */}
                <div
                  inert={Boolean(isHostPlaying && inQuestion && publicState.paused)}
                  onPointerDown={isHostPlaying ? qEffects.handleFlashlightPointer : undefined}
                  onPointerMove={isHostPlaying ? qEffects.handleFlashlightPointer : undefined}
                  className="relative flex flex-col gap-3 rounded-3xl"
                >
                  <div
                    className={`flex flex-col gap-3 transition-transform ${
                      crackedActive ? 'translate-x-0.5 -translate-y-0.5 rotate-[0.35deg]' : ''
                    }`}
                  >
                    <div
                      dir={langMeta?.dir || 'ltr'}
                      className={`relative studio-panel-focus border-3 ${publicState.isBossRound ? 'border-red-500' : 'border-yellow-400'} rounded-2xl p-3 md:px-6 md:py-4 shadow-2xl flex flex-col items-center justify-center text-center gap-2`}
                    >
                      <div className="flex items-center justify-center gap-2 flex-wrap">
                        <span className="px-3.5 py-1 rounded-full bg-yellow-400 text-black text-xs font-black uppercase shadow">
                          {tTheme(publicState.question.theme)} {publicState.question.source === 'ai' ? `• 🤖 ${t('badges.aiTag')}` : ''}
                        </span>
                        <DifficultyBadge difficulty={publicState.question.difficulty} />
                        {publicState.question.isBossTranslated && publicState.question.langMeta && (
                          <span className="px-3 py-1 rounded-full bg-purple-700 border border-fuchsia-300 text-xs font-black shadow">
                            🦉 {publicState.question.langMeta.flag} {publicState.question.langMeta.nativeName}
                          </span>
                        )}
                      </div>
                      <h2 className={`question-prompt-text w-full [overflow-wrap:anywhere] ${tinyActive ? 'sabotage-tiny-text' : 'text-xl md:text-3xl leading-tight'} font-black telop-text`}>
                        {displayQuestion}
                      </h2>
                      {publicState.phase === 'REVEAL' && publicState.question.originalQuestion && (
                        <div dir={origLangMeta?.dir || 'ltr'} className="text-xs md:text-sm font-bold text-amber-200 bg-black/45 px-3 py-1 rounded-xl border border-yellow-400/40">
                          {origLangMeta?.flag || '🇧🇷'} {t('question.originalTranslationLabel', { lang: origLangMeta?.nativeName || 'PT-BR' })} {publicState.question.originalQuestion}
                        </div>
                      )}
                    </div>

                    <div
                      dir={langMeta?.dir || 'ltr'}
                      style={{
                        touchAction: isHostPlaying && qEffects.flashlightActive ? 'none' : undefined,
                        transform: isHostPlaying && qEffects.shouldMirrorFlip ? 'scaleX(-1)' : undefined
                      }}
                      className={`relative grid grid-cols-1 min-[540px]:grid-cols-2 gap-2.5 overflow-hidden ${
                        isHostPlaying && qEffects.runawayActive ? 'p-2.5' : ''
                      }`}
                    >
                      {publicState.phase === 'REVEAL' && revealStage === 't0' && (
                        <div
                          role="status"
                          className="absolute inset-0 z-30 flex items-center justify-center rounded-2xl bg-black/75 backdrop-blur-xs"
                        >
                          <div className="pop-in rounded-2xl border-2 border-yellow-300 bg-black/90 px-6 py-3 text-xl md:text-2xl font-black text-yellow-300 telop-text">
                            🥁 {t('revealChoreo.drumrollTitle', null, 'E a resposta é...')}
                          </div>
                        </div>
                      )}

                      {qEffects.effectiveOptionOrder.map((origIdx, visualPos) => {
                        const opt = displayOptions[origIdx];
                        const isReveal = publicState.phase === 'REVEAL' && revealStage !== 't0';
                        const isCorrect = isReveal && origIdx === publicState.question.correctIndex;
                        const eliminated = isHostPlaying && privateState?.effects?.eliminatedOptions?.includes(origIdx);
                        const pickedByHost = isHostPlaying && privateState?.myAnswer === origIdx;
                        const clickable = isHostPlaying && inQuestion && !eliminated && privateState?.myAnswer === null;
                        const isFakeHint =
                          inQuestion &&
                          isHostPlaying &&
                          privateState?.fakeHint !== null &&
                          privateState?.fakeHint !== undefined &&
                          origIdx === privateState.fakeHint &&
                          !eliminated &&
                          privateState?.myAnswer === null;
                        const nerdPct =
                          inQuestion && isHostPlaying && privateState?.nerdPeek
                            ? privateState.nerdPeek.percentages?.[origIdx] ?? 0
                            : null;
                        const isSlowCharging = inQuestion && isHostPlaying && qEffects.slowCharge?.optionIndex === origIdx;
                        const isSlipped = inQuestion && isHostPlaying && qEffects.slippedOptionIdx === origIdx;
                        const runOffset = isHostPlaying ? qEffects.runawayOffsets[visualPos] || { x: 0, y: 0 } : { x: 0, y: 0 };

                        return (
                          <button
                            type="button"
                            key={origIdx}
                            disabled={!clickable}
                            onClick={() => clickable && qEffects.handleOptionClick(origIdx)}
                            style={{
                              transform: isHostPlaying && qEffects.runawayActive
                                ? `translate(${runOffset.x}px, ${runOffset.y}px)`
                                : undefined
                            }}
                            className={`relative overflow-hidden min-h-14 text-start rounded-xl px-3 py-2 flex items-center justify-between gap-2 border-3 shadow-xl transition duration-300 ${
                              isCorrect
                                ? 'bg-gradient-to-b from-emerald-400 to-green-700 border-white ring-4 ring-emerald-300 scale-[1.03]'
                                : isReveal && pickedByHost
                                  ? 'bg-rose-950/85 border-rose-400 text-rose-100 ring-2 ring-rose-300'
                                  : isReveal
                                    ? 'bg-slate-900/80 border-white/25 text-white/85 opacity-85'
                                    : eliminated
                                      ? 'bg-slate-900/50 border-white/10 opacity-20 line-through'
                                      : `show-btn ${clickable ? 'cursor-pointer' : 'cursor-default'} ${
                                          pickedByHost
                                            ? 'ring-4 ring-yellow-300 scale-[1.02]'
                                            : isHostPlaying && privateState?.myAnswer !== null
                                              ? 'opacity-80'
                                              : ''
                                        }`
                            } ${isFakeHint ? 'ring-4 ring-lime-300 animate-pulse' : ''} ${isSlipped ? 'butter-slip' : ''}`}
                          >
                            {isSlowCharging && (
                              <div
                                aria-hidden="true"
                                className="absolute inset-y-0 left-0 bg-yellow-300/35 pointer-events-none"
                                style={{ width: `${qEffects.slowProgress}%` }}
                              />
                            )}
                            {nerdPct !== null && (
                              <div
                                aria-hidden="true"
                                className="absolute bottom-0 left-0 h-1.5 bg-white/80 pointer-events-none"
                                style={{ width: `${nerdPct}%` }}
                              />
                            )}

                            <span className="relative z-10 flex items-center gap-2.5 min-w-0">
                              <span className="size-8 rounded-lg bg-yellow-400 text-red-700 font-black text-base flex items-center justify-center border-2 border-white shadow shrink-0 tabular-nums">
                                {visualPos + 1}
                              </span>
                              <span className={`min-w-0 font-black [overflow-wrap:anywhere] ${tinyActive ? 'sabotage-tiny-text' : 'text-base md:text-lg leading-snug'}`}>
                                {opt}
                              </span>
                            </span>

                            <span className="relative z-10 flex flex-col items-end gap-1 shrink-0">
                              {isCorrect ? (
                                <span className="px-2 py-0.5 rounded bg-emerald-200 text-slate-950 text-xs font-black">
                                  ✓ {t('reveal.correctAnswer')}{pickedByHost && ` · ${t('reveal.yourAnswer')}`}
                                </span>
                              ) : isReveal && pickedByHost ? (
                                <span className="px-2 py-0.5 rounded bg-rose-300 text-slate-950 text-xs font-black">
                                  ✗ {t('reveal.yourAnswer')}
                                </span>
                              ) : pickedByHost ? (
                                <span className="px-2 py-0.5 rounded bg-yellow-300 text-slate-950 text-xs font-black">
                                  ✓ {t('reveal.yourAnswer')}
                                </span>
                              ) : null}
                              {isFakeHint && (
                                <span className="px-1.5 py-0.5 rounded bg-lime-300 text-black text-xs font-black">
                                  💡 {t('effects.fakeHintTag')}
                                </span>
                              )}
                              {isSlowCharging && (
                                <span className="px-2 py-0.5 rounded bg-black/75 text-yellow-300 text-xs font-black tabular-nums">
                                  🐌 {qEffects.slowProgress}%
                                </span>
                              )}
                              {nerdPct !== null && (
                                <span className="px-2 py-0.5 rounded bg-black/65 text-cyan-200 text-xs font-black tabular-nums">
                                  {nerdPct}%
                                </span>
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Apagão dramático no estúdio durante QUESTION (para espectadores na TV) */}
                  {inQuestion && qEffects.studioBlackoutActive && !isHostPlaying && (
                    <StudioBlackoutOverlay remainingMs={qEffects.studioBlackoutRemainingMs} />
                  )}

                  {/* Efeitos pessoais se o Host-Jogador for sabotado */}
                  {inQuestion && isHostPlaying && qEffects.flashlightActive && (
                    <FlashlightOverlay pos={qEffects.flashlightPos} />
                  )}
                  {crackedActive && <CrackedScreenOverlay />}
                  {tvStaticActive && <TvStaticOverlay />}
                  {chaosSirenActive && <ChaosSirenOverlay />}

                  {/* Fila Determinística de Minigames Bloqueantes se Host-Jogador */}
                  {qEffects.showIce && (
                    <MinigameIce
                      serverHits={privateState?.effects?.iceHits || 0}
                      onHit={() => socket.emit('player:hitIce', { code, playerId: privateState.playerId })}
                    />
                  )}
                  {qEffects.showInk && (
                    <MinigameInk
                      onCleared={(done) => socket.timeout(2000).emit('player:clearInk', {}, (error, result) => {
                        done(!error && result?.ok);
                        if (result?.error) setPlayerActionMsg(`⚠️ ${formatServerError(result.error)}`);
                      })}
                    />
                  )}
                  {qEffects.showPigeon && (
                    <MinigamePigeon
                      hits={privateState?.pigeon?.hits || 0}
                      onShoo={(cb) => socket.emit('player:shooPigeon', {}, cb)}
                    />
                  )}
                  {qEffects.showPopups && (
                    <MinigamePopups
                      closed={privateState?.fakePopups?.closed || 0}
                      onClosePopup={(cb) => socket.emit('player:closePopup', {}, cb)}
                    />
                  )}
                </div>

                {playerActionMsg && inQuestion && (
                  <div className="px-3 py-1.5 rounded-xl bg-red-600/90 border border-yellow-300 text-xs font-black text-center">
                    {playerActionMsg}
                  </div>
                )}

                {publicState.phase === 'REVEAL' && publicState.lastReveal && revealStage !== 't0' && (
                  <div className="host-reveal-breakdown studio-panel border-2 border-yellow-400 rounded-2xl p-3.5 space-y-2.5">
                    <div className="host-reveal-players flex flex-wrap gap-2">
                      {publicState.lastReveal.breakdown.map((b) => {
                        const animatedDelta = Math.round((b.delta || 0) * odometerProgress);
                        const playerObj = publicState.players.find((p) => p.id === b.playerId) ?? b;
                        return (
                        <span
                          key={b.playerId}
                          className={`inline-flex items-center gap-2 px-3 py-1 rounded-xl text-xs font-black border ${
                            b.riggedSaved
                              ? 'bg-amber-600/85 border-yellow-300 text-white'
                              : b.delta > 0
                                ? 'bg-emerald-600/80 border-emerald-300'
                                : b.delta < 0
                                  ? 'bg-red-700/80 border-red-300'
                                  : 'bg-slate-800 border-white/20'
                          }`}
                        >
                          <AvatarArt character={playerObj} mood={playerObj.mood} size="sm" />
                          <span className="tabular-nums">
                            {b.name}: {animatedDelta >= 0 ? `+${animatedDelta}` : animatedDelta} {ptsAbbr} {b.notes.join(' ')}
                          </span>
                          {b.riggedSaved && (
                            <span className="px-2 py-0.5 rounded-full bg-yellow-300 text-black text-xs font-black">
                              ⚖️ {t('reveal.riggedJudgeTitle')}
                            </span>
                          )}
                        </span>
                        );
                      })}
                    </div>

                    {publicState.lastReveal.stolenEvents?.length > 0 && (
                      <div className="host-reveal-extra flex flex-wrap gap-1.5 pt-1 border-t border-white/15">
                        {publicState.lastReveal.stolenEvents.map((ev, i) => (
                          <span key={i} className="px-2.5 py-1 rounded-lg bg-fuchsia-950/90 border border-fuchsia-300 text-xs font-black text-amber-200">
                            {ev}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
              );
            })()}

            {/* SUBFASE: MINIGAMES DE APOSTA E DUELO */}
            {(publicState.phase === 'MINIGAME_BET' ||
              publicState.phase === 'MINIGAME_PLAY' ||
              publicState.phase === 'MINIGAME_REVEAL') && (
              <MiniGameArena
                socket={socket}
                publicState={publicState}
                privateState={isHostPlaying ? privateState : null}
                isHostScreen={true}
              />
            )}

            {/* SUBFASE: O MERCADOR MISTERIOSO (+ ABA TIGRINHO) */}
            {publicState.phase === 'MERCHANT' && (
              <div className="studio-panel-warm border-2 border-yellow-400/70 rounded-2xl p-3 md:p-4 flex flex-col gap-3 shadow-2xl">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {hostMerchantTab === 'cards' && <div className="flex items-center gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-2xl font-black text-yellow-300 telop-text">
                          {t('merchant.mysteriousTitle')}
                        </h2>
                        {publicState.merchantInflation === 2 && (
                          <span className="px-2.5 py-0.5 rounded-full bg-red-600 border border-white text-xs font-black">
                            📈 {t('merchant.inflationBanner')}
                          </span>
                        )}
                        {isHostPlaying && privateState?.merchantCouponActive && (
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500 text-black border border-white text-xs font-black">
                            🎟️ {t('merchant.couponBadge')}
                          </span>
                        )}
                        {isHostPlaying && (privateState?.midasFreeBuys || 0) > 0 && (
                          <span className="px-2.5 py-0.5 rounded-full bg-yellow-400 text-black border border-white text-xs font-black">
                            ✋ {t('effects.statusMidasFree', { count: privateState.midasFreeBuys })}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>}
                  <div className="order-first flex w-full gap-2">
                    <button
                      type="button"
                      onClick={() => { soundEngine.playClick(); setHostMerchantTab('cards'); }}
                      aria-pressed={hostMerchantTab === 'cards'}
                      className={`flex-1 min-h-11 px-3.5 py-2 rounded-xl text-sm font-black border cursor-pointer transition ${
                        hostMerchantTab === 'cards'
                          ? 'bg-yellow-400 text-black border-white shadow'
                          : 'bg-black/50 text-amber-200 border-amber-400/50 hover:bg-black/70'
                      }`}
                    >
                      🏪 {t('merchant.tabCardsShort')}
                    </button>
                    <button
                      type="button"
                      onClick={() => { soundEngine.playClick(); setHostMerchantTab('tigrinho'); }}
                      aria-pressed={hostMerchantTab === 'tigrinho'}
                      className={`flex-1 min-h-11 px-3.5 py-2 rounded-xl text-sm font-black border cursor-pointer transition ${
                        hostMerchantTab === 'tigrinho'
                          ? 'bg-gradient-to-r from-orange-500 to-yellow-400 text-black border-white shadow'
                          : 'bg-black/50 text-orange-200 border-orange-400/50 hover:bg-black/70'
                      }`}
                    >
                      🐯 {t('merchant.tabTigrinhoShort')}
                    </button>
                  </div>
                </div>

                {playerActionMsg && (
                  <div role="alert" className="px-3 py-1.5 rounded-xl bg-red-600/90 border border-yellow-300 text-xs font-black text-center">
                    {playerActionMsg}
                  </div>
                )}

                {hostMerchantTab === 'tigrinho' ? (
                  <TigrinhoPanel
                    socket={socket}
                    publicTigrinho={publicState.tigrinho}
                    requireQuizClose={['ladder', 'classic_18'].includes(publicState.settings?.deckMode)}
                    privateTigrinho={isHostPlaying ? privateState?.tigrinho : null}
                    playerScore={isHostPlaying ? privateState?.score || 0 : 0}
                    inDebt={isHostPlaying ? Boolean(privateState?.inDebt) : false}
                    canPlay={isHostPlaying}
                    paused={publicState.paused}
                    players={publicState.players}
                  />
                ) : (
                  <>
                    {isHostPlaying && ((hostCouponCard && !privateState?.merchantCouponActive) || hostMidasCard) && (
                      <div className="flex flex-wrap gap-2">
                        {hostCouponCard && !privateState?.merchantCouponActive && (
                          <button
                            type="button"
                            onClick={() => handleHostPlayCard(hostCouponCard)}
                            className="flex-1 py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs border-2 border-white cursor-pointer"
                          >
                            🎟️ {t('merchant.playCouponHere')}
                          </button>
                        )}
                        {hostMidasCard && (
                          <button
                            type="button"
                            onClick={() => handleHostPlayCard(hostMidasCard)}
                            className="flex-1 py-2 px-3 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-black text-xs border-2 border-white cursor-pointer"
                          >
                            ✋ {t('merchant.playMidasHere')}
                          </button>
                        )}
                      </div>
                    )}

                    <div className="relative flex flex-col gap-3">
                      {/* Vitrine 5:7 full-bleed com spot individual e carimbo VENDIDO! uniforme */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {publicState.merchantStock.map((item) => {
                          const card = tCard(item.card);
                          const effectiveCost = isHostPlaying
                            ? getEffectiveMerchantPrice(item, privateState)
                            : item.cost;
                          const needsCredit = isHostPlaying && effectiveCost > 0 && privateState.score < effectiveCost;
                          const blocked = isHostPlaying && needsCredit && privateState.inDebt;
                          const hasDiscount = isHostPlaying && effectiveCost < item.cost;
                          const hasInflation = publicState.merchantInflation === 2 && item.baseCost && item.cost > item.baseCost;
                          const isFocused = focusedMerchantOffer?.stockId === item.stockId;

                          return (
                            <button
                              key={item.stockId}
                              type="button"
                              aria-label={`${card.name} — ${effectiveCost} ${ptsAbbr}`}
                              aria-pressed={isFocused}
                              onClick={() => {
                                soundEngine.playMicroSfx('click');
                                setFocusedMerchantStockId(item.stockId);
                              }}
                              className={`relative flex w-full cursor-pointer flex-col items-center gap-2 rounded-2xl p-2.5 transition hover:scale-[1.03] ${isFocused ? 'bg-amber-400/12 ring-2 ring-yellow-300/70' : 'bg-black/25'}`}
                            >
                              <div className="relative w-28 md:w-32 mx-auto">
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
                                  <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center rounded-xl bg-black/55 p-2 text-center">
                                    <div className="stamp-anim px-3 py-1 bg-red-600 border-2 border-white text-white font-black text-sm tracking-widest shadow-2xl">
                                      {t('merchant.soldBadge')}
                                    </div>
                                    <div className="text-xs font-black text-yellow-300 mt-1">{t('merchant.secretBuyer')}</div>
                                  </div>
                                )}
                              </div>
                              <div className="flex flex-col items-center gap-0.5">
                                {!item.sold && (hasDiscount || hasInflation) && (
                                  <span className="text-xs font-black line-through bg-black/60 px-1.5 rounded tabular-nums text-white/75">
                                    {hasDiscount ? item.cost : item.baseCost} {ptsAbbr}
                                  </span>
                                )}
                                <span className="px-3 py-1 rounded-full bg-black/75 border border-yellow-400/50 text-yellow-300 text-xs font-black tabular-nums">
                                  {item.sold
                                    ? t('merchant.soldBadge')
                                    : needsCredit
                                      ? blocked
                                        ? `🚫 ${t('badges.inDebtShort')}`
                                        : `💳 ${t('merchant.creditWithCost', { cost: effectiveCost, fee: publicState.merchantCreditFee })}`
                                      : effectiveCost === 0
                                        ? `✋ ${t('merchant.freeBadge')}`
                                        : `${effectiveCost} ${ptsAbbr}`}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {/* Painel único de inspeção da oferta selecionada */}
                      {focusedMerchantOffer && (() => {
                        const focusedCard = tCard(focusedMerchantOffer.card);
                        const fCost = isHostPlaying
                          ? getEffectiveMerchantPrice(focusedMerchantOffer, privateState)
                          : focusedMerchantOffer.cost;
                        return (
                          <div className="studio-panel rounded-2xl border border-yellow-400/55 p-3.5 grid gap-3">
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm md:text-base font-black text-yellow-300">{focusedCard.name}</span>
                                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-black text-cyan-200">
                                  {getTargetSealIcon(focusedCard.targetType)} {focusedCard.attributeLabel}
                                </span>
                              </div>
                              <p className="text-xs md:text-sm font-bold text-white/90 leading-snug">
                                {focusedCard.description}
                              </p>
                            </div>
                            {isHostPlaying && (
                              <MerchantPurchase cost={fCost} score={privateState.score}
                                creditFee={publicState.merchantCreditFee} inDebt={privateState.inDebt}
                                sold={focusedMerchantOffer.sold} paused={publicState.paused}
                                onBuy={() => handleHostBuyCard(focusedMerchantOffer.stockId)} />
                            )}
                          </div>
                        );
                      })()}

                      {/* Modal de descarte do Host-Jogador se mão cheia (5/5 ou 6/5) */}
                      {pendingBuyStockId && isHostPlaying && (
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
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {normalHand.map((rawCard) => {
                              const c = tCard(rawCard);
                              const picked = selectedDiscardIds.includes(c.instanceId);
                              return (
                                <button
                                  key={c.instanceId}
                                  type="button"
                                  aria-pressed={neededMerchantDiscards > 1 ? picked : undefined}
                                  onClick={() => handleHostToggleDiscardPick(c.instanceId)}
                                  className={`p-2.5 rounded-xl bg-gradient-to-r ${c.color} border-2 flex items-center justify-between text-xs font-black cursor-pointer ${
                                    picked ? 'ring-4 ring-yellow-300 border-white' : ''
                                  }`}
                                >
                                  <span className="flex items-center gap-2 min-w-0">
                                    <CardArt card={c} interactiveTilt={false} className="w-8 shrink-0" />
                                    <span className="truncate">{c.name}</span>
                                  </span>
                                  <span className="bg-black/50 px-2 py-0.5 rounded text-xs">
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
                              onClick={() => handleHostBuyCard(pendingBuyStockId, selectedDiscardIds)}
                              className={`py-2 rounded-xl text-xs font-black border-2 ${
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
                    </div>
                  </>
                )}

                {isHostPlaying && (
                  <button
                    type="button"
                    disabled={hostReadySent || Boolean(publicState.paused)}
                    onClick={handleHostReady}
                    className={`w-full min-h-[56px] rounded-2xl font-black text-sm border-2 border-white shadow flex items-center justify-center gap-2 transition ${
                      hostReadySent
                        ? 'bg-emerald-700/80 text-emerald-100 cursor-default'
                        : 'bg-gradient-to-r from-emerald-500 to-green-600 hover:brightness-110 text-black cursor-pointer'
                    }`}
                  >
                    <Check className="w-5 h-5" aria-hidden="true" />
                    {hostReadySent
                      ? t(
                          'pace.waitingOthers',
                          { count: Math.max(0, (publicState.readyTotal || 0) - (publicState.readyCount || 0)) },
                          `Pronto! Aguardando ${Math.max(0, (publicState.readyTotal || 0) - (publicState.readyCount || 0))}...`
                        )
                      : t('pace.readyBtn', null, 'PRONTO ✓')}
                  </button>
                )}
              </div>
            )}
          </section>
        </main>
        </div>
      )}

      {/* ==================== FASE: PÓDIO DA VITÓRIA ==================== */}
      {publicState.phase === 'GAME_OVER' && (() => {
        const series = publicState.series;
        const seriesPlayersWithWins = series?.enabled
          ? publicState.players
              .map((p) => ({ player: p, wins: series.wins?.[p.id] || 0 }))
              .sort((a, b) => b.wins - a.wins)
          : [];
        const topCupLeader = seriesPlayersWithWins[0];
        const cupChampion = series?.champion
          ? publicState.players.find((p) => p.id === series.champion)
          : null;

        return (
        <main className="flex-1 flex flex-col items-center justify-center gap-5 text-center py-4">
          <section className="match-finale">
            <div className="match-finale__lights" aria-hidden="true" />
            <h1 className="match-finale__title">
              {t('gameOver.chaosChampionTitle', { name: publicState.winner?.name })}
            </h1>
            {showRematchActions && (
              <div className="pop-in flex flex-wrap items-center justify-center gap-3 pt-1">
                <button
                  ref={rematchBtnRef}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    socket.emit('host:rematch', { code }, (res) => {
                      if (res?.error) setStatusMsg(`⚠️ ${res.error}`);
                    });
                  }}
                  className="px-8 py-4 rounded-2xl gold-bevel text-red-800 font-black text-xl flex items-center gap-2 cursor-pointer hover:scale-105 transition shadow-2xl"
                >
                  <Play className="w-6 h-6 fill-current" aria-hidden="true" /> {t('gameOver.rematch', null, 'REVANCHE!')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    socket.emit('host:resetGame', { code });
                  }}
                  className="px-6 py-4 rounded-2xl bg-white/10 hover:bg-white/20 border-2 border-white/30 text-white font-black text-base flex items-center gap-2 cursor-pointer transition"
                >
                  <RotateCcw className="w-5 h-5" aria-hidden="true" /> {t('gameOver.backToLobby', null, 'Voltar ao Lobby')}
                </button>
              </div>
            )}
            <MatchRecap host room={publicState} playerId={hostPlayer?.id} />
            {publicState.winner?.team ? <div className="show-champions">
              {publicState.teams.map(team => <section key={team.id} data-team={team.id}>
                <strong>{team.id === publicState.winner.team ? '🏆 ' : ''}{team.id} · {team.score} {ptsAbbr}</strong>
                {team.members.map(id => {
                  const player = publicState.players.find(p => p.id === id);
                  return <div key={id}><AvatarArt character={player} size="sm" />{player?.name} · {player?.score}</div>;
                })}
              </section>)}
            </div> : <div className="match-finale__podium">
              {orderPodium(publicState.players).steps.map(({ player: p, rank, slot, enterDelayMs }) => {
                const cupWins = series?.enabled ? series.wins?.[p.id] || 0 : 0;
                const isWinner = p.id === publicState.winner?.id;

                return (
                  <div
                    key={p.id}
                    className="match-finale__step"
                    data-slot={slot}
                    data-winner={isWinner}
                    style={{ '--finale-delay': `${enterDelayMs}ms` }}
                  >
                    <div className="match-finale__portrait">
                      {isWinner && <Trophy className="match-finale__trophy" aria-hidden="true" />}
                      <AvatarArt character={p} mood={isWinner ? 'feliz' : p.mood} className="match-finale__avatar" />
                    </div>
                    <div className="match-finale__plinth">
                      <div className="match-finale__rank tabular-nums">{rank}º</div>
                      <div className="match-finale__name" dir="auto">{p.name}</div>
                      <div className="match-finale__score tabular-nums">{p.score} {ptsAbbr}</div>
                      {cupWins > 0 && (
                        <div className="mt-1 text-xs font-bold tabular-nums">
                          {t('cup.standLabel', { wins: cupWins }, `${cupWins}🏆`)}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>}
          </section>

          {newlyUnlockedPackages.length > 0 && (
            <div className="flex flex-wrap justify-center gap-2">
              {newlyUnlockedPackages.map((pkgId) => (
                <div
                  key={pkgId}
                  className="stamp-anim px-5 py-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 border-2 border-white text-black font-black text-sm shadow-xl"
                >
                  🔓 {t('packages.unlockedToast', { pkg: t(`packages.${pkgId}`, null, pkgId) }, `NOVO PACOTE DESBLOQUEADO: ${pkgId}!`)}
                </div>
              ))}
            </div>
          )}

          {series?.enabled && (
            <div className="w-full max-w-3xl rounded-2xl border-2 border-yellow-400 bg-black/55 px-5 py-3.5 space-y-2 shadow-xl">
              <div className="flex flex-wrap items-center justify-center gap-2 text-sm font-black text-yellow-300">
                <Trophy className="w-4 h-4" />
                <span>{t('cup.title', { bestOf: series.bestOf || 3 }, `Copa da Noite (Melhor de ${series.bestOf || 3})`)}</span>
                <span className="px-2.5 py-0.5 rounded-full bg-yellow-400/20 border border-yellow-300/60 text-xs text-yellow-200">
                  {topCupLeader && topCupLeader.wins > 0
                    ? t(
                        'cup.score',
                        {
                          match: series.matchIndex || 1,
                          bestOf: series.bestOf || 3,
                          leader: topCupLeader.player.name,
                          wins: topCupLeader.wins
                        },
                        `Partida ${series.matchIndex || 1}/${series.bestOf || 3} — ${topCupLeader.player.name} ${topCupLeader.wins} vitória(s)`
                      )
                    : t('cup.roundProgress', { match: series.matchIndex || 1, bestOf: series.bestOf || 3 }, `Partida ${series.matchIndex || 1}/${series.bestOf || 3}`)}
                </span>
              </div>

              {series.finished && (
                <div className="space-y-1">
                  <div className="stamp-anim inline-block px-4 py-1 rounded-xl bg-gradient-to-r from-yellow-400 to-amber-500 border-2 border-white text-black font-black text-base shadow-lg">
                    🏆 {t('cup.championStamp', null, 'CAMPEÃO DA NOITE!')} {cupChampion ? `· ${cupChampion.name}` : ''}
                  </div>
                  <p className="text-xs font-bold text-amber-200">
                    {t('cup.seriesFinished', null, 'Copa encerrada! Próxima revanche inicia uma nova série.')}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap justify-center gap-2">
                {seriesPlayersWithWins.map(({ player, wins }) => (
                  <span
                    key={player.id}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border text-xs font-black ${
                      series.champion === player.id
                        ? 'bg-yellow-400 text-black border-white'
                        : 'bg-white/10 border-white/20 text-white'
                    }`}
                  >
                    <AvatarArt character={player} className="size-6 text-sm" />
                    <span>{player.name}</span>
                    <span className="text-yellow-300">{t('cup.standLabel', { wins }, `${wins}🏆`)}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {Array.isArray(publicState.nightAwards) && publicState.nightAwards.length > 0 && (
            <section className="w-full max-w-4xl space-y-2.5" aria-label={t('awards.sectionTitle', null, 'Prêmios da Noite')}>
              <div className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-yellow-300">
                <Award className="w-4 h-4" aria-hidden="true" />
                {t('awards.sectionTitle', null, 'Prêmios da Noite')}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {publicState.nightAwards.map((award) => {
                  const winner = publicState.players.find((p) => p.id === award.playerId);
                  const awardTitle = t(`awards.${award.awardId}.title`, null, award.awardId);
                  const awardDesc = formatAwardDesc(t, award);
                  return (
                    <div
                      key={`${award.awardId}-${award.playerId}`}
                      className="studio-panel rounded-2xl border-2 border-fuchsia-400/70 p-3 flex flex-col items-center gap-1.5 shadow-lg"
                    >
                      <div className="text-2xl" aria-hidden="true">{AWARD_ICONS[award.awardId] || '🏅'}</div>
                      <div className="text-xs font-black text-yellow-300">{awardTitle}</div>
                      {awardDesc && <div className="text-xs text-white/80 leading-snug">{awardDesc}</div>}
                      {winner && (
                        <div className="mt-1 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/10 text-xs font-black">
                          <AvatarArt character={winner} mood="feliz" size="sm" />
                          <span>{winner.name}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {sortedPlayers.some((p) => p.inDebt) && (
            <div className="px-5 py-3 rounded-2xl bg-red-950/90 border-2 border-red-500 text-sm font-black flex flex-wrap items-center justify-center gap-2">
              <span>🌧️ {t('gameOver.shameCorner')}</span>
              {sortedPlayers
                .filter((p) => p.inDebt)
                .map((p) => (
                  <span
                    key={p.id}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-black/45 px-2.5 py-1 text-xs font-black tabular-nums"
                  >
                    <AvatarArt character={p} mood="triste" size="xs" />
                    <span>{p.name} ({p.score} {ptsAbbr})</span>
                  </span>
                ))}
            </div>
          )}

        </main>
        );
      })()}

      {publicState.paused && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('pace.pausedOverlay', null, 'PARTIDA PAUSADA')}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center gap-4 text-center p-6"
        >
          <div className="px-4 py-1 rounded-full bg-amber-400 text-black text-xs font-black uppercase tabular-nums">
            ⏸ {Math.max(0, Math.ceil((publicState.pausedRemainingMs || 0) / 1000))}s
          </div>
          <h2 className="text-4xl md:text-6xl font-black text-yellow-300 telop-text">
            {t('pace.pausedOverlay', null, 'PARTIDA PAUSADA')}
          </h2>
          <p className="text-sm md:text-base font-bold text-white/80 max-w-md">
            {t('pace.pausedSubtitle', null, 'O anfitrião pausou o cronômetro. Aguarde para continuar!')}
          </p>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              socket.emit('host:resume', { code });
            }}
            className="px-8 py-4 rounded-2xl bg-gradient-to-r from-emerald-400 to-green-600 border-2 border-white text-black font-black text-xl flex items-center gap-2 cursor-pointer hover:scale-105 transition shadow-2xl"
          >
            <Play className="w-6 h-6 fill-current" aria-hidden="true" /> {t('pace.resumeBtn', null, 'Retomar')}
          </button>
        </div>
      )}
      {import.meta.env.DEV && DevDebugDrawer && (
        <Suspense fallback={null}>
          <DevDebugDrawer socket={socket} publicState={publicState} />
        </Suspense>
      )}
      </div>
    </StudioStage>
  );
}
