import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArrowRight, CircleHelp, Crown, Layers, Menu, Music, Play, Smartphone, Swords, Trophy, Tv, User, Users, Volume2, VolumeX, X } from 'lucide-react';
import { useI18n } from '../../context/I18nContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { soundEngine } from '../../utils/soundEngine.js';
import { HOST_DEVICE_ID_KEY } from '../../utils/hostProgress.js';
import { CHARACTERS_BY_ID } from '../../utils/avatars.js';
import { isReducedMotionActive } from '../../utils/reduceFx.js';
import { AvatarArt } from '../common/AvatarArt.jsx';
import { CardBack } from '../common/CardBack.jsx';
import { LanguageSelector } from '../common/LanguageSelector.jsx';
import { AccountModal } from './AccountModal.jsx';
import { LeaderboardModal } from './LeaderboardModal.jsx';
import { MenuFrame } from './MenuFrame.jsx';

const CatalogModal = lazy(() => import('./CatalogModal.jsx').then(m => ({ default: m.CatalogModal })));

const STAGE_CAST_TRIOS = [
  {
    buzz: 1,
    cast: [
      { id: 'supla', mood: 'feliz', score: 1250 },
      { id: 'craque_filho', mood: 'implacavel', score: 2400 },
      { id: 'xuxu', mood: 'maldoso', score: 980 }
    ]
  },
  {
    buzz: 0,
    cast: [
      { id: 'davi_britto', mood: 'implacavel', score: 3100 },
      { id: 'betao', mood: 'feliz', score: 1720 },
      { id: 'cachorro_orelha', mood: 'feliz', score: 650 }
    ]
  },
  {
    buzz: 2,
    cast: [
      { id: 'chorao', mood: 'implacavel', score: 1480 },
      { id: 'mana_aria', mood: 'feliz', score: 2060 },
      { id: 'lulu', mood: 'maldoso', score: 2890 }
    ]
  }
];
const PODIUM_SIDES = ['is-left', 'is-center', 'is-right'];
const FAN_CARDS = [0, 1, 2];
const CATALOGS = [
  { side: 'is-left', mode: 'cards', icon: Layers },
  { side: 'is-right', mode: 'bosses', icon: Swords }
];
// Lâmpadas do letreiro: posições (%) ao redor da moldura, alternando fase A/B para o "chase".
const MARQUEE_BULBS = [
  ...Array.from({ length: 13 }, (_, i) => ({ left: (i / 12) * 100, top: 0 })),
  ...Array.from({ length: 13 }, (_, i) => ({ left: 100 - (i / 12) * 100, top: 100 })),
  ...[25, 50, 75].map((top) => ({ left: 0, top })),
  ...[25, 50, 75].map((top) => ({ left: 100, top }))
];

