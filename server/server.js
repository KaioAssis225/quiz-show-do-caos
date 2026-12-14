import { handleSocial } from './game/Show.js';
import express from 'express';
import http from 'http';
import os from 'os';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import { Server } from 'socket.io';
import QRCode from 'qrcode';
import { RoomManager } from './game/RoomManager.js';
import { BOSS_MONSTERS, CARD_TIERS } from './game/GameRoom.js';
import { getI18nBundle, getLanguagesList } from './game/QuestionBank.js';
import { getLeagueStorage, normalizeHostHash } from './storage.js';
import { hashDeviceId, track } from './telemetry.js';
import { isRoomCode, normalizeRoomCode } from '../shared/roomCode.mjs';
import { getOrCreateRobozaoAudio, sanitizeTtsText } from './game/RobozaoTts.js';
import {
  getAccountService,
  signSessionToken,
  verifyGoogleIdToken,
  verifySessionToken
} from './game/AccountService.js';

let APP_VERSION = '1.0.0';
try {
  const pkg = JSON.parse(
    fs.readFileSync(fileURLToPath(new URL('../package.json', import.meta.url)), 'utf-8')
  );
  if (pkg?.version) APP_VERSION = String(pkg.version);
} catch {
  // fallback
}

function getLocalLanIp() {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return 'localhost';
}

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const roomManager = new RoomManager(io);
const PORT = process.env.PORT || 3001;
const publicOrigin = process.env.PUBLIC_ORIGIN ? new URL(process.env.PUBLIC_ORIGIN) : null;
if (publicOrigin && !['https:', 'http:'].includes(publicOrigin.protocol)) {
  throw new Error('PUBLIC_ORIGIN deve usar http:// ou https://.');
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, rooms: roomManager.rooms.size, lanIp: getLocalLanIp() });
});

app.get('/api/network', (_req, res) => {
  res.json({ lanIp: getLocalLanIp() });
});

let cachedCatalog = null;
app.get('/api/catalog', (_req, res) => {
  if (!cachedCatalog) {
    const cardsPath = fileURLToPath(new URL('./data/cards.json', import.meta.url));
    const legendaryPath = fileURLToPath(new URL('./data/legendaryCards.json', import.meta.url));
    cachedCatalog = {
      ok: true,
      cards: JSON.parse(fs.readFileSync(cardsPath, 'utf-8')),
      legendaryCards: JSON.parse(fs.readFileSync(legendaryPath, 'utf-8')),
      bosses: BOSS_MONSTERS
    };
  }
  res.json(cachedCatalog);
});

app.get('/api/tts/question', async (req, res) => {
  const text = sanitizeTtsText(req.query.text);
  const lang = typeof req.query.lang === 'string' ? req.query.lang : 'pt';
  if (!text) {
    return res.status(400).json({ ok: false, error: 'EMPTY_TEXT' });
  }
  try {
    const { filePath, voice, cacheHit } = await getOrCreateRobozaoAudio({ text, lang });
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('X-Robozao-Voice', voice);
    res.setHeader('X-Robozao-Cache', cacheHit ? 'HIT' : 'MISS');
    fs.createReadStream(filePath).pipe(res);
  } catch {
    res.status(503).json({ ok: false, error: 'TTS_UNAVAILABLE' });
  }
});

app.get('/api/season', (req, res) => {
  const rawDeviceId = typeof req.query.hostDeviceId === 'string' ? req.query.hostDeviceId : '';
  const rawHash = typeof req.query.hostDeviceHash === 'string' ? req.query.hostDeviceHash : '';
  const hash = normalizeHostHash(rawHash) || hashDeviceId(rawDeviceId);
  if (!hash) {
    return res.json({ ok: true, season: null });
  }
  const season = getLeagueStorage().getHostSeason(hash);
  res.json({ ok: true, season });
});

function extractBearerToken(req) {
  const header = String(req.headers.authorization || '').trim();
  if (!header.toLowerCase().startsWith('bearer ')) return null;
  return header.slice(7).trim() || null;
}

app.get('/api/auth/config', (_req, res) => {
  const googleClientId = String(process.env.GOOGLE_CLIENT_ID || '').trim() || null;
  res.json({ ok: true, googleClientId });
});

