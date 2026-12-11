import React, { useEffect, useId, useRef, useState } from 'react';
import { Bot, Captions, Headphones, SlidersHorizontal, Smartphone, X } from 'lucide-react';
import { useI18n } from '../../context/I18nContext.jsx';
import { AUDIO_BUSES } from '../../utils/audioMixerMath.js';
import { soundEngine } from '../../utils/soundEngine.js';
import { voiceHost } from '../../utils/voiceHost.js';

export const REMOTE_AUDIO_STORAGE_KEY = 'qdc.remoteAudio';

export function readRemoteAudioEnabled() {
  if (typeof localStorage === 'undefined') return false;
  try {
    const raw = localStorage.getItem(REMOTE_AUDIO_STORAGE_KEY);
    return raw === 'true' || raw === '1';
  } catch {
    return false;
  }
}

export function writeRemoteAudioEnabled(enabled) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(REMOTE_AUDIO_STORAGE_KEY, String(Boolean(enabled)));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function AudioMixerPopover({
  mode = 'tv',
  triggerClassName = '',
  onRemoteModeChange
}) {
  const { t } = useI18n();
  const dialogId = useId();
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const firstControlRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [mix, setMix] = useState(() => soundEngine.getMix());
  const [lobbyTrack, setLobbyTrack] = useState(() => soundEngine.getLobbyTrack());
  const [subtitlesOn, setSubtitlesOn] = useState(() => voiceHost.getSubtitlesEnabled());
  const [robozaoOn, setRobozaoOn] = useState(() => voiceHost.getRobozaoEnabled());
  const [phoneSoundOn, setPhoneSoundOn] = useState(() => soundEngine.isPhoneSoundEnabled());
  const [remoteModeOn, setRemoteModeOn] = useState(
    () => readRemoteAudioEnabled() || soundEngine.getRole() === 'remote'
  );

  // Sync fresh state whenever popover opens
  useEffect(() => {
    if (!open) return;
    setMix(soundEngine.getMix());
    setLobbyTrack(soundEngine.getLobbyTrack());
    setSubtitlesOn(voiceHost.getSubtitlesEnabled());
    setRobozaoOn(voiceHost.getRobozaoEnabled());
    setPhoneSoundOn(soundEngine.isPhoneSoundEnabled());
    setRemoteModeOn(readRemoteAudioEnabled() || soundEngine.getRole() === 'remote');
  }, [open]);

  // Focus first control on open & close cleanly on Escape or outside pointerdown
  useEffect(() => {
    if (!open) return undefined;

    const focusTimer = setTimeout(() => {
      firstControlRef.current?.focus();
    }, 0);

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handlePointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('pointerdown', handlePointerDown, true);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('pointerdown', handlePointerDown, true);
    };
  }, [open]);

  const handleToggleOpen = () => {
    soundEngine.unlock();
    soundEngine.playClick();
    setOpen((prev) => !prev);
  };

  const handleBusChange = (bus, rawValue) => {
    const val = Number(rawValue);
    soundEngine.unlock();
    const updated = soundEngine.setChannelVolume(bus, val);
    setMix(updated);
  };

  const handleSubtitlesToggle = (checked) => {
    const next = voiceHost.setSubtitlesEnabled(checked);
    setSubtitlesOn(next);
    soundEngine.playClick();
  };

  const handleRobozaoToggle = (checked) => {
    const next = voiceHost.setRobozaoEnabled(checked);
    setRobozaoOn(next);
    if (next) {
      soundEngine.playRobozaoBeep();
    } else {
      soundEngine.playClick();
    }
  };

  const handlePhoneSoundToggle = (checked) => {
    soundEngine.unlock();
    const next = soundEngine.setPhoneSoundEnabled(checked);
    setPhoneSoundOn(next);
    if (next) {
      soundEngine.playMicroSfx('click');
    }
  };

  const handleRemoteModeToggle = (checked) => {
    const next = Boolean(checked);
    soundEngine.unlock();
    writeRemoteAudioEnabled(next);
    soundEngine.setRole(next ? 'remote' : 'phone');
    setRemoteModeOn(next);
    onRemoteModeChange?.(next);
    soundEngine.playMicroSfx('click');
  };

  const resolvedTriggerClass =
    triggerClassName ||
    'p-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white cursor-pointer transition';

  return (
    <div ref={containerRef} className="relative inline-flex items-center">
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggleOpen}
        title={t('audio.mixerTitle')}
        aria-label={t('audio.openMixerAria')}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls={open ? dialogId : undefined}
        className={`${resolvedTriggerClass} focus-visible:ring-2 focus-visible:ring-[var(--gold-show)]`}
      >
        <SlidersHorizontal size={18} aria-hidden="true" />
      </button>

      {open && (
        <div
          id={dialogId}
          role="dialog"
          aria-modal="false"
          aria-label={t('audio.mixerTitle')}
          className="studio-panel absolute end-0 top-full z-50 mt-2 w-72 sm:w-80 rounded-2xl border-2 border-[var(--studio-border)] p-4 text-start shadow-2xl"
        >
          <div className="mb-3 flex items-center justify-between gap-2 border-b border-[var(--studio-border)] pb-2.5">
            <div className="flex items-center gap-2 text-sm font-black text-[var(--gold-show)]">
              <SlidersHorizontal size={16} aria-hidden="true" />
              <span>{t('audio.mixerTitle')}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                triggerRef.current?.focus();
              }}
              aria-label={t('close')}
              className="inline-flex size-8 items-center justify-center rounded-lg border border-[var(--studio-border)] bg-white/5 text-[var(--studio-text)] hover:bg-white/15 cursor-pointer"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          {mode === 'tv' ? (
            <div className="space-y-3">
              <div className="space-y-2.5">
                {AUDIO_BUSES.map((bus, idx) => {
                  const pct = Math.round((mix[bus] ?? 0) * 100);
                  const label = t(`audio.${bus}`);
                  return (
                    <label key={bus} className="block space-y-1 text-xs font-bold text-[var(--studio-text)]">
                      <span className="flex items-center justify-between gap-2">
                        <span>{label}</span>
                        <span className="tabular-nums font-black text-[var(--gold-show)]">{pct}%</span>
                      </span>
                      <input
                        ref={idx === 0 ? firstControlRef : undefined}
                        type="range"
                        min={0}
                        max={1}
                        step={0.01}
                        value={mix[bus] ?? 0}
                        aria-label={label}
                        onChange={(e) => handleBusChange(bus, e.target.value)}
                        className="w-full cursor-pointer accent-[var(--gold-show)]"
                      />
                    </label>
                  );
                })}
              </div>

              <div className="rounded-xl border border-[var(--studio-border)] bg-black/35 px-3 py-2.5">
                <div className="mb-1.5 text-xs font-extrabold text-[var(--studio-text)]">
                  🎵 Trilha do Menu / Lobby
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setLobbyTrack(soundEngine.setLobbyTrack('lobby2'))}
                    className={`rounded-lg border px-2 py-1.5 text-xs font-black transition cursor-pointer ${
                      lobbyTrack === 'lobby2'
                        ? 'border-[var(--gold-show)] bg-amber-500/20 text-[var(--gold-show)]'
                        : 'border-[var(--studio-border)] bg-white/5 text-[var(--studio-muted)] hover:text-white'
                    }`}
                  >
                    🎺 Fanfarra
                  </button>
                  <button
                    type="button"
                    onClick={() => setLobbyTrack(soundEngine.setLobbyTrack('lobby1'))}
                    className={`rounded-lg border px-2 py-1.5 text-xs font-black transition cursor-pointer ${
                      lobbyTrack === 'lobby1'
                        ? 'border-[var(--neon-cyan)] bg-cyan-500/20 text-[var(--neon-cyan)]'
                        : 'border-[var(--studio-border)] bg-white/5 text-[var(--studio-muted)] hover:text-white'
                    }`}
                  >
                    📺 Groove
                  </button>
                </div>
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[var(--studio-border)] bg-black/35 px-3 py-2.5">
                <input
                  type="checkbox"
                  checked={subtitlesOn}
                  onChange={(e) => handleSubtitlesToggle(e.target.checked)}
                  className="mt-0.5 size-4 shrink-0 accent-[var(--gold-show)]"
                />
                <span className="min-w-0 flex-1 text-xs">
                  <strong className="flex items-center gap-1.5 font-extrabold text-[var(--studio-text)]">
                    <Captions size={15} className="text-[var(--neon-cyan)]" aria-hidden="true" />
                    <span>{t('audio.subtitlesToggle')}</span>
                  </strong>
                  <small className="mt-0.5 block text-xs text-[var(--studio-muted)]">
                    {t('audio.subtitlesDesc')}
                  </small>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[var(--studio-border)] bg-black/35 px-3 py-2.5">
                <input
                  type="checkbox"
                  checked={robozaoOn}
                  onChange={(e) => handleRobozaoToggle(e.target.checked)}
                  className="mt-0.5 size-4 shrink-0 accent-[var(--gold-show)]"
                />
                <span className="min-w-0 flex-1 text-xs">
                  <strong className="flex items-center gap-1.5 font-extrabold text-[var(--studio-text)]">
                    <Bot size={15} className="text-[var(--gold-show)]" aria-hidden="true" />
                    <span>Robozão lê as perguntas</span>
                  </strong>
                  <small className="mt-0.5 block text-xs text-[var(--studio-muted)]">
                    Ligado: Robozão da produção lê em voz alta. Desligado: Modo Palco (leitura visual).
                  </small>
                </span>
              </label>
            </div>
          ) : (
            <div className="space-y-3">
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[var(--studio-border)] bg-black/35 px-3 py-2.5">
                <span className="flex items-center gap-2 text-xs font-extrabold text-[var(--studio-text)]">
                  <Smartphone size={15} className="text-[var(--gold-show)]" aria-hidden="true" />
                  <span>{t('audio.phoneSoundToggle')}</span>
                </span>
                <input
                  ref={firstControlRef}
                  type="checkbox"
                  checked={phoneSoundOn}
                  onChange={(e) => handlePhoneSoundToggle(e.target.checked)}
                  className="size-4 shrink-0 accent-[var(--gold-show)]"
                />
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[var(--studio-border)] bg-black/35 px-3 py-2.5">
                <input
                  type="checkbox"
                  checked={remoteModeOn}
                  onChange={(e) => handleRemoteModeToggle(e.target.checked)}
                  className="mt-0.5 size-4 shrink-0 accent-[var(--gold-show)]"
                />
                <span className="min-w-0 flex-1 text-xs">
                  <strong className="flex items-center gap-1.5 font-extrabold text-[var(--studio-text)]">
                    <Headphones size={15} className="text-[var(--neon-cyan)]" aria-hidden="true" />
                    <span>{t('audio.remoteModeToggle')}</span>
                  </strong>
                  <small className="mt-0.5 block text-xs text-[var(--studio-muted)]">
                    {t('audio.remoteModeDesc')}
                  </small>
                </span>
              </label>

              <p className="rounded-xl border border-[var(--studio-border)] bg-black/25 px-3 py-2 text-xs font-bold text-[var(--studio-muted)]">
                {t('audio.tvOnlyHint')}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
