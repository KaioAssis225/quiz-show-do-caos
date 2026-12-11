import { useI18n } from '../../context/I18nContext.jsx';

export function MerchantPurchase({ cost, score, creditFee, inDebt, sold, paused, onBuy }) {
  const { t } = useI18n();
  const points = t('common.ptsAbbr');
  const usesCredit = cost > 0 && score < cost;
  const blocked = usesCredit && inDebt;
  const total = cost + (usesCredit ? creditFee : 0);

  if (sold || blocked) {
    return <p className="text-sm font-bold text-amber-200">
      {sold ? t('merchant.soldBadge') : t('badges.inDebtShort')}
    </p>;
  }

  return (
    <div className="flex flex-col gap-2 border-t border-white/15 pt-3">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm tabular-nums">
        <dt className="text-white/80">{t('merchant.price')}</dt>
        <dd className="text-end font-bold">{cost} {points}</dd>
        {usesCredit && <>
          <dt className="text-white/80">{t('merchant.creditFeeLabel')}</dt>
          <dd className="text-end font-bold">+{creditFee} {points}</dd>
        </>}
        <dt className="text-white/80">{t('merchant.balanceAfter')}</dt>
        <dd className={`text-end font-bold ${score < total ? 'text-amber-200' : 'text-white'}`}>{score - total} {points}</dd>
      </dl>
      <button type="button" disabled={paused} onClick={onBuy}
        className="min-h-12 w-full rounded-xl bg-yellow-400 px-4 py-2 font-black text-slate-950 hover:bg-yellow-300 disabled:opacity-50 disabled:cursor-not-allowed">
        {t('merchant.buy')} · {total === 0 ? t('merchant.freeBadge') : `${total} ${points}`}
      </button>
    </div>
  );
}
