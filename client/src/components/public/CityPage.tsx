import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Star, Clock, MapPin, ArrowRight, Calendar, ChevronLeft, Home } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { ShuttleCardSkeleton } from '../ui/Skeleton';
import { citiesApi, shuttlesApi } from '../../api/endpoints';
import { getImageUrl } from '../../api/client';
import { SEO } from '../seo/SEO';
import { SITE_URL } from '../seo/schema';
import { useLanguageStore, localizeText, localizePath } from '../../i18n';
import {
  translateRouteName,
  translateAvailability,
  translateCountryName,
  translateCityDescription,
} from '../../utils/shuttleTranslator';
import {
  TripTypeBadge,
  TripTypeFilter,
  matchesTripTypeFilter,
  countByTripType,
  getTripPriceUnit,
  type TripTypeFilterValue,
} from './TripTypeBadge';
import type { City, Shuttle } from '../../types';

interface ShuttleCardProps {
  shuttle: Shuttle;
}

const ShuttleCard = ({ shuttle }: ShuttleCardProps) => {
  const { t } = useTranslation();
  const { language } = useLanguageStore();

  return (
    <Link to={localizePath(`/shuttles/${shuttle.slug}`, language)} className="block group">
      <Card className="overflow-hidden card-hover-fx border border-slate-200/80 group-hover:border-emerald-400/60 shadow-sm h-full">
        <div className="relative h-40 bg-slate-100 shimmer-container">
          <img 
            src={getImageUrl(shuttle.image_url || (shuttle as any).destination_image || (shuttle as any).origin_image)} 
            alt={translateRouteName(shuttle.name, language)}
            className="w-full h-full object-cover img-zoom-fx" 
            loading="lazy"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              const fallback = (shuttle as any).destination_image || (shuttle as any).origin_image;
              if (fallback && target.src !== fallback) {
                target.src = getImageUrl(fallback);
              } else {
                target.src = '/placeholder.jpg';
              }
            }}
          />
          <div className="absolute top-2.5 left-2.5 right-2.5 z-10 flex flex-wrap items-start justify-between gap-1.5 pointer-events-none">
            <TripTypeBadge tripType={shuttle.trip_type} language={language} variant="overlay" compact />
            <span className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded-full shadow-sm backdrop-blur-xs whitespace-nowrap ${
              shuttle.service_type === 'international'
                ? 'bg-amber-100/90 text-amber-900 border border-amber-200' 
                : 'bg-emerald-100/90 text-emerald-900 border border-emerald-200'
            }`}>
              <span className="relative flex h-1.5 w-1.5 mr-1.5">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                  shuttle.service_type === 'international' ? 'bg-amber-400' : 'bg-emerald-400'
                }`} />
                <span className={`relative inline-flex rounded-full h-1.5 w-1.5 ${
                  shuttle.service_type === 'international' ? 'bg-amber-500' : 'bg-emerald-500'
                }`} />
              </span>
              {shuttle.service_type === 'international' ? t('shuttle.internationalService') : t('shuttle.localService')}
            </span>
          </div>
        </div>
        <CardContent className="pt-4">
          <div className="flex items-center gap-1 text-sm text-amber-500 mb-2">
            <Star className="w-4 h-4 fill-current" />
            <span className="font-medium">{shuttle.rating || 5.0}</span>
          </div>
          <h3 className="font-semibold text-slate-900 mb-2 line-clamp-2">
            {translateRouteName(shuttle.name, language)}
          </h3>
          <div className="flex items-center gap-4 text-sm text-slate-500 mb-3">
            <div className="flex items-center gap-1">
              <Clock className="w-4 h-4" />
              <span>{shuttle.duration_hours}h</span>
            </div>
            <div className="flex items-center gap-1">
              <Calendar className="w-4 h-4" />
              <span className="truncate">{translateAvailability(shuttle.schedule, language)}</span>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xl font-bold text-emerald-600">${shuttle.price}</span>
              <span className="text-sm text-slate-500">{getTripPriceUnit(shuttle.trip_type, language)}</span>
            </div>
            <Button size="sm">{t('shuttle.bookNow')}</Button>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
};

