import { useState, useEffect, useRef, useMemo } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { Star, Clock, MapPin, Shield, CreditCard, Headphones, Calendar, ChevronLeft, ChevronRight, ArrowRight, Search, MessageCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent } from '../ui/Card';
import { Button } from '../ui/Button';
import { ShuttleCardSkeleton } from '../ui/Skeleton';
import { countriesApi, shuttlesApi, citiesApi } from '../../api/endpoints';
import { getImageUrl } from '../../api/client';
import { SEO } from '../seo/SEO';
import { SITE_URL } from '../seo/schema';
import { useLanguageStore, localizeText, localizePath } from '../../i18n';
import { useContactStore } from '../../stores/contactStore';
import { translateRouteName, translateCountryName, translateCountryDescription, translateCityDescription, isCountryUnavailable } from '../../utils/shuttleTranslator';
import {
  TripTypeBadge,
  TripTypeFilter,
  matchesTripTypeFilter,
  countByTripType,
  getTripPriceUnit,
  type TripTypeFilterValue,
} from './TripTypeBadge';
import type { Country, Shuttle, City } from '../../types';

function normalizeSearchText(value?: string | null): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export const HomePage = () => {
  const { t } = useTranslation();
  const { language } = useLanguageStore();
  const { contact_whatsapp, contact_phone, popular_routes } = useContactStore();

  const [searchOrigin, setSearchOrigin] = useState('');
  const [searchDestination, setSearchDestination] = useState('');
  const [searchDate, setSearchDate] = useState('');
  const [tripTypeFilter, setTripTypeFilter] = useState<TripTypeFilterValue>('all');

  const features = [
    {
      icon: Calendar,
      title: t('home.easyPlanning'),
      description: t('home.easyPlanningDesc'),
    },
    {
      icon: Shield,
      title: t('home.securePayments'),
      description: t('home.securePaymentsDesc'),
    },
    {
      icon: CreditCard,
      title: t('home.flexibleOptions'),
      description: t('home.flexibleOptionsDesc'),
    },
    {
      icon: Headphones,
      title: t('home.support247'),
      description: t('home.support247Desc'),
    },
  ];

  const [countries, setCountries] = useState<Country[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [allShuttles, setAllShuttles] = useState<Shuttle[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const carouselRef = useRef<HTMLDivElement>(null);
  const citiesCarouselRef = useRef<HTMLDivElement>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryParam = (searchParams.get('q') || '').trim();
  const isSearch = location.pathname.endsWith('/search');

  // Only display countries that are available and active
  const availableCountries = useMemo(() => {
    return countries
      .filter((c) => !isCountryUnavailable(c.description, c.is_available, c.name))
      .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }, [countries]);

  // Only display cities that are active and belong to available countries
  const availableCities = useMemo(() => {
    return cities
      .filter((city) => {
        if (city.is_available === 0 || city.is_available === false || (city as any).is_available === '0') {
          return false;
        }
        const cityCountry = countries.find(
          (c) => c.id === city.country_id || c.slug === city.country_slug || c.name === city.country_name
        );
        if (cityCountry && isCountryUnavailable(cityCountry.description, cityCountry.is_available, cityCountry.name)) {
          return false;
        }
        if (isCountryUnavailable(city.country_description, city.country_is_available)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }, [cities, countries]);

  // Only display shuttles that are active and whose cities/countries are available
  const availableShuttles = useMemo(() => {
    return allShuttles
      .filter((shuttle) => {
        if (shuttle.is_available === 0 || shuttle.is_available === false || (shuttle as any).is_available === '0') {
          return false;
        }
        const originCity = cities.find((c) => c.id === shuttle.origin_city_id || c.slug === shuttle.origin_slug);
        const destCity = cities.find((c) => c.id === shuttle.destination_city_id || c.slug === shuttle.destination_slug);

        if (originCity && (originCity.is_available === 0 || originCity.is_available === false || (originCity as any).is_available === '0')) {
          return false;
        }
        if (destCity && (destCity.is_available === 0 || destCity.is_available === false || (destCity as any).is_available === '0')) {
          return false;
        }

        const origCountry = countries.find(
          (c) =>
            (originCity && (c.id === originCity.country_id || c.slug === originCity.country_slug)) ||
            (c.slug && shuttle.slug && shuttle.slug.startsWith(c.slug))
        );
        const destCountry = countries.find(
          (c) =>
            (destCity && (c.id === destCity.country_id || c.slug === destCity.country_slug)) ||
            (c.slug && shuttle.slug && shuttle.slug.includes(`to-${c.slug}`))
        );

        if (origCountry && isCountryUnavailable(origCountry.description, origCountry.is_available, origCountry.name)) {
          return false;
        }
        if (destCountry && isCountryUnavailable(destCountry.description, destCountry.is_available, destCountry.name)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const ratingDiff = (Number(b.rating) || 5) - (Number(a.rating) || 5);
        if (ratingDiff !== 0) return ratingDiff;
        return (Number(b.review_count) || 0) - (Number(a.review_count) || 0);
      });
  }, [allShuttles, cities, countries]);

  const hasActiveSearch = Boolean(searchOrigin || searchDestination || queryParam || searchDate);

  // Filter across ALL active shuttles based on origin, destination, ?q=, and optional date
  const searchMatchedShuttles = useMemo(() => {
    if (!hasActiveSearch) {
      return availableShuttles;
    }

    const orig = normalizeSearchText(searchOrigin);
    const dest = normalizeSearchText(searchDestination);
    const qNorm = normalizeSearchText(queryParam);

    let selectedDay: number | null = null;
    if (searchDate) {
      const parsedDate = new Date(`${searchDate}T12:00:00`);
      if (!Number.isNaN(parsedDate.getTime())) {
        selectedDay = parsedDate.getDay();
      }
    }

    return availableShuttles.filter((s) => {
      const hasOriginMeta = Boolean(s.origin_name || s.origin_slug);
      const matchOrigin =
        !orig ||
        (hasOriginMeta
          ? normalizeSearchText(s.origin_name).includes(orig) ||
            normalizeSearchText(s.origin_slug).includes(orig)
          : normalizeSearchText(s.name).includes(orig));

      const hasDestMeta = Boolean(s.destination_name || s.destination_slug);
      const matchDest =
        !dest ||
        (hasDestMeta
          ? normalizeSearchText(s.destination_name).includes(dest) ||
            normalizeSearchText(s.destination_slug).includes(dest)
          : normalizeSearchText(s.name).includes(dest));

      const matchQuery =
        !qNorm ||
        normalizeSearchText(s.name).includes(qNorm) ||
        normalizeSearchText(s.origin_name).includes(qNorm) ||
        normalizeSearchText(s.destination_name).includes(qNorm) ||
        normalizeSearchText(s.origin_slug).includes(qNorm) ||
        normalizeSearchText(s.destination_slug).includes(qNorm) ||
        normalizeSearchText(s.description).includes(qNorm);

      let matchDate = true;
      if (selectedDay !== null) {
        let days = [0, 1, 2, 3, 4, 5, 6];
        try {
          if (typeof s.availability_days === 'string') {
            days = JSON.parse(s.availability_days);
          } else if (Array.isArray(s.availability_days)) {
            days = s.availability_days;
          }
        } catch {
          days = [0, 1, 2, 3, 4, 5, 6];
        }
        if (Array.isArray(days) && days.length > 0) {
          matchDate = days.includes(selectedDay);
        }
      }

      return matchOrigin && matchDest && matchQuery && matchDate;
    });
  }, [availableShuttles, hasActiveSearch, searchOrigin, searchDestination, queryParam, searchDate]);

  const tripTypeCounts = useMemo(
    () => countByTripType(searchMatchedShuttles),
    [searchMatchedShuttles]
  );

  const displayedShuttles = useMemo(() => {
    const filtered = searchMatchedShuttles.filter((s) =>
      matchesTripTypeFilter(s.trip_type, tripTypeFilter)
    );
    // Keep default unfiltered homepage view to top 12; show all matches when searching or filtering modality
    if (!hasActiveSearch && tripTypeFilter === 'all') {
      return filtered.slice(0, 12);
    }
    return filtered;
  }, [searchMatchedShuttles, tripTypeFilter, hasActiveSearch]);

  const resolveCityOptionValue = (label: string): string => {
    const norm = normalizeSearchText(label);
    if (!norm) return label;
    const exactMatch = availableCities.find((c) => normalizeSearchText(c.name) === norm);
    if (exactMatch) return exactMatch.name;
    const partialMatch = availableCities.find(
      (c) => normalizeSearchText(c.name).includes(norm) || norm.includes(normalizeSearchText(c.name))
    );
    return partialMatch ? partialMatch.name : label;
  };

  useEffect(() => {
    if (!loading && queryParam) {
      const el = document.getElementById('rutas');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [loading, queryParam]);

  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const el = document.getElementById('rutas');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [countriesRes, shuttlesRes, citiesRes] = await Promise.all([
          countriesApi.getAll(),
          shuttlesApi.getAll(),
          citiesApi.getAll(),
        ]);
        setCountries(countriesRes.data);
        setAllShuttles(shuttlesRes.data || []);
        setCities(citiesRes.data || []);
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    if (isPaused || !carouselRef.current) return;
    
    intervalRef.current = setInterval(() => {
      if (carouselRef.current) {
        const { scrollLeft, scrollWidth, clientWidth } = carouselRef.current;
        if (scrollLeft + clientWidth >= scrollWidth) {
          carouselRef.current.scrollTo({ left: 0, behavior: 'smooth' });
        } else {
          carouselRef.current.scrollBy({ left: 300, behavior: 'smooth' });
        }
      }
    }, 3000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isPaused]);

  const scrollCarousel = (direction: 'left' | 'right') => {
    if (carouselRef.current) {
      const scrollAmount = 300;
      carouselRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
    }
  };

  const scrollCities = (direction: 'left' | 'right') => {
    if (citiesCarouselRef.current) {
      const scrollAmount = 320;
      citiesCarouselRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="h-64 bg-slate-800/80 animate-pulse relative overflow-hidden flex items-center justify-center">
          <div className="text-center space-y-3 p-4">
            <div className="h-8 w-64 bg-slate-700/80 rounded-lg mx-auto" />
            <div className="h-4 w-96 max-w-full bg-slate-700/60 rounded mx-auto" />
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
          <div>
            <div className="h-6 w-48 bg-slate-200 rounded mb-6 animate-pulse" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              <ShuttleCardSkeleton />
              <ShuttleCardSkeleton />
              <ShuttleCardSkeleton />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <SEO
        title={localizeText(language, {
          es: 'Shuttles y Transporte en Centroamérica | Trail Explorer',
          en: 'Book Shuttles Across Central America | Trail Explorer',
          fr: 'Navettes et transport en Amérique centrale | Trail Explorer',
        })}
        description={localizeText(language, {
          es: 'Reserva shuttles turísticos seguros y traslados compartidos entre El Salvador, Guatemala, Honduras y Nicaragua. Servicio puerta a puerta, tarifas accesibles y confirmación inmediata.',
          en: 'Book safe tourist shuttles and shared transfers across El Salvador, Guatemala, Honduras and Nicaragua. Door-to-door service, affordable rates and instant booking.',
          fr: 'Réservez des navettes touristiques sûres et transferts partagés entre le Salvador, le Guatemala, le Honduras et le Nicaragua. Service porte-à-porte, tarifs abordables et confirmation immédiate.',
        })}
        path={isSearch ? '/search' : '/'}
        jsonLd={[
          {
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            name: 'Trail Explorer SV',
            alternateName: 'Trail Explorer',
            url: `${SITE_URL}${localizePath('/', language)}`,
            description: 'Central America Shuttle & Transport Booking Service',
            potentialAction: {
              '@type': 'SearchAction',
              target: `${SITE_URL}${localizePath('/search', language)}?q={search_term_string}`,
              'query-input': 'required name=search_term_string',
            },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'TravelAgency',
            name: 'Trail Explorer SV',
            image: `${SITE_URL}/logo.jpeg`,
            url: `${SITE_URL}${localizePath('/', language)}`,
            telephone: '+503 6988 4697',
            email: 'trailexplorersv@gmail.com',
            priceRange: '$$',
            address: {
              '@type': 'PostalAddress',
              addressLocality: 'San Salvador',
              addressCountry: 'SV',
            },
            areaServed: ['El Salvador', 'Guatemala', 'Honduras', 'Nicaragua', 'Costa Rica'],
          },
        ]}
      />
      <section className="relative text-white overflow-hidden pb-12 sm:pb-16 lg:pb-24 pt-8 sm:pt-12">
        <div className="absolute inset-0">
          <img
            src="/hero-central-america.jpg"
            alt="Centroamérica Shuttles - Lago Atitlán y Volcanes"
            className="w-full h-full object-cover object-center"
            fetchPriority="high"
          />
          {/* Subtle balanced gradient overlay: preserves rich vibrant landscape colors while keeping text readable */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/15 to-slate-950/75" />
        </div>

        {/* Floating Aurora Gradient Orbs */}
        <div className="absolute top-1/4 left-1/4 w-72 sm:w-96 h-72 sm:h-96 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none animate-float-slow" />
        <div className="absolute bottom-1/4 right-1/4 w-80 sm:w-112 h-80 sm:h-112 bg-teal-400/20 rounded-full blur-3xl pointer-events-none animate-float-reverse" />

        {/* Small logo badge in top right corner */}
        <div className="absolute top-3 right-3 sm:top-6 sm:right-6 lg:top-6 lg:right-8 z-10 animate-fade-in-up">
          <div className="bg-white/95 p-1.5 sm:p-2.5 rounded-2xl shadow-xl border border-white/50 ring-2 ring-black/5 transform hover:scale-105 transition-transform duration-300">
            <img
              src="/logo.jpeg"
              alt="Trail Explorer Logo"
              className="w-16 sm:w-24 md:w-28 h-auto object-contain rounded-xl"
            />
          </div>
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Hero text */}
          <div className="max-w-3xl text-left pr-20 sm:pr-28 md:pr-0 animate-fade-in-up pt-2 sm:pt-4">
            {/* Active countries badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/40 border border-emerald-400/60 text-emerald-300 text-xs sm:text-sm font-semibold mb-4 backdrop-blur-md shadow-md">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#34d399]" />
              <span>
                {localizeText(language, {
                  es: `${availableCountries.length || 4} destinos activos en Centroamérica`,
                  en: `${availableCountries.length || 4} active destinations in Central America`,
                  fr: `${availableCountries.length || 4} destinations actives en Amérique centrale`,
                })}
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold leading-tight tracking-tight drop-shadow-[0_4px_16px_rgba(0,0,0,0.85)] break-words text-white">
              {t('home.title')}
            </h1>
            <p className="mt-4 text-base sm:text-lg lg:text-xl text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] max-w-2xl font-medium leading-relaxed">
              {t('home.subtitle')}
            </p>
          </div>

          {/* Interactive Search Card / Quick Route Finder with High Transparency Glassmorphism */}
          <div className="mt-8 sm:mt-10 bg-white/20 dark:bg-black/35 backdrop-blur-2xl rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-7 shadow-[0_12px_40px_rgba(0,0,0,0.45)] border border-white/40 dark:border-white/15 text-white max-w-5xl ring-1 ring-white/25">
            <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 sm:gap-4 items-end">
              {/* Origen */}
              <div className="lg:col-span-4">
                <label className="block text-xs font-bold uppercase tracking-wider text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-emerald-400 drop-shadow-sm" />
                    {localizeText(language, {
                      es: 'Ciudad de Origen',
                      en: 'Departure City',
                      fr: 'Ville de départ',
                    })}
                  </span>
                </label>
                <select
                  value={searchOrigin}
                  onChange={(e) => setSearchOrigin(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-white/45 bg-white/25 hover:bg-white/35 focus:bg-white/45 backdrop-blur-xl text-white font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 cursor-pointer shadow-[inset_0_1px_4px_rgba(0,0,0,0.25)] transition-all"
                >
                  <option value="" className="bg-slate-900 text-white font-normal">
                    {localizeText(language, {
                      es: '¿Desde dónde sales?',
                      en: 'Where from?',
                      fr: 'D’où partez-vous ?',
                    })}
                  </option>
                  {availableCities.map((city) => (
                    <option key={`orig-${city.id}`} value={city.name} className="bg-slate-900 text-white font-medium">
                      {city.name} ({translateCountryName(city.country_name || '', language) || localizeText(language, { es: 'Centroamérica', en: 'Central America', fr: 'Amérique centrale' })})
                    </option>
                  ))}
                </select>
              </div>

              {/* Destino */}
              <div className="lg:col-span-4">
                <label className="block text-xs font-bold uppercase tracking-wider text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-teal-300 drop-shadow-sm" />
                    {localizeText(language, {
                      es: 'Ciudad de Destino',
                      en: 'Destination City',
                      fr: 'Ville de destination',
                    })}
                  </span>
                </label>
                <select
                  value={searchDestination}
                  onChange={(e) => setSearchDestination(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-white/45 bg-white/25 hover:bg-white/35 focus:bg-white/45 backdrop-blur-xl text-white font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 cursor-pointer shadow-[inset_0_1px_4px_rgba(0,0,0,0.25)] transition-all"
                >
                  <option value="" className="bg-slate-900 text-white font-normal">
                    {localizeText(language, {
                      es: '¿A dónde viajas?',
                      en: 'Where to?',
                      fr: 'Où allez-vous ?',
                    })}
                  </option>
                  {availableCities.map((city) => (
                    <option key={`dest-${city.id}`} value={city.name} className="bg-slate-900 text-white font-medium">
                      {city.name} ({translateCountryName(city.country_name || '', language) || localizeText(language, { es: 'Centroamérica', en: 'Central America', fr: 'Amérique centrale' })})
                    </option>
                  ))}
                </select>
              </div>

              {/* Fecha (opcional) */}
              <div className="lg:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-emerald-400 drop-shadow-sm" />
                    {localizeText(language, {
                      es: 'Fecha (opcional)',
                      en: 'Date (optional)',
                      fr: 'Date (optionnel)',
                    })}
                  </span>
                </label>
                <input
                  type="date"
                  value={searchDate}
                  onChange={(e) => setSearchDate(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-white/45 bg-white/25 hover:bg-white/35 focus:bg-white/45 backdrop-blur-xl text-white font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 shadow-[inset_0_1px_4px_rgba(0,0,0,0.25)] transition-all [color-scheme:dark]"
                />
              </div>

              {/* Botón Buscar */}
              <div className="lg:col-span-2">
                <Button
                  type="submit"
                  size="lg"
                  className="w-full h-11 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-[0_4px_16px_rgba(16,185,129,0.45)] hover:shadow-[0_6px_22px_rgba(16,185,129,0.65)] transition-all flex items-center justify-center gap-2 cursor-pointer border border-emerald-400/50"
                >
                  <Search className="w-4 h-4" />
                  <span>{localizeText(language, { es: 'Buscar', en: 'Search', fr: 'Rechercher' })}</span>
                </Button>
              </div>
            </form>

            {/* Quick routes tags & Direct WhatsApp consultation */}
            <div className="mt-4 pt-3.5 border-t border-white/25 flex flex-wrap items-center justify-between gap-3 text-xs">
              {popular_routes.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-white drop-shadow-sm">
                    {localizeText(language, {
                      es: 'Rutas Populares:',
                      en: 'Top Routes:',
                      fr: 'Itinéraires populaires :',
                    })}
                  </span>
                  {popular_routes.map((route, i) => (
                    <button
                      key={`${route.from}-${route.to}-${i}`}
                      type="button"
                      onClick={() => {
                        setSearchOrigin(resolveCityOptionValue(route.from));
                        setSearchDestination(resolveCityOptionValue(route.to));
                        setTripTypeFilter('all');
                        handleSearchSubmit();
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white/20 hover:bg-white/35 text-white hover:text-emerald-300 transition-all font-medium border border-white/30 shadow-xs cursor-pointer backdrop-blur-md"
                    >
                      {route.from} ⇄ {route.to}
                    </button>
                  ))}
                </div>
              )}

              {/* WhatsApp direct link */}
              <a
                href={`https://wa.me/${(contact_whatsapp || '+50369884697').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                  localizeText(language, {
                    es: '¡Hola Trail Explorer! Quisiera consultar disponibilidad para un shuttle en Centroamérica.',
                    en: 'Hello Trail Explorer! I would like to inquire about shuttle availability across Central America.',
                    fr: 'Bonjour Trail Explorer ! Je souhaite connaître les disponibilités pour une navette en Amérique centrale.',
                  })
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-emerald-300 hover:text-emerald-200 drop-shadow-sm hover:underline font-bold transition-colors ml-auto"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>
                  {localizeText(language, {
                    es: 'Consultar ruta por WhatsApp',
                    en: 'Inquire via WhatsApp',
                    fr: 'Demander par WhatsApp',
                  })}
                </span>
              </a>
            </div>
          </div>

          {/* Trust badges below search */}
          <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4 text-left">
            <div className="flex items-center gap-2.5 bg-black/40 backdrop-blur-md px-3.5 py-2.5 rounded-xl border border-white/20 shadow-lg">
              <Star className="w-4 h-4 text-amber-400 fill-amber-400 flex-shrink-0" />
              <div>
                <span className="block text-xs font-bold text-white leading-none">4.9 / 5.0</span>
                <span className="text-[11px] text-slate-200">
                  {localizeText(language, {
                    es: 'Calificación de Viajeros',
                    en: 'Traveler Rating',
                    fr: 'Note des voyageurs',
                  })}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 bg-black/40 backdrop-blur-md px-3.5 py-2.5 rounded-xl border border-white/20 shadow-lg">
              <Shield className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              <div>
                <span className="block text-xs font-bold text-white leading-none">
                  {localizeText(language, { es: '100% Seguro', en: '100% Safe', fr: '100 % Sûr' })}
                </span>
                <span className="text-[11px] text-slate-200">
                  {localizeText(language, { es: 'Puerta a Puerta', en: 'Door-to-Door', fr: 'Porte-à-porte' })}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 bg-black/40 backdrop-blur-md px-3.5 py-2.5 rounded-xl border border-white/20 shadow-lg">
              <CreditCard className="w-4 h-4 text-teal-400 flex-shrink-0" />
              <div>
                <span className="block text-xs font-bold text-white leading-none">
                  {localizeText(language, { es: 'Pago Flexible', en: 'Flexible Payment', fr: 'Paiement flexible' })}
                </span>
                <span className="text-[11px] text-slate-200">
                  {localizeText(language, { es: 'En línea o al abordar', en: 'Online or on arrival', fr: 'En ligne ou à bord' })}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 bg-black/40 backdrop-blur-md px-3.5 py-2.5 rounded-xl border border-white/20 shadow-lg">
              <Headphones className="w-4 h-4 text-sky-400 flex-shrink-0" />
              <div>
                <span className="block text-xs font-bold text-white leading-none">
                  {localizeText(language, { es: 'Soporte 24/7', en: '24/7 Support', fr: 'Support 24/7' })}
                </span>
                <span className="text-[11px] text-slate-200">{contact_phone || '+503 6988 4697'}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="destinos" className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between mb-8">
            <div>
              <h2 className="text-3xl font-bold text-slate-900">{t('home.countries')}</h2>
              <p className="mt-1 text-slate-500">{t('home.countriesSubtitle')}</p>
            </div>
            <div className="hidden sm:flex gap-2">
              <button
                onClick={() => scrollCarousel('left')}
                className="p-2 rounded-full border border-slate-200 hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-600 transition-all"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={() => scrollCarousel('right')}
                className="p-2 rounded-full border border-slate-200 hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-600 transition-all"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
          
          <div 
            className="relative"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
          >
            <div
              ref={carouselRef}
              className="flex gap-4 overflow-x-auto scrollbar-hide scroll-smooth pb-4 -mx-4 px-4"
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
              {availableCountries.map((country) => (
                <Link
                  key={country.slug}
                  to={localizePath(`/countries/${country.slug}`, language)}
                  className="flex-shrink-0 w-72 group"
                >
                  <div className="relative h-80 rounded-2xl overflow-hidden shadow-lg group-hover:shadow-xl transition-shadow duration-300">
                    <img
                      src={getImageUrl(country.image_url)}
                      alt={translateCountryName(country.name, language)}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      loading="lazy"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/placeholder.jpg';
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                    <div className="absolute inset-0 p-6 flex flex-col justify-end">
                      <h3 className="text-2xl font-bold text-white mb-1">{translateCountryName(country.name, language)}</h3>
                      <p className="text-sm mb-3 line-clamp-2 text-white/80">
                        {translateCountryDescription(country.description, country.name, language)}
                      </p>
                      <span className="inline-flex items-center text-sm font-medium text-emerald-400 group-hover:text-emerald-300 transition-colors">
                        {t('home.explore')} <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
          
          <div className="mt-6 text-center sm:hidden">
            <p className="text-sm text-slate-500">{t('home.swipeMore')}</p>
          </div>
        </div>
      </section>

      {/* Sección de Ciudades y Destinos Populares */}
      {cities.length > 0 && (
        <section className="py-16 bg-slate-50 border-t border-slate-200/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between mb-8">
              <div>
                <h2 className="text-3xl font-bold text-slate-900">
                  {localizeText(language, {
                    es: 'Ciudades y Destinos Populares',
                    en: 'Popular Cities & Destinations',
                    fr: 'Villes et destinations populaires',
                  })}
                </h2>
                <p className="mt-1 text-slate-500">
                  {localizeText(language, {
                    es: 'Explora las principales ciudades conectadas por nuestras rutas de shuttle',
                    en: 'Discover top cities connected by our daily shuttle routes',
                    fr: 'Découvrez les principales villes reliées par nos navettes quotidiennes',
                  })}
                </p>
              </div>
              <div className="hidden sm:flex gap-2">
                <button
                  onClick={() => scrollCities('left')}
                  className="p-2 rounded-full border border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-600 transition-all shadow-sm"
                  aria-label="Previous cities"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={() => scrollCities('right')}
                  className="p-2 rounded-full border border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-600 transition-all shadow-sm"
                  aria-label="Next cities"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div
              ref={citiesCarouselRef}
              className="flex gap-5 overflow-x-auto scrollbar-hide scroll-smooth pb-4 -mx-4 px-4"
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
              {availableCities.map((city) => (
                <Link
                  key={city.slug}
                  to={localizePath(`/cities/${city.slug}`, language)}
                  className="flex-shrink-0 w-64 sm:w-72 group"
                >
                  <div className="bg-white rounded-2xl overflow-hidden shadow-md card-hover-fx border border-slate-200/80 group-hover:border-emerald-500/50 flex flex-col h-full">
                    <div className="relative h-48 overflow-hidden bg-slate-100 shimmer-container">
                      <img
                        src={getImageUrl(city.image_url)}
                        alt={city.name}
                        className="w-full h-full object-cover img-zoom-fx"
                        loading="lazy"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = '/placeholder.jpg';
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                      <div className="absolute top-3 right-3 flex flex-col items-end gap-1">
                        <span className="px-2.5 py-1 text-xs font-semibold rounded-full shadow-sm backdrop-blur-sm bg-white/90 text-slate-800">
                          {translateCountryName(city.country_name || '', language) || localizeText(language, { es: 'Centroamérica', en: 'Central America', fr: 'Amérique centrale' })}
                        </span>
                      </div>
                      <div className="absolute bottom-3 left-3 right-3 text-white">
                        <h3 className="font-bold text-lg leading-snug">{city.name}</h3>
                      </div>
                    </div>
                    <div className="p-4 flex flex-col flex-1 justify-between">
                      <p className="text-xs line-clamp-2 mb-3 text-slate-500">
                        {translateCityDescription(city.description, language)}
                      </p>
                      <div className="flex items-center justify-between text-xs font-semibold text-emerald-600 group-hover:text-emerald-700 pt-2 border-t border-slate-100">
                        <span>{t('home.viewShuttles')}</span>
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            <div className="mt-4 text-center sm:hidden">
              <p className="text-xs text-slate-500">{t('home.swipeMore')}</p>
            </div>
          </div>
        </section>
      )}

      <section id="rutas" className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-900">
              {hasActiveSearch
                ? localizeText(language, {
                    es: `Resultados de tu Búsqueda (${displayedShuttles.length})`,
                    en: `Search Results (${displayedShuttles.length})`,
                    fr: `Résultats de recherche (${displayedShuttles.length})`,
                  })
                : t('home.topRoutes')}
            </h2>
            <p className="mt-2 text-slate-600">{t('home.topRoutesSubtitle')}</p>
            <TripTypeFilter
              value={tripTypeFilter}
              onChange={setTripTypeFilter}
              language={language}
              counts={tripTypeCounts}
              className="justify-center mt-5"
            />
            {hasActiveSearch && (
              <div className="mt-4 inline-flex items-center gap-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 px-3.5 py-1.5 rounded-full border border-emerald-200 dark:border-emerald-800 text-xs">
                <span>
                  {localizeText(language, {
                    es: 'Filtro activo:',
                    en: 'Filtered:',
                    fr: 'Filtre actif :',
                  })}{' '}
                  {queryParam && <strong>"{queryParam}"</strong>}
                  {queryParam && (searchOrigin || searchDestination) && ' • '}
                  {searchOrigin && <strong>{searchOrigin}</strong>}
                  {searchOrigin && searchDestination && ' ➔ '}
                  {searchDestination && <strong>{searchDestination}</strong>}
                  {searchDate && (searchOrigin || searchDestination || queryParam) && ' • '}
                  {searchDate && <strong>{searchDate}</strong>}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSearchOrigin('');
                    setSearchDestination('');
                    setSearchDate('');
                    setTripTypeFilter('all');
                    if (queryParam) setSearchParams({});
                  }}
                  className="text-emerald-700 hover:text-red-600 dark:text-emerald-300 font-bold ml-1 cursor-pointer"
                  title={localizeText(language, {
                    es: 'Quitar filtro',
                    en: 'Clear filter',
                    fr: 'Effacer le filtre',
                  })}
                >
                  ✕
                </button>
              </div>
            )}
          </div>

          {displayedShuttles.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {displayedShuttles.map((shuttle) => (
                <Link key={shuttle.id} to={localizePath(`/shuttles/${shuttle.slug}`, language)} className="block group">
                  <Card className="overflow-hidden card-hover-fx h-full border border-slate-200/80 group-hover:border-emerald-400/60 shadow-sm">
                    <div className="relative h-44 overflow-hidden shimmer-container">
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
                      <div className="flex items-center gap-1.5 text-sm text-amber-500 mb-2">
                        <Star className="w-4 h-4 fill-current" />
                        <span className="font-bold text-slate-800">{(Number(shuttle.rating) || 5.0).toFixed(1)}</span>
                        {Number(shuttle.review_count) > 0 && (
                          <span className="text-xs text-slate-400 font-normal">
                            ({shuttle.review_count} {localizeText(language, { es: 'reseñas', en: 'reviews', fr: 'avis' })})
                          </span>
                        )}
                      </div>
                      <h3 className="font-semibold text-slate-900 mb-1">{translateRouteName(shuttle.name, language)}</h3>
                      <div className="flex items-center gap-2 text-sm text-slate-500 mb-3">
                        <MapPin className="w-4 h-4" />
                        <span>{shuttle.origin_name}</span>
                        <ArrowRight className="w-3 h-3" />
                        <span>{shuttle.destination_name}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-2xl font-bold text-emerald-600">${shuttle.price}</span>
                          <span className="text-sm text-slate-500">{getTripPriceUnit(shuttle.trip_type, language)}</span>
                        </div>
                        <div className="flex items-center gap-1 text-sm text-slate-500">
                          <Clock className="w-4 h-4" />
                          <span>{shuttle.duration_hours}h</span>
                        </div>
                      </div>
                      <div className="mt-4">
                        <Button className="w-full">{t('home.viewDetailsAndBook')}</Button>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <div className="max-w-lg mx-auto text-center p-8 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-700">
              <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto mb-3">
                <MessageCircle className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                {localizeText(language, {
                  es: '¿Ruta no encontrada en los destacados?',
                  en: 'Route not in featured list?',
                  fr: 'Itinéraire absent des vedettes ?',
                })}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 mb-5">
                {localizeText(language, {
                  es: `Operamos traslados a medida hacia ${searchDestination || searchOrigin || 'cualquier destino'} en El Salvador, Guatemala, Honduras y Nicaragua.`,
                  en: `We operate customized private and shared transfers to ${searchDestination || searchOrigin || 'any destination'} across Central America.`,
                  fr: `Nous assurons des transferts privés et partagés sur mesure vers ${searchDestination || searchOrigin || 'toute destination'} en Amérique centrale.`,
                })}
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <a
                  href={`https://wa.me/${(contact_whatsapp || '+50369884697').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                    localizeText(language, {
                      es: `¡Hola! Quisiera cotizar un shuttle desde ${searchOrigin || 'mi ubicación'} hacia ${searchDestination || 'mi destino'}.`,
                      en: `Hello! I would like a quote for a shuttle from ${searchOrigin || 'my location'} to ${searchDestination || 'my destination'}.`,
                      fr: `Bonjour ! Je souhaite un devis pour une navette de ${searchOrigin || 'ma position'} vers ${searchDestination || 'ma destination'}.`,
                    })
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition-colors shadow-md"
                >
                  <MessageCircle className="w-4 h-4" />
                  {localizeText(language, {
                    es: 'Cotizar por WhatsApp',
                    en: 'Inquire on WhatsApp',
                    fr: 'Demander un devis sur WhatsApp',
                  })}
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setSearchOrigin('');
                    setSearchDestination('');
                    setSearchDate('');
                    setTripTypeFilter('all');
                    if (queryParam) setSearchParams({});
                  }}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-sm font-medium transition-colors cursor-pointer"
                >
                  {localizeText(language, {
                    es: 'Ver todas las rutas',
                    en: 'View all routes',
                    fr: 'Voir tous les itinéraires',
                  })}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-900">{t('home.whyBook')}</h2>
            <p className="mt-2 text-slate-600">{t('home.whyBookSubtitle')}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature) => (
              <div key={feature.title} className="text-center">
                <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <feature.icon className="w-6 h-6 text-emerald-600" />
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">{feature.title}</h3>
                <p className="text-sm text-slate-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 bg-gradient-to-br from-emerald-600 to-emerald-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold mb-4">{t('home.readyToExplore')}</h2>
          <p className="text-xl text-emerald-100 mb-8 max-w-2xl mx-auto">
            {t('home.readyToExploreSubtitle')}
          </p>
          <a href="#destinos">
            <Button size="lg" className="bg-white text-emerald-700 hover:bg-emerald-50">
              {t('home.startSearching')}
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
          </a>
        </div>
      </section>
    </div>
  );
};
