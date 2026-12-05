import { useEffect, useRef, useState } from 'react';
import { ArrowRight, CircleHelp, Crown, Layers, Play, Radio, Smartphone, Swords, Tv, Users, X } from 'lucide-react';
import { useI18n } from '../../context/I18nContext.jsx';
import { soundEngine } from '../../utils/soundEngine.js';
import { HOST_DEVICE_ID_KEY } from '../../utils/hostProgress.js';
import { LanguageSelector } from '../common/LanguageSelector.jsx';
import { MenuFrame } from './MenuFrame.jsx';

export function MainMenu({ onSelect }) {
  const guide = useRef(null);
  const { t } = useI18n();
  const [season, setSeason] = useState(null);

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
    { icon: Swords, title: t('menu.rules.bossesTitle'), description: t('menu.rules.bossesDesc') }
  ];

  const select = (mode) => {
    soundEngine.playClick();
    onSelect(mode);
  };

  return (
    <MenuFrame className="caos-home" actions={
      <>
        <LanguageSelector id="main-menu-lang" />
        <button type="button" className="caos-top-link" onClick={() => guide.current.showModal()}>
          <CircleHelp size={19} /> {t('menu.howToPlay')}
        </button>
      </>
    }>
      <main className="caos-wrap caos-home-main">
        <section className="caos-hero" aria-labelledby="menu-title">
          <div className="caos-hero-art" aria-hidden="true" />
          <div className="caos-hero-content">
            <div className="caos-kicker"><Radio size={17} /> {t('menu.kicker')}</div>
            <h1 id="menu-title" className="caos-title">{t('menu.heroTitlePrefix')} <strong>{t('menu.heroTitleStrong')}</strong></h1>
            <p>{t('menu.heroTagline')}</p>
            <div className="caos-hero-actions">
              <button type="button" onClick={() => select('host')} className="caos-button caos-primary">
                <Play size={19} fill="currentColor" /> {t('menu.createRoomBtn')} <ArrowRight size={18} className="caos-button-tail" />
              </button>
              <button type="button" onClick={() => select('player')} className="caos-button caos-secondary">
                <Smartphone size={19} /> {t('menu.joinWithCodeBtn')}
              </button>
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
    </MenuFrame>
  );
}
