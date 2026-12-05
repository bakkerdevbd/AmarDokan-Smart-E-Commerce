import React from 'react';
import { ShieldCheck, Lock, BadgeCheck, RefreshCw } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { resolveTrustBadgeConfig } from '../utils/promotions';

interface TrustCheckoutBadgeProps {
  variant?: 'default' | 'compact';
  forceShow?: boolean;
  overrideTitleBn?: string;
  overrideTitleEn?: string;
  overrideSubtitleBn?: string;
  overrideSubtitleEn?: string;
  className?: string;
}

export const TrustCheckoutBadge: React.FC<TrustCheckoutBadgeProps> = ({
  variant = 'default',
  forceShow = false,
  overrideTitleBn,
  overrideTitleEn,
  overrideSubtitleBn,
  overrideSubtitleEn,
  className = '',
}) => {
  const { storeSettings, lang, t } = useStore();

  const resolved = resolveTrustBadgeConfig(
    {
      ...storeSettings,
      ...(overrideTitleBn !== undefined ? { trustBadgeTitleBn: overrideTitleBn } : {}),
      ...(overrideTitleEn !== undefined ? { trustBadgeTitleEn: overrideTitleEn } : {}),
      ...(overrideSubtitleBn !== undefined ? { trustBadgeSubtitleBn: overrideSubtitleBn } : {}),
      ...(overrideSubtitleEn !== undefined ? { trustBadgeSubtitleEn: overrideSubtitleEn } : {}),
    },
    lang
  );

  if (!forceShow && !resolved.enabled) {
    return null;
  }

  return (
    <div
      data-testid="trust-checkout-badge"
      className={`rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-gradient-to-br from-emerald-50/80 via-white to-slate-50 dark:from-emerald-950/30 dark:via-slate-900 dark:to-slate-900/90 ${
        variant === 'compact' ? 'p-3' : 'p-4'
      } ${className}`}
    >
      <div className="flex items-start gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
          <ShieldCheck className="w-4 h-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs font-extrabold text-slate-900 dark:text-white tracking-tight">
              {resolved.title}
            </span>
            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300">
              <Lock className="w-2.5 h-2.5" />
              <span>SSL</span>
            </span>
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
            {resolved.subtitle}
          </p>
        </div>
      </div>

      {/* Payment & Protection Assurances Strip */}
      <div className="mt-2.5 pt-2.5 border-t border-emerald-200/60 dark:border-emerald-800/40 flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold text-slate-600 dark:text-slate-300">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[#E2136E]">
            bKash
          </span>
          <span className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[#F7941D]">
            Nagad
          </span>
          <span className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[#8C3494]">
            Rocket
          </span>
          <span className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200">
            VISA / Card
          </span>
          <span className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-emerald-700 dark:text-emerald-300">
            COD
          </span>
        </div>

        <div className="flex items-center gap-2.5 text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1">
            <BadgeCheck className="w-3 h-3 text-emerald-600" />
            <span>{t('১০০% জেনুইন', '100% Authentic')}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <RefreshCw className="w-3 h-3 text-emerald-600" />
            <span>{t('৭-দিন রিটার্ন', '7-Day Return')}</span>
          </span>
        </div>
      </div>
    </div>
  );
};
