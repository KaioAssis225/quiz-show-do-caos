import { canPlayOnRole } from './audioMixerMath.js';
import { soundEngine } from './soundEngine.js';

const SUBTITLES_STORAGE_KEY = 'qdc.subtitles';
const ROBOZAO_STORAGE_KEY = 'qdc.robozaoQuestionReader';

// Lazy import.meta.glob ONLY (ZERO eager: true!)
const bossVoiceLoaders = import.meta.glob(
  '../../../identidade-auditiva-projeto/chefoes-vozes/*.wav',
  { query: '?url', import: 'default' }
);

const characterVoiceLoaders = import.meta.glob(
  '../../../identidade-auditiva-projeto/personagens-vozes/*.wav',
  { query: '?url', import: 'default' }
);

const dubbingVoiceLoaders = import.meta.glob(
  '../../../identidade-auditiva-projeto/dublagem/**/*.wav',
  { query: '?url', import: 'default' }
);

const LANG_TO_SPEECH = Object.freeze({
  pt: 'pt-BR',
  en: 'en-US',
  es: 'es-ES',
  fr: 'fr-FR',
  de: 'de-DE',
  ru: 'ru-RU',
  ja: 'ja-JP',
  ko: 'ko-KR',
  zh: 'zh-CN',
  tr: 'tr-TR',
  ar: 'ar-SA'
});

function resolveSpeechLang(lang) {
  if (!lang) return 'pt-BR';
  const trimmed = String(lang).trim();
  if (trimmed.includes('-')) return trimmed;
  return LANG_TO_SPEECH[trimmed.toLowerCase()] || trimmed;
}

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
    // Ignore storage errors in restricted environments
  }
}

function loadSubtitlesEnabled() {
  const raw = safeReadStorage(SUBTITLES_STORAGE_KEY);
  if (raw === null) return true;
  return raw !== 'false' && raw !== '0';
}

function loadRobozaoEnabled() {
  const raw = safeReadStorage(ROBOZAO_STORAGE_KEY);
  if (raw === null) return true;
  return raw !== 'false' && raw !== '0';
}

function buildRobozaoUrl(text, lang = 'pt') {
  const clean = String(text || '').trim();
  if (!clean) return null;
  const params = new URLSearchParams({
    text: clean.slice(0, 420),
    lang: String(lang || 'pt').toLowerCase().split(/[-_]/)[0] || 'pt'
  });
  return `/api/tts/question?${params.toString()}`;
}

function pickBestSpeechVoice(voices, language) {
  if (!Array.isArray(voices) || voices.length === 0) return null;
  const target = String(language || 'pt-BR').toLowerCase();
  const baseLang = target.split('-')[0];
  const isNatural = (v) => /online|natural/i.test(v?.name || '');

  return (
    voices.find((v) => v.lang?.toLowerCase() === target && isNatural(v)) ||
    voices.find((v) => v.lang?.toLowerCase() === target) ||
    voices.find((v) => v.lang?.toLowerCase().startsWith(baseLang) && isNatural(v)) ||
    voices.find((v) => v.lang?.toLowerCase().startsWith(baseLang)) ||
    null
  );
}

function resolveDubbingLoader({ lang = 'pt', speaker = '', lineId = '' } = {}) {
  if (!lineId) return null;
  const normalizedLang = String(lang || 'pt').toLowerCase().split('-')[0];
  const normalizedSpeaker = String(speaker || '').toLowerCase();
  const cleanLine = String(lineId).replace(/\.wav$/i, '');
  const entries = Object.entries(dubbingVoiceLoaders);

  const candidates = entries.filter(([filePath]) =>
    filePath.toLowerCase().endsWith(`/${cleanLine}.wav`)
  );
  if (candidates.length === 0) return null;

  // Prefer exact lang + speaker match, then speaker match, then lang match, then any match
  const exactLangSpeaker = candidates.find(([p]) => {
    const lower = p.toLowerCase();
    return (
      lower.includes(`/dublagem/${normalizedLang}/`) &&
      (!normalizedSpeaker || lower.includes(`/${normalizedSpeaker}/`))
    );
  });
  if (exactLangSpeaker) return exactLangSpeaker[1];

  if (normalizedSpeaker) {
    const bySpeaker = candidates.find(([p]) =>
      p.toLowerCase().includes(`/${normalizedSpeaker}/`)
    );
    if (bySpeaker) return bySpeaker[1];
  }

  const byLang = candidates.find(([p]) =>
    p.toLowerCase().includes(`/dublagem/${normalizedLang}/`)
  );
  return (byLang || candidates[0])[1];
}

