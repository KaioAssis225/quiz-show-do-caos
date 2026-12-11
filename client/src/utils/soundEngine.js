import {
  AUDIO_BUSES,
  DEFAULT_MIX,
  canPlayOnRole,
  clamp01,
  dbToGain,
  mapEventToCrowdCategory,
  mapPhaseToTrackState,
  normalizeAudioRole,
  sliderToGain
} from './audioMixerMath.js';

const MIX_STORAGE_KEY = 'qdc.audioMix.v1';
const PHONE_SOUND_STORAGE_KEY = 'qdc.phoneSound.v1';
const LOBBY_TRACK_STORAGE_KEY = 'qdc.lobbyTrack.v1';
const CROWD_COOLDOWN_MS = 2000;
const SFX_DEBOUNCE_MS = 45;
const CARD_STINGER_STAGGER_S = 0.09;

// Lazy load only (ZERO eager: true!) so crowd samples never bloat the initial bundle.
const crowdAssetLoaders = import.meta.glob(
  '../../../identidade-auditiva-projeto/plateia-real/*.{wav,mp3,ogg,opus}',
  { query: '?url', import: 'default' }
);

const FORMAT_PRIORITY = ['.opus', '.ogg', '.mp3', '.wav'];

function safeReadStorage(key) {
  if (typeof localStorage === 'undefined') return null;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeWriteStorage(key, value) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

function loadSavedMix() {
  const raw = safeReadStorage(MIX_STORAGE_KEY);
  if (!raw) return { ...DEFAULT_MIX };
  try {
    const parsed = JSON.parse(raw);
    const out = { ...DEFAULT_MIX };
    for (const bus of AUDIO_BUSES) {
      if (parsed && parsed[bus] !== undefined) {
        out[bus] = clamp01(parsed[bus]);
      }
    }
    return out;
  } catch {
    return { ...DEFAULT_MIX };
  }
}

function loadSavedPhoneSound() {
  const raw = safeReadStorage(PHONE_SOUND_STORAGE_KEY);
  if (raw === null) return true;
  return raw !== 'false' && raw !== '0';
}

function loadSavedLobbyTrack() {
  const raw = safeReadStorage(LOBBY_TRACK_STORAGE_KEY);
  return raw === 'lobby1' ? 'lobby1' : 'lobby2';
}

function resolveCrowdLoader(category) {
  const entries = Object.entries(crowdAssetLoaders);
  const matching = entries.filter(([filePath]) => {
    const name = filePath.split('/').pop()?.toLowerCase() || '';
    return name.startsWith(`crowd_${category}.`);
  });
  if (matching.length === 0) return null;
  matching.sort(([a], [b]) => {
    const extA = FORMAT_PRIORITY.findIndex((ext) => a.toLowerCase().endsWith(ext));
    const extB = FORMAT_PRIORITY.findIndex((ext) => b.toLowerCase().endsWith(ext));
    return (extA === -1 ? 99 : extA) - (extB === -1 ? 99 : extB);
  });
  return matching[0][1];
}

function normalizeCardFamily(family) {
  const f = String(family || '').trim().toLowerCase();
  if (f === 'sabotage' || f === 'trapaca' || f === 'trapaça') return 'trapaca';
  if (f === 'buff' || f === 'conhecimento' || f === 'knowledge') return 'conhecimento';
  if (f === 'defense' || f === 'defesa') return 'defesa';
  if (f === 'chaos' || f === 'caos' || f === 'caos global') return 'caos';
  if (f === 'legendary' || f === 'lendaria' || f === 'lendária') return 'lendaria';
  return 'conhecimento';
}

class SoundEngine {
  constructor() {
    this.ctx = null;
    this._muted = false;
    this._role = 'tv';
    this._mix = loadSavedMix();
    this._phoneSoundEnabled = loadSavedPhoneSound();

    // Audio graph nodes
    this.compressor = null;
    this.masterGain = null;
    this.bgmGain = null;
    this.bgmDuckGain = null;
    this.bgmFilter = null;
    this.sfxGain = null;
    this.crowdGain = null;
    this.voiceGain = null;

    // Ducking & timing state
    this._activeDuckCount = 0;
    this._microDuckTimer = null;
    this._lastSfxAt = new Map();
    this._nextStingerTime = 0;
    this._crowdCooldowns = new Map();
    this._crowdBufferCache = new Map();
    this._crowdUrlCache = new Map();
    this._connectedVoiceElements = new WeakMap();
    this._tigrinhoTimers = [];

    // Adaptive BGM state
    this._currentPhase = null;
    this._currentPhaseOpts = {};
    this._trackState = mapPhaseToTrackState(null);
    this._lobbyTrack = loadSavedLobbyTrack();
    this._lobby2IntroRemaining = 0;
    this._questionProgress = 0;
    this._tensionLevel = 0;
    this._bgmTimer = null;
    this._bgmStep = 0;
    this._bgmNextNoteTime = 0;
    this._bgmActiveLayer = null;

    this._visibilityListenerAttached = false;
  }

  get muted() {
    return this._muted;
  }

  set muted(value) {
    this._muted = Boolean(value);
    this._applyAllGains();
    if (this._muted) {
      this.stopBGM(150);
      this.stopTigrinhoSpin();
    } else if (this._currentPhase) {
      this._syncBGMState(250);
    }
  }

  _ensureVisibilityHook() {
    if (this._visibilityListenerAttached || typeof document === 'undefined') return;
    this._visibilityListenerAttached = true;
    document.addEventListener('visibilitychange', () => {
      this._applyMasterGain(120);
    });
  }

  _buildAudioGraph() {
    if (!this.ctx || this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    this.compressor = ctx.createDynamicsCompressor();
    if (this.compressor.threshold) this.compressor.threshold.setValueAtTime(-10, now);
    if (this.compressor.knee) this.compressor.knee.setValueAtTime(12, now);
    if (this.compressor.ratio) this.compressor.ratio.setValueAtTime(6, now);
    if (this.compressor.attack) this.compressor.attack.setValueAtTime(0.004, now);
    if (this.compressor.release) this.compressor.release.setValueAtTime(0.15, now);

    this.masterGain = ctx.createGain();
    this.bgmGain = ctx.createGain();
    this.bgmDuckGain = ctx.createGain();
    this.bgmFilter = ctx.createBiquadFilter();
    this.bgmFilter.type = 'lowpass';
    this.bgmFilter.Q.setValueAtTime(0.7, now);
    this.bgmFilter.frequency.setValueAtTime(20000, now);

    this.sfxGain = ctx.createGain();
    this.crowdGain = ctx.createGain();
    this.voiceGain = ctx.createGain();

    // Graph:
    // bgmFilter -> bgmDuckGain -> bgmGain ──┐
    // sfxGain ──────────────────────────────┼──▶ DynamicsCompressorNode ──▶ masterGain ──▶ destination
    // crowdGain ────────────────────────────┤
    // voiceGain ────────────────────────────┘
    this.bgmFilter.connect(this.bgmDuckGain);
    this.bgmDuckGain.connect(this.bgmGain);
    this.bgmGain.connect(this.compressor);
    this.sfxGain.connect(this.compressor);
    this.crowdGain.connect(this.compressor);
    this.voiceGain.connect(this.compressor);

    this.compressor.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);

    this.bgmDuckGain.gain.setValueAtTime(1, now);
    this._applyAllGains(0);
  }

  init() {
    this._ensureVisibilityHook();
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx) {
      this._buildAudioGraph();
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }
  }

  unlock() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      return this.ctx.resume().then(() => {
        if (this._currentPhase) this._syncBGMState(300);
      }).catch(() => {});
    }
    if (this._currentPhase) {
      this._syncBGMState(300);
    }
    return Promise.resolve();
  }

  _isPageHidden() {
    return typeof document !== 'undefined' && document.visibilityState === 'hidden';
  }

  _setGainSmooth(param, target, fadeMs = 60) {
    if (!this.ctx || !param) return;
    const now = this.ctx.currentTime;
    const clamped = Math.max(0, Number(target) || 0);
    if (fadeMs <= 0) {
      param.setValueAtTime(clamped, now);
    } else {
      const tau = Math.max(0.01, (fadeMs / 1000) / 3);
      param.setTargetAtTime(clamped, now, tau);
    }
  }

  _applyMasterGain(fadeMs = 50) {
    if (!this.masterGain) return;
    let gain = this._muted ? 0 : sliderToGain(this._mix.master);
    if (this._isPageHidden()) {
      gain *= 0.05;
    }
    this._setGainSmooth(this.masterGain.gain, gain, fadeMs);
  }

  _applyBusGains(fadeMs = 50) {
    if (!this.ctx) return;
    const role = this._role;
    const bgmAllowed = canPlayOnRole(role, 'bgm') && !this._trackState.muted;
    const crowdAllowed = canPlayOnRole(role, 'crowd');
    const voiceAllowed = canPlayOnRole(role, 'voice');
    const sfxAllowed = canPlayOnRole(role, 'sfx') && (role !== 'phone' || this._phoneSoundEnabled);

    const remoteBgmScale = role === 'remote' ? 0.65 : 1;
    const bgmTarget = bgmAllowed ? sliderToGain(this._mix.bgm) * remoteBgmScale : 0;
    const sfxTarget = sfxAllowed ? sliderToGain(this._mix.sfx) : 0;
    const crowdTarget = crowdAllowed ? sliderToGain(this._mix.crowd) : 0;
    const voiceTarget = voiceAllowed ? sliderToGain(this._mix.voice) : 0;

    this._setGainSmooth(this.bgmGain?.gain, bgmTarget, fadeMs);
    this._setGainSmooth(this.sfxGain?.gain, sfxTarget, fadeMs);
    this._setGainSmooth(this.crowdGain?.gain, crowdTarget, fadeMs);
    this._setGainSmooth(this.voiceGain?.gain, voiceTarget, fadeMs);
  }

  _applyAllGains(fadeMs = 50) {
    this._applyMasterGain(fadeMs);
    this._applyBusGains(fadeMs);
  }

  toggleMute() {
    this.muted = !this._muted;
    return this._muted;
  }

  getMix() {
    return { ...this._mix };
  }

  setChannelVolume(bus, value01) {
    if (!AUDIO_BUSES.includes(bus)) {
      return this.getMix();
    }
    this._mix[bus] = clamp01(value01);
    safeWriteStorage(MIX_STORAGE_KEY, JSON.stringify(this._mix));
    this._applyAllGains(40);
    return this.getMix();
  }

  isPhoneSoundEnabled() {
    return this._phoneSoundEnabled;
  }

  setPhoneSoundEnabled(enabled) {
    this._phoneSoundEnabled = Boolean(enabled);
    safeWriteStorage(PHONE_SOUND_STORAGE_KEY, String(this._phoneSoundEnabled));
    this._applyBusGains(40);
    return this._phoneSoundEnabled;
  }

  togglePhoneSound() {
    return this.setPhoneSoundEnabled(!this._phoneSoundEnabled);
  }

  setRole(role) {
    const nextRole = normalizeAudioRole(role);
    if (this._role === nextRole) return this._role;
    this._role = nextRole;
    this._applyBusGains(80);
    if (!canPlayOnRole(nextRole, 'bgm')) {
      this.stopBGM(180);
    } else if (this._currentPhase) {
      this._syncBGMState(350);
    }
    return this._role;
  }

  getRole() {
    return this._role;
  }

  vibrate(pattern) {
    if (this._muted) return false;
    if (this._role === 'phone' && !this._phoneSoundEnabled) return false;
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
      return false;
    }
    try {
      return Boolean(navigator.vibrate(pattern));
    } catch {
      return false;
    }
  }

  _canPlayCategory(category) {
    if (this._muted) return false;
    if (!canPlayOnRole(this._role, category)) return false;
    if (this._role === 'phone' && !this._phoneSoundEnabled) return false;
    return true;
  }

  _shouldDebounce(sfxId, cooldownMs = SFX_DEBOUNCE_MS) {
    if (!sfxId || cooldownMs <= 0) return false;
    const now = Date.now();
    const last = this._lastSfxAt.get(sfxId) || 0;
    if (now - last < cooldownMs) return true;
    this._lastSfxAt.set(sfxId, now);
    return false;
  }

  _getBusNode(bus = 'sfx') {
    if (bus === 'bgm') return this._bgmActiveLayer || this.bgmFilter || this.sfxGain;
    if (bus === 'crowd') return this.crowdGain || this.sfxGain;
    if (bus === 'voice') return this.voiceGain || this.sfxGain;
    return this.sfxGain || this.masterGain || this.ctx?.destination;
  }

  /**
   * Core oscillator synth helper. Preserves the legacy signature:
   * `tone(freq, duration = 0.15, type = 'triangle', volume = 0.18, delay = 0, options = {})`
   */
  tone(freq, duration = 0.15, type = 'triangle', volume = 0.18, delay = 0, options = {}) {
    const category = options.category || (options.bus === 'bgm' ? 'bgm' : 'sfx');
    if (!this._canPlayCategory(category)) return;
    this.init();
    if (!this.ctx) return;

    const targetBus = options.targetNode || this._getBusNode(options.bus || 'sfx');
    if (!targetBus) return;

    const exact = Boolean(options.exact);
    const pitchJitter = exact ? 0 : (options.pitchJitter ?? 0.04); // +-4%
    const gainJitterDb = exact ? 0 : (options.gainJitterDb ?? 1.5); // +-1.5 dB

    const freqMult = pitchJitter > 0 ? 1 + (Math.random() * 2 - 1) * pitchJitter : 1;
    const gainMult = gainJitterDb > 0 ? dbToGain((Math.random() * 2 - 1) * gainJitterDb) : 1;

    const safeFreq = Math.max(20, (Number(freq) || 440) * freqMult);
    const safeDuration = Math.max(0.02, Number(duration) || 0.15);
    const safeVolume = Math.max(0.002, Math.min(1, (Number(volume) || 0.18) * gainMult));
    const now = this.ctx.currentTime + Math.max(0, Number(delay) || 0);

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(safeFreq, now);
    if (options.endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, Number(options.endFreq) * freqMult), now + safeDuration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(safeVolume, now + Math.min(0.012, safeDuration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0008, now + safeDuration);

    osc.connect(gain);
    gain.connect(targetBus);
    osc.start(now);
    osc.stop(now + safeDuration + 0.01);
  }

  _noiseBurst(duration = 0.08, volume = 0.12, delay = 0, { filterHz = 2200, filterType = 'bandpass', bus = 'sfx', targetNode = null } = {}) {
    const category = bus === 'crowd' ? 'crowd' : bus === 'bgm' ? 'bgm' : 'sfx';
    if (!this._canPlayCategory(category)) return;
    this.init();
    if (!this.ctx) return;

    const dest = targetNode || this._getBusNode(bus);
    if (!dest) return;

    const safeDuration = Math.max(0.02, duration);
    const frameCount = Math.max(1, Math.floor(this.ctx.sampleRate * safeDuration));
    const buffer = this.ctx.createBuffer(1, frameCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frameCount; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = filterHz;

    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime + Math.max(0, delay);
    gain.gain.setValueAtTime(Math.max(0.001, volume), now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + safeDuration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(now);
    src.stop(now + safeDuration + 0.01);
  }

  // ---- Ducking ----

  duckBGM(db = -9, fadeMs = 180) {
    this._activeDuckCount += 1;
    this.init();
    if (!this.ctx || !this.bgmDuckGain || !this.bgmFilter) return;

    const targetGain = dbToGain(db);
    this._setGainSmooth(this.bgmDuckGain.gain, targetGain, fadeMs);
    const now = this.ctx.currentTime;
    const tau = Math.max(0.015, (fadeMs / 1000) / 3);
    this.bgmFilter.frequency.setTargetAtTime(700, now, tau);
  }

  unduckBGM(fadeMs = 280, opts = {}) {
    if (opts?.force) {
      this._activeDuckCount = 0;
    } else {
      this._activeDuckCount = Math.max(0, this._activeDuckCount - 1);
    }

    if (this._activeDuckCount > 0) return;
    if (!this.ctx || !this.bgmDuckGain || !this.bgmFilter) return;

    this._setGainSmooth(this.bgmDuckGain.gain, 1, fadeMs);
    const targetHz = this._trackState?.lowpassHz || 20000;
    const now = this.ctx.currentTime;
    const tau = Math.max(0.02, (fadeMs / 1000) / 3);
    this.bgmFilter.frequency.setTargetAtTime(targetHz, now, tau);
  }

  resetDucking(fadeMs = 200) {
    this.unduckBGM(fadeMs, { force: true });
  }

  // ---- Voice Element Routing ----

  connectVoiceElement(audioEl, { robozao = false } = {}) {
    if (!audioEl) return false;
    this.init();
    if (!this.ctx || !this.voiceGain) return false;

    try {
      if (!this._connectedVoiceElements.has(audioEl) && typeof this.ctx.createMediaElementSource === 'function') {
        const src = this.ctx.createMediaElementSource(audioEl);
        if (robozao && typeof this.ctx.createBiquadFilter === 'function') {
          const hp = this.ctx.createBiquadFilter();
          hp.type = 'highpass';
          hp.frequency.value = 210;

          const mid = this.ctx.createBiquadFilter();
          mid.type = 'peaking';
          mid.frequency.value = 1850;
          mid.Q.value = 1.6;
          mid.gain.value = 4.2;

          const lp = this.ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.value = 5400;

          src.connect(hp);
          hp.connect(mid);
          mid.connect(lp);
          lp.connect(this.voiceGain);
        } else {
          src.connect(this.voiceGain);
        }
        this._connectedVoiceElements.set(audioEl, src);
      }
      return true;
    } catch {
      return false;
    }
  }

  playRobozaoBeep() {
    if (this.muted || !canPlayOnRole(this.role, 'sfx')) return;
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const notes = [
      { freq: 523.25, start: 0, dur: 0.065, vol: 0.14 },
      { freq: 880, start: 0.075, dur: 0.095, vol: 0.16 }
    ];
    for (const n of notes) {
      try {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(n.freq, t + n.start);
        g.gain.setValueAtTime(0.0001, t + n.start);
        g.gain.linearRampToValueAtTime(n.vol, t + n.start + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0008, t + n.start + n.dur);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(t + n.start);
        osc.stop(t + n.start + n.dur + 0.02);
      } catch {
        // Ignore audio scheduling errors in mock/restricted environments
      }
    }
  }

  // ---- Legacy + Enhanced SFX ----

  playClick() {
    if (this._shouldDebounce('click', SFX_DEBOUNCE_MS)) return;
    this.tone(520, 0.08, 'sine', 0.14);
    this.tone(780, 0.08, 'triangle', 0.1, 0.04);
    if (this._role === 'phone') this.vibrate([12]);
  }

  playCardPlay() {
    if (this._shouldDebounce('card_play', SFX_DEBOUNCE_MS)) return;
    this.tone(320, 0.12, 'sawtooth', 0.15);
    this.tone(640, 0.18, 'triangle', 0.18, 0.08);
    this.tone(920, 0.2, 'sine', 0.16, 0.14);
    if (this._role === 'phone') this.vibrate([20, 25, 35]);
  }

  playSabotage() {
    if (this._shouldDebounce('sabotage', SFX_DEBOUNCE_MS)) return;
    this.tone(240, 0.22, 'sawtooth', 0.2);
    this.tone(180, 0.3, 'square', 0.18, 0.16);
    if (this._role === 'phone') this.vibrate([60, 40, 80]);
  }

  playCorrect(winStreak = 0) {
    if (this._shouldDebounce('correct', SFX_DEBOUNCE_MS)) return;
    const streak = Math.max(0, Number(winStreak) || 0);
    const semitones = Math.min(5, streak) * 2; // +2 per streak up to +10
    const pitchMult = Math.pow(2, semitones / 12);

    this.tone(523.25 * pitchMult, 0.15, 'triangle', 0.2, 0, { pitchJitter: 0.02, gainJitterDb: 1.0 });
    this.tone(659.25 * pitchMult, 0.15, 'triangle', 0.2, 0.12, { pitchJitter: 0.02, gainJitterDb: 1.0 });
    this.tone(783.99 * pitchMult, 0.22, 'triangle', 0.22, 0.24, { pitchJitter: 0.02, gainJitterDb: 1.0 });
    this.tone(1046.5 * pitchMult, 0.35, 'sine', 0.24, 0.36, { pitchJitter: 0.02, gainJitterDb: 1.0 });

    if (streak >= 5) {
      // Epic achievement flourish for unstoppable streaks (5x+)
      this.tone(130.81, 0.42, 'sine', 0.22, 0.04, { exact: true });
      this.tone(1318.5 * pitchMult, 0.35, 'sine', 0.18, 0.44, { pitchJitter: 0.015 });
      this.tone(1567.98 * pitchMult, 0.48, 'triangle', 0.2, 0.52, { pitchJitter: 0.015 });
    }
    if (this._role === 'phone') this.vibrate([30, 40, 30, 40, 90]);
  }

  playWrong() {
    if (this._shouldDebounce('wrong', SFX_DEBOUNCE_MS)) return;
    this.tone(195, 0.25, 'sawtooth', 0.2, 0);
    this.tone(145, 0.4, 'sawtooth', 0.22, 0.2, { endFreq: 112 });
    if (this._role === 'phone') this.vibrate([120]);
  }

  playBossSiren() {
    if (this._shouldDebounce('boss_siren', 200)) return;
    this.tone(440, 0.25, 'sawtooth', 0.16, 0);
    this.tone(660, 0.25, 'sawtooth', 0.16, 0.25);
    this.tone(440, 0.25, 'sawtooth', 0.16, 0.5);
    this.tone(660, 0.35, 'sawtooth', 0.18, 0.75);
  }

  playMerchant() {
    if (this._shouldDebounce('merchant', SFX_DEBOUNCE_MS)) return;
    this.tone(880, 0.1, 'sine', 0.18, 0);
    this.tone(1174.66, 0.25, 'sine', 0.2, 0.09);
    if (this._role === 'phone') this.vibrate([20, 25, 35]);
  }

  playVictory() {
    if (this._shouldDebounce('victory', 250)) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.14, 0.28, 0.42, 0.62, 0.76];
    notes.forEach((n, i) => this.tone(n, 0.26, 'triangle', 0.22, times[i], { pitchJitter: 0.015 }));
  }

  // ---- New Wave 3 Stingers & Triggers ----

  playCardStinger(family, cardId = '') {
    if (!this._canPlayCategory('sfx')) return;
    this.init();
    if (!this.ctx) return;

    const normalized = normalizeCardFamily(family);
    const now = this.ctx.currentTime;
    const scheduledStart = Math.max(now, this._nextStingerTime);
    const delay = scheduledStart - now;
    this._nextStingerTime = scheduledStart + CARD_STINGER_STAGGER_S;

    if (normalized === 'trapaca') {
      // Mischievous cheeky chuckle ("he-he-he!")
      this.tone(392, 0.09, 'sawtooth', 0.16, delay);
      this.tone(330, 0.09, 'sawtooth', 0.15, delay + 0.09);
      this.tone(415, 0.11, 'triangle', 0.18, delay + 0.18);
      this.tone(246.94, 0.18, 'square', 0.13, delay + 0.27);
    } else if (normalized === 'conhecimento') {
      // Crystalline glockenspiel ascending arpeggio
      this.tone(783.99, 0.12, 'sine', 0.16, delay, { pitchJitter: 0.025 });
      this.tone(987.77, 0.12, 'sine', 0.16, delay + 0.08, { pitchJitter: 0.025 });
      this.tone(1174.66, 0.14, 'triangle', 0.18, delay + 0.16, { pitchJitter: 0.025 });
      this.tone(1567.98, 0.26, 'sine', 0.18, delay + 0.24, { pitchJitter: 0.025 });
    } else if (normalized === 'defesa') {
      // Warm solid shield impact + harmonic fifth dome (no sharp treble)
      this.tone(164.81, 0.18, 'triangle', 0.22, delay, { endFreq: 110 });
      this.tone(246.94, 0.24, 'sine', 0.18, delay + 0.06);
      this.tone(329.63, 0.28, 'sine', 0.16, delay + 0.12);
    } else if (normalized === 'caos') {
      // Deep drop + dissonant swirl + glitch burst
      this.tone(110, 0.28, 'sawtooth', 0.2, delay, { endFreq: 55 });
      this.tone(311.13, 0.16, 'square', 0.14, delay + 0.07);
      this.tone(466.16, 0.18, 'sawtooth', 0.15, delay + 0.15);
      this._noiseBurst(0.14, 0.14, delay + 0.18, { filterHz: 1400, filterType: 'bandpass' });
    } else {
      // Lendaria: golden orchestral fanfare + sub drop + micro-ducking
      this.duckBGM(-8, 120);
      if (this._microDuckTimer) clearTimeout(this._microDuckTimer);
      this._microDuckTimer = setTimeout(() => this.unduckBGM(300), 600);

      this.tone(98, 0.45, 'sine', 0.24, delay, { exact: true, endFreq: 65 });
      this.tone(523.25, 0.3, 'triangle', 0.19, delay + 0.02, { pitchJitter: 0.015 });
      this.tone(659.25, 0.32, 'triangle', 0.19, delay + 0.09, { pitchJitter: 0.015 });
      this.tone(783.99, 0.36, 'triangle', 0.2, delay + 0.16, { pitchJitter: 0.015 });
      this.tone(1174.66, 0.46, 'sine', 0.21, delay + 0.24, { pitchJitter: 0.015 });
    }

    if (cardId === 'babel_curse') {
      this.tone(880, 0.14, 'sine', 0.11, delay + 0.22);
    }
  }

  playBossEvent(bossId, state = 'ameaca') {
    if (!this._canPlayCategory('sfx')) return;
    if (this._shouldDebounce(`boss_${bossId}_${state}`, 160)) return;

    if (state === 'derrotado') {
      this.tone(523.25, 0.16, 'triangle', 0.2, 0);
      this.tone(659.25, 0.16, 'triangle', 0.2, 0.12);
      this.tone(783.99, 0.22, 'triangle', 0.22, 0.24);
      this.tone(1046.5, 0.38, 'sine', 0.24, 0.36);
      return;
    }

    if (state === 'vitoria' || state === 'gargalhada') {
      this.tone(220, 0.16, 'sawtooth', 0.18, 0);
      this.tone(207.65, 0.16, 'sawtooth', 0.18, 0.14);
      this.tone(185, 0.24, 'sawtooth', 0.2, 0.28);
      this.tone(146.83, 0.36, 'sawtooth', 0.22, 0.44);
      return;
    }

    if (state === 'poder') {
      this.tone(196, 0.16, 'sawtooth', 0.18, 0);
      this.tone(293.66, 0.22, 'square', 0.16, 0.1);
      this.tone(392, 0.28, 'sawtooth', 0.18, 0.2);
      return;
    }

    // state === 'ameaca' (invasion)
    this.duckBGM(-8, 120);
    setTimeout(() => this.unduckBGM(300), 750);

    if (bossId === 'purple_owl') {
      // Ascending threatening notification parody + owl hoot
      this.tone(587.33, 0.16, 'sine', 0.22, 0, { pitchJitter: 0.01 });
      this.tone(880, 0.22, 'triangle', 0.24, 0.16, { pitchJitter: 0.01 });
      this.tone(440, 0.22, 'sine', 0.18, 0.42, { endFreq: 392 });
      return;
    }
    if (bossId === 'yeti_freeze') {
      this.tone(1046.5, 0.15, 'sine', 0.18, 0);
      this.tone(1318.5, 0.18, 'sine', 0.16, 0.1);
      this.tone(130.81, 0.35, 'sawtooth', 0.2, 0.18);
      return;
    }
    if (bossId === 'casino_tycoon') {
      this.tone(783.99, 0.12, 'triangle', 0.18, 0);
      this.tone(987.77, 0.12, 'triangle', 0.18, 0.1);
      this.tone(1174.66, 0.24, 'sine', 0.2, 0.2);
      return;
    }

    this.playBossSiren();
  }

  playUrgentTick(secondsLeft = 5) {
    if (!this._canPlayCategory('sfx')) return;
    const sec = Math.max(1, Math.min(5, Math.ceil(Number(secondsLeft) || 5)));
    const pitchTable = { 5: 660, 4: 740, 3: 830, 2: 932.33, 1: 1046.5 };
    const freq = pitchTable[sec] || 780;
    this.tone(freq, 0.065, 'triangle', 0.16, 0, { pitchJitter: 0.015 });
    if (sec <= 3 && this._role === 'phone') {
      this.vibrate([15]);
    }
  }

  stopTigrinhoSpin() {
    for (const id of this._tigrinhoTimers) {
      clearTimeout(id);
    }
    this._tigrinhoTimers = [];
  }

  /**
   * Schedule decelerating roulette peg ticks synchronized with spin duration,
   * plus final win/loss stinger. Supports both `(durationMs, won)` and
   * `(finalAngle, multiplier)` signatures.
   */
  playTigrinhoSpin(durationOrAngle = 3200, wonOrMultiplier = false) {
    this.stopTigrinhoSpin();
    if (!this._canPlayCategory('sfx')) return () => {};

    let durationMs = 3200;
    let won = false;
    let multiplier = 0;

    if (typeof durationOrAngle === 'object' && durationOrAngle !== null) {
      durationMs = Math.max(350, Number(durationOrAngle.durationMs) || 3200);
      multiplier = Number(durationOrAngle.multiplier) || 0;
      won = Boolean(durationOrAngle.won ?? multiplier > 0);
    } else if (Number(durationOrAngle) < 400 && typeof wonOrMultiplier === 'number') {
      durationMs = 3200;
      multiplier = wonOrMultiplier;
      won = wonOrMultiplier > 0;
    } else {
      durationMs = Math.max(350, Number(durationOrAngle) || 3200);
      if (typeof wonOrMultiplier === 'number') {
        multiplier = wonOrMultiplier;
        won = wonOrMultiplier > 0;
      } else {
        won = Boolean(wonOrMultiplier);
      }
    }

    // Lever pull clank-zip
    this.tone(210, 0.08, 'square', 0.15, 0);
    this.tone(480, 0.12, 'sawtooth', 0.14, 0.06, { endFreq: 860 });

    const tickCount = Math.max(8, Math.round(durationMs / 145));
    for (let i = 1; i <= tickCount; i += 1) {
      const u = i / tickCount;
      // Ease-out spacing: rapid ticks early, wide gaps near stop
      const eased = 1 - Math.pow(1 - u, 2.3);
      const fireAtMs = Math.round(eased * (durationMs - 140));
      const freq = 960 - u * 340;
      const tId = setTimeout(() => {
        this.tone(freq, 0.045, 'triangle', 0.15, 0, { pitchJitter: 0.03 });
      }, fireAtMs);
      this._tigrinhoTimers.push(tId);
    }

    const endId = setTimeout(() => {
      if (won) {
        if (multiplier >= 4) {
          this.playVictory();
        } else {
          this.playMerchant();
          this.tone(1567.98, 0.25, 'sine', 0.18, 0.16);
        }
      } else {
        // Womp-womp dry cartoon trombone
        this.tone(246.94, 0.18, 'sawtooth', 0.18, 0, { endFreq: 233.08 });
        this.tone(220, 0.34, 'sawtooth', 0.18, 0.19, { endFreq: 174.61 });
      }
    }, durationMs);
    this._tigrinhoTimers.push(endId);

    return () => this.stopTigrinhoSpin();
  }

  playMatchPoint() {
    if (this._shouldDebounce('match_point', 200)) return;
    // Energetic ascending motif that pauses on an unresolved suspended 9th
    this.tone(440, 0.1, 'triangle', 0.18, 0, { pitchJitter: 0.015 });
    this.tone(554.37, 0.1, 'triangle', 0.18, 0.1, { pitchJitter: 0.015 });
    this.tone(659.25, 0.1, 'triangle', 0.19, 0.2, { pitchJitter: 0.015 });
    this.tone(987.77, 0.38, 'sine', 0.22, 0.3, { pitchJitter: 0.01 });
  }

  playShield() {
    if (this._shouldDebounce('shield', SFX_DEBOUNCE_MS)) return;
    this.tone(164.81, 0.16, 'triangle', 0.22, 0, { endFreq: 110 });
    this.tone(246.94, 0.22, 'sine', 0.18, 0.05);
    this.tone(329.63, 0.26, 'sine', 0.16, 0.1);
  }

  playMicroSfx(kind, opts = {}) {
    if (!this._canPlayCategory('micro_sfx')) return;

    switch (kind) {
      case 'card_hover':
        if (this._shouldDebounce('micro_hover', 35)) return;
        this._noiseBurst(0.035, 0.06, 0, { filterHz: 3200, filterType: 'highpass' });
        this.vibrate([12]);
        break;
      case 'card_throw':
      case 'card_play':
        if (this._shouldDebounce('micro_throw', 45)) return;
        this.tone(340, 0.13, 'triangle', 0.14, 0, { endFreq: 860 });
        this.vibrate([20, 25, 35]);
        break;
      case 'answer_lock':
        if (this._shouldDebounce('micro_lock', 45)) return;
        this.tone(620, 0.07, 'sine', 0.14, 0);
        this.tone(930, 0.11, 'triangle', 0.15, 0.05);
        this.vibrate([20, 25, 35]);
        break;
      case 'ice_tap': {
        const step = Math.max(0, Math.min(5, Number(opts.step) || 0));
        const pitchMult = Math.pow(2, (step * 2) / 12);
        if (opts.broken) {
          this._noiseBurst(0.14, 0.18, 0, { filterHz: 4200, filterType: 'highpass' });
          this.tone(1318.5, 0.16, 'sine', 0.18, 0.02);
          this.vibrate([45]);
        } else {
          this.tone(587.33 * pitchMult, 0.06, 'triangle', 0.15, 0);
          this.vibrate([18]);
        }
        break;
      }
      case 'ink_scrub':
        if (this._shouldDebounce('micro_scrub', 80)) return;
        this._noiseBurst(0.065, 0.08, 0, { filterHz: 1800, filterType: 'bandpass' });
        break;
      case 'sabotage_hit':
      case 'splat':
      case 'freeze':
      case 'babel_hit':
        if (this._shouldDebounce('micro_sabotage_hit', 80)) return;
        this.tone(240, 0.14, 'sawtooth', 0.17, 0, { endFreq: 165 });
        this.tone(740, 0.12, 'square', 0.11, 0.05);
        this.vibrate([60, 40, 80]);
        break;
      case 'merchant_buy':
        if (this._shouldDebounce('micro_buy', 45)) return;
        this.tone(987.77, 0.07, 'sine', 0.16, 0);
        this.tone(1318.51, 0.16, 'sine', 0.18, 0.06);
        this.vibrate([20, 25, 35]);
        break;
      case 'ui_denied':
        if (this._shouldDebounce('micro_denied', 60)) return;
        this.tone(160, 0.11, 'square', 0.15, 0);
        this.vibrate([120]);
        break;
      case 'tick_urgent':
        this.tone(880, 0.05, 'triangle', 0.12, 0);
        this.vibrate([15]);
        break;
      case 'click':
      case 'tap':
      default:
        if (this._shouldDebounce('micro_click', 40)) return;
        this.tone(540, 0.065, 'sine', 0.13, 0);
        this.vibrate([12]);
        break;
    }
  }

  /**
   * Unified dispatcher matching Doc 05 `playSound(id, opts)`.
   */
  playSound(id, opts = {}) {
    const key = String(id || '').trim().toLowerCase();
    if (!key) return false;
    if (key.startsWith('crowd_')) {
      return this.playCrowd(key.slice(6), opts);
    }
    if (key === 'sfx_match_point') return this.playMatchPoint(), true;
    if (key === 'sfx_valendo_gong') {
      this.tone(330, 0.45, 'triangle', 0.22, 0);
      this.tone(660, 0.5, 'sine', 0.16, 0.02);
      return true;
    }
    if (key.startsWith('sfx_card_')) {
      this.playCardStinger(key.slice(9), opts.cardId);
      return true;
    }
    if (key.startsWith('sfx_boss_')) {
      this.playBossEvent(key.slice(9), opts.state || 'ameaca');
      return true;
    }
    if (key.startsWith('sfx_hit_')) {
      this.playMicroSfx('sabotage_hit', opts);
      return true;
    }
    if (key === 'tick_urgent') {
      this.playUrgentTick(opts.secondsLeft ?? 5);
      return true;
    }
    this.playMicroSfx(key, opts);
    return true;
  }

  // ---- Real Crowd Playback (W3-T02) ----

  _playProceduralCrowdFallback(category) {
    if (!this._canPlayCategory('crowd')) return;
    if (category === 'applause' || category === 'cheer') {
      for (let i = 0; i < 6; i += 1) {
        this._noiseBurst(0.14, 0.12, i * 0.08, { filterHz: 1800 + i * 180, filterType: 'bandpass', bus: 'crowd' });
      }
      if (category === 'cheer') {
        this.tone(660, 0.28, 'sine', 0.09, 0.08, { bus: 'crowd', category: 'crowd', endFreq: 880 });
      }
    } else if (category === 'oooh') {
      this.tone(311, 0.45, 'triangle', 0.11, 0, { bus: 'crowd', category: 'crowd', endFreq: 440 });
      this.tone(392, 0.45, 'sine', 0.09, 0.03, { bus: 'crowd', category: 'crowd', endFreq: 523 });
    } else if (category === 'boo') {
      this.tone(146.83, 0.55, 'sawtooth', 0.09, 0, { bus: 'crowd', category: 'crowd', endFreq: 123.47 });
    } else if (category === 'laugh') {
      for (let i = 0; i < 4; i += 1) {
        this.tone(420 - i * 28, 0.08, 'triangle', 0.1, i * 0.11, { bus: 'crowd', category: 'crowd' });
      }
    }
  }

  async playCrowd(categoryOrEvent, opts = {}) {
    if (!this._canPlayCategory('crowd')) return false;
    const category = mapEventToCrowdCategory(categoryOrEvent);
    if (!category) return false;

    const nowMs = Date.now();
    const lastMs = this._crowdCooldowns.get(category) || 0;
    if (!opts.bypassCooldown && nowMs - lastMs < CROWD_COOLDOWN_MS) {
      return false;
    }
    this._crowdCooldowns.set(category, nowMs);

    this.init();
    if (!this.ctx || !this.crowdGain) {
      this._playProceduralCrowdFallback(category);
      return false;
    }

    const loader = resolveCrowdLoader(category);
    if (!loader) {
      this._playProceduralCrowdFallback(category);
      return false;
    }

    try {
      let decoded = this._crowdBufferCache.get(category);
      if (!decoded) {
        let url = this._crowdUrlCache.get(category);
        if (!url) {
          url = await loader();
          if (url) this._crowdUrlCache.set(category, url);
        }
        if (!url || typeof fetch !== 'function') {
          this._playProceduralCrowdFallback(category);
          return false;
        }
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const arrayBuf = await response.arrayBuffer();
        decoded = await this.ctx.decodeAudioData(arrayBuf);
        this._crowdBufferCache.set(category, decoded);
      }

      if (!this._canPlayCategory('crowd')) return false;
      const src = this.ctx.createBufferSource();
      src.buffer = decoded;
      // Subtle organic pitch variation +-4%
      src.playbackRate.value = 1 + (Math.random() * 2 - 1) * 0.04;
      src.connect(this.crowdGain);
      src.start(0);
      return true;
    } catch {
      this._playProceduralCrowdFallback(category);
      return false;
    }
  }

  // ---- Adaptive Procedural BGM (W3-T03) ----

  setTensionLevel(level) {
    this._tensionLevel = Number(level) > 0 ? 1 : 0;
    if (this._currentPhase === 'QUESTION' && !this._bgmTimer && this._canPlayCategory('bgm')) {
      this._syncBGMState(200);
    }
  }

  muteBGMForBlindClock(fadeMs = 300) {
    this._trackState = mapPhaseToTrackState('MINIGAME_PLAY', { minigameId: 'blind_clock' });
    this.stopBGM(fadeMs);
    this._applyBusGains(fadeMs);
  }

  stopBGM(fadeMs = 400) {
    if (this._bgmTimer) {
      clearInterval(this._bgmTimer);
      this._bgmTimer = null;
    }
    if (this._bgmActiveLayer && this.ctx) {
      const oldLayer = this._bgmActiveLayer;
      this._bgmActiveLayer = null;
      this._setGainSmooth(oldLayer.gain, 0.0001, fadeMs);
      setTimeout(() => {
        try {
          oldLayer.disconnect();
        } catch {
          // Ignore already disconnected node
        }
      }, fadeMs + 80);
    }
  }

  getLobbyTrack() {
    return this._lobbyTrack;
  }

  setLobbyTrack(track) {
    const normalized = track === 'lobby1' ? 'lobby1' : 'lobby2';
    this._lobbyTrack = normalized;
    safeWriteStorage(LOBBY_TRACK_STORAGE_KEY, normalized);
    if (this._trackState?.state === 'lobby_groove' && !this._muted) {
      this.init();
      this._bgmStep = 0;
      this._syncBGMState(280, { forceFanfare: normalized === 'lobby2' });
    }
    return this._lobbyTrack;
  }

  _playLobby2FanfareIntro(layer) {
    if (!this.ctx || !layer) return;
    const noteOpts = {
      bus: 'bgm',
      category: 'bgm',
      targetNode: layer,
      exact: true
    };
    const intensity = this._trackState?.intensity || 0.55;
    // Rufar curto de caixa + acorde de metais + prato crash antes do vamp
    [0, 0.09, 0.18, 0.27, 0.36].forEach((d) => {
      this._noiseBurst(0.05, 0.14 * intensity, d, {
        filterHz: 2400,
        filterType: 'bandpass',
        bus: 'bgm',
        targetNode: layer
      });
    });
    [261.63, 329.63, 392.0, 523.25].forEach((f) => {
      this.tone(f, 0.22, 'sawtooth', 0.11 * intensity, 0.42, noteOpts);
    });
    [293.66, 349.23, 440.0, 587.33].forEach((f) => {
      this.tone(f, 0.48, 'sawtooth', 0.12 * intensity, 0.68, noteOpts);
    });
    this._noiseBurst(0.55, 0.16 * intensity, 0.68, {
      filterHz: 5200,
      filterType: 'highpass',
      bus: 'bgm',
      targetNode: layer
    });
  }

  setPhaseMusic(phase, opts = {}) {
    const prevState = this._trackState?.state;
    this._currentPhase = phase;
    this._currentPhaseOpts = opts || {};
    this._trackState = mapPhaseToTrackState(phase, opts);

    if (opts && typeof opts.secondsLeft === 'number' && opts.secondsLeft <= 5 && phase === 'QUESTION') {
      this._tensionLevel = 1;
    } else if (phase !== 'QUESTION') {
      this._tensionLevel = 0;
      this._questionProgress = 0;
    }

    const enteringLobby2 = prevState !== 'lobby_groove' && this._trackState.state === 'lobby_groove' && this._lobbyTrack === 'lobby2';
    const crossfadeMs = prevState === this._trackState.state ? 120 : 500;
    this._syncBGMState(crossfadeMs, { forceFanfare: enteringLobby2 });
    return { ...this._trackState };
  }

  updateQuestionProgress(secondsLeft, totalSeconds) {
    if (this._currentPhase !== 'QUESTION') return;
    const total = Math.max(1, Number(totalSeconds) || 20);
    const left = Math.max(0, Number(secondsLeft) || 0);
    const progress = clamp01(1 - left / total);
    this._questionProgress = progress;
    this._tensionLevel = left <= 5 ? 1 : 0;
    this._trackState = mapPhaseToTrackState('QUESTION', {
      isBossRound: Boolean(this._currentPhaseOpts?.isBossRound),
      secondsLeft: left,
      totalSeconds: total
    });
    if (this._bgmActiveLayer && this.ctx && !this._muted && this._canPlayCategory('bgm')) {
      // Crescendo progressivo: começa mais contido (0.68) e sobe até 1.50 (+6.8 dB) nos segundos finais
      const crescendoGain = 0.68 + Math.pow(progress, 1.35) * 0.82;
      this._setGainSmooth(this._bgmActiveLayer.gain, crescendoGain, 220);
    }
  }

  _syncBGMState(crossfadeMs = 500, { forceFanfare = false } = {}) {
    if (!this._canPlayCategory('bgm') || this._trackState.muted) {
      this.stopBGM(Math.min(350, crossfadeMs));
      this._applyBusGains(120);
      return;
    }

    this._applyBusGains(120);
    if (!this.ctx || !this.bgmFilter) return;

    if (this._activeDuckCount === 0) {
      const now = this.ctx.currentTime;
      const tau = Math.max(0.02, (crossfadeMs / 1000) / 3);
      this.bgmFilter.frequency.setTargetAtTime(this._trackState.lowpassHz || 16000, now, tau);
    }

    const prevLayer = this._bgmActiveLayer;
    const isFreshStart = !prevLayer;
    if (!prevLayer || crossfadeMs >= 250) {
      const nextLayer = this.ctx.createGain();
      const now = this.ctx.currentTime;
      nextLayer.gain.setValueAtTime(0.0001, now);
      nextLayer.connect(this.bgmFilter);
      this._setGainSmooth(nextLayer.gain, 1, crossfadeMs);
      this._bgmActiveLayer = nextLayer;

      if (prevLayer) {
        this._setGainSmooth(prevLayer.gain, 0.0001, crossfadeMs);
        setTimeout(() => {
          try {
            prevLayer.disconnect();
          } catch {
            // Ignore
          }
        }, crossfadeMs + 80);
      }
    }

    if ((forceFanfare || isFreshStart) && this._trackState.state === 'lobby_groove' && this._lobbyTrack === 'lobby2') {
      this._lobby2IntroRemaining = 4;
      this._playLobby2FanfareIntro(this._bgmActiveLayer);
    } else if (this._trackState.state !== 'lobby_groove') {
      this._lobby2IntroRemaining = 0;
    }

    if (!this._bgmTimer) {
      this._bgmStep = 0;
      this._bgmNextNoteTime = this.ctx.currentTime + 0.04;
      this._bgmTimer = setInterval(() => this._scheduleBGMWindow(), 90);
      this._scheduleBGMWindow();
    }
  }

  _scheduleBGMWindow() {
    if (!this.ctx || !this._bgmActiveLayer || this._trackState.muted || !this._canPlayCategory('bgm')) {
      return;
    }
    if (this.ctx.state === 'suspended') return;

    const rawBpm = (this._trackState.state === 'lobby_groove' && this._lobbyTrack === 'lobby2')
      ? 112
      : (this._trackState.tempoBpm || 116);
    const bpm = Math.max(60, Math.min(240, rawBpm));
    const eighthNoteSec = 60 / bpm / 2;
    const lookaheadEnd = this.ctx.currentTime + 0.18;

    while (this._bgmNextNoteTime < lookaheadEnd) {
      const delay = Math.max(0, this._bgmNextNoteTime - this.ctx.currentTime);
      this._triggerBGMStep(this._bgmStep, delay);
      this._bgmNextNoteTime += eighthNoteSec;
      this._bgmStep = (this._bgmStep + 1) % 16;
    }
  }

  _triggerBGMStep(step, delay) {
    const state = this._trackState.state;
    const intensity = this._trackState.intensity || 0.5;
    const layer = this._bgmActiveLayer;
    if (!layer) return;

    const noteOpts = {
      bus: 'bgm',
      category: 'bgm',
      targetNode: layer,
      exact: true
    };

    if (state === 'question_reading_drone' || state === 'boss_reading_drone') {
      // Soft dramatic Show do Milhao low pad pulse every 4 steps
      if (step % 4 === 0) {
        const freq = state === 'boss_reading_drone' ? 98 : 110;
        this.tone(freq, 0.45, 'triangle', 0.13 * intensity, delay, noteOpts);
        this.tone(freq * 1.5, 0.4, 'sine', 0.08 * intensity, delay, noteOpts);
      }
      return;
    }

    if (state.startsWith('boss_')) {
      const bassPattern = [110, 110, 130.81, 146.83, 110, 110, 164.81, 146.83];
      const freq = bassPattern[step % bassPattern.length];
      this.tone(freq, 0.14, 'sawtooth', 0.13 * intensity, delay, noteOpts);
      if (step % 2 === 1) {
        this._noiseBurst(0.035, 0.045 * intensity, delay, {
          filterHz: 6000,
          filterType: 'highpass',
          bus: 'bgm',
          targetNode: layer
        });
      }
      if (step % 4 === 0) {
        this.tone(freq * 2, 0.11, 'square', 0.08 * intensity, delay, noteOpts);
      }
      return;
    }

    if (state === 'question_tension') {
      const pitchBoost = Math.pow(2, (this._questionProgress * 3) / 12);
      const bass = [130.81, 130.81, 155.56, 174.61][Math.floor(step / 2) % 4] * pitchBoost;
      const urgent = this._tensionLevel === 1;
      if (step % 2 === 0) {
        this.tone(bass, urgent ? 0.11 : 0.14, urgent ? 'sawtooth' : 'triangle', (0.14 + this._questionProgress * 0.1) * intensity, delay, noteOpts);
      }
      // Metallic clock tick on every eighth note (or double when urgent)
      if (step % 2 === 1 || urgent) {
        this.tone(1320 * pitchBoost, 0.035, 'sine', (0.055 + this._questionProgress * 0.055) * intensity, delay, noteOpts);
      }
      if (urgent && step % 2 === 1) {
        this._noiseBurst(0.03, 0.08 * intensity, delay, {
          filterHz: 7500,
          filterType: 'highpass',
          bus: 'bgm',
          targetNode: layer
        });
      }
      return;
    }

    if (state === 'minigame_arcade' || state === 'minigame_bet') {
      const arp = [261.63, 329.63, 392, 523.25, 392, 329.63, 293.66, 392];
      this.tone(arp[step % arp.length], 0.1, 'square', 0.08 * intensity, delay, noteOpts);
      if (step % 2 === 0) {
        this.tone(130.81, 0.11, 'triangle', 0.12 * intensity, delay, noteOpts);
      }
      return;
    }

    if (state === 'lobby_groove') {
      if (this._lobbyTrack === 'lobby2') {
        if (this._lobby2IntroRemaining > 0) {
          this._lobby2IntroRemaining -= 1;
          return;
        }
        const bassSeq = [130.8, 0, 196, 0, 164.8, 0, 196, 174.6, 146.8, 0, 196, 0, 155.6, 0, 196, 146.8];
        const leadSeq = [0, 523.2, 0, 659.2, 0, 587.3, 0, 523.2, 0, 587.3, 0, 698.4, 784, 0, 659.2, 523.2];
        const i = step % 16;
        const b = bassSeq[i];
        const l = leadSeq[i];
        if (b) this.tone(b, 0.14, 'triangle', 0.28 * intensity, delay, noteOpts);
        if (i % 2 === 1 && l) {
          this.tone(l * 0.5, 0.08, 'triangle', 0.11 * intensity, delay, noteOpts);
          this.tone(l * 0.75, 0.08, 'triangle', 0.08 * intensity, delay, noteOpts);
        }
        if (i % 4 === 2) {
          this._noiseBurst(0.07, 0.14 * intensity, delay, {
            filterHz: 2200,
            filterType: 'bandpass',
            bus: 'bgm',
            targetNode: layer
          });
        } else if (i % 4 === 0) {
          this.tone(115, 0.11, 'sine', 0.26 * intensity, delay, { ...noteOpts, endFreq: 42 });
        } else if (i === 11 || i === 15) {
          this._noiseBurst(0.035, 0.07 * intensity, delay, {
            filterHz: 2800,
            filterType: 'bandpass',
            bus: 'bgm',
            targetNode: layer
          });
        }
        if (i === 12) {
          [392.0, 493.88, 587.33].forEach((f) => this.tone(f, 0.12, 'sawtooth', 0.08 * intensity, delay, noteOpts));
        } else if (i === 14) {
          [349.23, 440.0, 523.25].forEach((f) => this.tone(f, 0.16, 'sawtooth', 0.09 * intensity, delay, noteOpts));
        }
        return;
      }

      // Trilha 1 — Groove Funk 116 BPM
      const bassSeq = [110, 0, 110, 130.8, 146.8, 0, 164.8, 146.8];
      const leadSeq = [440, 0, 523.2, 0, 587.3, 659.2, 0, 523.2];
      const i = step % 8;
      if (bassSeq[i]) this.tone(bassSeq[i], 0.16, 'triangle', 0.22 * intensity, delay, noteOpts);
      if (leadSeq[i]) this.tone(leadSeq[i], 0.12, 'triangle', 0.11 * intensity, delay, noteOpts);
      if (i % 4 === 0) this.tone(120, 0.1, 'sine', 0.25 * intensity, delay, { ...noteOpts, endFreq: 38 });
      if (i % 2 === 1) {
        this._noiseBurst(0.035, 0.06 * intensity, delay, {
          filterHz: 7500,
          filterType: 'highpass',
          bus: 'bgm',
          targetNode: layer
        });
      }
      return;
    }

    // Default funky game-show groove (VETO, PREPARATION, MERCHANT, REVEAL, GAME_OVER)
    const bassRoot = state === 'merchant_casino' ? 146.83 : state === 'game_over_fanfare' ? 130.81 : 110;
    const bassSeq = [bassRoot, 0, bassRoot * 1.189, 0, bassRoot * 1.498, 0, bassRoot * 1.335, bassRoot];
    const bassFreq = bassSeq[step % bassSeq.length];
    if (bassFreq > 0) {
      this.tone(bassFreq, 0.16, 'triangle', 0.14 * intensity, delay, noteOpts);
    }
    if (step % 4 === 2) {
      // Rhodes / brass off-beat stab
      this.tone(bassRoot * 3, 0.13, 'sine', 0.07 * intensity, delay, noteOpts);
      this.tone(bassRoot * 4, 0.13, 'triangle', 0.06 * intensity, delay, noteOpts);
    }
    if ((this._tensionLevel === 1 && step % 1 === 0) || step % 2 === 1) {
      this._noiseBurst(0.028, 0.03 * intensity, delay, {
        filterHz: 7500,
        filterType: 'highpass',
        bus: 'bgm',
        targetNode: layer
      });
    }
  }
}

export const soundEngine = new SoundEngine();
export { SoundEngine };