app.get('/api/auth/me', (req, res) => {
  const token = extractBearerToken(req);
  const accountId = verifySessionToken(token);
  if (!accountId) {
    return res.json({ ok: true, account: null });
  }
  const account = getAccountService().getAccount(accountId);
  res.json({ ok: true, account });
});

app.post('/api/auth/google', async (req, res) => {
  const credential = typeof req.body?.credential === 'string' ? req.body.credential : '';
  try {
    const profile = await verifyGoogleIdToken(credential);
    const account = getAccountService().upsertGoogleAccount(profile);
    const token = signSessionToken(account.id);
    res.json({ ok: true, token, account });
  } catch (err) {
    const code = err?.message || 'GOOGLE_AUTH_FAILED';
    const status = code === 'GOOGLE_NOT_CONFIGURED' ? 503 : 401;
    res.status(status).json({ ok: false, error: code });
  }
});

app.patch('/api/auth/profile', (req, res) => {
  const token = extractBearerToken(req);
  const accountId = verifySessionToken(token);
  if (!accountId) {
    return res.status(401).json({ ok: false, error: 'UNAUTHORIZED' });
  }
  const displayName = typeof req.body?.displayName === 'string' ? req.body.displayName : '';
  const updated = getAccountService().updateDisplayName(accountId, displayName);
  if (!updated) {
    return res.status(404).json({ ok: false, error: 'ACCOUNT_NOT_FOUND' });
  }
  res.json({ ok: true, account: updated });
});

app.get('/api/leaderboard', (req, res) => {
  const sort = typeof req.query.sort === 'string' ? req.query.sort : 'wins';
  const limit = Number(req.query.limit) || 50;
  const entries = getAccountService().getLeaderboard({ sort, limit });
  res.json({ ok: true, sort, entries });
});

// Restrito apenas a salas válidas existentes (impede uso como gerador aberto de QR externo)
app.get('/api/qr', async (req, res) => {
  const code = String(req.query.code || '').trim().toUpperCase();
  const room = roomManager.getRoom(code);
  if (!room) return res.status(404).json({ error: 'Sala não encontrada' });

  const requestedPort = Number(req.query.port);
  const port = Number.isInteger(requestedPort) && requestedPort > 0 && requestedPort <= 65535
    ? requestedPort
    : req.socket.localPort || PORT;
  const joinUrl = new URL('/', publicOrigin?.origin ?? `http://${getLocalLanIp()}:${port}`);
  joinUrl.searchParams.set('code', room.code);

  try {
    const dataUrl = await QRCode.toDataURL(joinUrl.href, { width: 240, margin: 1 });
    res.json({ dataUrl, joinUrl: joinUrl.href });
  } catch {
    res.status(500).json({ error: 'Falha ao gerar QR Code' });
  }
});

export function registerI18nRoutes(targetApp) {
  targetApp.get('/api/i18n/languages', (_req, res) => {
    res.json(getLanguagesList());
  });

  targetApp.get('/api/i18n/:lang', (req, res) => {
    res.json(getI18nBundle(req.params.lang));
  });
}

registerI18nRoutes(app);

const dist = fileURLToPath(new URL('../client/dist/', import.meta.url));
// Vite fingerprints these bundles. Keep the original for clients without compression.
app.get(/^\/assets\/[\w.-]+-[\w-]{8}\.(?:js|css)$/, (req, res, next) => {
  res.vary('Accept-Encoding');
  const encoding = req.acceptsEncodings('br', 'gzip', 'identity');
  if (encoding !== 'br' && encoding !== 'gzip') return next();
  const file = req.path.slice(1) + (encoding === 'br' ? '.br' : '.gz');
  if (!fs.existsSync(path.join(dist, file))) return next();
  res.type(path.extname(req.path));
  res.set('Content-Encoding', encoding);
  res.sendFile(file, { root: dist, immutable: true, maxAge: '1y' });
});
app.use(express.static(dist));

