import { useState } from 'react';
import { ArrowRight, CircleCheck, LogOut, User, Users } from 'lucide-react';
import { useI18n } from '../../context/I18nContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { AvatarArt } from '../common/AvatarArt.jsx';
import { LanguageSelector } from '../common/LanguageSelector.jsx';
import { AVATARS } from '../../utils/avatars.js';
import { soundEngine } from '../../utils/soundEngine.js';
import { AccountModal } from './AccountModal.jsx';
import { MenuBack, MenuFrame, MenuStatus } from './MenuFrame.jsx';

export function PlayerEntry({
  onBack, connected, code, setCode, onCodeBlur, codeError, name, setName, avatar, setAvatar, error, onJoin
}) {
  const { t } = useI18n();
  const { account } = useAuth();
  const [accountOpen, setAccountOpen] = useState(false);

  return (
    <MenuFrame
      className="caos-player-entry"
      onBack={onBack}
      actions={
        <>
          <button
            type="button"
            className="caos-top-link"
            onClick={() => {
              soundEngine.playClick();
              setAccountOpen(true);
            }}
          >
            <User size={16} aria-hidden="true" />
            <span>{account ? account.displayName : t('account.guest')}</span>
          </button>
          <LanguageSelector id="player-entry-lang" />
          <MenuStatus ready={connected}>{connected ? t('lobby.connected') : t('lobby.connecting')}</MenuStatus>
        </>
      }
    >
      <main className="caos-wrap caos-entry">
        <MenuBack onBack={onBack} />
        <form className="caos-panel caos-entry-form" onSubmit={onJoin}>
          <header className="caos-section-heading">
            <h1>{t('menu.playerEntry.title')}</h1>
            <p>{t('menu.playerEntry.subtitle')}</p>
          </header>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/15 bg-black/30 px-3.5 py-2.5 text-xs">
            {account ? (
              <>
                <span className="font-bold text-emerald-300">
                  {t('account.playingSignedIn', { name: account.displayName })}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setAccountOpen(true);
                  }}
                  className="font-extrabold text-[var(--gold-show)] underline cursor-pointer"
                >
                  {t('account.manage')}
                </button>
              </>
            ) : (
              <>
                <span className="font-semibold text-white/80">
                  {t('account.playingGuest')}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setAccountOpen(true);
                  }}
                  className="rounded-full border border-white/25 bg-white px-3 py-1 font-extrabold text-slate-900 hover:bg-slate-100 cursor-pointer"
                >
                  {t('account.signInGoogle')}
                </button>
              </>
            )}
          </div>
          <div className="caos-entry-fields">
            <div className="grid content-start gap-[7px]">
              <label className="caos-label" htmlFor="player-room-code">{t('menu.playerEntry.codeLabel')}</label>
              <input id="player-room-code" name="roomCode" className="caos-input caos-code-input"
                autoCapitalize="characters" autoComplete="off" spellCheck={false} type="text"
                placeholder="K7P2" value={code} onChange={(event) => setCode(event.target.value.toUpperCase())}
                onBlur={onCodeBlur} aria-invalid={Boolean(codeError)} aria-describedby="player-room-code-help" />
              <p id="player-room-code-help" role={codeError ? 'alert' : undefined}
                className={`text-xs ${codeError ? 'font-bold text-rose-300' : 'text-[var(--caos-muted)]'}`}>
                {t('menu.playerEntry.codeFormat')}
              </p>
            </div>
            <label className="caos-label">
              {t('menu.playerEntry.nicknameLabel')}
              <input className="caos-input" type="text" autoComplete="nickname" maxLength={18} placeholder={t('menu.playerEntry.nicknamePlaceholder')}
                value={name} onChange={(event) => setName(event.target.value)} />
            </label>
          </div>
          <fieldset className="caos-character-picker">
            <legend>{t('menu.playerEntry.chooseCharacter')}</legend>
            <div className="caos-character-grid">
              {AVATARS.map((character) => (
                <button key={character.id} type="button" className="caos-character" aria-pressed={avatar.id === character.id}
                  onClick={() => { soundEngine.playClick(); setAvatar(character); }}>
                  <AvatarArt character={character} className="caos-character-art" lazy />
                  <span>{character.label}</span>
                </button>
              ))}
            </div>
          </fieldset>
          {error && <p className="caos-message is-error" role="alert">{error}</p>}
          <button type="submit" className="caos-button caos-primary caos-full">{t('menu.playerEntry.submitBtn')} <ArrowRight size={19} /></button>
        </form>
      </main>
      <AccountModal open={accountOpen} onClose={() => setAccountOpen(false)} />
    </MenuFrame>
  );
}

export function PlayerLobby({ player, code, players, targetScore, error, onLeave }) {
  const { t, langMeta } = useI18n();

  return (
    <MenuFrame actions={<span className="caos-room-tag">{langMeta?.flag} {t('menu.playerLobby.roomTag', { code })}</span>}>
      <main className="caos-wrap caos-entry">
        <div className="caos-panel caos-wait">
          <MenuStatus ready>{t('menu.playerLobby.inRoomStatus')}</MenuStatus>
          <div className="caos-wait-portrait"><AvatarArt character={player} className="caos-wait-art" /></div>
          <h1>{t('menu.playerLobby.waitingTitle')}</h1>
          <p>{t('menu.playerLobby.waitingDesc')}</p>
          <div className="caos-wait-details">
            <span><Users size={17} /> {t('menu.playerLobby.participantsRatio', { count: players })}</span>
            <span><CircleCheck size={17} /> {t('menu.playerLobby.targetGoal', { score: targetScore })}</span>
          </div>
          {error && <p className="caos-message is-error" role="alert">{error}</p>}
          <button type="button" className="caos-top-link" onClick={onLeave}><LogOut size={17} /> {t('menu.playerLobby.leaveRoom')}</button>
        </div>
      </main>
    </MenuFrame>
  );
}