export const CityPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { language } = useLanguageStore();
  const [city, setCity] = useState<City | null>(null);
  const [departureShuttles, setDepartureShuttles] = useState<Shuttle[]>([]);
  const [arrivalShuttles, setArrivalShuttles] = useState<Shuttle[]>([]);
  const [tripTypeFilter, setTripTypeFilter] = useState<TripTypeFilterValue>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!slug) return;
      try {
        setLoading(true);
        const [cityRes, shuttlesRes] = await Promise.all([
          citiesApi.getBySlug(slug),
          shuttlesApi.getByCity(slug),
        ]);
        setCity(cityRes.data);
        setDepartureShuttles(shuttlesRes.data.departure || []);
        setArrivalShuttles(shuttlesRes.data.arrival || []);
      } catch (err) {
        console.error('Error fetching data:', err);
        setError('City not found');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="h-64 bg-slate-800 animate-pulse" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
          <div className="h-6 w-48 bg-slate-200 rounded animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <ShuttleCardSkeleton />
            <ShuttleCardSkeleton />
            <ShuttleCardSkeleton />
          </div>
        </div>
      </div>
    );
  }

  if (error || !city) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-slate-900">{t('city.notFound')}</h1>
          <p className="text-slate-500 mt-2">{t('city.notFoundDesc')}</p>
          <Link to={localizePath('/', language)} className="text-emerald-600 hover:underline mt-4 inline-block">
            {t('city.backToHome')}
          </Link>
        </div>
      </div>
    );
  }

  const rawCountryName =
    city.country_name ||
    city.country?.name ||
    (typeof (city as any).country === 'string' ? (city as any).country : '') ||
    '';
  const localizedCountryName = translateCountryName(rawCountryName, language);
  const localizedCityDesc = translateCityDescription(city.description, language);
  const allCityShuttles = [...departureShuttles, ...arrivalShuttles];
  const tripTypeCounts = countByTripType(allCityShuttles);
  const filteredDepartureShuttles = departureShuttles.filter((s) =>
    matchesTripTypeFilter(s.trip_type, tripTypeFilter)
  );
  const filteredArrivalShuttles = arrivalShuttles.filter((s) =>
    matchesTripTypeFilter(s.trip_type, tripTypeFilter)
  );

  return (
    <div className="bg-slate-50">
      <SEO
        title={localizeText(language, {
          es: `Shuttles y Transporte hacia ${city.name}`,
          en: `Shuttles to and from ${city.name}`,
          fr: `Navettes et transferts vers ${city.name}`,
        })}
        description={
          localizedCityDesc ||
          localizeText(language, {
            es: `Reserva shuttles y traslados hacia o desde ${city.name}, ${localizedCountryName}. Precios accesibles, horarios y confirmación en línea.`,
            en: `Book shuttles and transfers to or from ${city.name}, ${localizedCountryName}. Affordable rates, schedules, and instant online confirmation.`,
            fr: `Réservez des navettes et transferts vers ou depuis ${city.name}, ${localizedCountryName}. Tarifs abordables, horaires et confirmation en ligne.`,
          })
        }
        path={`/cities/${city.slug}`}
        image={getImageUrl(city.image_url)}
        jsonLd={[
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: t('nav.home'), item: `${SITE_URL}${localizePath('/', language)}` },
              ...(city.country_slug && localizedCountryName
                ? [
                    {
                      '@type': 'ListItem',
                      position: 2,
                      name: localizedCountryName,
                      item: `${SITE_URL}${localizePath(`/countries/${city.country_slug}`, language)}`,
                    },
                    { '@type': 'ListItem', position: 3, name: city.name, item: `${SITE_URL}${localizePath(`/cities/${city.slug}`, language)}` },
                  ]
                : [
                    { '@type': 'ListItem', position: 2, name: city.name, item: `${SITE_URL}${localizePath(`/cities/${city.slug}`, language)}` },
                  ]),
            ],
          },
        ]}
      />
      <div className="bg-white border-b border-slate-200 sticky top-16 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between">
          <button
            onClick={() => {
              if (window.history.length > 2) {
                navigate(-1);
              } else {
                navigate(localizePath('/', language));
              }
            }}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 hover:text-emerald-600 bg-slate-100 hover:bg-slate-200/80 transition-colors py-1.5 px-3 rounded-lg cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>{localizeText(language, { es: 'Volver', en: 'Back', fr: 'Retour' })}</span>
          </button>

          <nav className="flex items-center gap-2 text-xs text-slate-500 overflow-x-auto whitespace-nowrap pl-4">
            <Link to={localizePath('/', language)} className="hover:text-emerald-600 flex items-center gap-1">
              <Home className="w-3.5 h-3.5" />
              <span>{t('nav.home')}</span>
            </Link>
            <span>/</span>
            {(city as any).country_slug && localizedCountryName ? (
              <>
                <Link to={localizePath(`/countries/${(city as any).country_slug}`, language)} className="hover:text-emerald-600">
                  {localizedCountryName}
                </Link>
                <span>/</span>
              </>
            ) : null}
            <span className="font-semibold text-slate-800">{city.name}</span>
          </nav>
        </div>
      </div>

      {(city.is_available === 0 || city.is_available === false || (city as any).is_available === '0') && (
        <div className="bg-amber-50 border-b border-amber-200 py-3 px-4">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-amber-900 text-xs sm:text-sm font-medium">
            <span>
              ⚠️{' '}
              {localizeText(language, {
                es: 'Las rutas regulares hacia o desde esta ciudad están temporalmente pausadas.',
                en: 'Regular routes to/from this city are currently paused.',
                fr: 'Les liaisons régulières depuis ou vers cette ville sont temporairement suspendues.',
              })}
            </span>
            <Link to={localizePath('/', language)} className="text-emerald-700 hover:text-emerald-800 font-bold underline whitespace-nowrap">
              {localizeText(language, {
                es: 'Explorar destinos activos →',
                en: 'Explore active destinations →',
                fr: 'Explorer les destinations actives →',
              })}
            </Link>
          </div>
        </div>
      )}

      <section className="relative h-64 md:h-80">
        <img
          src={getImageUrl(city.image_url)}
          alt={city.name}
          className="w-full h-full object-cover"
          onError={(e) => {
            (e.target as HTMLImageElement).src = '/placeholder.jpg';
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-8">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center gap-2 text-white/80 text-sm mb-2">
              <MapPin className="w-4 h-4" />
              <span>{localizedCountryName}</span>
            </div>
            <h1 className="text-4xl font-bold text-white">{city.name}</h1>
            <p className="mt-2 text-lg text-white/90">{localizedCityDesc}</p>
          </div>
        </div>
      </section>

      <section className="py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {allCityShuttles.length > 0 && (
            <TripTypeFilter
              value={tripTypeFilter}
              onChange={setTripTypeFilter}
              language={language}
              counts={tripTypeCounts}
              className="mb-8"
            />
          )}

          {filteredDepartureShuttles.length > 0 && (
            <div className="mb-12">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ArrowRight className="w-5 h-5 text-emerald-600" />
                  {t('city.departureShuttles')}
                </CardTitle>
              </CardHeader>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {filteredDepartureShuttles.map((shuttle) => (
                  <ShuttleCard key={shuttle.id} shuttle={shuttle} />
                ))}
              </div>
            </div>
          )}

          {filteredArrivalShuttles.length > 0 && (
            <div>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-emerald-600" />
                  {t('city.arrivalShuttles')}
                </CardTitle>
              </CardHeader>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {filteredArrivalShuttles.map((shuttle) => (
                  <ShuttleCard key={shuttle.id} shuttle={shuttle} />
                ))}
              </div>
            </div>
          )}

          {allCityShuttles.length > 0 &&
            filteredDepartureShuttles.length === 0 &&
            filteredArrivalShuttles.length === 0 && (
              <div className="text-center py-10 bg-white rounded-xl border border-slate-200 p-6 space-y-3">
                <p className="text-slate-700 font-medium">
                  {tripTypeFilter === 'private'
                    ? localizeText(language, {
                        es: `No hay viajes privados publicados para ${city.name}.`,
                        en: `No private trips published for ${city.name}.`,
                        fr: `Aucun trajet privé publié pour ${city.name}.`,
                      })
                    : localizeText(language, {
                        es: `No hay viajes compartidos publicados para ${city.name}.`,
                        en: `No shared trips published for ${city.name}.`,
                        fr: `Aucun trajet partagé publié pour ${city.name}.`,
                      })}
                </p>
                <Button type="button" variant="outline" onClick={() => setTripTypeFilter('all')} className="cursor-pointer">
                  {localizeText(language, {
                    es: 'Ver todos los viajes',
                    en: 'View all trips',
                    fr: 'Voir tous les trajets',
                  })}
                </Button>
              </div>
            )}

          {allCityShuttles.length === 0 && (
            <p className="text-slate-500 text-center py-8">{t('city.noShuttles')}</p>
          )}
        </div>
      </section>
    </div>
  );
};