class VoiceHost {
  constructor() {
    this.enabled = true;
    this.clip = null;
    this.bossVoiceCache = new Map();
    this.characterVoiceCache = new Map();
    this.dubbingVoiceCache = new Map();
    this._lastDubbingTake = new Map();
    this.playbackSeq = 0;

    this._isDucking = false;
    this._speechSafetyTimer = null;
    this._subtitlesEnabled = loadSubtitlesEnabled();
    this._robozaoEnabled = loadRobozaoEnabled();
    this._subtitleListeners = new Set();
    this._currentSubtitle = { speaker: '', text: '', visible: false };
  }

  _canPlayVoice() {
    return this.enabled && canPlayOnRole(soundEngine.getRole(), 'voice');
  }

  _startDuck() {
    if (this._isDucking) return;
    this._isDucking = true;
    soundEngine.duckBGM(-9);
  }

  _endDuck() {
    if (!this._isDucking) return;
    this._isDucking = false;
    soundEngine.unduckBGM();
  }

  _emitSubtitle(payload) {
    this._currentSubtitle = { ...payload };
    for (const cb of this._subtitleListeners) {
      try {
        cb(this._currentSubtitle);
      } catch {
        // Isolate listener failures
      }
    }
  }

  _showSubtitle(speaker, text) {
    if (!this._subtitlesEnabled || !text) return;
    this._emitSubtitle({
      speaker: speaker || 'Narrador',
      text: String(text),
      visible: true
    });
  }

  _hideSubtitle() {
    if (!this._currentSubtitle.visible) return;
    this._emitSubtitle({ speaker: '', text: '', visible: false });
  }

  getSubtitlesEnabled() {
    return this._subtitlesEnabled;
  }

  setSubtitlesEnabled(enabled) {
    this._subtitlesEnabled = Boolean(enabled);
    safeWriteStorage(SUBTITLES_STORAGE_KEY, String(this._subtitlesEnabled));
    if (!this._subtitlesEnabled) {
      this._hideSubtitle();
    }
    return this._subtitlesEnabled;
  }

  getRobozaoEnabled() {
    return this._robozaoEnabled;
  }

  setRobozaoEnabled(enabled) {
    this._robozaoEnabled = Boolean(enabled);
    safeWriteStorage(ROBOZAO_STORAGE_KEY, String(this._robozaoEnabled));
    return this._robozaoEnabled;
  }

  getCurrentSubtitle() {
    return { ...this._currentSubtitle };
  }

  onSubtitle(callback) {
    if (typeof callback !== 'function') return () => {};
    this._subtitleListeners.add(callback);
    return () => {
      this._subtitleListeners.delete(callback);
    };
  }

  getAvailableBossVoices() {
    return Object.keys(bossVoiceLoaders).map((k) => k.split('/').pop().replace(/\.wav$/i, ''));
  }

  getAvailableCharacterVoices() {
    return Object.keys(characterVoiceLoaders).map((k) => k.split('/').pop().replace(/\.wav$/i, ''));
  }

  toggle() {
    this.enabled = !this.enabled;
    if (!this.enabled) this.stop();
    return this.enabled;
  }

