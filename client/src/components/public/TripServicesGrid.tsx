import React from 'react';
import {
  matchService,
  renderServiceIcon,
} from '../../constants/tripServices';
import { localizeText } from '../../i18n';
import { CheckCircle2 } from 'lucide-react';

interface TripServicesGridProps {
  includedRaw: string | null | undefined;
  language: string;
}

export const TripServicesGrid: React.FC<TripServicesGridProps> = ({
  includedRaw,
  language,
}) => {
  if (!includedRaw || !includedRaw.trim()) {
    return null;
  }

  const items = includedRaw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  if (items.length === 0) {
    return null;
  }

  return (
    <div className="bg-[#f0f9f1] border border-emerald-200/70 rounded-2xl p-5 sm:p-6 shadow-sm">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
        {items.map((item, index) => {
          const matched = matchService(item);

          if (matched) {
            const title = localizeText(language, {
              es: matched.name,
              en: matched.nameEn,
              fr: matched.nameFr,
            });
            const subtitle =
              matched.subtitle || matched.subtitleEn || matched.subtitleFr
                ? localizeText(language, {
                    es: matched.subtitle || '',
                    en: matched.subtitleEn || '',
                    fr: matched.subtitleFr || '',
                  })
                : undefined;

            return (
              <div key={index} className="flex items-start gap-3 py-1">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-slate-900 mt-0.5">
                  {renderServiceIcon(matched.iconType, 'w-6 h-6 stroke-[1.8]')}
                </div>
                <div className="min-w-0">
                  <span className="block font-bold text-slate-900 text-sm sm:text-base leading-tight">
                    {title}
                  </span>
                  {subtitle && (
                    <span className="block text-xs text-slate-600 font-normal mt-0.5 leading-snug">
                      {subtitle}
                    </span>
                  )}
                </div>
              </div>
            );
          }

          // Fallback for custom items not in catalog
          return (
            <div key={index} className="flex items-start gap-3 py-1">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-emerald-700 mt-0.5">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="block font-bold text-slate-900 text-sm sm:text-base leading-tight">
                  {item}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
