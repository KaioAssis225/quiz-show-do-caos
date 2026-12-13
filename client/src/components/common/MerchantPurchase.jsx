import { useI18n } from '../../context/I18nContext.jsx';

export function MerchantPurchase({ cost, score, creditFee, inDebt, sold, paused, onBuy }) {
  const { t } = useI18n();
  const points = t('common.ptsAbbr');
  const usesCredit = cost > 0 && score < cost;
  const blocked = usesCredit && inDebt;
  const total = cost + (usesCredit ? creditFee : 0);
  const unavailable = sold || blocked;

  return (
    <div className="flex flex-col gap-2 border-t border-white/15 pt-3">
      {!unavailable && <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm tabular-nums">
        <dt className="text-white/80">{t('merchant.price')}</dt>
        <dd className="text-end font-bold">{cost} {points}</dd>
        {usesCredit && <>
          <dt className="text-white/80">{t('merchant.creditFeeLabel')}</dt>
          <dd className="text-end font-bold">+{creditFee} {points}</dd>
        </>}
        <dt className="text-white/80">{t('merchant.balanceAfter')}</dt>
        <dd className={`text-end font-bold ${score < total ? 'text-amber-200' : 'text-white'}`}>{score - total} {points}</dd>
      </dl>}
      <button
        type="button"
        aria-disabled={paused || unavailable}
        onClick={() => {
          if (!paused && !unavailable) onBuy();
        }}
        className={`min-h-12 w-full rounded-xl px-4 py-2 font-black aria-disabled:cursor-not-allowed ${
          unavailable ? 'border border-amber-400/40 bg-black/45 text-amber-200'
            : 'bg-yellow-400 text-slate-950 enabled:hover:bg-yellow-300 aria-disabled:opacity-50'
        }`}
      >
        {sold
          ? t('merchant.soldBadge')
          : blocked
            ? t('badges.inDebtShort')
            : `${t('merchant.buy')} · ${total === 0 ? t('merchant.freeBadge') : `${total} ${points}`}`}
      </button>
    </div>
  );
}