  stop() {
    this.playbackSeq += 1;
    if (this._speechSafetyTimer) {
      clearTimeout(this._speechSafetyTimer);
      this._speechSafetyTimer = null;
    }
    if (this.clip) {
      try {
        this.clip.pause();
        this.clip.currentTime = 0;
      } catch {
        // Ignore audio element reset errors
      }
      this.clip = null;
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore synthesis cancel errors
      }
    }
    this._endDuck();
    this._hideSubtitle();
  }

  async _loadCachedUrl(loader, cacheMap, cacheKey) {
    if (!loader) return null;
    let src = cacheMap.get(cacheKey);
    if (!src) {
      src = await loader();
      if (src) cacheMap.set(cacheKey, src);
    }
    return src || null;
  }

  async prefetchBoss(bossId) {
    if (!bossId) return null;
    const loader = bossVoiceLoaders[`../../../identidade-auditiva-projeto/chefoes-vozes/${bossId}.wav`];
    try {
      const url = await this._loadCachedUrl(loader, this.bossVoiceCache, bossId);
      if (url && typeof fetch === 'function') {
        fetch(url).catch(() => {});
      }
      return url;
    } catch {
      return null;
    }
  }

  async prefetchCharacter(characterId) {
    if (!characterId) return null;
    const loader = characterVoiceLoaders[`../../../identidade-auditiva-projeto/personagens-vozes/${characterId}.wav`];
    try {
      const url = await this._loadCachedUrl(loader, this.characterVoiceCache, characterId);
      if (url && typeof fetch === 'function') {
        fetch(url).catch(() => {});
      }
      return url;
    } catch {
      return null;
    }
  }

  async _playAudioSrc(
    src,
    { seq, speaker, subtitleText, fallback, language, reading, robozao = false, waitForEnd = false }
  ) {
    if (!this._canPlayVoice() || this.playbackSeq !== seq) return false;
    if (!src || typeof Audio === 'undefined') {
      if (fallback) {
        this.speak(fallback, { language, reading, speaker, subtitleText });
      }
      return false;
    }

    const clip = new Audio(src);
    try {
      if (typeof src === 'string' && !src.startsWith('data:') && !src.startsWith('blob:')) {
        clip.crossOrigin = 'anonymous';
      }
    } catch {
      // Ignore crossOrigin assignment errors
    }

    const connected = soundEngine.connectVoiceElement(clip, { robozao });
    if (!connected) {
      const mix = soundEngine.getMix();
      clip.volume = Math.max(0, Math.min(1, mix.voice * mix.master));
    }

    this.clip = clip;

    let resolveEnded;
    const endedPromise = waitForEnd
      ? new Promise((resolve) => {
          resolveEnded = resolve;
        })
      : null;

    let cleaned = false;
    const cleanup = (endedNormally = false) => {
      if (cleaned) return;
      cleaned = true;
      if (this.clip === clip) {
        this.clip = null;
      }
      if (this.playbackSeq === seq) {
        this._endDuck();
        this._hideSubtitle();
      }
      if (resolveEnded) resolveEnded(endedNormally);
    };

    clip.addEventListener('ended', () => cleanup(true), { once: true });
    clip.addEventListener('pause', () => cleanup(false), { once: true });
    clip.addEventListener('error', () => cleanup(false), { once: true });

    this._startDuck();
    if (subtitleText) {
      this._showSubtitle(speaker, subtitleText);
    }

    try {
      await clip.play();
      if (endedPromise) {
        return await endedPromise;
      }
      return true;
    } catch {
      cleanup(false);
      if (this._canPlayVoice() && this.playbackSeq === seq && fallback) {
        this.speak(fallback, { language, reading, speaker, subtitleText });
      }
      return false;
    }
  }

  async playBoss(boss, fallback, { language = 'pt-BR', subtitleText } = {}) {
    if (!this._canPlayVoice()) return false;
    const bossId = typeof boss === 'string' ? boss : boss?.id;
    const speaker = (typeof boss === 'object' && boss?.name) || bossId || 'Chefão';
    const resolvedSubtitle = subtitleText ?? fallback ?? (typeof boss === 'object' ? boss?.tagline : '');
    const loader = bossId
      ? bossVoiceLoaders[`../../../identidade-auditiva-projeto/chefoes-vozes/${bossId}.wav`]
      : null;

    if (!loader) {
      return this.speak(fallback, { language, speaker, subtitleText: resolvedSubtitle });
    }

    this.stop();
    const seq = this.playbackSeq;

    try {
      const src = await this._loadCachedUrl(loader, this.bossVoiceCache, bossId);
      if (!this._canPlayVoice() || this.playbackSeq !== seq) return false;
      if (!src) {
        return this.speak(fallback, { language, speaker, subtitleText: resolvedSubtitle });
      }
      return await this._playAudioSrc(src, {
        seq,
        speaker,
        subtitleText: resolvedSubtitle,
        fallback,
        language
      });
    } catch {
      if (this._canPlayVoice() && this.playbackSeq === seq) {
        return this.speak(fallback, { language, speaker, subtitleText: resolvedSubtitle });
      }
      return false;
    }
  }

  async playCharacter(characterId, fallback, { language = 'pt-BR', subtitleText } = {}) {
    if (!this._canPlayVoice()) return false;
    const id = typeof characterId === 'string' ? characterId : characterId?.id;
    const speaker = (typeof characterId === 'object' && characterId?.label) || id || 'Competidor';
    const resolvedSubtitle = subtitleText ?? fallback ?? '';
    const loader = id
      ? characterVoiceLoaders[`../../../identidade-auditiva-projeto/personagens-vozes/${id}.wav`]
      : null;

    if (!loader) {
      return this.speak(fallback, { language, speaker, subtitleText: resolvedSubtitle });
    }

    this.stop();
    const seq = this.playbackSeq;

    try {
      const src = await this._loadCachedUrl(loader, this.characterVoiceCache, id);
      if (!this._canPlayVoice() || this.playbackSeq !== seq) return false;
      if (!src) {
        return this.speak(fallback, { language, speaker, subtitleText: resolvedSubtitle });
      }
      return await this._playAudioSrc(src, {
        seq,
        speaker,
        subtitleText: resolvedSubtitle,
        fallback,
        language
      });
    } catch {
      if (this._canPlayVoice() && this.playbackSeq === seq) {
        return this.speak(fallback, { language, speaker, subtitleText: resolvedSubtitle });
      }
      return false;
    }
  }

  hasCue({ lang = 'pt', speaker = 'narrador', lineId } = {}) {
    return Boolean(resolveDubbingLoader({ lang, speaker, lineId }));
  }

  _findDubbingMatches({ speaker = '', phase = '', prefix = '' } = {}) {
    if (!speaker || !phase || !prefix) return [];
    const cleanSpeaker = String(speaker).toLowerCase().replace(/^\/+|\/+$/g, '');
    const cleanPhase = String(phase).toLowerCase().replace(/^\/+|\/+$/g, '');
    const cleanPrefix = String(prefix).toLowerCase();
    const needle = `/dublagem/${cleanSpeaker}/${cleanPhase}/${cleanPrefix}-`;
    return Object.entries(dubbingVoiceLoaders).filter(([filePath]) =>
      filePath.toLowerCase().includes(needle) && filePath.toLowerCase().endsWith('.wav')
    );
  }

  hasDubbing({ speaker = '', phase = '', prefix = '' } = {}) {
    return this._findDubbingMatches({ speaker, phase, prefix }).length > 0;
  }

  async playDubbing({
    speaker = '',
    phase = '',
    prefix = '',
    displaySpeaker = '',
    subtitleText = '',
    fallbackText = '',
    language = 'pt-BR'
  } = {}) {
    if (!this._canPlayVoice()) return false;
    const matches = this._findDubbingMatches({ speaker, phase, prefix });
    if (matches.length === 0) return false;

    const historyKey = `${speaker}:${phase}:${prefix}`;
    const lastPath = this._lastDubbingTake.get(historyKey);
    const pool = matches.length > 1 ? matches.filter(([p]) => p !== lastPath) : matches;
    const [pickedPath, loader] = pool[Math.floor(Math.random() * pool.length)] || matches[0];
    this._lastDubbingTake.set(historyKey, pickedPath);

    this.stop();
    const seq = this.playbackSeq;

    try {
      const src = await this._loadCachedUrl(loader, this.dubbingVoiceCache, pickedPath);
      if (!this._canPlayVoice() || this.playbackSeq !== seq || !src) return false;
      return await this._playAudioSrc(src, {
        seq,
        speaker: displaySpeaker || speaker || 'Narrador',
        subtitleText: subtitleText || fallbackText || '',
        fallback: fallbackText || '',
        language: resolveSpeechLang(language)
      });
    } catch {
      return false;
    }
  }

  async playCue({ lang = 'pt', speaker = 'narrator', lineId, fallbackText = '', reading = false } = {}) {
    if (!this._canPlayVoice()) return false;
    const speechLang = resolveSpeechLang(lang);
    const loader = resolveDubbingLoader({ lang, speaker, lineId });

    if (!loader) {
      return this.speak(fallbackText, {
        language: speechLang,
        reading,
        speaker: speaker || 'Narrador',
        subtitleText: fallbackText
      });
    }

    this.stop();
    const seq = this.playbackSeq;
    const cacheKey = `${lang}:${speaker}:${lineId}`;

    try {
      const src = await this._loadCachedUrl(loader, this.dubbingVoiceCache, cacheKey);
      if (!this._canPlayVoice() || this.playbackSeq !== seq) return false;
      if (!src) {
        return this.speak(fallbackText, {
          language: speechLang,
          reading,
          speaker: speaker || 'Narrador',
          subtitleText: fallbackText
        });
      }
      return await this._playAudioSrc(src, {
        seq,
        speaker: speaker || 'Narrador',
        subtitleText: fallbackText,
        fallback: fallbackText,
        language: speechLang,
        reading
      });
    } catch {
      if (this._canPlayVoice() && this.playbackSeq === seq) {
        return this.speak(fallbackText, {
          language: speechLang,
          reading,
          speaker: speaker || 'Narrador',
          subtitleText: fallbackText
        });
      }
      return false;
    }
  }

  prefetchRobozaoQuestion(text, lang = 'pt') {
    if (!this._robozaoEnabled || !text || typeof fetch !== 'function') return;
    const url = buildRobozaoUrl(text, lang);
    if (!url) return;
    fetch(url).catch(() => {});
  }

  /**
   * Lê uma pergunta usando o esquema "Puck chama o Robozão":
   * - Se Robozão estiver DESATIVADO (Modo Palco): toca só a chamada do Puck (se houver) e deixa leitura visual.
   * - Se Robozão estiver ATIVADO: pré-carrega Edge TTS em paralelo enquanto o Puck chama -> bip-bop! -> Robozão lê.
   */
  async playRobozaoQuestion(
    text,
    { lang = 'pt', speechLang = 'pt-BR', introCue = null, speaker = '🤖 Robozão' } = {}
  ) {
    if (!this._canPlayVoice() || !text) return false;

    this.stop();
    const seq = this.playbackSeq;
    const resolvedSpeechLang = resolveSpeechLang(speechLang || lang);

    // Se Robozão estiver desativado (Modo Palco), toca apenas o cue gravado do Puck (se houver)
    if (!this._robozaoEnabled) {
      if (introCue?.id) {
        const loader = resolveDubbingLoader({ lang: 'pt', speaker: 'narrador', lineId: introCue.id });
        if (loader) {
          try {
            const src = await this._loadCachedUrl(loader, this.dubbingVoiceCache, `pt:narrador:${introCue.id}`);
            if (src && this._canPlayVoice() && this.playbackSeq === seq) {
              return await this._playAudioSrc(src, {
                seq,
                speaker: 'Narrador',
                subtitleText: introCue.text || ''
              });
            }
          } catch {
            // Silent fallback to visual reading
          }
        }
      }
      return false;
    }

    const ttsUrl = buildRobozaoUrl(text, lang);
    // Inicia pré-carregamento do MP3 do Robozão em paralelo enquanto o Puck fala a introdução
    let blobUrlPromise = null;
    if (ttsUrl && typeof fetch === 'function' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      blobUrlPromise = fetch(ttsUrl)
        .then((res) => (res.ok ? res.blob() : null))
        .then((blob) => (blob && blob.size > 256 ? URL.createObjectURL(blob) : null))
        .catch(() => null);
    }

    // 1. Puck chama o Robozão (apenas se houver WAV gravado — nunca usa voz sintética pro Puck)
    if (introCue?.id) {
      const loader = resolveDubbingLoader({ lang: 'pt', speaker: 'narrador', lineId: introCue.id });
      if (loader) {
        try {
          const introSrc = await this._loadCachedUrl(loader, this.dubbingVoiceCache, `pt:narrador:${introCue.id}`);
          if (introSrc && this._canPlayVoice() && this.playbackSeq === seq) {
            await this._playAudioSrc(introSrc, {
              seq,
              speaker: 'Narrador',
              subtitleText: introCue.text || '',
              waitForEnd: true
            });
          }
        } catch {
          // Segue direto pro Robozão
        }
      }
    }

    if (!this._canPlayVoice() || this.playbackSeq !== seq) {
      if (blobUrlPromise) {
        blobUrlPromise.then((u) => { if (u) URL.revokeObjectURL(u); }).catch(() => {});
      }
      return false;
    }

    // 2. Bip-bop de microfone do Robozão abrindo
    soundEngine.playRobozaoBeep();
    await new Promise((r) => setTimeout(r, 170));

    if (!this._canPlayVoice() || this.playbackSeq !== seq) {
      if (blobUrlPromise) {
        blobUrlPromise.then((u) => { if (u) URL.revokeObjectURL(u); }).catch(() => {});
      }
      return false;
    }

    // 3. Robozão lê a pergunta (Edge TTS cacheado no servidor -> filtro interfone de estúdio)
    const blobUrl = blobUrlPromise ? await blobUrlPromise : null;
    if (!this._canPlayVoice() || this.playbackSeq !== seq) {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      return false;
    }

    if (blobUrl) {
      const ok = await this._playAudioSrc(blobUrl, {
        seq,
        speaker,
        subtitleText: text,
        fallback: text,
        language: resolvedSpeechLang,
        reading: true,
        robozao: true,
        waitForEnd: true
      });
      URL.revokeObjectURL(blobUrl);
      return ok;
    }

    // Fallback offline: Web Speech API do navegador
    return this.speak(text, {
      language: resolvedSpeechLang,
      reading: true,
      speaker,
      subtitleText: text
    });
  }

  speak(
    text,
    { language = 'pt-BR', reading = false, subtitle = true, speaker = 'Narrador', subtitleText } = {}
  ) {
    if (!this._canPlayVoice() || !text) return false;
    const displayText = subtitleText ?? text;

    this.stop();
    const seq = this.playbackSeq;

    if (
      typeof window === 'undefined' ||
      !window.speechSynthesis ||
      typeof SpeechSynthesisUtterance === 'undefined'
    ) {
      if (subtitle && this._subtitlesEnabled && displayText) {
        this._showSubtitle(speaker, displayText);
        this._speechSafetyTimer = setTimeout(() => {
          if (this.playbackSeq === seq) this._hideSubtitle();
        }, Math.min(5000, Math.max(1800, displayText.length * 60)));
      }
      return false;
    }

    try {
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = resolveSpeechLang(language);
      utter.rate = reading ? 1.06 : 1.12;
      utter.pitch = reading ? 1.06 : 1.24;

      if (typeof window.speechSynthesis.getVoices === 'function') {
        const chosen = pickBestSpeechVoice(window.speechSynthesis.getVoices(), utter.lang);
        if (chosen) utter.voice = chosen;
      }

      const finish = () => {
        if (this._speechSafetyTimer) {
          clearTimeout(this._speechSafetyTimer);
          this._speechSafetyTimer = null;
        }
        if (this.playbackSeq !== seq) return;
        this._endDuck();
        this._hideSubtitle();
      };

      utter.onstart = () => {
        if (this.playbackSeq !== seq) return;
        this._startDuck();
        if (subtitle) {
          this._showSubtitle(speaker, displayText);
        }
      };
      utter.onend = finish;
      utter.onerror = finish;

      this._startDuck();
      if (subtitle) {
        this._showSubtitle(speaker, displayText);
      }

      const fallbackMs = Math.max(5500, Math.min(22000, String(text).length * 165));
      this._speechSafetyTimer = setTimeout(finish, fallbackMs);

      window.speechSynthesis.speak(utter);
      return true;
    } catch {
      this._endDuck();
      this._hideSubtitle();
      return false;
    }
  }
}

export const voiceHost = new VoiceHost();
export { VoiceHost };