export function MainMenu({ onSelect }) {
  const guide = useRef(null);
  const menuToggle = useRef(null);
  const { t } = useI18n();
  const { account } = useAuth();
  const [season, setSeason] = useState(null);
  const [castIndex, setCastIndex] = useState(0);
  const [lobbyTrack, setLobbyTrack] = useState(() => soundEngine.getLobbyTrack());
  const [muted, setMuted] = useState(() => soundEngine.muted);
  const [catalogMode, setCatalogMode] = useState(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    let started = false;
    const unlockAndPlay = () => {
      if (started || soundEngine.muted) return;
      started = true;
      soundEngine.init();
      soundEngine.setRole('tv');
      soundEngine.setPhaseMusic('LOBBY');
    };
    window.addEventListener('pointerdown', unlockAndPlay, { once: true });
    window.addEventListener('keydown', unlockAndPlay, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockAndPlay);
      window.removeEventListener('keydown', unlockAndPlay);
    };
  }, []);

  const cycleLobbyTrack = () => {
    const next = lobbyTrack === 'lobby2' ? 'lobby1' : 'lobby2';
    soundEngine.init();
    soundEngine.setRole('tv');
    if (soundEngine.muted) {
      soundEngine.muted = false;
      setMuted(false);
    }
    soundEngine.setLobbyTrack(next);
    soundEngine.setPhaseMusic('LOBBY');
    setLobbyTrack(next);
  };

  const toggleMenuMute = () => {
    const nextMuted = !muted;
    soundEngine.init();
    soundEngine.setRole('tv');
    soundEngine.muted = nextMuted;
    if (!nextMuted) {
      soundEngine.setPhaseMusic('LOBBY');
    }
    setMuted(nextMuted);
  };

  useEffect(() => {
    if (isReducedMotionActive()) return undefined;
    const timer = setInterval(() => {
      setCastIndex((prev) => (prev + 1) % STAGE_CAST_TRIOS.length);
    }, 4800);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    let cancelled = false;
    let hostDeviceId = '';
    try {
      hostDeviceId = window.localStorage.getItem(HOST_DEVICE_ID_KEY) || '';
    } catch {
      hostDeviceId = '';
    }
    if (!hostDeviceId) return undefined;

    fetch(`/api/season?hostDeviceId=${encodeURIComponent(hostDeviceId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.ok && data.season) {
          setSeason(data.season);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  const rules = [
    { icon: Users, title: t('menu.rules.setupTitle'), description: t('menu.rules.setupDesc') },
    { icon: Layers, title: t('menu.rules.playTitle'), description: t('menu.rules.playDesc') },
    { icon: Swords, title: t('menu.rules.bossesTitle'), description: t('ux.guideFinish', null, 'Quem chega à meta pode vencer. Na Escada e no Clássico, se passar da meta com pontos extras, acerte uma pergunta para confirmar.') }
  ];

  const select = (mode) => {
    soundEngine.playClick();
    onSelect(mode);
  };
  const openCatalog = (mode) => {
    soundEngine.playClick();
    setCatalogMode(mode);
  };

  return (
    <MenuFrame className="caos-home" actions={
      <div className="caos-home-tools" onKeyDown={(event) => {
        if (event.key === 'Escape' && menuOpen) {
          setMenuOpen(false);
          menuToggle.current?.focus();
        }
      }}>
        <button
          type="button"
          ref={menuToggle}
          className="caos-top-link caos-home-menu-toggle"
          aria-expanded={menuOpen}
          aria-controls="caos-home-tools-panel"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          {t('menu.homeMenu')}
        </button>
        <div className={`caos-home-tool-list ${menuOpen ? 'is-open' : ''}`} id="caos-home-tools-panel">
          <button
            type="button"
            className="caos-top-link"
            onClick={() => {
              soundEngine.playClick();
              setLeaderboardOpen(true);
            }}
          >
            <Trophy size={17} aria-hidden="true" /> {t('ranking.label')}
          </button>
          <button
            type="button"
            className="caos-top-link"
            onClick={() => {
              soundEngine.playClick();
              setAccountOpen(true);
            }}
          >
            <User size={17} aria-hidden="true" /> {account ? account.displayName : t('ux.accountSignIn', null, 'Entrar na conta')}
          </button>
          <button
            type="button"
            className="caos-top-link"
            onClick={cycleLobbyTrack}
            title={t('menu.studioTrack')}
          >
            <Music size={17} /> {lobbyTrack === 'lobby2' ? 'Fanfarra' : 'Groove'}
          </button>
          <button
            type="button"
            className="caos-top-link"
            onClick={toggleMenuMute}
            aria-label={t(muted ? 'menu.unmute' : 'menu.mute')}
          >
            {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
          </button>
          <LanguageSelector id="main-menu-lang" />
          <button type="button" className="caos-top-link caos-home-help" onClick={() => guide.current.showModal()}>
            <CircleHelp size={19} /> {t('menu.howToPlay')}
          </button>
        </div>
      </div>
    }>
      <main className="caos-wrap caos-home-main">
        <section className="caos-hero caos-show" aria-labelledby="menu-title">
          <div className="caos-show-head">
            <div className="caos-onair">
              <span className="caos-rec"><span className="caos-live-dot" aria-hidden="true" />REC</span>
              <span className="caos-onair-label">{t('menu.kicker')}</span>
            </div>
            <div className="caos-marquee">
              <span className="caos-marquee-bulbs" aria-hidden="true">
                {MARQUEE_BULBS.map((bulb, idx) => (
                  <i
                    key={`${bulb.left}-${bulb.top}`}
                    className={idx % 2 ? 'is-b' : 'is-a'}
                    style={{ left: `${bulb.left}%`, top: `${bulb.top}%` }}
                  />
                ))}
              </span>
              <h1 id="menu-title" className="caos-title">{t('menu.heroTitlePrefix')} <strong>{t('menu.heroTitleStrong')}</strong></h1>
            </div>
            <p className="caos-tagline">{t('menu.heroTagline')}</p>
            <div className="caos-hero-actions">
              <button type="button" onClick={() => select('host')} className="caos-button caos-primary caos-studio-btn">
                <span className="caos-studio-btn-lamp" aria-hidden="true"><Play size={17} fill="currentColor" /></span>
                {t('menu.createRoomBtn')} <ArrowRight size={18} className="caos-button-tail" />
              </button>
              <button type="button" onClick={() => select('player')} className="caos-button caos-secondary caos-studio-btn">
                <span className="caos-studio-btn-lamp" aria-hidden="true"><Smartphone size={17} /></span>
                {t('menu.joinWithCodeBtn')}
              </button>
            </div>
            <button type="button" className="caos-top-link demo-start" onClick={() => select('demo')}>
              <Play size={16} aria-hidden="true" /> {t('party.demo', null, 'Experimentar agora · 3 perguntas com bots')}
            </button>
            <div className="caos-mobile-catalogs">
              {CATALOGS.map(({ mode, icon: Icon }) => (
                <button key={mode} type="button" className="caos-top-link" onClick={() => openCatalog(mode)}>
                  <Icon size={18} aria-hidden="true" /> {t(`menu.catalog.${mode}`)}
                </button>
              ))}
            </div>
          </div>

          <div className="caos-set">
            {CATALOGS.map((fan) => (
              <button
                key={fan.side}
                type="button"
                className={`caos-fan ${fan.side}`}
                title={t(`menu.catalog.${fan.mode}`)}
                onClick={() => openCatalog(fan.mode)}
              >
                {FAN_CARDS.map((k) => (
                  <span key={k} className="caos-fan-card" style={{ '--k': k }} aria-hidden="true">
                    <CardBack prismatic={k === 2} className="size-full" />
                  </span>
                ))}
                <span className="caos-fan-badge">{t(`menu.catalog.${fan.mode}`)}</span>
              </button>
            ))}
            <div key={castIndex} className="caos-podiums" aria-hidden="true">
              {STAGE_CAST_TRIOS[castIndex].cast.map((entry, idx) => {
                const profile = CHARACTERS_BY_ID.get(entry.id);
                if (!profile) return null;
                const buzzing = STAGE_CAST_TRIOS[castIndex].buzz === idx;
                return (
                  <div
                    key={entry.id}
                    className={`caos-podium ${PODIUM_SIDES[idx]} ${buzzing ? 'is-buzzing' : ''}`}
                    style={{ '--i': idx }}
                  >
                    <span className="caos-podium-pool" />
                    <div className="caos-podium-actor">
                      <AvatarArt lazy fetchPriority="low" character={profile} mood={entry.mood} className="caos-podium-avatar" />
                    </div>
                    <div className="caos-podium-desk">
                      <span className="caos-podium-top" />
                      <span className="caos-buzzer" />
                      <span className="caos-led">{String(entry.score).padStart(4, '0')}</span>
                      <span className="caos-podium-name">{profile.label}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
        <div className="caos-home-details">
          <div><Users size={22} /><span><strong>{t('menu.highlights.playersTitle')}</strong><small>{t('menu.highlights.playersDesc')}</small></span></div>
          <div><Tv size={22} /><span><strong>{t('menu.highlights.tvTitle')}</strong><small>{t('menu.highlights.tvDesc')}</small></span></div>
          <div><Smartphone size={22} /><span><strong>{t('menu.highlights.mobileTitle')}</strong><small>{t('menu.highlights.mobileDesc')}</small></span></div>
        </div>
        {season && (
          <aside
            aria-label={t('season.cardTitle', null, 'Sua Mesa nesta semana')}
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--caos-border)] bg-[var(--caos-panel)] px-4 py-3 text-sm shadow-lg"
          >
            <div className="flex items-center gap-2.5">
              <Crown size={20} className="text-[var(--caos-gold)] shrink-0" aria-hidden="true" />
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--caos-muted)]">
                  {t('season.cardTitle', null, 'Sua Mesa nesta semana')}
                </div>
                <strong className="text-sm font-black text-[var(--caos-text)]">
                  {t(
                    'season.cardRankLeague',
                    {
                      rank: season.rank,
                      tier: t(`season.tiers.${season.league}`, null, season.league)
                    },
                    `${season.rank}º na Liga ${season.league}`
                  )}
                </strong>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--caos-muted)] tabular-nums">
              <span>
                {t(
                  'season.cardPoints',
                  { points: season.points, matches: season.matches },
                  `${season.points} pts · ${season.matches} partidas`
                )}
              </span>
              {season.promoteCutoff > 0 && season.rank <= season.promoteCutoff && (
                <span className="rounded-full border border-emerald-400/50 bg-emerald-500/20 px-2 py-0.5 text-xs font-black text-emerald-200">
                  {t('season.promotionZone', null, 'Zona de promoção (Top 5)')}
                </span>
              )}
              {season.relegateCutoff > 0 &&
                season.totalInLeague > season.relegateCutoff &&
                season.rank > season.totalInLeague - season.relegateCutoff && (
                <span className="rounded-full border border-rose-400/50 bg-rose-500/20 px-2 py-0.5 text-xs font-black text-rose-200">
                  {t('season.relegationZone', null, 'Zona de queda (Bottom 5)')}
                </span>
              )}
            </div>
          </aside>
        )}
      </main>

      <dialog className="caos-dialog" ref={guide} aria-labelledby="guide-title">
        <button type="button" className="caos-icon-button caos-dialog-close" aria-label={t('menu.closeInstructions')} onClick={() => guide.current.close()}><X size={21} /></button>
        <h2 id="guide-title">{t('menu.howToPlay')}</h2>
        <ol className="caos-guide">
          {rules.map(({ icon: Icon, title, description }) => (
            <li key={title}><Icon size={22} /><div><h3>{title}</h3><p>{description}</p></div></li>
          ))}
        </ol>
        <button type="button" className="caos-button caos-primary" onClick={() => guide.current.close()}>{t('menu.gotIt')} <ArrowRight size={18} /></button>
      </dialog>

      {catalogMode && (
        <Suspense fallback={<span role="status">{t('loading')}</span>}>
          <CatalogModal mode={catalogMode} onClose={() => setCatalogMode(null)} />
        </Suspense>
      )}
      <AccountModal
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
        onOpenLeaderboard={() => setLeaderboardOpen(true)}
      />
      <LeaderboardModal
        open={leaderboardOpen}
        onClose={() => setLeaderboardOpen(false)}
        onOpenAccount={() => setAccountOpen(true)}
      />
    </MenuFrame>
  );
}
