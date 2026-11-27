import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Star, Clock, Calendar, CheckCircle, XCircle, ChevronLeft, ChevronRight, ChevronDown, Loader2, MessageSquare, CheckCircle2, AlertCircle, Send, Home, ShieldCheck, Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { useBookingStore } from '../../stores/bookingStore';
import { useAuthStore } from '../../stores/authStore';
import { useLanguageStore, localizeText, localizePath } from '../../i18n';
import { shuttlesApi, reviewsApi } from '../../api/endpoints';
import { getImageUrl } from '../../api/client';
import { BookingModal } from './BookingModal';
import { BookingConfirmationModal } from './BookingConfirmationModal';
import { TripServicesGrid } from './TripServicesGrid';
import { TripToBringGrid } from './TripToBringGrid';
import { TripPickupDropoffGrid } from './TripPickupDropoffGrid';
import { TripTypeBadge, TripTypeCallout, isPrivateTrip, getTripPriceUnit, getTripPerUnitText } from './TripTypeBadge';
import { SEO } from '../seo/SEO';
import { SITE_URL } from '../seo/schema';
import {
  translateRouteName,
  translateLuggagePolicy,
  translateLuggageOptions,
  translateCancellationPolicy,
  translateDescription,
  translateAvailability,
  generateLocalizedDates,
  formatAvailabilityDays,
} from '../../utils/shuttleTranslator';
import type { Shuttle, Review, ReviewStats, Booking } from '../../types';

