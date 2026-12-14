import { ShowOptions } from '../common/ShowPanel.jsx';
import { useEffect, useState } from 'react';
import { BookOpen, Bot, ChevronDown, CircleGauge, Copy, EyeOff, Flame, KeyRound, Layers, Mic, MicOff, Play, QrCode, SlidersHorizontal, Sparkles, Trophy, Upload, UserPlus, Users, Volume2, VolumeX, X, Zap } from 'lucide-react';
import { useI18n } from '../../context/I18nContext.jsx';
import { AvatarArt } from '../common/AvatarArt.jsx';
import { AudioMixerPopover } from '../common/AudioMixerPopover.jsx';
import { LanguageSelector } from '../common/LanguageSelector.jsx';
import { AVATARS, CHARACTERS_BY_ID } from '../../utils/avatars.js';
import {
  computeUnlockedPackages,
  getNextPendingPackage,
  getOrCreateHostDeviceId,
  loadHostProgress,
  PACKAGE_ORDER
} from '../../utils/hostProgress.js';
import { MenuBack, MenuFrame, MenuStatus } from './MenuFrame.jsx';

export function HostLobby({
  room, invite, hostEntry, audio, status, hostProgress: hostProgressProp, onBack, onAddBot, onRemovePlayer, onStart, onSettings, onImport, onGeminiSave
}) {
  const { tTheme, t, setLanguage, reduceFx, setReduceFx } = useI18n();
  const [copied, setCopied] = useState('');
  const [geminiKey, setGeminiKey] = useState('');
  const { code, players, settings } = room;
  const [title, setTitle] = useState(settings.showName || '');
  const toggleStream = () => {
    setCopied('');
    const streamer = !settings.streamer;
    try { localStorage.setItem('qdc.streamer', String(streamer)); } catch {}
    onSettings({ streamer });
  };
  const sendInvite = () => {
    const message = [settings.showName || t('common.brandName'), t('lobby.roomInvite'), address].join(' · ');
    window.open('https://wa.me/?text=' + encodeURIComponent(message), '_blank', 'noopener,noreferrer');
  };
  const hostProgress = hostProgressProp || loadHostProgress();
  const unlockedPackages = computeUnlockedPackages(hostProgress);
  const nextPendingPkg = getNextPendingPackage(hostProgress);

  useEffect(() => {
    getOrCreateHostDeviceId();
  }, []);

  const occupied = new Set(players.map((player) => player.characterId ?? player.avatar));
  const isOccupied = (avatar) => CHARACTERS_BY_ID.has(avatar.id) && occupied.has(avatar.id);
  const address = invite.joinUrl || `${window.location.origin}/?code=${code}`;
  const activeCount = players.filter((player) => player.connected || player.isBot).length;
  const reservedCount = players.length - activeCount;
  const canStart = settings.teams ? [4, 6, 8].includes(activeCount) : activeCount >= 2;

  const presets = [
    {
      id: 'fast',
      icon: Zap,
      title: t('lobby.presets.fastTitle'),
      detail: t('lobby.presets.fastDetailNoLegendary', null, '1.000 pts · 15 s · sem Eventos Lendários')
    },
    { id: 'standard', icon: CircleGauge, title: t('lobby.presets.standardTitle'), detail: t('lobby.presets.standardDetail') },
    { id: 'marathon', icon: Flame, title: t('lobby.presets.marathonTitle'), detail: t('lobby.presets.marathonDetail') }
  ];

  const deckModes = [
    {
      id: 'ladder',
      icon: Layers,
      title: t('lobby.deckMode.ladder', null, 'Escada Progressiva'),
      detail: t(
        'ux.ladderDesc',
        null,
        'Comece com poucas cartas e desbloqueie novos efeitos durante e entre partidas.'
      )
    },
    {
      id: 'classic_18',
      icon: BookOpen,
      title: t('lobby.deckMode.classic_18', null, 'Clássico (18)'),
      detail: t('lobby.deckMode.classic_18Desc', null, 'Foco total nas 18 cartas essenciais do jogo base.')
    },
    {
      id: 'chaos_total_63',
      icon: Sparkles,
      title: t('lobby.deckMode.chaos_total_63', null, 'Caos Total (63)'),
      detail: t(
        'lobby.deckMode.chaos_total_63Desc',
        null,
        'Todas as 48 normais + 15 lendárias abertas desde a Rodada 1.'
      )
    }
  ];

  const activeDeckMode = settings.deckMode || 'ladder';
  const nightCupEnabled = settings.nightCup !== false;
  const rematchSkipVeto = Boolean(settings.rematchSkipVeto);
  const partyModeUnlockAll = Boolean(settings.partyModeUnlockAll);
  const underdogAssistEnabled = settings.underdogAssist !== false;
  const vetoPoolSize = Number.isInteger(settings.vetoPoolSize) ? settings.vetoPoolSize : 8;
  const allowedDifficulties =
    Array.isArray(settings.allowedDifficulties) && settings.allowedDifficulties.length > 0
      ? settings.allowedDifficulties
      : [1, 2, 3, 4, 5];
  const DIFFICULTY_OPTIONS = [
    { level: 1, stars: '1★', label: 'Muito Fácil' },
    { level: 2, stars: '2★', label: 'Fácil' },
    { level: 3, stars: '3★', label: 'Médio' },
    { level: 4, stars: '4★', label: 'Difícil' },
    { level: 5, stars: '5★', label: 'Insano' }
  ];
  const handleToggleDifficulty = (level) => {
    const exists = allowedDifficulties.includes(level);
    if (exists && allowedDifficulties.length <= 1) return;
    const next = exists
      ? allowedDifficulties.filter((d) => d !== level)
      : [...allowedDifficulties, level].sort((a, b) => a - b);
    onSettings({ allowedDifficulties: next });
  };
  const packagePct = Math.round((unlockedPackages.length / PACKAGE_ORDER.length) * 100);

  const adjustments = [
    { id: 'targetScore', label: t('lobby.targetScoreLabel'), unit: ` ${t('lobby.unitPts')}`, min: 500, max: 5000, step: 100 },
    { id: 'questionTime', label: t('lobby.questionTimeLabel'), unit: ` ${t('lobby.unitSec')}`, min: 10, max: 40, step: 5 },
    { id: 'merchantInterval', label: t('lobby.merchantIntervalLabel'), unit: ` ${t('lobby.unitRounds')}`, min: 1, max: 6, step: 1 },
    { id: 'bossInterval', label: t('lobby.bossIntervalLabel'), unit: ` ${t('lobby.unitRounds')}`, min: 0, max: 8, step: 1 }
  ];

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(t('lobby.codeCopied'));
    } catch {
      setCopied(settings.streamer ? t('error') : t('lobby.roomCodeAria', { code }));
    }
  };

  const handleRoomLanguageChange = (nextLang) => {
    setLanguage(nextLang);
    onSettings({ language: nextLang });
  };

  return (
    <MenuFrame onBack={onBack} actions={<>
      <button type="button" className="caos-icon-button" title={t('common.soundEffects')} aria-label={t('common.soundEffects')} aria-pressed={!audio.muted} onClick={audio.toggleSound}>
        {audio.muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
      </button>
      <button type="button" className="caos-icon-button" title={t('common.hostVoice')} aria-label={t('common.hostVoice')} aria-pressed={audio.voiceOn} onClick={audio.toggleVoice}>
        {audio.voiceOn ? <Mic size={18} /> : <MicOff size={18} />}
      </button>
      <AudioMixerPopover mode="tv" triggerClassName="caos-icon-button" />
    </>}>
      <main className="caos-wrap caos-host">
        <MenuBack onBack={onBack} />
        <div className="caos-page-heading">
          <div className="caos-section-heading"><h1>{settings.showName || t('lobby.waitingTitle')}</h1><p>{t('lobby.waitingSubtitle')}</p></div>
          <MenuStatus ready>{t('lobby.roomOpen')}</MenuStatus>
        </div>
        <div className="caos-lobby-grid">
          <section className="caos-panel caos-invite" aria-labelledby="invite-title">
            <div className="caos-panel-heading"><KeyRound size={19} /><h2 id="invite-title">{t('lobby.roomInvite')}</h2></div>
            <div className="party-controls">
              <button type="button" className="caos-top-link" aria-pressed={settings.streamer} onClick={toggleStream}>
                <EyeOff size={17} /> {t('party.stream')} {settings.streamer && '✓'}
              </button>
              <button type="button" className="caos-top-link" onClick={sendInvite}>WhatsApp ↗</button>
            </div>
            {settings.streamer ? (
              <div className="party-controls">
                <strong>{t('party.hidden')}</strong>
                <button type="button" className="caos-top-link" onClick={copyCode}>{copied || t('lobby.copyCode')}</button>
              </div>
            ) : <>
            <div className="caos-invite-grid">
              <div className="caos-invite-code">
                <span>{t('lobby.roomCode')}</span>
                <strong>{code}</strong>
                <button type="button" className="caos-top-link" onClick={copyCode}><Copy size={15} /> {copied || t('lobby.copyCode')}</button>
                <span className="caos-sr-only" role="status">{copied}</span>
              </div>
              {invite.qrUrl ? <img className="caos-qr" src={invite.qrUrl} alt={t('lobby.qrAlt')} />
                : <div className="caos-qr-placeholder" role="img" aria-label={t('lobby.generatingQr')}><QrCode size={44} aria-hidden="true" /></div>}
            </div>
             <a className="caos-invite-link" href={address} target="_blank" rel="noreferrer">{address}</a>
            </>}
             <div className="caos-lobby-start">
               <div>
                 <strong>{activeCount}/8 · {t('lobby.participantsTitle')}</strong>
                 {reservedCount > 0 && <p>{t('lobby.reservedSeats', { count: reservedCount })}</p>}
                 <p role="status">{status || (settings.teams && !canStart ? t('show.rules') : canStart ? t('lobby.readyHint') : t('lobby.minPlayersHint'))}</p>
               </div>
               <button type="button" className="caos-button caos-primary" onClick={onStart} disabled={!canStart}>
                 <Play size={18} fill="currentColor" /> {t('lobby.startGame')}
               </button>
             </div>
          </section>

          <section className="caos-panel caos-roster" aria-labelledby="roster-title">
            <div className="caos-panel-heading">
              <Users size={19} /><h2 id="roster-title">{t('lobby.participantsTitle')} <small>{activeCount}/8</small></h2>
              <button type="button" className="caos-top-link" onClick={onAddBot} disabled={players.length >= 8}><Bot size={17} /> {t('lobby.addBotBtn')}</button>
            </div>
            {players.length === 0 ? (
              <p className="caos-empty">{t('lobby.emptyParticipants')}</p>
            ) : (
              <ul className="caos-roster-list">
                {players.map((player) => (
                  <li key={player.id}>
                    <AvatarArt character={player} className="caos-roster-art" />
                    <div>
                      <strong title={player.name}>{player.team && <span className="team-tag" data-team={player.team}>{player.team}</span>}{player.name}</strong>
                      <small>
                        {player.isBot
                          ? `${t('lobby.botMemeBadge')}${
                              player.botArchetype
                                ? ` · ${t(`bots.archetypes.${player.botArchetype}`, null, player.botArchetype)}`
                                : ''
                            }`
                          : player.connected
                            ? t('lobby.inRoomBadge')
                            : t('lobby.offlineBadge')}
                      </small>
                    </div>
                    {!player.connected && !player.isBot ? (
                      <button
                        type="button"
                        className="caos-top-link caos-release-seat"
                        aria-label={`${t('lobby.releaseSeat')} · ${player.name}`}
                        onClick={() => onRemovePlayer(player.id, true)}
                      >
                        {t('lobby.releaseSeat')}
                      </button>
                    ) : (
                      <button type="button" className="caos-icon-button" aria-label={t('lobby.removePlayerAria', { name: player.name })} onClick={() => onRemovePlayer(player.id)}><X size={17} /></button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {hostEntry.player ? (
              <p className="caos-host-playing"><UserPlus size={17} /> {t('lobby.hostPlayingAs', { name: hostEntry.player.name })}</p>
            ) : (
              <details className="caos-options">
                <summary><span><UserPlus size={17} /> {t('lobby.playOnThisScreen')}</span><ChevronDown size={17} /></summary>
                <form className="caos-host-entry" onSubmit={hostEntry.onJoin}>
                  <label className="caos-label">{t('lobby.yourNickname')}
                    <input className="caos-input" type="text" maxLength={18} placeholder={t('lobby.hostNicknamePlaceholder')} value={hostEntry.name}
                      onChange={(event) => hostEntry.setName(event.target.value)} />
                  </label>
                  <div className="caos-host-characters" role="group" aria-label={t('lobby.chooseCharacter')}>
                    {AVATARS.map((avatar) => (
                      <button type="button" className="caos-character" key={avatar.id} title={avatar.label}
                        aria-label={avatar.label} aria-pressed={hostEntry.avatar.id === avatar.id} disabled={isOccupied(avatar)}
                        onClick={() => hostEntry.setAvatar(avatar)}>
                        <AvatarArt character={avatar} className="caos-character-art" lazy />
                      </button>
                    ))}
                  </div>
                  <button type="submit" className="caos-button caos-secondary" disabled={isOccupied(hostEntry.avatar)}>{t('lobby.joinAsHostBtn')}</button>
                </form>
              </details>
            )}
          </section>

          <section className="caos-panel caos-config" aria-labelledby="config-title">
            <div className="caos-panel-heading"><SlidersHorizontal size={19} /><h2 id="config-title">{t('lobby.matchConfig')}</h2></div>
            <ShowOptions room={room} change={onSettings} />
            <div className="party-settings">
              <label className="caos-label">{t('party.title')}
                <input className="caos-input" maxLength={32} placeholder={t('common.brandName')}
                  value={title} onChange={e => setTitle(e.target.value)}
                  onBlur={() => { if (title.trim() !== settings.showName) onSettings({ showName: title }); }}
                  onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
              </label>
              <label className="caos-label">{t('party.pack')}
                <select className="caos-input" value={settings.pack || 'all'} onChange={e => onSettings({ pack: e.target.value })}>
                  {['all', 'pop', 'world', 'science', 'weekend'].map(id =>
                    <option key={id} value={id}>{t('party.' + id)}</option>)}
                </select>
              </label>
            </div>
            {settings.pack !== 'all' && <p className="caos-lang-hint">{room.themes.map(tTheme).join(' · ')}</p>}
            <LanguageSelector
              id="host-room-lang"
              variant="panel"
              value={settings.language || room.language || 'pt'}
              onChange={handleRoomLanguageChange}
              label={t('lobby.roomLanguage')}
            />
            <p className="caos-lang-hint -mt-2 mb-3">{t('lobby.roomLanguageHint')}</p>
            <div className="caos-presets">
              {presets.map(({ id, icon: Icon, title, detail }) => (
                <button type="button" key={id} className="caos-preset" aria-pressed={settings.preset === id} onClick={() => onSettings({ preset: id })}>
                  <Icon size={22} />
                  <strong>{title}</strong>
                  <small>{detail}</small>
                </button>
              ))}
            </div>

            <div className="mb-3">
              <div className="mb-1.5 text-xs font-extrabold text-[var(--caos-muted)]">
                {t('lobby.deckMode.title', null, 'Modo do Baralho')}
              </div>
              <div className="caos-presets" role="group" aria-label={t('lobby.deckMode.title', null, 'Modo do Baralho')}>
                {deckModes.map(({ id, icon: Icon, title, detail }) => (
                  <button
                    type="button"
                    key={id}
                    className="caos-preset"
                    aria-pressed={activeDeckMode === id}
                    onClick={() => onSettings({ deckMode: id })}
                  >
                    <Icon size={20} />
                    <strong>{title}</strong>
                    <small>{detail}</small>
                  </button>
                ))}
              </div>
              <div className="mt-2 rounded-lg border border-[var(--caos-border)] bg-[#160f21]/80 px-3 py-2">
                <div className="flex items-center justify-between gap-2 text-xs font-bold text-[var(--caos-muted)]">
                  <span>
                    {nextPendingPkg
                      ? t(
                          'lobby.deckMode.nextPackage',
                          {
                            pkg: t(`packages.${nextPendingPkg.id}`, null, nextPendingPkg.id),
                            req: t(nextPendingPkg.reqKey, null, nextPendingPkg.reqFallback)
                          },
                          `Próximo pacote: ${nextPendingPkg.id}`
                        )
                      : t('lobby.deckMode.allUnlocked', null, 'Todos os pacotes da Escada desbloqueados!')}
                  </span>
                  <span className="tabular-nums text-[var(--caos-gold)]">
                    {unlockedPackages.length}/{PACKAGE_ORDER.length}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-black/50">
                  <div
                    className="race-bar h-full rounded-full bg-[var(--caos-gold)]"
                    style={{ width: `${packagePct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="mb-3 rounded-xl border border-[var(--caos-border)] bg-[#160f21]/70 px-3 py-2.5">
              <div className="mb-2 flex items-center justify-between gap-2 text-xs">
                <strong className="font-extrabold text-[var(--caos-text)]">
                  Níveis de dificuldade das perguntas
                </strong>
                <span className="font-bold text-[var(--caos-muted)] tabular-nums">
                  {allowedDifficulties.length}/5 ativos
                </span>
              </div>
              <div
                className="flex flex-wrap gap-1.5"
                role="group"
                aria-label="Níveis de dificuldade das perguntas"
              >
                {DIFFICULTY_OPTIONS.map(({ level, stars, label }) => {
                  const active = allowedDifficulties.includes(level);
                  const isLastActive = active && allowedDifficulties.length === 1;
                  return (
                    <button
                      type="button"
                      key={level}
                      aria-pressed={active}
                      disabled={isLastActive}
                      onClick={() => handleToggleDifficulty(level)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-extrabold transition ${
                        active
                          ? 'border-[var(--caos-gold)] bg-[var(--caos-gold)]/20 text-[var(--caos-gold)] shadow-sm'
                          : 'border-[var(--caos-border)] bg-black/30 text-[var(--caos-muted)] hover:border-white/40 hover:text-[var(--caos-text)]'
                      } ${isLastActive ? 'cursor-not-allowed opacity-90' : 'cursor-pointer'}`}
                    >
                      <span>{stars}</span>
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="mb-3 flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--caos-border)] bg-[#160f21]/70 px-3 py-2.5">
              <input
                type="checkbox"
                className="mt-1 size-4 accent-[var(--caos-gold)]"
                disabled={settings.teams}
                checked={!settings.teams && nightCupEnabled}
                onChange={(event) => onSettings({ nightCup: event.target.checked })}
              />
              <span className="flex-1 text-xs">
                <strong className="flex items-center gap-1.5 font-extrabold text-[var(--caos-text)]">
                  <Trophy size={15} className="text-[var(--caos-gold)]" aria-hidden="true" />
                  {t('cup.toggleLabel', null, 'Copa da Noite (Melhor de 3)')}
                </strong>
                <small className="mt-0.5 block text-[var(--caos-muted)]">
                  {t('cup.toggleDesc', null, 'Acumula vitórias e prêmios entre revanches sem voltar ao Lobby.')}
                </small>
              </span>
            </label>

            <label className="mb-3 flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--caos-border)] bg-[#160f21]/70 px-3 py-2.5">
              <input
                type="checkbox"
                className="mt-1 size-4 accent-[var(--caos-gold)]"
                checked={Boolean(reduceFx)}
                onChange={(event) => setReduceFx(event.target.checked)}
              />
              <span className="flex-1 text-xs">
                <strong className="flex items-center gap-1.5 font-extrabold text-[var(--caos-text)]">
                  <EyeOff size={15} className="text-[var(--caos-lilac)]" aria-hidden="true" />
                  {t('a11y.reduceFxToggle', null, 'Reduzir efeitos')}
                </strong>
                <small className="mt-0.5 block text-[var(--caos-muted)]">
                  {t('a11y.reduceFxDesc', null, 'Desativa animações intensas, flashes e inclinações 3D.')}
                </small>
              </span>
            </label>

            <details className="caos-options">
              <summary><span><SlidersHorizontal size={17} /> {t('lobby.adjustRules')}</span><ChevronDown size={17} /></summary>
              <div className="caos-ranges">
                {adjustments.map(({ id, label, unit, ...range }) => (
                  <label key={id}>
                    <span>{label} <strong>{id === 'bossInterval' && settings[id] === 0 ? t('common.disabled') : `${settings[id]}${unit}`}</strong></span>
                    <input type="range" {...range} value={settings[id]} onChange={(event) => onSettings({ [id]: event.target.value })} />
                  </label>
                ))}
              </div>
              <div className="grid gap-2.5 border-t border-[var(--caos-border)] p-3">
                <label className="flex cursor-pointer items-start gap-3 text-xs">
                  <input
                    type="checkbox"
                    className="mt-0.5 size-4 accent-[var(--caos-gold)]"
                    checked={partyModeUnlockAll}
                    onChange={(event) => onSettings({ partyModeUnlockAll: event.target.checked })}
                  />
                  <span>
                    <strong className="block font-extrabold text-[var(--caos-text)]">
                      {t('lobby.deckMode.partyModeToggle', null, 'Modo Festa (Liberar Tudo)')}
                    </strong>
                    <small className="text-[var(--caos-muted)]">
                      {t('lobby.deckMode.partyModeDesc', null, 'Libera todos os pacotes da Escada imediatamente sem esperar partidas.')}
                    </small>
                  </span>
                </label>
                <label className="flex cursor-pointer items-center gap-3 text-xs">
                  <input
                    type="checkbox"
                    className="size-4 accent-[var(--caos-gold)]"
                    checked={rematchSkipVeto}
                    onChange={(event) => onSettings({ rematchSkipVeto: event.target.checked })}
                  />
                  <strong className="font-extrabold text-[var(--caos-text)]">
                    {t('lobby.deckMode.rematchSkipVeto', null, 'Pular Veto na Revanche')}
                  </strong>
                </label>
                <label className="flex cursor-pointer items-start gap-3 text-xs">
                  <input
                    type="checkbox"
                    className="mt-0.5 size-4 accent-[var(--caos-gold)]"
                    checked={underdogAssistEnabled}
                    onChange={(event) => onSettings({ underdogAssist: event.target.checked })}
                  />
                  <span>
                    <strong className="block font-extrabold text-[var(--caos-text)]">
                      {t('lobby.underdogAssistToggle', null, 'Ajuda ao Lanterna')}
                    </strong>
                    <small className="text-[var(--caos-muted)]">
                      {t(
                        'lobby.underdogAssistDesc',
                        null,
                        'Quem ficar para trás ganha 25% de desconto no Mercador e 1 carta grátis ao ficar sem mão.'
                      )}
                    </small>
                  </span>
                </label>
                <div className="caos-ranges border-t border-[var(--caos-border)] pt-2">
                  <label>
                    <span>
                      {t('lobby.vetoPoolLabel', null, 'Temas no Veto')}{' '}
                      <strong>
                        {vetoPoolSize === 0
                          ? t('lobby.vetoPoolSkip', null, 'Pular Veto')
                          : t('lobby.vetoPoolThemes', { count: vetoPoolSize }, `${vetoPoolSize} temas`)}
                      </strong>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={20}
                      step={2}
                      value={vetoPoolSize}
                      onChange={(event) => onSettings({ vetoPoolSize: Number(event.target.value) })}
                    />
                  </label>
                </div>
              </div>
            </details>
            <details className="caos-options">
              <summary><span><Sparkles size={17} /> {t('lobby.questionBank')} {settings.hasGeminiKey && <small>{t('lobby.aiActive')}</small>}</span><ChevronDown size={17} /></summary>
              <div className="caos-question-options">
                <form onSubmit={(event) => { event.preventDefault(); onGeminiSave(geminiKey); }}>
                  <label className="caos-label">
                    {t('lobby.geminiKeyLabel')}
                    <input type="password" className="caos-input" placeholder={t('lobby.geminiKeyPlaceholder')} value={geminiKey}
                      onChange={(event) => setGeminiKey(event.target.value)} />
                  </label>
                  <button type="submit" className="caos-button caos-secondary">{t('save')}</button>
                </form>
                <label className="caos-file-label"><Upload size={17} /> {t('lobby.importQuestionsJson')}
                  <input type="file" accept=".json" className="caos-sr-only" onChange={onImport} />
                </label>
              </div>
            </details>
          </section>
        </div>
        <p className="mt-3 text-center text-xs text-[var(--caos-muted)] opacity-85">
          {t('telemetry.notice', null, 'Coletamos estatísticas anônimas de partida (sem nomes).')}
        </p>
      </main>
    </MenuFrame>
  );
}
