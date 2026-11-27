import { Crown, Users } from 'lucide-react';
import { localizeText } from '../../i18n';
import { cn } from '../../lib/utils';

export type TripTypeFilterValue = 'all' | 'shared' | 'private';

export function isPrivateTrip(tripType?: string | null): boolean {
  return String(tripType || '').trim().toLowerCase() === 'private';
}

export function getTripPriceUnit(tripType?: string | null, language = 'es'): string {
  if (isPrivateTrip(tripType)) {
    return localizeText(language, {
      es: '/viaje',
      en: '/trip',
      fr: '/trajet',
    });
  }
  return localizeText(language, {
    es: '/persona',
    en: '/person',
    fr: '/personne',
  });
}

export function getTripPerUnitText(tripType?: string | null, language = 'es'): string {
  if (isPrivateTrip(tripType)) {
    return localizeText(language, {
      es: 'por viaje',
      en: 'per trip',
      fr: 'par trajet',
    });
  }
  return localizeText(language, {
    es: 'por persona',
    en: 'per person',
    fr: 'par personne',
  });
}

export function getTripRateLabel(tripType?: string | null, language = 'es'): string {
  if (isPrivateTrip(tripType)) {
    return localizeText(language, {
      es: 'Tarifa por viaje',
      en: 'Rate per trip',
      fr: 'Tarif par trajet',
    });
  }
  return localizeText(language, {
    es: 'Tarifa por persona',
    en: 'Rate per person',
    fr: 'Tarif par personne',
  });
}

export function matchesTripTypeFilter(
  tripType: string | undefined | null,
  filter: TripTypeFilterValue
): boolean {
  if (filter === 'all') return true;
  const isPrivate = isPrivateTrip(tripType);
  return filter === 'private' ? isPrivate : !isPrivate;
}

export function countByTripType(items: { trip_type?: string | null }[]) {
  let privateCount = 0;
  let sharedCount = 0;
  for (const item of items) {
    if (isPrivateTrip(item.trip_type)) {
      privateCount++;
    } else {
      sharedCount++;
    }
  }
  return {
    all: items.length,
    shared: sharedCount,
    private: privateCount,
  };
}

export function getTripTypeCopy(tripType: string | undefined | null, language: string) {
  const isPrivate = isPrivateTrip(tripType);

  if (isPrivate) {
    return {
      isPrivate: true,
      shortLabel: localizeText(language, {
        es: 'Privado',
        en: 'Private',
        fr: 'Privé',
      }),
      badgeLabel: localizeText(language, {
        es: 'Viaje Privado',
        en: 'Private Trip',
        fr: 'Trajet Privé',
      }),
      title: localizeText(language, {
        es: 'Servicio Privado Exclusivo',
        en: 'Exclusive Private Service',
        fr: 'Service Privé Exclusif',
      }),
      description: localizeText(language, {
        es: 'Vehículo exclusivo únicamente para ti y tu grupo, con máxima comodidad y atención directa puerta a puerta.',
        en: 'Exclusive vehicle reserved solely for you and your group, offering direct door-to-door comfort.',
        fr: 'Véhicule exclusif réservé uniquement pour vous et votre groupe, avec un confort porte-à-porte direct.',
      }),
    };
  }

  return {
    isPrivate: false,
    shortLabel: localizeText(language, {
      es: 'Compartido',
      en: 'Shared',
      fr: 'Partagé',
    }),
    badgeLabel: localizeText(language, {
      es: 'Viaje Compartido',
      en: 'Shared Trip',
      fr: 'Trajet Partagé',
    }),
    title: localizeText(language, {
      es: 'Servicio Compartido (Shuttle)',
      en: 'Shared Shuttle Service',
      fr: 'Service de Navette Partagée',
    }),
    description: localizeText(language, {
      es: 'Comparte el viaje con otros viajeros en salidas programadas con tarifa accesible y recogida puerta a puerta.',
      en: 'Share the ride with fellow travelers on scheduled departures with affordable rates and door-to-door pickup.',
      fr: 'Partagez le trajet avec d’autres voyageurs sur des départs programmés à tarif avantageux avec prise en charge porte-à-porte.',
    }),
  };
}

interface TripTypeBadgeProps {
  tripType?: string | null;
  language: string;
  variant?: 'overlay' | 'inline' | 'solid';
  compact?: boolean;
  className?: string;
}