export const ShuttlePage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { language } = useLanguageStore();
  const [shuttle, setShuttle] = useState<Shuttle | null>(null);
  const [loading, setLoading] = useState(true);
  const { setBookingData, setCurrentShuttle } = useBookingStore();
  const { isAuthenticated, user } = useAuthStore();
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  // Reviews state
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewStats, setReviewStats] = useState<ReviewStats | null>(null);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviewForm, setReviewForm] = useState({
    user_name: '',
    user_email: '',
    rating: 5,
    comment: '',
  });
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    const fetchShuttle = async () => {
      if (!id) return;
      try {
        setLoading(true);
        const response = await shuttlesApi.getBySlug(id);
        setShuttle(response.data);
        setCurrentShuttle(response.data);
        if (response.data?.id) {
          fetchReviews(response.data.id);
        }
      } catch (err) {
        console.error('Error fetching shuttle:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchShuttle();
  }, [id]);

  useEffect(() => {
    if (user?.name && !reviewForm.user_name) {
      setReviewForm((prev) => ({
        ...prev,
        user_name: user.name,
        user_email: user.email || '',
      }));
    }
  }, [user]);

  const fetchReviews = async (shuttleId: string) => {
    try {
      setLoadingReviews(true);
      const res = await reviewsApi.getByShuttle(shuttleId);
      if (res.data) {
        setReviews(res.data.reviews || []);
        setReviewStats(res.data.stats || null);
      }
    } catch (err) {
      console.error('Error fetching reviews:', err);
    } finally {
      setLoadingReviews(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shuttle) return;

    if (!reviewForm.user_name.trim()) {
      setReviewFeedback({
        type: 'error',
        message: localizeText(language, {
          es: 'Por favor ingresa tu nombre de viajero.',
          en: 'Please enter your name.',
          fr: 'Veuillez saisir votre nom.',
        }),
      });
      return;
    }

    if (!reviewForm.comment.trim() || reviewForm.comment.trim().length < 5) {
      setReviewFeedback({
        type: 'error',
        message: localizeText(language, {
          es: 'Tu comentario debe tener al menos 5 caracteres.',
          en: 'Your comment must be at least 5 characters.',
          fr: 'Votre commentaire doit contenir au moins 5 caractères.',
        }),
      });
      return;
    }

    try {
      setSubmittingReview(true);
      setReviewFeedback(null);
      const res = await reviewsApi.create(shuttle.id, reviewForm);
      if (res.data?.review) {
        setReviews((prev) => [res.data.review, ...prev]);
        if (res.data.updatedStats) {
          setShuttle((prev) =>
            prev
              ? {
                  ...prev,
                  rating: res.data.updatedStats.rating,
                  review_count: res.data.updatedStats.review_count,
                }
              : null
          );
        }
        await fetchReviews(shuttle.id);
        setReviewFeedback({
          type: 'success',
          message: localizeText(language, {
            es: '¡Muchas gracias! Tu reseña ha sido publicada.',
            en: 'Thank you! Your review has been published.',
            fr: 'Merci beaucoup ! Votre avis a été publié.',
          }),
        });
        setReviewForm({
          user_name: user?.name || '',
          user_email: user?.email || '',
          rating: 5,
          comment: '',
        });
        setShowReviewForm(false);
      }
    } catch (err: any) {
      console.error('Error creating review:', err);
      const msg =
        err.response?.data?.error ||
        localizeText(language, {
          es: 'Error al enviar la reseña. Intenta de nuevo.',
          en: 'Failed to submit review.',
          fr: "Erreur lors de l'envoi de l'avis. Veuillez réessayer.",
        });
      setReviewFeedback({ type: 'error', message: msg });
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="h-96 flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (!shuttle) {
    return (
      <div className="h-96 flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-slate-900">{t('common.notFound')}</h1>
          <Link to={localizePath('/', language)} className="text-emerald-600 hover:underline mt-4 inline-block">
            {t('common.backToHome')}
          </Link>
        </div>
      </div>
    );
  }

  let availabilityDays = [0, 1, 2, 3, 4, 5, 6];
  try {
    availabilityDays = typeof (shuttle as any).availability_days === 'string'
      ? JSON.parse((shuttle as any).availability_days)
      : ((shuttle as any).availability_days || [0, 1, 2, 3, 4, 5, 6]);
  } catch {
    availabilityDays = [0, 1, 2, 3, 4, 5, 6];
  }

  const dates = generateLocalizedDates(availabilityDays, language);

  let rawLuggageOptions: { name: string; price: number }[] = [];
  try {
    rawLuggageOptions = typeof shuttle.luggage_options === 'string'
      ? JSON.parse(shuttle.luggage_options)
      : (shuttle.luggage_options || []);
  } catch {
    rawLuggageOptions = [];
  }
  const luggageOptions = translateLuggageOptions(rawLuggageOptions, language);

  const handleBooking = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/shuttles/${id}` } });
      return;
    }
    setBookingData({ extra_luggage: [] });
    setShowBookingModal(true);
  };

  const handleBookingSuccess = (createdBooking: Booking) => {
    setShowBookingModal(false);
    setConfirmedBooking(createdBooking);
    setBookingData({ extra_luggage: [] });
  };

  const originName = (shuttle as any).origin_name || '';
  const destName = (shuttle as any).destination_name || '';
  const baseRouteName = originName && destName ? `${originName} to ${destName}` : shuttle.name;
  const routeName = translateRouteName(baseRouteName, language);

  const serviceTypeLabel = shuttle.service_type === 'international' ? t('shuttle.internationalService') : t('shuttle.localService');
  const isPrivate = isPrivateTrip(shuttle.trip_type);
  const priceUnit = getTripPriceUnit(shuttle.trip_type, language);
  const perUnitText = getTripPerUnitText(shuttle.trip_type, language);
  const duration = Number(shuttle.duration_hours);
  const rating = Number(shuttle.rating) || 5.0;
  const petsAllowed = shuttle.pets_allowed || false;
  const cancellationPolicy = translateCancellationPolicy(shuttle.cancellation_policy, language);
  const operator = (shuttle as any).operator || 'Trail Explorer';
  const luggagePolicy = translateLuggagePolicy(shuttle.luggage_policy, language);
  // Derive availability text directly from availability_days if configured, ensuring accurate day names (e.g. Lun, Mié, Vie y Sáb)
  const availability = (shuttle as any).availability_days
    ? formatAvailabilityDays(availabilityDays, language)
    : translateAvailability(shuttle.availability, language);
  const description = translateDescription(shuttle.description, routeName, language);

  const rawImages = [
    shuttle.image_url,
    (shuttle as any).destination_image,
    (shuttle as any).origin_image,
  ].filter((img): img is string => Boolean(img) && typeof img === 'string' && !img.includes('placeholder'));

  const images = rawImages.length > 0
    ? rawImages
    : [(shuttle as any).destination_image || (shuttle as any).origin_image || '/placeholder.jpg'];

  const isPaused = shuttle.is_available === false || shuttle.is_available === 0 || (shuttle as any).is_available === '0';
  const effectiveReviewCount = Number(reviewStats?.reviewCount || shuttle.review_count || reviews.length || 0);
  const effectiveRating = Number(reviewStats?.averageRating || shuttle.rating || 5.0);
  const localizedShuttleUrl = `${SITE_URL}${localizePath(`/shuttles/${shuttle.slug}`, language)}`;
  const localizedOriginCityUrl = `${SITE_URL}${localizePath(`/cities/${(shuttle as any).origin_slug || ''}`, language)}`;
  const localizedHomeUrl = `${SITE_URL}${localizePath('/', language)}`;

  const tripSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${routeName} Shuttle`,
    description: description || `Shuttle ${routeName}`,
    image: getImageUrl(shuttle.image_url || (shuttle as any).destination_image || (shuttle as any).origin_image),
    sku: `shuttle-${shuttle.slug}`,
    brand: {
      '@type': 'Organization',
      name: operator || 'Trail Explorer SV',
    },
    ...(effectiveReviewCount > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: Number(effectiveRating.toFixed(1)),
            reviewCount: effectiveReviewCount,
          },
        }
      : {}),
    offers: {
      '@type': 'Offer',
      price: shuttle.price,
      priceCurrency: 'USD',
      availability: isPaused ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
      url: localizedShuttleUrl,
    },
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: t('nav.home'), item: localizedHomeUrl },
      { '@type': 'ListItem', position: 2, name: originName || routeName, item: localizedOriginCityUrl },
      { '@type': 'ListItem', position: 3, name: routeName, item: localizedShuttleUrl },
    ],
  };

  const transferSchema = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    serviceType: isPrivate ? 'Private Shuttle Transfer' : 'Shared Shuttle Transfer',
    name: `${routeName} Shuttle`,
    description: description || `Shuttle transfer ${routeName}.`,
    provider: {
      '@type': 'Organization',
      name: operator || 'Trail Explorer SV',
    },
    areaServed: [originName, destName].filter(Boolean),
    offers: {
      '@type': 'Offer',
      price: shuttle.price,
      priceCurrency: 'USD',
      availability: isPaused ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
    },
  };

  const isInternational = shuttle.service_type === 'international';
  const scheduleDisplay = shuttle.schedule || localizeText(language, {
    es: 'Salidas diarias programadas',
    en: 'Daily scheduled departures',
    fr: 'Départs quotidiens programmés',
  });

  const routeFaqs = [
    {
      q: localizeText(language, {
        es: `¿Cuánto cuesta el shuttle ${routeName} y qué incluye?`,
        en: `How much is the ${routeName} shuttle and what is included?`,
        fr: `Combien coûte la navette ${routeName} et qu'est-ce qui est inclus ?`,
      }),
      a: localizeText(language, {
        es: `El pasaje para la ruta ${routeName} (${isPrivate ? 'servicio privado exclusivo' : 'servicio compartido'}) tiene un costo desde $${shuttle.price} USD ${perUnitText}. Incluye asiento garantizado en vehículo con aire acondicionado, recogida puerta a puerta en hoteles u hostales de ${originName || 'origen'} y equipaje estándar (${luggagePolicy}).`,
        en: `Tickets for the ${routeName} route (${isPrivate ? 'exclusive private service' : 'shared shuttle service'}) start at $${shuttle.price} USD ${perUnitText}. This includes a guaranteed seat in an air-conditioned vehicle, door-to-door pickup at hotels or hostels in ${originName || 'origin'}, and standard luggage (${luggagePolicy}).`,
        fr: `Le billet pour le trajet ${routeName} (${isPrivate ? 'service privé exclusif' : 'service de navette partagée'}) est proposé à partir de $${shuttle.price} USD ${perUnitText}. Il inclut une place garantie dans un véhicule climatisé, la prise en charge porte-à-porte à votre hôtel ou auberge à ${originName || 'départ'} et les bagages standards (${luggagePolicy}).`,
      }),
    },
    {
      q: localizeText(language, {
        es: `¿Cuánto dura el viaje y en qué horario sale desde ${originName || 'el origen'}?`,
        en: `How long does the trip take and what is the departure schedule from ${originName || 'origin'}?`,
        fr: `Quelle est la durée du trajet et quels sont les horaires depuis ${originName || 'le départ'} ?`,
      }),
      a: localizeText(language, {
        es: `La duración aproximada del traslado es de ${duration} horas (${availability}). Horario de salida: ${scheduleDisplay}. Recomendamos estar listo en el lobby 15 minutos antes.`,
        en: `The estimated travel time is ${duration} hours (${availability}). Departure schedule: ${scheduleDisplay}. Please be ready at your hotel lobby 15 minutes prior to pickup.`,
        fr: `La durée estimée du trajet est de ${duration} heures (${availability}). Horaires de départ : ${scheduleDisplay}. Veuillez vous présenter dans le hall 15 minutes avant l'heure prévue.`,
      }),
    },
    {
      q: isInternational
        ? localizeText(language, {
            es: `¿Qué documentos necesito para cruzar la frontera en la ruta ${routeName}?`,
            en: `What documents do I need for the border crossing on the ${routeName} route?`,
            fr: `Quels documents sont nécessaires pour le passage de frontière sur le trajet ${routeName} ?`,
          })
        : localizeText(language, {
            es: `¿Dónde me recogen y dónde me dejan en ${destName || 'el destino'}?`,
            en: `Where are the pickup and drop-off locations in ${originName || 'origin'} and ${destName || 'destination'}?`,
            fr: `Où s'effectuent la prise en charge et la dépose à ${originName || 'départ'} et ${destName || 'destination'} ?`,
          }),
      a: isInternational
        ? localizeText(language, {
            es: `Al ser un servicio internacional, debes presentar tu pasaporte físico vigente con al menos 6 meses de validez (y visa si aplica según tu nacionalidad). Nuestro equipo brinda asistencia durante todo el trámite migratorio en frontera; se recomienda llevar algo de efectivo en USD para posibles tasas municipales fronterizas.`,
            en: `As this is an international cross-border service, you must carry a valid physical passport with at least 6 months of validity remaining (plus any required visa for your nationality). Our team assists you throughout the border immigration process; carry a small amount of USD cash for potential local border fees.`,
            fr: `S'agissant d'un trajet international transfrontalier, vous devez présenter un passeport physique valide au moins 6 mois (et un visa si requis selon votre nationalité). Notre équipe vous accompagne tout au long des formalités frontalières ; prévoyez un peu d'espèces en USD pour d'éventuelles taxes locales.`,
          })
        : localizeText(language, {
            es: `Ofrecemos recogida directa en hoteles, hostales o direcciones céntricas de ${originName || 'origen'} y entrega puerta a puerta en alojamientos principales de ${destName || 'destino'}. Puedes seleccionar tu hostal o ingresar una dirección personalizada al reservar.`,
            en: `We offer direct pickup at hotels, hostels, or central addresses in ${originName || 'origin'} and door-to-door drop-off at main accommodations in ${destName || 'destination'}. You can select your hostel or enter a custom address during checkout.`,
            fr: `Nous assurons la prise en charge directe aux hôtels, auberges ou adresses centrales à ${originName || 'départ'} et la dépose porte-à-porte dans les principaux hébergements de ${destName || 'destination'}. Vous pourrez choisir votre hôtel ou saisir une adresse personnalisée lors de la réservation.`,
          }),
    },
    {
      q: localizeText(language, {
        es: '¿Puedo llevar tabla de surf o equipaje adicional?',
        en: 'Can I bring a surfboard or extra luggage?',
        fr: 'Puis-je transporter une planche de surf ou des bagages supplémentaires ?',
      }),
      a: localizeText(language, {
        es: `La tarifa base incluye ${luggagePolicy}. Si viajas con tabla de surf, maleta extra o equipo voluminoso, puedes añadir las opciones de equipaje adicional directamente en el formulario de reserva.`,
        en: `The base fare includes ${luggagePolicy}. If you are traveling with a surfboard, extra suitcase, or bulky gear, you can add extra luggage options directly in the booking form.`,
        fr: `Le tarif de base inclut ${luggagePolicy}. Si vous voyagez avec une planche de surf, une valise supplémentaire ou un équipement encombrant, vous pouvez ajouter l'option bagage supplémentaire lors de la réservation.`,
      }),
    },
    {
      q: localizeText(language, {
        es: '¿Cómo funcionan los pagos y cancelaciones?',
        en: 'How do payments and cancellations work?',
        fr: 'Comment fonctionnent les paiements et les annulations ?',
      }),
      a: localizeText(language, {
        es: `${cancellationPolicy || 'Cancelación gratuita hasta 24 horas antes de la salida.'} Puedes pagar en línea de forma segura con tarjeta, PayPal o elegir pago al abordar según disponibilidad.`,
        en: `${cancellationPolicy || 'Free cancellation up to 24 hours before departure.'} You can pay securely online by card or PayPal, or choose pay on arrival where available.`,
        fr: `${cancellationPolicy || "Annulation gratuite jusqu'à 24 heures avant le départ."} Vous pouvez payer en ligne par carte ou PayPal, ou opter pour le paiement à l'arrivée selon disponibilité.`,
      }),
    },
  ];

  const routeFaqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: routeFaqs.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };

  return (
    <div className="bg-slate-50">
      <SEO
        title={localizeText(language, {
          es: `Shuttle ${routeName} | Desde $${shuttle.price} USD`,
          en: `${routeName} Shuttle | From $${shuttle.price} USD`,
          fr: `Navette ${routeName} | Dès $${shuttle.price} USD`,
        })}
        description={
          description ||
          localizeText(language, {
            es: `Shuttle ${routeName}. ${duration} horas, $${shuttle.price} USD ${perUnitText}. Reserva en línea con confirmación inmediata.`,
            en: `${routeName} Shuttle. ${duration} hours, $${shuttle.price} USD ${perUnitText}. Book online with instant confirmation.`,
            fr: `Navette ${routeName}. ${duration} heures, $${shuttle.price} USD ${perUnitText}. Réservez en ligne avec confirmation immédiate.`,
          })
        }
        path={`/shuttles/${shuttle.slug}`}
        image={getImageUrl(shuttle.image_url || (shuttle as any).destination_image || (shuttle as any).origin_image)}
        type="product"
        jsonLd={[tripSchema, breadcrumbSchema, transferSchema, routeFaqSchema]}
      />
      {/* Barra de Navegación / Volver */}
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
            {(shuttle as any).origin_slug && originName ? (
              <>
                <Link to={localizePath(`/cities/${(shuttle as any).origin_slug}`, language)} className="hover:text-emerald-600">
                  {originName}
                </Link>
                <span>/</span>
              </>
            ) : null}
            <span className="font-semibold text-slate-800 truncate max-w-xs">{routeName}</span>
          </nav>
        </div>
      </div>

      {isPaused && (
        <div className="bg-amber-50 border-b border-amber-200 py-3 px-4">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-amber-900 text-xs sm:text-sm font-medium">
            <span>
              ⚠️{' '}
              {localizeText(language, {
                es: 'Este viaje se encuentra actualmente pausado o no disponible para reservas automáticas en línea.',
                en: 'This route is currently paused or unavailable for automated online bookings.',
                fr: 'Ce trajet est actuellement suspendu ou indisponible pour la réservation automatique en ligne.',
              })}
            </span>
            <Link to={localizePath('/', language)} className="text-emerald-700 hover:text-emerald-800 font-bold underline whitespace-nowrap">
              {localizeText(language, {
                es: 'Ver otros shuttles activos →',
                en: 'View active shuttles →',
                fr: 'Voir les navettes actives →',
              })}
            </Link>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl overflow-hidden shadow-sm mb-6">
              <div className="relative h-64 md:h-96 bg-slate-100">
                <div className="absolute top-4 left-4 z-10">
                  <TripTypeBadge tripType={shuttle.trip_type} language={language} variant="overlay" />
                </div>
                <img
                  src={getImageUrl(images[currentImageIndex])}
                  alt={shuttle.name}
                  className="w-full h-full object-cover"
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
                {images.length > 1 && (
                  <>
                    <button
                      className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/80 rounded-full flex items-center justify-center hover:bg-white"
                      onClick={() => setCurrentImageIndex((prev) => (prev > 0 ? prev - 1 : images.length - 1))}
                    >
                      <ChevronLeft className="w-6 h-6" />
                    </button>
                    <button
                      className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/80 rounded-full flex items-center justify-center hover:bg-white"
                      onClick={() => setCurrentImageIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0))}
                    >
                      <ChevronRight className="w-6 h-6" />
                    </button>
                  </>
                )}
              </div>
              <div className="p-6">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <Badge variant={shuttle.service_type === 'international' ? 'warning' : 'success'}>
                    {serviceTypeLabel}
                  </Badge>
                  <TripTypeBadge tripType={shuttle.trip_type} language={language} variant="inline" />
                  <a
                    href="#reviews-section"
                    onClick={(e) => {
                      e.preventDefault();
                      document.getElementById('reviews-section')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="flex items-center gap-1.5 text-amber-500 hover:text-amber-600 transition-colors py-0.5 px-2 rounded-md hover:bg-amber-50 cursor-pointer"
                  >
                    <Star className="w-4 h-4 fill-current" />
                    <span className="text-sm font-bold text-slate-800">
                      {(Number(reviewStats?.averageRating) || rating).toFixed(1)}
                    </span>
                    <span className="text-xs text-slate-500 font-normal underline decoration-slate-300">
                      ({reviewStats?.reviewCount || reviews.length}{' '}
                      {localizeText(language, { es: 'reseñas', en: 'reviews', fr: 'avis' })})
                    </span>
                  </a>
                </div>
                <h1 className="text-2xl md:text-3xl font-bold text-slate-900 mb-4">{routeName}</h1>
                
                <div className="flex flex-wrap gap-4 text-sm text-slate-600 mb-6">
                  {duration > 0 && (
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-emerald-600" />
                      <span>{duration} {t('shuttle.hours')}</span>
                    </div>
                  )}
                  {shuttle.schedule && (
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-emerald-600" />
                      <span>
                        {localizeText(language, {
                          es: 'Salida: ',
                          en: 'Departure: ',
                          fr: 'Départ : ',
                        })}
                        {shuttle.schedule}
                      </span>
                    </div>
                  )}
                  {availability && (
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-emerald-600" />
                      <span>{availability}</span>
                    </div>
                  )}
                </div>

                <TripTypeCallout tripType={shuttle.trip_type} language={language} />

                <p className="text-slate-600 mb-6">{description}</p>

                <div className="space-y-6">
                  {shuttle.included && shuttle.included.trim().length > 0 && (
                    <div>
                      <h3 className="font-semibold text-slate-900 mb-3">{t('shuttle.whatsIncluded')}</h3>
                      <TripServicesGrid includedRaw={shuttle.included} language={language} />
                    </div>
                  )}

                  {shuttle.to_bring && shuttle.to_bring.trim().length > 0 && (
                    <div>
                      <h3 className="font-semibold text-slate-900 mb-3">{t('shuttle.whatToBring')}</h3>
                      <TripToBringGrid toBringRaw={shuttle.to_bring} language={language} />
                    </div>
                  )}

                  <div>
                    <h3 className="font-semibold text-slate-900 mb-2">{t('shuttle.luggagePolicy')}</h3>
                    <p className="text-sm text-slate-600">{luggagePolicy}</p>
                  </div>

                  {luggageOptions.length > 0 && (
                    <div>
                      <h3 className="font-semibold text-slate-900 mb-2">{t('shuttle.extraLuggageOptions')}</h3>
                      <ul className="space-y-2">
                        {luggageOptions.map((option, index) => (
                          <li key={index} className="flex items-center justify-between text-sm text-slate-600">
                            <span>{option.name}</span>
                            <span className="font-medium text-emerald-600">+${option.price}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {shuttle.pickup_info && shuttle.pickup_info.trim().length > 0 && (
                    <div>
                      <h3 className="font-semibold text-slate-900 mb-3">{t('shuttle.pickupInformation')}</h3>
                      <TripPickupDropoffGrid pickupInfoRaw={shuttle.pickup_info} language={language} />
                    </div>
                  )}

                  <div>
                    <h3 className="font-semibold text-slate-900 mb-2">{t('shuttle.pets')}</h3>
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      {petsAllowed ? (
                        <>
                          <CheckCircle className="w-4 h-4 text-emerald-500" />
                          <span>{t('shuttle.petsAllowed')}</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4 text-red-500" />
                          <span>{t('shuttle.petsNotAllowed')}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {cancellationPolicy && (
                    <div>
                      <h3 className="font-semibold text-slate-900 mb-2">{t('shuttle.cancellationPolicy')}</h3>
                      <p className="text-sm text-slate-600">{cancellationPolicy}</p>
                    </div>
                  )}

                  {operator && (
                    <div>
                      <h3 className="font-semibold text-slate-900 mb-2">{t('shuttle.operatedBy')}</h3>
                      <p className="text-sm text-slate-600">{operator}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>


          <div className="lg:col-span-1">
            <Card className="sticky top-24">
              <CardHeader>
                <CardTitle>{t('shuttle.bookThisShuttle')}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="mb-4">
                  <span className="text-3xl font-bold text-emerald-600">${shuttle.price}</span>
                  <span className="text-slate-500"> {priceUnit}</span>
                </div>

                <div className="mb-4">
                  <TripTypeBadge
                    tripType={shuttle.trip_type}
                    language={language}
                    variant="inline"
                    className="w-full justify-center py-1.5 text-xs"
                  />
                </div>

                {shuttle.pickup_info && (
                  <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                    <p className="text-sm font-medium text-amber-800 mb-1">{t('shuttle.pickupInformation')}</p>
                    <p className="text-xs text-amber-700 whitespace-pre-line">{shuttle.pickup_info}</p>
                  </div>
                )}

                <div className="space-y-3 text-sm text-slate-600 mb-4">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-slate-400" />
                    <span>{duration} {t('shuttle.hours')}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    <span>
                      {dates.length}{' '}
                      {localizeText(language, {
                        es: 'fechas disponibles',
                        en: 'available dates',
                        fr: 'dates disponibles',
                      })}
                    </span>
                  </div>
                </div>

                {shuttle.is_available === false || shuttle.is_available === 0 || (shuttle as any).is_available === '0' ? (
                  <div className="space-y-2">
                    <Button className="w-full bg-slate-300 dark:bg-slate-700 text-slate-500 cursor-not-allowed" size="lg" disabled>
                      {localizeText(language, {
                        es: 'Ruta Pausada',
                        en: 'Route Paused',
                        fr: 'Itinéraire suspendu',
                      })}
                    </Button>
                    <p className="text-xs text-center text-slate-500">
                      {localizeText(language, {
                        es: 'Consulta por salidas privadas o fechas especiales vía WhatsApp.',
                        en: 'Inquire for private or custom dates via WhatsApp.',
                        fr: 'Renseignez-vous sur les départs privés ou dates spéciales via WhatsApp.',
                      })}
                    </p>
                  </div>
                ) : (
                  <Button className="w-full" size="lg" onClick={handleBooking}>
                    {t('shuttle.reserveNow')}
                  </Button>
                )}
                <p className="text-xs text-center text-slate-500 mt-2">
                  {t('shuttle.demoMode')}
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
        {/* SECCIÓN DE GUÍA PRÁCTICA Y PREGUNTAS FRECUENTES DE LA RUTA */}
        <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 md:p-8 space-y-6 mt-12">
          <div className="flex items-start gap-3 pb-4 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center flex-shrink-0">
              {isInternational ? <ShieldCheck className="w-5 h-5" /> : <Info className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                {localizeText(language, {
                  es: `Guía Práctica y Preguntas Frecuentes: ${routeName}`,
                  en: `Travel Guide & Frequently Asked Questions: ${routeName}`,
                  fr: `Guide pratique et questions fréquentes : ${routeName}`,
                })}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {isInternational
                  ? localizeText(language, {
                      es: 'Información clave de cruce fronterizo, documentación CA-4, recogida puerta a puerta y equipaje.',
                      en: 'Key cross-border travel tips, passport & CA-4 requirements, door-to-door pickup and luggage details.',
                      fr: 'Informations clés sur le passage de frontière, le passeport et les règles CA-4, la prise en charge et les bagages.',
                    })
                  : localizeText(language, {
                      es: 'Todo lo que debes saber sobre horarios, puntos de recogida en hotel, equipaje y cancelación.',
                      en: 'Everything you need to know about schedules, hotel pickup points, luggage and cancellation.',
                      fr: 'Tout ce qu’il faut savoir sur les horaires, la prise en charge à l’hôtel, les bagages et l’annulation.',
                    })}
              </p>
            </div>
          </div>

          <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-4 text-xs sm:text-sm text-emerald-950 leading-relaxed">
            {isInternational
              ? localizeText(language, {
                  es: `Viaje internacional de ${originName || 'origen'} a ${destName || 'destino'}: nuestro conductor y equipo te orientan en el cruce fronterizo (trámites migratorios de salida y entrada). Recuerda portar pasaporte vigente (mínimo 6 meses) y efectivo en USD para posibles tasas locales.`,
                  en: `International cross-border transfer from ${originName || 'origin'} to ${destName || 'destination'}: our driver and team guide you through immigration exit and entry procedures. Please bring a passport valid for at least 6 months and small USD cash for potential local border fees.`,
                  fr: `Transfert international de ${originName || 'départ'} vers ${destName || 'destination'} : notre chauffeur et notre équipe vous accompagnent lors des formalités douanières et d'immigration. Pensez à avoir un passeport valide au moins 6 mois et un peu d'espèces en USD pour d'éventuelles taxes frontalières.`,
                })
              : localizeText(language, {
                  es: `Traslado directo de ${originName || 'origen'} a ${destName || 'destino'} en van turística con aire acondicionado. Salidas programadas (${scheduleDisplay}) con recogida puerta a puerta en hoteles y hostales 15 minutos antes de la hora de salida.`,
                  en: `Direct tourist van transfer from ${originName || 'origin'} to ${destName || 'destination'} with air conditioning. Scheduled departures (${scheduleDisplay}) with door-to-door pickup at hotels and hostels 15 minutes prior to departure.`,
                  fr: `Transfert direct en minibus touristique climatisé de ${originName || 'départ'} vers ${destName || 'destination'}. Départs programmés (${scheduleDisplay}) avec prise en charge porte-à-porte dans les hôtels et auberges 15 minutes avant le départ.`,
                })}
          </div>

          <div className="space-y-3">
            {routeFaqs.map((faq, idx) => (
              <details key={idx} className="group border border-slate-200 rounded-xl overflow-hidden">
                <summary className="flex items-center justify-between cursor-pointer list-none px-4 py-3.5 bg-slate-50 hover:bg-slate-100 transition-colors text-sm font-semibold text-slate-900">
                  <span>{faq.q}</span>
                  <ChevronDown className="w-4 h-4 text-slate-500 flex-shrink-0 ml-3 group-open:rotate-180 transition-transform" />
                </summary>
                <div className="px-4 py-3 text-xs sm:text-sm text-slate-600 leading-relaxed bg-white border-t border-slate-100">
                  {faq.a}
                </div>
              </details>
            ))}
          </div>
        </section>

              {/* SECCIÓN DE RESEÑAS Y VALORACIONES AL FINAL DE LA PÁGINA */}
        <div id="reviews-section" className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 md:p-8 space-y-6 mt-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-emerald-600" />
                    <h2 className="text-xl font-bold text-slate-900">
                      {localizeText(language, {
                        es: 'Reseñas y Valoraciones de Viajeros',
                        en: 'Traveler Reviews & Ratings',
                        fr: 'Avis et notes des voyageurs',
                      })}
                    </h2>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {localizeText(language, {
                      es: 'Experiencias reales compartidas por pasajeros que han realizado esta ruta',
                      en: 'Real experiences shared by travelers who booked this shuttle',
                      fr: 'Expériences réelles partagées par les voyageurs ayant effectué ce trajet',
                    })}
                  </p>
                </div>

                <Button
                  onClick={() => setShowReviewForm((prev) => !prev)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm flex items-center gap-2 self-start sm:self-auto"
                >
                  <Star className="w-4 h-4 fill-current text-amber-300" />
                  <span>
                    {showReviewForm
                      ? localizeText(language, {
                          es: 'Cancelar Reseña',
                          en: 'Cancel Review',
                          fr: "Annuler l'avis",
                        })
                      : localizeText(language, {
                          es: 'Escribir una Reseña',
                          en: 'Write a Review',
                          fr: 'Écrire un avis',
                        })}
                  </span>
                </Button>
              </div>

              {/* Feedback Alert */}
              {reviewFeedback && (
                <div
                  className={`p-4 rounded-xl flex items-start gap-3 border text-xs font-medium transition-all ${
                    reviewFeedback.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-red-50 border-red-200 text-red-800'
                  }`}
                >
                  {reviewFeedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                  )}
                  <span>{reviewFeedback.message}</span>
                </div>
              )}

              {/* Formulario para Escribir Reseña */}
              {showReviewForm && (
                <form
                  onSubmit={handleSubmitReview}
                  className="bg-slate-50/80 border border-emerald-100 rounded-xl p-5 md:p-6 space-y-4 animate-in fade-in duration-200"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                    <h3 className="text-sm font-bold text-slate-900">
                      {localizeText(language, {
                        es: 'Comparte tu experiencia con otros viajeros',
                        en: 'Share your trip experience',
                        fr: 'Partagez votre expérience de voyage',
                      })}
                    </h3>
                    <span className="text-[11px] text-slate-500 font-medium">
                      {localizeText(language, {
                        es: 'Puntuación obligatoria',
                        en: 'Rating required',
                        fr: 'Note obligatoire',
                      })}
                    </span>
                  </div>

                  {/* Selector de Estrellas Interactivo */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {localizeText(language, {
                        es: '¿Cómo calificarías este viaje?',
                        en: 'How would you rate this trip?',
                        fr: 'Comment évalueriez-vous ce trajet ?',
                      })}
                    </label>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => {
                          const isActive = (hoverRating || reviewForm.rating) >= star;
                          return (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setReviewForm({ ...reviewForm, rating: star })}
                              onMouseEnter={() => setHoverRating(star)}
                              onMouseLeave={() => setHoverRating(0)}
                              className="p-1 text-slate-300 hover:scale-110 transition-transform focus:outline-none"
                            >
                              <Star
                                className={`w-7 h-7 ${
                                  isActive ? 'text-amber-400 fill-amber-400' : 'text-slate-300'
                                } transition-colors`}
                              />
                            </button>
                          );
                        })}
                      </div>
                      <span className="text-xs font-semibold text-slate-700 ml-2">
                        {reviewForm.rating === 5 &&
                          localizeText(language, {
                            es: '¡Excelente servicio! (5/5)',
                            en: 'Excellent! (5/5)',
                            fr: 'Excellent ! (5/5)',
                          })}
                        {reviewForm.rating === 4 &&
                          localizeText(language, {
                            es: 'Muy bueno (4/5)',
                            en: 'Very Good (4/5)',
                            fr: 'Très bien (4/5)',
                          })}
                        {reviewForm.rating === 3 &&
                          localizeText(language, {
                            es: 'Promedio / Bueno (3/5)',
                            en: 'Good (3/5)',
                            fr: 'Bien (3/5)',
                          })}
                        {reviewForm.rating === 2 &&
                          localizeText(language, {
                            es: 'Regular (2/5)',
                            en: 'Fair (2/5)',
                            fr: 'Moyen (2/5)',
                          })}
                        {reviewForm.rating === 1 &&
                          localizeText(language, {
                            es: 'Mala experiencia (1/5)',
                            en: 'Poor (1/5)',
                            fr: 'Mauvais (1/5)',
                          })}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {localizeText(language, {
                          es: 'Tu Nombre o Apodo',
                          en: 'Your Name',
                          fr: 'Votre nom',
                        })}{' '}
                        *
                      </label>
                      <Input
                        type="text"
                        placeholder={localizeText(language, {
                          es: 'Ej. Sofía Méndez',
                          en: 'e.g. Sophia Mendez',
                          fr: 'ex. Claire Dupont',
                        })}
                        value={reviewForm.user_name}
                        onChange={(e) => setReviewForm({ ...reviewForm, user_name: e.target.value })}
                        required
                        className="bg-white text-xs h-9"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {localizeText(language, {
                          es: 'Tu Correo Electrónico',
                          en: 'Your Email',
                          fr: 'Votre e-mail',
                        })}{' '}
                        (
                        {localizeText(language, {
                          es: 'Opcional / Privado',
                          en: 'Optional / Private',
                          fr: 'Optionnel / Privé',
                        })}
                        )
                      </label>
                      <Input
                        type="email"
                        placeholder={localizeText(language, {
                          es: 'tu-correo@ejemplo.com',
                          en: 'your-email@example.com',
                          fr: 'votre-email@exemple.com',
                        })}
                        value={reviewForm.user_email}
                        onChange={(e) => setReviewForm({ ...reviewForm, user_email: e.target.value })}
                        className="bg-white text-xs h-9"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {localizeText(language, {
                        es: 'Tu Reseña o Comentario',
                        en: 'Your Review',
                        fr: 'Votre avis',
                      })}{' '}
                      *
                    </label>
                    <textarea
                      rows={3}
                      placeholder={localizeText(language, {
                        es: 'Cuéntanos cómo fue el viaje, la puntualidad del chofer, la comodidad del vehículo, etc...',
                        en: 'Tell us about the ride, punctuality, comfort, driver...',
                        fr: 'Racontez-nous le trajet, la ponctualité du chauffeur, le confort du véhicule...',
                      })}
                      value={reviewForm.comment}
                      onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                      required
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setShowReviewForm(false)}
                      className="text-xs"
                    >
                      {localizeText(language, { es: 'Cancelar', en: 'Cancel', fr: 'Annuler' })}
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={submittingReview}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm flex items-center gap-1.5"
                    >
                      {submittingReview ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>
                            {localizeText(language, {
                              es: 'Publicando...',
                              en: 'Publishing...',
                              fr: 'Publication...',
                            })}
                          </span>
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          <span>
                            {localizeText(language, {
                              es: 'Publicar Reseña',
                              en: 'Submit Review',
                              fr: "Publier l'avis",
                            })}
                          </span>
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              )}

              {/* Resumen de Calificación */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-5 bg-slate-50 rounded-xl border border-slate-100">
                {/* Puntuación Media */}
                <div className="flex flex-col items-center justify-center text-center p-2 md:border-r border-slate-200">
                  <div className="text-4xl md:text-5xl font-extrabold text-slate-900 tracking-tight">
                    {(Number(reviewStats?.averageRating) || rating).toFixed(1)}
                  </div>
                  <div className="flex items-center gap-1 text-amber-400 my-2">
                    {[1, 2, 3, 4, 5].map((s) => {
                      const currentScore = Number(reviewStats?.averageRating) || rating;
                      return (
                        <Star
                          key={s}
                          className={`w-5 h-5 ${
                            currentScore >= s - 0.2
                              ? 'fill-current text-amber-400'
                              : currentScore >= s - 0.7
                              ? 'text-amber-400 fill-amber-400/50'
                              : 'text-slate-300'
                          }`}
                        />
                      );
                    })}
                  </div>
                  <div className="text-xs text-slate-500 font-medium">
                    {localizeText(language, { es: 'Basado en', en: 'Based on', fr: 'Basé sur' })}{' '}
                    <strong>{reviewStats?.reviewCount || reviews.length}</strong>{' '}
                    {localizeText(language, {
                      es: 'opiniones verificadas',
                      en: 'verified reviews',
                      fr: 'avis vérifiés',
                    })}
                  </div>
                </div>

                {/* Barras de Desglose de Estrellas */}
                <div className="md:col-span-2 space-y-2 flex flex-col justify-center">
                  {[5, 4, 3, 2, 1].map((starNum) => {
                    const count = reviewStats?.distribution?.[starNum as 1 | 2 | 3 | 4 | 5] || 0;
                    const total = reviewStats?.reviewCount || reviews.length || 1;
                    const percent = Math.round((count / (total || 1)) * 100);

                    return (
                      <div key={starNum} className="flex items-center gap-3 text-xs text-slate-600">
                        <div className="flex items-center gap-1 w-12 flex-shrink-0 font-medium">
                          <span>{starNum}</span>
                          <Star className="w-3.5 h-3.5 text-amber-400 fill-current" />
                        </div>
                        <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-amber-400 rounded-full transition-all duration-500"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                        <span className="w-8 text-right text-slate-400 text-[11px] font-mono">
                          {count}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Lista de Reseñas de Clientes */}
              <div className="space-y-4 pt-2">
                <h3 className="text-sm font-bold text-slate-900 flex items-center justify-between">
                  <span>
                    {localizeText(language, {
                      es: 'Opiniones Recientes',
                      en: 'Recent Traveler Reviews',
                      fr: 'Avis récents',
                    })}
                  </span>
                  <span className="text-xs font-normal text-slate-500">
                    {reviews.length}{' '}
                    {localizeText(language, {
                      es: 'comentarios',
                      en: 'comments',
                      fr: 'commentaires',
                    })}
                  </span>
                </h3>

                {loadingReviews ? (
                  <div className="p-8 flex justify-center text-slate-400">
                    <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
                  </div>
                ) : reviews.length === 0 ? (
                  <div className="text-center py-10 px-4 bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                    <Star className="w-8 h-8 text-amber-300 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-slate-800">
                      {localizeText(language, {
                        es: 'Aún no hay reseñas registradas para esta ruta',
                        en: 'No reviews recorded for this route yet',
                        fr: 'Aucun avis enregistré pour cet itinéraire pour le moment',
                      })}
                    </p>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                      {localizeText(language, {
                        es: '¿Viajaste con nosotros en este shuttle? Comparte tu opinión haciendo clic en "Escribir una Reseña".',
                        en: 'Did you travel with us on this route? Share your experience with other travelers!',
                        fr: 'Vous avez voyagé avec nous sur cette ligne ? Partagez votre expérience avec les autres voyageurs !',
                      })}
                    </p>
                    <Button
                      size="sm"
                      onClick={() => setShowReviewForm(true)}
                      className="mt-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium"
                    >
                      {localizeText(language, {
                        es: 'Sé el primero en calificar',
                        en: 'Be the first to review',
                        fr: 'Soyez le premier à donner votre avis',
                      })}
                    </Button>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {reviews.map((rev) => {
                      const firstInitial = (rev.user_name || 'V').charAt(0).toUpperCase();
                      const reviewLocale = language === 'es' ? 'es-ES' : language === 'fr' ? 'fr-FR' : 'en-US';
                      const dateStr = rev.created_at
                        ? new Date(rev.created_at).toLocaleDateString(reviewLocale, {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })
                        : '';

                      return (
                        <div key={rev.id} className="py-4 first:pt-0 last:pb-0 space-y-2">
                          <div className="flex items-center justify-between flex-wrap gap-2">
                            <div className="flex items-center gap-2.5">
                              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-emerald-600 to-teal-500 text-white font-bold text-xs flex items-center justify-center shadow-sm">
                                {firstInitial}
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-semibold text-slate-900">{rev.user_name}</span>
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-medium border border-emerald-200">
                                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                    <span>
                                      {localizeText(language, {
                                        es: 'Viajero Verificado',
                                        en: 'Verified Traveler',
                                        fr: 'Voyageur vérifié',
                                      })}
                                    </span>
                                  </span>
                                </div>
                                <span className="text-[11px] text-slate-400 block">{dateStr}</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 text-amber-400 bg-amber-50/70 border border-amber-200/60 px-2 py-1 rounded-md">
                              {[1, 2, 3, 4, 5].map((s) => (
                                <Star
                                  key={s}
                                  className={`w-3.5 h-3.5 ${
                                    s <= rev.rating ? 'fill-current text-amber-400' : 'text-slate-200'
                                  }`}
                                />
                              ))}
                              <span className="text-xs font-bold text-slate-700 ml-1">{rev.rating}.0</span>
                            </div>
                          </div>

                          <p className="text-xs text-slate-600 leading-relaxed pl-11">
                            {rev.comment}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
      </div>

      {showBookingModal && (
        <BookingModal
          shuttle={{ ...shuttle, name: routeName }}
          dates={dates}
          luggageOptions={luggageOptions}
          onClose={() => setShowBookingModal(false)}
          onSuccess={handleBookingSuccess}
        />
      )}

      {confirmedBooking && (
        <BookingConfirmationModal
          shuttle={{ ...shuttle, name: routeName }}
          booking={confirmedBooking}
          onClose={() => setConfirmedBooking(null)}
        />
      )}
    </div>
  );
};
