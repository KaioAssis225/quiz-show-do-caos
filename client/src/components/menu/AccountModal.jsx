import { useCallback, useState } from 'react';
import { Check, Crown, LogOut, Trophy, User, X } from 'lucide-react';
import { useI18n } from '../../context/I18nContext.jsx';
import { MenuDialog } from './MenuFrame.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { GoogleSignInButton } from '../common/GoogleSignInButton.jsx';
import { soundEngine } from '../../utils/soundEngine.js';

export function AccountModal({ open, onClose, onOpenLeaderboard }) {
  const { t } = useI18n();
  const { account, signOut, updateDisplayName } = useAuth();
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const handleSignIn = useCallback(() => {
    soundEngine.playClick();
    setErrorMsg('');
  }, []);

  const startEditing = () => {
    setDraftName(account?.displayName || '');
    setEditingName(true);
    setErrorMsg('');
  };

  const handleSaveName = async (e) => {
    e.preventDefault();
    if (!draftName.trim()) return;
    setSaving(true);
    const res = await updateDisplayName(draftName.trim());
    setSaving(false);
    if (res.ok) {
      setEditingName(false);
    } else {
      setErrorMsg('account.saveError');
    }
  };

  return (
    <MenuDialog open={open} onClose={onClose} labelledBy="qdc-account-title" className="caos-account-modal">
      <div className="studio-panel w-full rounded-3xl border-2 border-[var(--studio-border)] p-4 text-white sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2 text-lg font-black text-[var(--gold-show)]">
            <User size={20} aria-hidden="true" />
            <h2 id="qdc-account-title">{t(account ? 'account.signedInTitle' : 'account.title')}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white hover:bg-white/15 cursor-pointer"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {account ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-black/35 p-3.5">
              {account.avatarUrl ? (
                <img
                  src={account.avatarUrl}
                  alt={account.displayName}
                  referrerPolicy="no-referrer"
                  className="size-12 rounded-full border-2 border-[var(--gold-show)] object-cover"
                />
              ) : (
                <div className="flex size-12 items-center justify-center rounded-full border-2 border-[var(--gold-show)] bg-amber-500/20 text-lg font-black text-[var(--gold-show)]">
                  {account.displayName.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                {editingName ? (
                  <form onSubmit={handleSaveName} className="flex items-center gap-2">
                    <input
                      type="text"
                      maxLength={18}
                      value={draftName}
                      onChange={(e) => setDraftName(e.target.value)}
                      className="w-full rounded-lg border border-white/25 bg-black/50 px-2.5 py-1 text-sm font-bold text-white"
                      aria-label={t('menu.playerEntry.nicknameLabel')}
                      autoFocus
                    />
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500 text-black font-black cursor-pointer"
                      aria-label={t('save')}
                    >
                      <Check size={16} />
                    </button>
                  </form>
                ) : (
                  <div className="flex items-center gap-2">
                    <p className="truncate text-base font-black text-white">{account.displayName}</p>
                    <button
                      type="button"
                      onClick={startEditing}
                      className="text-xs font-bold text-[var(--neon-cyan)] underline cursor-pointer"
                    >
                      {t('account.edit')}
                    </button>
                  </div>
                )}
                <p className="text-xs font-semibold text-emerald-300">
                  {t('account.connected')}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-center">
              <div className="rounded-2xl border border-white/10 bg-black/30 p-3">
                <div className="text-xs font-bold text-white/65">{t('ranking.wins')}</div>
                <div className="text-2xl font-black text-[var(--gold-show)]">{account.wins}</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/30 p-3">
                <div className="text-xs font-bold text-white/65">{t('account.totalScore')}</div>
                <div className="text-2xl font-black text-white">{account.totalScore}</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/30 p-3">
                <div className="text-xs font-bold text-white/65">{t('ranking.accuracy')}</div>
                <div className="text-2xl font-black text-[var(--neon-cyan)]">{account.accuracyPct}%</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/30 p-3">
                <div className="text-xs font-bold text-white/65">{t('account.nightCups')}</div>
                <div className="inline-flex items-center gap-1 text-2xl font-black text-amber-300">
                  <Crown size={18} aria-hidden="true" />
                  <span>{account.nightCups}</span>
                </div>
              </div>
            </div>

            {errorMsg && <p role="alert" className="text-center text-xs font-bold text-rose-300">{t(errorMsg)}</p>}

            <div className="flex flex-col gap-2 pt-1">
              {onOpenLeaderboard && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onClose();
                    onOpenLeaderboard();
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/20 px-4 py-2.5 text-sm font-black text-amber-200 hover:bg-amber-500/30 cursor-pointer"
                >
                  <Trophy size={16} aria-hidden="true" />
                  <span>{t('ranking.title')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  signOut();
                }}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-bold text-white/80 hover:bg-white/10 cursor-pointer"
              >
                <LogOut size={16} aria-hidden="true" />
                <span>{t('account.signOut')}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-white/85">
              {t('account.intro')}
            </p>

            <div className="rounded-2xl border border-white/15 bg-black/35 p-4 space-y-3">
              <GoogleSignInButton
                onSuccess={handleSignIn}
                onError={setErrorMsg}
              />
              {errorMsg && <p role="alert" className="text-center text-xs font-bold text-rose-300">{t(errorMsg)}</p>}
            </div>

            <div className="flex items-center gap-3 text-xs font-bold text-white/45">
              <span className="h-px flex-1 bg-white/15" />
              <span>{t('account.or')}</span>
              <span className="h-px flex-1 bg-white/15" />
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onClose();
              }}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-white/20 cursor-pointer"
            >
              <User size={16} aria-hidden="true" />
              <span>{t('account.continueGuest')}</span>
            </button>
          </div>
        )}
      </div>
    </MenuDialog>
  );
}
