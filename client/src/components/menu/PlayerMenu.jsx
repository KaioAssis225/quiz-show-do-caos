import { ArrowRight, CircleCheck, LogOut, Users } from 'lucide-react';
import { useI18n } from '../../context/I18nContext.jsx';
import { AvatarArt } from '../common/AvatarArt.jsx';
import { LanguageSelector } from '../common/LanguageSelector.jsx';
import { AVATARS } from '../../utils/avatars.js';
import { soundEngine } from '../../utils/soundEngine.js';
import { MenuBack, MenuFrame, MenuStatus } from './MenuFrame.jsx';

export function PlayerEntry({
  onBack, connected, code, setCode, name, setName, avatar, setAvatar, error, onJoin
}) {
  const { t } = useI18n();

  return (
    <MenuFrame
      onBack={onBack}
      actions={
        <>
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
          <div className="caos-entry-fields">
            <label className="caos-label">
              {t('menu.playerEntry.codeLabel')}
              <input className="caos-input caos-code-input" autoCapitalize="characters" autoComplete="off" spellCheck={false}
                type="text" maxLength={4} placeholder="K7P2" value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} />
            </label>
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
