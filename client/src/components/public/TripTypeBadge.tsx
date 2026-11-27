import { Crown, Users } from 'lucide-react';
import { localizeText } from '../../i18n';
import { cn } from '../../lib/utils';

export function isPrivateTrip(tripType?: string | null): boolean {
  return String(tripType || '').trim().toLowerCase() === 'private';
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
  className?: string;
}

export const TripTypeBadge = ({
  tripType,
  language,
  variant = 'inline',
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
        'inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full',
        variantClasses,
        className
      )}
    >
      <Icon className="w-3.5 h-3.5 flex-shrink-0" />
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