export const TripTypeBadge = ({
  tripType,
  language,
  variant = 'inline',
  compact = false,
  className,
}: TripTypeBadgeProps) => {
  const copy = getTripTypeCopy(tripType, language);
  const Icon = copy.isPrivate ? Crown : Users;

  const variantClasses =
    variant === 'overlay' || variant === 'solid'
      ? copy.isPrivate
        ? 'bg-indigo-600/95 text-white border border-indigo-400/50 shadow-sm backdrop-blur-xs'
        : 'bg-sky-600/95 text-white border border-sky-400/50 shadow-sm backdrop-blur-xs'
      : copy.isPrivate
        ? 'bg-indigo-100 text-indigo-800 border border-indigo-200'
        : 'bg-sky-100 text-sky-800 border border-sky-200';

  return (
    <span
      className={cn(
        'inline-flex items-center font-semibold rounded-full whitespace-nowrap',
        compact ? 'gap-1 px-2 py-0.5 text-[11px]' : 'gap-1.5 px-2.5 py-1 text-xs',
        variantClasses,
        className
      )}
    >
      <Icon className={cn('flex-shrink-0', compact ? 'w-3 h-3' : 'w-3.5 h-3.5')} />
      <span>{copy.badgeLabel}</span>
    </span>
  );
};

interface TripTypeCalloutProps {
  tripType?: string | null;
  language: string;
}

export const TripTypeCallout = ({ tripType, language }: TripTypeCalloutProps) => {
  const copy = getTripTypeCopy(tripType, language);
  const Icon = copy.isPrivate ? Crown : Users;

  return (
    <div
      className={cn(
        'rounded-xl border p-4 mb-6 flex items-start gap-3.5 shadow-xs',
        copy.isPrivate
          ? 'bg-gradient-to-r from-indigo-50 via-violet-50 to-indigo-50 border-indigo-200'
          : 'bg-gradient-to-r from-sky-50 via-cyan-50 to-sky-50 border-sky-200'
      )}
    >
      <div
        className={cn(
          'p-2.5 rounded-xl flex-shrink-0 shadow-xs',
          copy.isPrivate ? 'bg-indigo-600 text-white' : 'bg-sky-600 text-white'
        )}
      >
        <Icon className="w-5 h-5" />
      </div>
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              'text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full',
              copy.isPrivate
                ? 'bg-indigo-600 text-white'
                : 'bg-sky-600 text-white'
            )}
          >
            {copy.badgeLabel}
          </span>
          <h3
            className={cn(
              'text-sm font-bold',
              copy.isPrivate ? 'text-indigo-950' : 'text-sky-950'
            )}
          >
            {copy.title}
          </h3>
        </div>
        <p
          className={cn(
            'text-xs sm:text-sm leading-relaxed',
            copy.isPrivate ? 'text-indigo-900/85' : 'text-sky-900/85'
          )}
        >
          {copy.description}
        </p>
      </div>
    </div>
  );
};

interface TripTypeFilterProps {
  value: TripTypeFilterValue;
  onChange: (value: TripTypeFilterValue) => void;
  language: string;
  counts?: {
    all: number;
    shared: number;
    private: number;
  };
  className?: string;
}

export const TripTypeFilter = ({
  value,
  onChange,
  language,
  counts,
  className,
}: TripTypeFilterProps) => {
  const options: {
    key: TripTypeFilterValue;
    label: string;
    count?: number;
    icon?: typeof Users;
    activeClass: string;
    inactiveClass: string;
  }[] = [
    {
      key: 'all',
      label: localizeText(language, {
        es: 'Todos',
        en: 'All',
        fr: 'Tous',
      }),
      count: counts?.all,
      activeClass: 'bg-emerald-600 text-white border-emerald-600 shadow-sm',
      inactiveClass: 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50',
    },
    {
      key: 'shared',
      label: localizeText(language, {
        es: 'Viajes Compartidos',
        en: 'Shared Trips',
        fr: 'Trajets Partagés',
      }),
      count: counts?.shared,
      icon: Users,
      activeClass: 'bg-sky-600 text-white border-sky-600 shadow-sm',
      inactiveClass: 'bg-white text-slate-700 border-slate-200 hover:border-sky-300 hover:text-sky-700',
    },
    {
      key: 'private',
      label: localizeText(language, {
        es: 'Viajes Privados',
        en: 'Private Trips',
        fr: 'Trajets Privés',
      }),
      count: counts?.private,
      icon: Crown,
      activeClass: 'bg-indigo-600 text-white border-indigo-600 shadow-sm',
      inactiveClass: 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300 hover:text-indigo-700',
    },
  ];

  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)}>
      {options.map((opt) => {
        const isActive = value === opt.key;
        const Icon = opt.icon;
        return (
          <button
            key={opt.key}
            type="button"
            onClick={() => onChange(opt.key)}
            aria-pressed={isActive}
            className={cn(
              'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-all cursor-pointer',
              isActive ? opt.activeClass : opt.inactiveClass
            )}
          >
            {Icon && <Icon className="w-3.5 h-3.5 flex-shrink-0" />}
            <span>{opt.label}</span>
            {opt.count !== undefined && (
              <span
                className={cn(
                  'ml-0.5 text-[11px] font-bold px-1.5 py-0.5 rounded-full',
                  isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                )}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