export function attachSocketHandlers(socket) {
  // Helper seguro para ações de Host
  const getHostRoom = () => {
    const code = socket.data.hostRoomCode;
    const room = roomManager.getRoom(code);
    if (!room || room.hostSocketId !== socket.id) return null;
    room.touch();
    return room;
  };

  // Helper seguro para ações de Jogador (P0: SEMPRE deriva playerId e roomCode do socket, NUNCA do payload!)
  const getPlayerContext = () => {
    const { roomCode, playerId } = socket.data;
    const room = roomManager.getRoom(roomCode);
    if (!room || !playerId) return null;
    const player = room.players.get(playerId);
    if (!player?.connected || player.socketId !== socket.id) return null;
    room.touch();
    return { room, playerId };
  };

  // HOST: Criar nova sala
  socket.on('host:createRoom', (payloadOrCb, maybeCb) => {
    const payload = typeof payloadOrCb === 'function' ? {} : (payloadOrCb || {});
    const cb = typeof payloadOrCb === 'function' ? payloadOrCb : maybeCb;
    const room = roomManager.createRoom(socket.id);
    const hostDeviceHash = hashDeviceId(payload?.hostDeviceId);
    room.hostDeviceHash = hostDeviceHash;
    if (payload?.settings || payload?.unlockedPackages) {
      room.updateSettings({
        ...(payload.settings || {}),
        ...(payload.unlockedPackages ? { unlockedPackages: payload.unlockedPackages } : {})
      });
    }
    socket.data.hostRoomCode = room.code;
    socket.join(room.code);

    const source = ['menu', 'guest_cta', 'rematch_new_room'].includes(payload?.source)
      ? payload.source
      : 'menu';
    const uiLang = room.questionBank.normalizeLanguage(
      payload?.uiLang || payload?.ui_lang || room.settings.language
    );
    track('room_created', {
      room_id: room.roomId,
      host_device_hash: hostDeviceHash,
      source,
      ui_lang: uiLang,
      app_version: APP_VERSION
    });

    if (cb) {
      cb({
        ok: true,
        code: room.code,
        hostToken: room.hostToken,
        publicState: room.getPublicState()
      });
    }
  });

  // HOST: Reconectar na mesma sala após F5 (evita sala órfã!)
  socket.on('host:rejoin', ({ code, hostToken }, cb) => {
    const res = roomManager.rejoinHost(code, hostToken, socket.id);
    if (res.error) {
      if (cb) cb(res);
      return;
    }
    socket.data.hostRoomCode = res.room.code;
    if (res.hostPlayer) {
      socket.data.roomCode = res.room.code;
      socket.data.playerId = res.hostPlayer.id;
    }
    socket.join(res.room.code);
    if (cb) {
      cb({
        ok: true,
        code: res.room.code,
        hostToken: res.room.hostToken,
        publicState: res.room.getPublicState(),
        privateState: res.hostPlayer ? res.room.getPrivateState(res.hostPlayer.id) : null
      });
    }
  });

  // HOST: Atualizar configurações / presets / chave Gemini
  socket.on('host:updateSettings', (payload = {}) => {
    const room = getHostRoom();
    if (!room) return;
    room.updateSettings(payload?.settings ?? payload);
  });

  // HOST: Importar perguntas personalizadas via JSON
  socket.on('host:importQuestions', ({ questions }, cb) => {
    const room = getHostRoom();
    if (!room) return;
    const added = room.questionBank.addCustomQuestions(questions);
    room.broadcastState();
    if (cb) cb({ ok: true, added });
  });

  // HOST: Adicionar Bot de Meme Brasileiro
  socket.on('host:addBot', () => {
    const room = getHostRoom();
    if (!room) return;
    room.addBot();
  });

  // HOST: Remover jogador/bot
  socket.on('host:removePlayer', ({ playerId, onlyIfDisconnected = false }) => {
    const room = getHostRoom();
    if (!room || (onlyIfDisconnected && room.players.get(playerId)?.connected)) return;
    room.removePlayer(playerId);
  });

  // HOST: Iniciar partida (vai para Veto)
  socket.on('host:startGame', (_payload, cb) => {
    const room = getHostRoom();
    if (!room) return;
    const res = room.startVetoPhase();
    if (cb) cb(res);
  });

  // HOST: Avançar fase manualmente
  socket.on('host:skipPhase', () => {
    const room = getHostRoom();
    if (!room) return;
    room.paused = false;
    room.pausedRemainingMs = 0;
    room.pausedAt = null;
    if (room.phase === 'VETO') room.finishVetoPhase();
    else if (room.phase === 'PREPARATION') room.finishPreparationPhase();
    else if (room.phase === 'MINIGAME_BET') room.miniGame.startPlaySubphase();
    else if (room.phase === 'MINIGAME_PLAY') {
      const t = room.miniGame.active?.type;
      if (t === 'two_or_one') room.miniGame.resolveTwoOrOneAttempt();
      else if (t === 'odd_or_even') room.miniGame.resolveOddOrEven();
      else if (t === 'tic_tac_toe') room.miniGame.resolveTicTacToeTimeout();
      else if (t === 'range_ball') room.miniGame.resolveRangeBall();
      else if (t === 'rps_md3') room.miniGame.resolveRpsRound();
      else if (t === 'blind_clock') room.miniGame.resolveBlindClock();
      else if (t === 'lowest_unique') room.miniGame.resolveLowestUnique();
      else if (t === 'bomb_vaults') room.miniGame.resolveBombVaults();
    } else if (room.phase === 'MINIGAME_REVEAL') {
      room.miniGame.finishToNextPhase(room.miniGame.active?.nextPhase || 'QUESTION_READING');
    } else if (room.phase === 'QUESTION_READING') room.startQuestionPhase();
    else if (room.phase === 'QUESTION') room.finishQuestionPhase();
    else if (room.phase === 'REVEAL' && typeof room.revealContinuation === 'function') {
      room.revealContinuation();
    } else if (room.phase === 'MERCHANT') room.startPreparationPhase();
  });

  // HOST: Pausar / Retomar partida
  socket.on('host:pause', (payloadOrCb, maybeCb) => {
    const cb = typeof payloadOrCb === 'function' ? payloadOrCb : maybeCb;
    const room = getHostRoom();
    if (!room) {
      if (cb) cb({ error: 'Sala não encontrada.' });
      return;
    }
    const res = room.pause();
    if (cb) cb(res);
  });

  socket.on('host:resume', (payloadOrCb, maybeCb) => {
    const cb = typeof payloadOrCb === 'function' ? payloadOrCb : maybeCb;
    const room = getHostRoom();
    if (!room) {
      if (cb) cb({ error: 'Sala não encontrada.' });
      return;
    }
    const res = room.resume();
    if (cb) cb(res);
  });

  // HOST: Revanche Expressa (GAME_OVER -> nova partida mantendo sala/série)
  socket.on('host:rematch', (payloadOrCb, maybeCb) => {
    const cb = typeof payloadOrCb === 'function' ? payloadOrCb : maybeCb;
    const room = getHostRoom();
    if (!room) {
      if (cb) cb({ error: 'Sala não encontrada.' });
      return;
    }
    const res = room.startRematch();
    if (cb) cb(res);
  });

  // HOST: Reiniciar partida
  socket.on('host:resetGame', () => {
    const room = getHostRoom();
    if (!room) return;
    room.resetToLobby();
  });

  // HOST: Obter temporada/liga semanal da Mesa
  socket.on('host:getSeason', (payloadOrCb, maybeCb) => {
    const payload = typeof payloadOrCb === 'function' ? {} : (payloadOrCb || {});
    const cb = typeof payloadOrCb === 'function' ? payloadOrCb : maybeCb;
    const room = getHostRoom();
    const hash =
      room?.hostDeviceHash ||
      normalizeHostHash(payload?.hostDeviceHash) ||
      hashDeviceId(payload?.hostDeviceId);
    const season = hash ? getLeagueStorage().getHostSeason(hash) : null;
    if (cb) cb({ ok: true, season });
  });

  // DEV DEBUG DRAWER: handlers debug:* registrados SOMENTE se process.env.DEBUG === '1'
  if (process.env.DEBUG === '1') {
    socket.on('debug:forcePhase', ({ phase } = {}, cb) => {
      const room = getHostRoom();
      if (!room) return cb?.({ error: 'Sala não encontrada.' });
      room.clearPhaseTimer?.();
      room.botManager.clearTimers();
      if (phase === 'VETO') {
        room.phase = 'LOBBY';
        const res = room.startVetoPhase();
        return cb?.(res);
      }
      if (phase === 'PREPARATION') {
        room.startPreparationPhase();
        return cb?.({ ok: true, phase: room.phase });
      }
      if (phase === 'QUESTION_READING') {
        if (!room.currentTheme) room.currentTheme = room.questionBank.pickNextTheme();
        room.startQuestionReadingPhase();
        return cb?.({ ok: true, phase: room.phase });
      }
      if (phase === 'QUESTION') {
        if (!room.currentTheme) room.currentTheme = room.questionBank.pickNextTheme();
        if (!room.currentQuestion) room.currentQuestion = room.questionBank.drawQuestion(room.currentTheme);
        room.startQuestionPhase();
        return cb?.({ ok: true, phase: room.phase });
      }
      if (phase === 'REVEAL') {
        if (!room.currentQuestion) room.currentQuestion = room.questionBank.drawQuestion(room.currentTheme);
        room.finishQuestionPhase();
        return cb?.({ ok: true, phase: room.phase });
      }
      if (phase === 'MERCHANT') {
        room.startMerchantPhase();
        return cb?.({ ok: true, phase: room.phase });
      }
      if (phase === 'GAME_OVER') {
        const sorted = Array.from(room.players.values()).sort((a, b) => b.score - a.score);
        if (sorted[0]) room.finishGame(sorted[0]);
        return cb?.({ ok: Boolean(sorted[0]), phase: room.phase });
      }
      return cb?.({ error: `Fase desconhecida: ${phase}` });
    });

    socket.on('debug:summonBoss', ({ bossId } = {}, cb) => {
      const room = getHostRoom();
      if (!room) return cb?.({ error: 'Sala não encontrada.' });
      const boss =
        BOSS_MONSTERS.find(b => b.id === bossId) ||
        BOSS_MONSTERS[Math.floor(room.rng() * BOSS_MONSTERS.length)];
      room.isBossRound = true;
      room.currentBoss = boss;
      if (!room.usedBossIds.includes(boss.id)) room.usedBossIds.push(boss.id);
      room.pushFeed(`👹 [DEV] Chefão invocado: ${boss.emoji} ${boss.name}!`, 'boss');
      room.broadcastState();
      return cb?.({ ok: true, boss });
    });

    socket.on('debug:triggerEvent', ({ type } = {}, cb) => {
      const room = getHostRoom();
      if (!room) return cb?.({ error: 'Sala não encontrada.' });
      const allowedEvents = ['range_ball', 'rps_md3', 'blind_clock', 'lowest_unique', 'bomb_vaults'];
      const chosen = allowedEvents.includes(type) ? type : allowedEvents[0];
      room.lastLegendaryEvent = chosen;
      room.miniGame.startMiniGame({
        type: chosen,
        nextPhase: 'PREPARATION',
        triggeredBy: 'LEGENDARY_EVENT'
      });
      return cb?.({ ok: true, type: chosen });
    });

    socket.on('debug:giveCard', ({ playerId, cardId } = {}, cb) => {
      const room = getHostRoom();
      if (!room) return cb?.({ error: 'Sala não encontrada.' });
      const target =
        (playerId && room.players.get(playerId)) || Array.from(room.players.values())[0];
      if (!target) return cb?.({ error: 'Jogador não encontrado.' });
      const def = room.deck.getCardDef(cardId);
      if (!def) return cb?.({ error: `Carta desconhecida: ${cardId}` });
      const inst = room.deck.createInstance(def);
      target.hand.push(inst);
      room.broadcastState();
      return cb?.({ ok: true, playerId: target.id, cardId: def.id, instanceId: inst.instanceId });
    });

    socket.on('debug:setScore', ({ playerId, score } = {}, cb) => {
      const room = getHostRoom();
      if (!room) return cb?.({ error: 'Sala não encontrada.' });
      const target =
        (playerId && room.players.get(playerId)) || Array.from(room.players.values())[0];
      const numeric = Number(score);
      if (!target || !Number.isFinite(numeric)) {
        return cb?.({ error: 'Parâmetros inválidos.' });
      }
      target.score = Math.round(numeric);
      target.inDebt = target.score < 0;
      room.broadcastState();
      return cb?.({ ok: true, playerId: target.id, score: target.score });
    });

    socket.on('debug:freezeTimer', ({ freeze } = {}, cb) => {
      const room = getHostRoom();
      if (!room) return cb?.({ error: 'Sala não encontrada.' });
      const shouldFreeze = freeze !== undefined ? Boolean(freeze) : !room.paused;
      const res = shouldFreeze ? room.pause() : room.resume();
      return cb?.({ ok: true, paused: room.paused, res });
    });

    socket.on('debug:setAct', ({ act } = {}, cb) => {
      const room = getHostRoom();
      if (!room) return cb?.({ error: 'Sala não encontrada.' });
      const targetAct = Math.min(3, Math.max(1, Number(act) || 1));
      const allByTier = (tier) => CARD_TIERS.filter(c => c.tier === tier).map(c => c.id);
      if (targetAct >= 2) {
        room.deck.expandPool(
          allByTier('tier_2_tactical'),
          CARD_TIERS.filter(c => c.unlock_package === 'legendary_core').map(c => c.id)
        );
      }
      if (targetAct >= 3) {
        room.deck.expandPool(
          allByTier('tier_3_chaos_master'),
          CARD_TIERS.filter(c => c.unlock_package === 'legendary_chaos').map(c => c.id)
        );
      }
      room.currentAct = targetAct;
      room.maxActReached = Math.max(room.maxActReached || 1, targetAct);
      room.actUnlocked = { act: targetAct, newCardIds: [] };
      room.broadcastState();
      return cb?.({ ok: true, currentAct: room.currentAct });
    });
  }

  socket.on('player:demo', ({ language } = {}, cb) => {
    if (socket.data.hostRoomCode || socket.data.roomCode) return cb?.({ error: 'busy' });
    const room = roomManager.createRoom(null);
    const player = room.startDemo(socket.id, language);
    socket.data.demoCode = room.code;
    socket.data.roomCode = room.code;
    socket.data.playerId = player.id;
    cb?.({ ok: true, publicState: room.getPublicState(), privateState: room.getPrivateState(player.id) });
  });

  socket.on('party:action', (payload, cb) => {
    const ctx = getPlayerContext();
    const ok = Boolean(ctx && handleSocial(ctx.room, ctx.playerId, payload?.action, payload?.value));
    if (typeof cb === 'function') cb({ ok });
  });
  socket.on('party:ping', cb => { if (typeof cb === 'function') cb(); });

  socket.on('player:challenge', ({ targetId } = {}, cb) => {
    const ctx = getPlayerContext();
    cb?.(ctx ? ctx.room.challenge(ctx.playerId, targetId) : { error: 'unavailable' });
  });

  // PLAYER: Entrar ou reconectar na sala
  socket.on('player:join', ({ code, name, avatar, emoji, color, token, authToken }, cb) => {
    const normalizedCode = normalizeRoomCode(code);
    if (!isRoomCode(normalizedCode)) {
      cb?.({ error: 'Use um código com 4 letras ou números.', errorKey: 'menu.playerEntry.codeFormat' });
      return;
    }
    const room = roomManager.getRoom(normalizedCode);
    if (!room || room.demo || socket.data.demoCode) {
      cb?.({ error: 'Sala não encontrada.', errorKey: 'lobby.roomNotFound' });
      return;
    }
    const accountId = verifySessionToken(authToken);
    const result = room.addPlayer({ socketId: socket.id, name, avatar, emoji, color, token, accountId });
    if (result.error) {
      cb?.(result);
      return;
    }

    // Vincula identidade do jogador ao socket (anti-spoofing P0!)
    socket.data.roomCode = room.code;
    socket.data.playerId = result.player.id;
    socket.join(room.code);
    room.touch();

    if (cb) {
      cb({
        ok: true,
        code: room.code,
        playerId: result.player.id,
        token: result.player.token,
        reconnected: result.reconnected,
        publicState: room.getPublicState(),
        privateState: room.getPrivateState(result.player.id)
      });
    }
  });

  // HOST: Leitura da pergunta concluída no telão (avança imediatamente para QUESTION sem cortar fala)
  socket.on('host:readingComplete', ({ round } = {}) => {
    const room = getHostRoom();
    if (!room || room.paused || room.phase !== 'QUESTION_READING') return;
    if (round != null && room.round !== round) return;
    room.startQuestionPhase();
  });

  // PLAYER: Rascunho de veto (garante que temas marcados contem se o tempo acabar antes de clicar Confirmar)
  socket.on('player:vetoDraft', ({ themes } = {}) => {
    const ctx = getPlayerContext();
    if (!ctx) return;
    ctx.room.setVetoDraft(ctx.playerId, themes);
  });

  // PLAYER: Votar nos temas para vetar
  socket.on('player:veto', ({ themes }) => {
    const ctx = getPlayerContext();
    if (!ctx) return;
    ctx.room.submitVetoVote(ctx.playerId, themes);
  });

  // PLAYER: Botão Pronto (PREPARATION e MERCHANT)
  socket.on('player:ready', (payloadOrCb, maybeCb) => {
    const cb = typeof payloadOrCb === 'function' ? payloadOrCb : maybeCb;
    const ctx = getPlayerContext();
    if (!ctx) return;
    const res = ctx.room.markReady(ctx.playerId);
    if (cb) cb(res);
  });

  // PLAYER: Jogar carta (PREPARATION + exceções de QUESTION e MERCHANT)
  socket.on('player:playCard', ({ instanceId, targetId, meta } = {}, cb) => {
    const ctx = getPlayerContext();
    if (!ctx) return;
    const res = ctx.room.playCard(ctx.playerId, instanceId, targetId, meta);
    if (cb) cb(res);
  });

  // PLAYER: Minigame Gelo (validação server-side com rate-limit)
  socket.on('player:hitIce', (_payload, cb) => {
    const ctx = getPlayerContext();
    if (!ctx) return;
    const res = ctx.room.hitIce(ctx.playerId);
    if (cb) cb(res);
  });

  // PLAYER: Minigame Tinta (validação server-side)
  socket.on('player:clearInk', (_payload, cb) => {
    const ctx = getPlayerContext();
    if (!ctx) return cb?.({ error: 'Jogador indisponível.' });
    const res = ctx.room.clearInk(ctx.playerId);
    if (cb) cb(res);
  });

  // PLAYER: Minigame Pombo (3 tapinhas com rate-limit >= 110ms)
  socket.on('player:shooPigeon', (payload, cb) => {
    const callback = typeof payload === 'function' ? payload : cb;
    const ctx = getPlayerContext();
    if (!ctx) return;
    const res = ctx.room.shooPigeon(ctx.playerId);
    if (callback) callback(res);
  });

  // PLAYER: Minigame Pop-up de Vírus (3 fechamentos com rate-limit >= 110ms)
  socket.on('player:closePopup', (payload, cb) => {
    const callback = typeof payload === 'function' ? payload : cb;
    const ctx = getPlayerContext();
    if (!ctx) return;
    const res = ctx.room.closePopup(ctx.playerId);
    if (callback) callback(res);
  });

  // PLAYER: Câmera Lenta (inicia carregamento >= 1400ms no servidor para a alternativa)
  socket.on('player:startSlowCharge', ({ optionIndex } = {}, cb) => {
    const ctx = getPlayerContext();
    if (!ctx) return;
    const res = ctx.room.startSlowCharge(ctx.playerId, optionIndex);
    if (cb) cb(res);
  });

  // PLAYER: Responder pergunta
  socket.on('player:answer', ({ optionIndex } = {}, cb) => {
    const ctx = getPlayerContext();
    if (!ctx) return;
    const res = ctx.room.submitAnswer(ctx.playerId, optionIndex);
    if (cb) cb(res || { ok: true });
  });

  // PLAYER: Comprar carta no Mercador
  socket.on('player:buyCard', ({ stockId, discardInstanceId, discardInstanceIds } = {}, cb) => {
    const ctx = getPlayerContext();
    if (!ctx) return;
    const res = ctx.room.buyMerchantCard(
      ctx.playerId,
      stockId,
      discardInstanceIds ?? discardInstanceId
    );
    if (cb) cb(res);
  });

  // PLAYER: Girar a roleta do Tigrinho no Mercador
  socket.on('player:spinTigrinho', ({ tierIndex, betAmount }, cb) => {
    const ctx = getPlayerContext();
    if (!ctx) return;
    const res = ctx.room.spinTigrinho(ctx.playerId, tierIndex, betAmount);
    if (cb) cb(res);
  });

  // PLAYER: Apostar em Minigame (2 ou 1, Duelo ou Arquibancada)
  socket.on('player:miniGameBet', (payload, cb) => {
    const ctx = getPlayerContext();
    if (!ctx) return;
    const res = ctx.room.placeMiniGameBet(ctx.playerId, payload);
    if (cb) cb(res);
  });

  // PLAYER: Escolher 1 ou 2 no Dois ou Um
  socket.on('player:miniGameTwoOrOne', ({ value }, cb) => {
    const ctx = getPlayerContext();
    if (!ctx) return;
    const res = ctx.room.submitTwoOrOne(ctx.playerId, value);
    if (cb) cb(res);
  });

  // PLAYER: Jogar no Ímpar ou Par
  socket.on('player:miniGameOddEven', ({ number, parity }, cb) => {
    const ctx = getPlayerContext();
    if (!ctx) return;
    const res = ctx.room.submitOddOrEven(ctx.playerId, { number, parity });
    if (cb) cb(res);
  });

  // PLAYER: Jogar no Jogo da Velha Relâmpago
  socket.on('player:miniGameTtt', ({ cellIndex }, cb) => {
    const ctx = getPlayerContext();
    if (!ctx) return;
    const res = ctx.room.submitTttMove(ctx.playerId, cellIndex);
    if (cb) cb(res);
  });

  // PLAYER: Bolinha 0–100 (Range/Gap)
  socket.on('player:miniGameRangeBall', ({ min, max }, cb) => {
    const ctx = getPlayerContext();
    if (!ctx) return;
    const res = ctx.room.submitRangeBall(ctx.playerId, min, max);
    if (cb) cb(res);
  });

  // PLAYER: Pedra, Papel e Tesoura MD3
  socket.on('player:miniGameRps', ({ move }, cb) => {
    const ctx = getPlayerContext();
    if (!ctx) return;
    const res = ctx.room.submitRps(ctx.playerId, move);
    if (cb) cb(res);
  });

  // PLAYER: Relógio Cego (Parar em 5.00s)
  socket.on('player:miniGameBlindClock', (_payload, cb) => {
    const ctx = getPlayerContext();
    if (!ctx) return;
    const res = ctx.room.submitBlindClock(ctx.playerId);
    if (cb) cb(res);
  });

  // PLAYER: Menor Número Único (1 a 10)
  socket.on('player:miniGameLowestUnique', ({ number }, cb) => {
    const ctx = getPlayerContext();
    if (!ctx) return;
    const res = ctx.room.submitLowestUnique(ctx.playerId, number);
    if (cb) cb(res);
  });

  // PLAYER: Cofres Explosivos (0 a 8)
  socket.on('player:miniGameBombVault', ({ vaultIndex }, cb) => {
    const ctx = getPlayerContext();
    if (!ctx) return;
    const res = ctx.room.submitBombVault(ctx.playerId, vaultIndex);
    if (cb) cb(res);
  });

  socket.on('disconnect', () => {
    if (socket.data.demoCode) roomManager.destroyRoom(socket.data.demoCode);
    roomManager.handleDisconnect(socket.id);
  });
}

io.on('connection', attachSocketHandlers);

export { app, server, io, roomManager };

const rolloverTimer = setInterval(() => {
  try {
    getLeagueStorage().rolloverWeeklyLeagues();
  } catch {
    // ignore background rollover failures
  }
}, 60 * 60 * 1000);
rolloverTimer.unref?.();

const isMainModule =
  process.argv[1] &&
  path.resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase();

if (isMainModule) {
  try {
    getLeagueStorage().rolloverWeeklyLeagues();
  } catch {
    // ignore startup rollover failures
  }
  server.listen(PORT, () => {
    console.log(`🎪 QUIZ SHOW DO CAOS — Servidor rodando em http://localhost:${PORT}`);
  });
}
