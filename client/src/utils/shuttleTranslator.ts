import type { LuggageOption } from '../types';
import { localizeText } from '../i18n';

/**
 * Common phrase mappings between English, Spanish, and French for dynamic shuttle data.
 */
const TERM_DICTIONARY: Record<string, { en: string; es: string; fr: string }> = {
  // Amenities & Included
  'air conditioning': { en: 'Air conditioning', es: 'Aire acondicionado', fr: 'Climatisation' },
  'aire acondicionado': { en: 'Air conditioning', es: 'Aire acondicionado', fr: 'Climatisation' },
  'climatisation': { en: 'Air conditioning', es: 'Aire acondicionado', fr: 'Climatisation' },
  'a/c': { en: 'A/C', es: 'A/C', fr: 'Clim' },
  'ac': { en: 'A/C', es: 'A/C', fr: 'Clim' },
  'parada de servicio': { en: 'Rest Stop', es: 'Parada de Servicio', fr: 'Arrêt technique' },
  'rest stop': { en: 'Rest Stop', es: 'Parada de Servicio', fr: 'Arrêt technique' },
  'tv': { en: 'TV', es: 'TV', fr: 'TV' },
  'tablets': { en: 'Tablets', es: 'Tablets', fr: 'Tablettes' },
  'tablet': { en: 'Tablets', es: 'Tablets', fr: 'Tablettes' },
  'enchufe de carga': { en: 'Power Outlets / USB', es: 'Enchufe de Carga', fr: 'Prises électriques / USB' },
  'power outlets': { en: 'Power Outlets / USB', es: 'Enchufe de Carga', fr: 'Prises électriques / USB' },
  'power outlet': { en: 'Power Outlets / USB', es: 'Enchufe de Carga', fr: 'Prises électriques / USB' },
  'asientos reclinables': { en: 'Reclining Seats', es: 'Asientos Reclinables', fr: 'Sièges inclinables' },
  'asientos rreclinables': { en: 'Reclining Seats', es: 'Asientos Reclinables', fr: 'Sièges inclinables' },
  'reclining seats': { en: 'Reclining Seats', es: 'Asientos Reclinables', fr: 'Sièges inclinables' },
  'alimentos y bebidas': { en: 'Snacks & Drinks', es: 'Alimentos y Bebidas', fr: 'Collations et boissons' },
  'snacks & drinks': { en: 'Snacks & Drinks', es: 'Alimentos y Bebidas', fr: 'Collations et boissons' },
  'snacks / botella de agua': { en: 'Snacks & Water', es: 'Snacks / botella de agua', fr: 'Collations et eau' },
  'door-to-door service': { en: 'Door-to-door service', es: 'Servicio puerta a puerta', fr: 'Service porte-à-porte' },
  'servicio puerta a puerta': { en: 'Door-to-door service', es: 'Servicio puerta a puerta', fr: 'Service porte-à-porte' },
  'free wifi': { en: 'Free WiFi', es: 'WiFi gratuito', fr: 'Wi-Fi gratuit' },
  'wifi gratuito': { en: 'Free WiFi', es: 'WiFi gratuito', fr: 'Wi-Fi gratuit' },
  'wifi': { en: 'WiFi', es: 'WiFi', fr: 'Wi-Fi' },
  'azafata': { en: 'Trip Attendant', es: 'Azafata', fr: 'Accompagnateur de bord' },
  'trip attendant': { en: 'Trip Attendant', es: 'Azafata', fr: 'Accompagnateur de bord' },
  'equipaje incluido': { en: 'Luggage Included', es: 'Equipaje Incluido', fr: 'Bagages inclus' },
  'luggage included': { en: 'Luggage Included', es: 'Equipaje Incluido', fr: 'Bagages inclus' },
  'seguro de viajero': { en: 'Travel Insurance', es: 'Seguro de Viajero', fr: 'Assurance voyageur' },
  'travel insurance': { en: 'Travel Insurance', es: 'Seguro de Viajero', fr: 'Assurance voyageur' },
  'mascotas permitidas': { en: 'Pet Friendly', es: 'Mascotas Permitidas', fr: 'Animaux acceptés' },
  'pet friendly': { en: 'Pet Friendly', es: 'Mascotas Permitidas', fr: 'Animaux acceptés' },
  'bilingual driver': { en: 'Bilingual driver', es: 'Conductor bilingüe', fr: 'Chauffeur bilingue' },
  'conductor bilingue': { en: 'Bilingual driver', es: 'Conductor bilingüe', fr: 'Chauffeur bilingue' },
  'conductor bilingüe': { en: 'Bilingual driver', es: 'Conductor bilingüe', fr: 'Chauffeur bilingue' },
  'conductor profesional': { en: 'Professional Driver', es: 'Conductor Profesional', fr: 'Chauffeur professionnel' },
  'professional driver': { en: 'Professional Driver', es: 'Conductor Profesional', fr: 'Chauffeur professionnel' },
  'border assistance': { en: 'Border crossing assistance', es: 'Asistencia en el cruce de frontera', fr: 'Assistance au passage de frontière' },
  'asistencia en frontera': { en: 'Border crossing assistance', es: 'Asistencia en el cruce de frontera', fr: 'Assistance au passage de frontière' },
  'luggage assistance': { en: 'Luggage assistance', es: 'Asistencia con el equipaje', fr: 'Assistance bagages' },

  // What to bring
  'water': { en: 'Water', es: 'Agua', fr: 'Eau' },
  'agua': { en: 'Water', es: 'Agua', fr: 'Eau' },
  'book or kindle': { en: 'Book or Kindle', es: 'Libro o lector digital', fr: 'Livre ou liseuse' },
  'libro o kindle': { en: 'Book or Kindle', es: 'Libro o lector digital', fr: 'Livre ou liseuse' },
  'book': { en: 'Book or Kindle', es: 'Libro de lectura', fr: 'Livre de lecture' },
  'libro': { en: 'Book or Kindle', es: 'Libro de lectura', fr: 'Livre de lecture' },
  'headphones': { en: 'Headphones', es: 'Audífonos', fr: 'Écouteurs' },
  'audifonos': { en: 'Headphones', es: 'Audífonos', fr: 'Écouteurs' },
  'audífonos': { en: 'Headphones', es: 'Audífonos', fr: 'Écouteurs' },
  'camera': { en: 'Camera', es: 'Cámara', fr: 'Appareil photo' },
  'camara': { en: 'Camera', es: 'Cámara', fr: 'Appareil photo' },
  'cámara': { en: 'Camera', es: 'Cámara', fr: 'Appareil photo' },
  'passport': { en: 'Passport / ID', es: 'Pasaporte / Identificación', fr: "Passeport / Pièce d'identité" },
  'pasaporte': { en: 'Passport / ID', es: 'Pasaporte / Identificación', fr: "Passeport / Pièce d'identité" },
  'passport / id': { en: 'Passport / ID', es: 'Pasaporte / Documento de identidad', fr: "Passeport / Pièce d'identité" },
  'pasaporte / documento de identidad': { en: 'Passport / ID', es: 'Pasaporte / Documento de identidad', fr: "Passeport / Pièce d'identité" },
  'pasaporte / identificacion': { en: 'Passport / ID', es: 'Pasaporte / Identificación', fr: "Passeport / Pièce d'identité" },
  'pasaporte / identificación': { en: 'Passport / ID', es: 'Pasaporte / Identificación', fr: "Passeport / Pièce d'identité" },
  'comfortable clothes': { en: 'Comfortable clothes', es: 'Ropa cómoda', fr: 'Vêtements confortables' },
  'ropa comoda': { en: 'Comfortable clothes', es: 'Ropa cómoda', fr: 'Vêtements confortables' },
  'ropa cómoda': { en: 'Comfortable clothes', es: 'Ropa cómoda', fr: 'Vêtements confortables' },
  'sunscreen': { en: 'Sunscreen', es: 'Protector solar', fr: 'Crème solaire' },
  'protector solar': { en: 'Sunscreen', es: 'Protector solar', fr: 'Crème solaire' },
  'snacks': { en: 'Snacks', es: 'Snacks / Bocadillos', fr: 'Collations' },
  'snacks de viaje': { en: 'Travel Snacks', es: 'Snacks de Viaje', fr: 'Collations de voyage' },
  'travel snacks': { en: 'Travel Snacks', es: 'Snacks de Viaje', fr: 'Collations de voyage' },
  'rain jacket': { en: 'Rain jacket', es: 'Chaqueta impermeable', fr: 'Veste imperméable' },
  'chaqueta impermeable': { en: 'Rain jacket', es: 'Chaqueta impermeable', fr: 'Veste imperméable' },
  'chaqueta o suéter': { en: 'Jacket / Sweater', es: 'Chaqueta o Suéter', fr: 'Veste ou pull' },
  'chaqueta o sueter': { en: 'Jacket / Sweater', es: 'Chaqueta o Suéter', fr: 'Veste ou pull' },
  'jacket / sweater': { en: 'Jacket / Sweater', es: 'Chaqueta o Suéter', fr: 'Veste ou pull' },
  'cargador de celular': { en: 'Phone Charger', es: 'Cargador de Celular', fr: 'Chargeur de téléphone' },
  'phone charger': { en: 'Phone Charger', es: 'Cargador de Celular', fr: 'Chargeur de téléphone' },
  'dinero en efectivo': { en: 'Cash', es: 'Dinero en Efectivo', fr: 'Espèces' },
  'cash': { en: 'Cash', es: 'Dinero en Efectivo', fr: 'Espèces' },
  'repelente de insectos': { en: 'Insect Repellent', es: 'Repelente de Insectos', fr: 'Anti-moustiques' },
  'insect repellent': { en: 'Insect Repellent', es: 'Repelente de Insectos', fr: 'Anti-moustiques' },
  'almohada de cuello': { en: 'Neck Pillow', es: 'Almohada de Cuello', fr: 'Oreiller de voyage' },
  'neck pillow': { en: 'Neck Pillow', es: 'Almohada de Cuello', fr: 'Oreiller de voyage' },
  'gafas de sol': { en: 'Sunglasses', es: 'Gafas de Sol', fr: 'Lunettes de soleil' },
  'sunglasses': { en: 'Sunglasses', es: 'Gafas de Sol', fr: 'Lunettes de soleil' },
  'medicamentos personales': { en: 'Personal Medication', es: 'Medicamentos Personales', fr: 'Médicaments personnels' },
  'personal medication': { en: 'Personal Medication', es: 'Medicamentos Personales', fr: 'Médicaments personnels' },
  'libro o lector digital': { en: 'Book or Kindle', es: 'Libro o Lector Digital', fr: 'Livre ou liseuse' },
  'cámara fotográfica': { en: 'Camera', es: 'Cámara Fotográfica', fr: 'Appareil photo' },
  'camara fotografica': { en: 'Camera', es: 'Cámara Fotográfica', fr: 'Appareil photo' },

  // Luggage options
  'extra bag': { en: 'Extra Bag', es: 'Maleta adicional', fr: 'Bagage supplémentaire' },
  'maleta adicional': { en: 'Extra Bag', es: 'Maleta adicional', fr: 'Bagage supplémentaire' },
  'extra luggage': { en: 'Extra luggage', es: 'Equipaje adicional', fr: 'Bagage supplémentaire' },
  'equipaje adicional': { en: 'Extra luggage', es: 'Equipaje adicional', fr: 'Bagage supplémentaire' },
  'surfboard': { en: 'Surfboard', es: 'Tabla de surf', fr: 'Planche de surf' },
  'tabla de surf': { en: 'Surfboard', es: 'Tabla de surf', fr: 'Planche de surf' },
  'bicycle': { en: 'Bicycle', es: 'Bicicleta', fr: 'Vélo' },
  'bicicleta': { en: 'Bicycle', es: 'Bicicleta', fr: 'Vélo' },
  'box': { en: 'Extra Box', es: 'Caja adicional', fr: 'Carton supplémentaire' },
  'caja adicional': { en: 'Extra Box', es: 'Caja adicional', fr: 'Carton supplémentaire' },

  // Schedule & Availability
  'every day': { en: 'Every day', es: 'Todos los días', fr: 'Tous les jours' },
  'todos los dias': { en: 'Every day', es: 'Todos los días', fr: 'Tous les jours' },
  'todos los días': { en: 'Every day', es: 'Todos los días', fr: 'Tous les jours' },
  'tous les jours': { en: 'Every day', es: 'Todos los días', fr: 'Tous les jours' },
  'daily': { en: 'Daily', es: 'Diario', fr: 'Quotidien' },
  'diario': { en: 'Daily', es: 'Diario', fr: 'Quotidien' },
  'monday to friday': { en: 'Monday to Friday', es: 'Lunes a Viernes', fr: 'Du lundi au vendredi' },
  'lunes a viernes': { en: 'Monday to Friday', es: 'Lunes a Viernes', fr: 'Du lundi au vendredi' },
  'weekends': { en: 'Weekends', es: 'Fines de semana', fr: 'Week-ends' },
  'fines de semana': { en: 'Weekends', es: 'Fines de semana', fr: 'Week-ends' },
  'schedule not available': { en: 'Schedule not available', es: 'Horario no disponible', fr: 'Horaires non disponibles' },
  'horario no disponible': { en: 'Schedule not available', es: 'Horario no disponible', fr: 'Horaires non disponibles' },

  // Service Type
  'local': { en: 'Local', es: 'Local', fr: 'Local' },
  'international': { en: 'International', es: 'Internacional', fr: 'International' },
  'local service': { en: 'Local Service', es: 'Servicio Local', fr: 'Service local' },
  'servicio local': { en: 'Local Service', es: 'Servicio Local', fr: 'Service local' },
  'international service': { en: 'International Service', es: 'Servicio Internacional', fr: 'Service international' },
  'servicio internacional': { en: 'International Service', es: 'Servicio Internacional', fr: 'Service international' },
};

/**
 * Translates a single term or item string based on known dictionary entries.
 */
export function translateItem(text: string, lang: string): string {
  if (!text) return '';
  const clean = text.trim();
  const lower = clean.toLowerCase();

  const found = TERM_DICTIONARY[lower];
  if (found) {
    return localizeText(lang, found);
  }

  // Fallback pattern matching
  if (lang === 'es') {
    if (lower.includes('air conditioning') || lower.includes('climatisation')) return 'Aire acondicionado';
    if (lower.includes('door-to-door') || lower.includes('porte-à-porte')) return 'Servicio puerta a puerta';
    if (lower.includes('wifi') || lower.includes('wi-fi')) return 'WiFi gratuito';
    if (lower.includes('headphone') || lower.includes('écouteur')) return 'Audífonos';
    if (lower.includes('passport') || lower.includes('passeport')) return 'Pasaporte / Identificación';
    if (lower.includes('water') || lower === 'eau') return 'Agua';
    if (lower.includes('camera') || lower.includes('appareil photo')) return 'Cámara';
    if (lower.includes('surfboard') || lower.includes('planche de surf')) return 'Tabla de surf';
    if (lower.includes('extra bag') || lower.includes('bagage supplémentaire')) return 'Maleta adicional';
  } else if (lang === 'fr') {
    if (lower.includes('air conditioning') || lower.includes('aire acondicionado')) return 'Climatisation';
    if (lower.includes('door-to-door') || lower.includes('puerta a puerta')) return 'Service porte-à-porte';
    if (lower.includes('wifi') || lower.includes('wi-fi')) return 'Wi-Fi gratuit';
    if (lower.includes('headphone') || lower.includes('audifono') || lower.includes('audífono')) return 'Écouteurs';
    if (lower.includes('passport') || lower.includes('pasaporte')) return "Passeport / Pièce d'identité";
    if (lower.includes('water') || lower.includes('agua')) return 'Eau';
    if (lower.includes('camera') || lower.includes('camara') || lower.includes('cámara')) return 'Appareil photo';
    if (lower.includes('surf')) return 'Planche de surf';
    if (lower.includes('extra bag') || lower.includes('maleta adicional')) return 'Bagage supplémentaire';
  } else {
    if (lower.includes('aire acondicionado') || lower.includes('climatisation')) return 'Air conditioning';
    if (lower.includes('puerta a puerta') || lower.includes('porte-à-porte')) return 'Door-to-door service';
    if (lower.includes('wifi') || lower.includes('wi-fi')) return 'Free WiFi';
    if (lower.includes('audifono') || lower.includes('audífono') || lower.includes('écouteur')) return 'Headphones';
    if (lower.includes('pasaporte') || lower.includes('passeport')) return 'Passport / ID';
    if (lower.includes('agua') || lower === 'eau') return 'Water';
    if (lower.includes('camara') || lower.includes('cámara') || lower.includes('appareil photo')) return 'Camera';
    if (lower.includes('surf')) return 'Surfboard';
    if (lower.includes('maleta adicional') || lower.includes('bagage supplémentaire')) return 'Extra Bag';
  }

  return clean;
}

/**
 * Translates comma-separated list of items (e.g. included services or what to bring).
 */
export function translateList(raw: string | null | undefined, lang: string): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((item) => translateItem(item, lang))
    .filter(Boolean);
}

/**
 * Translates a route name:
 * "La Fortuna to Monteverde" -> "La Fortuna a Monteverde" (ES) / "La Fortuna à Monteverde" (FR)
 * "La Fortuna a Monteverde" -> "La Fortuna to Monteverde" (EN) / "La Fortuna à Monteverde" (FR)
 */
export function translateRouteName(name: string, lang: string): string {
  if (!name) return '';
  if (lang === 'es') {
    return name.replace(/\s+(?:to|à)\s+/gi, ' a ');
  }
  if (lang === 'fr') {
    return name.replace(/\s+(?:to|a)\s+/gi, ' à ');
  }
  return name.replace(/\s+(?:a|à)\s+/gi, ' to ');
}

/**
 * Translates standard luggage policies.
 */
export function translateLuggagePolicy(policy: string | null | undefined, lang: string): string {
  if (!policy) {
    return localizeText(lang, {
      es: '1 mochila o maleta principal y 1 bolso de mano por persona',
      en: '1 backpack or main bag and 1 carry-on per person',
      fr: '1 sac à dos ou valise principale et 1 bagage à main par personne',
    });
  }

  const lower = policy.toLowerCase();
  if (
    lower.includes('1 mochila') ||
    lower.includes('1 backpack') ||
    lower.includes('carry-on') ||
    lower.includes('bolso de mano') ||
    lower.includes('sac à dos') ||
    lower.includes('bagage à main')
  ) {
    return localizeText(lang, {
      es: '1 mochila o maleta principal y 1 bolso de mano por persona',
      en: '1 main backpack or suitcase and 1 carry-on per person',
      fr: '1 sac à dos ou valise principale et 1 bagage à main par personne',
    });
  }

  return policy;
}

/**
 * Translates pickup information strings.
 */
export function translatePickupInfo(info: string | null | undefined, lang: string): string {
  if (!info) return '';
  const lower = info.toLowerCase();

  if (
    lower.includes('recogida directa') ||
    lower.includes('hotel pickup') ||
    lower.includes('lobby') ||
    lower.includes('15 minutos') ||
    lower.includes('15 minutes') ||
    lower.includes('prise en charge directe')
  ) {
    return localizeText(lang, {
      es: 'Recogida directa en el lobby de tu hotel u hostal. Por favor estar listo 15 minutos antes de la hora indicada.',
      en: 'Direct pickup at your hotel or hostel lobby. Please be ready 15 minutes before departure time.',
      fr: "Prise en charge directe dans le hall de votre hôtel ou auberge. Veuillez être prêt 15 minutes avant l'heure de départ.",
    });
  }

  return info;
}

/**
 * Translates cancellation policy strings.
 */
export function translateCancellationPolicy(policy: string | null | undefined, lang: string): string {
  if (!policy) return '';
  const lower = infoOrPolicyLower(policy);

  if (
    lower.includes('cancelacion gratuita') ||
    lower.includes('cancelación gratuita') ||
    lower.includes('free cancellation') ||
    lower.includes('annulation gratuite') ||
    lower.includes('24 horas') ||
    lower.includes('24 hours') ||
    lower.includes('24 heures')
  ) {
    return localizeText(lang, {
      es: 'Cancelación gratuita hasta 24 horas antes de la salida.',
      en: 'Free cancellation up to 24 hours before departure.',
      fr: "Annulation gratuite jusqu'à 24 heures avant le départ.",
    });
  }

  return policy;
}

function infoOrPolicyLower(value: string): string {
  return value.toLowerCase();
}

/**
 * Translates route description strings with sensible fallbacks without overwriting custom user descriptions.
 */
export function translateDescription(desc: string | null | undefined, routeName: string, lang: string): string {
  if (!desc || !desc.trim()) {
    return localizeText(lang, {
      es: `Transporte compartido cómodo y seguro para ${translateRouteName(routeName, 'es')}. Servicio puerta a puerta entre hostales y hoteles con aire acondicionado.`,
      en: `Comfortable and reliable shared transportation for ${translateRouteName(routeName, 'en')}. Door-to-door service between hostels and hotels with air conditioning.`,
      fr: `Transport partagé confortable et fiable pour ${translateRouteName(routeName, 'fr')}. Service porte-à-porte entre auberges et hôtels avec climatisation.`,
    });
  }

  const clean = desc.trim();

  // If language is English or French and text is standard template, translate it
  const lower = clean.toLowerCase();
  const isDefaultTemplate =
    (lower.startsWith('transporte compartido cómodo y seguro de') || lower.startsWith('transporte compartido cómodo y seguro para')) &&
    lower.includes('servicio puerta a puerta entre hostales y hoteles con aire acondicionado');

  if (isDefaultTemplate) {
    return localizeText(lang, {
      es: clean,
      en: `Comfortable and reliable shared transportation for ${translateRouteName(routeName, 'en')}. Door-to-door service between hostels and hotels with air conditioning.`,
      fr: `Transport partagé confortable et fiable pour ${translateRouteName(routeName, 'fr')}. Service porte-à-porte entre auberges et hôtels avec climatisation.`,
    });
  }

  // Otherwise, respect the custom description entered by the user
  if (lang === 'en') {
    return clean.replace(/\b([A-Za-zÁ-ú\s]+)\s+a\s+([A-Za-zÁ-ú\s]+)\b/g, '$1 to $2');
  }
  if (lang === 'fr') {
    return clean.replace(/\b([A-Za-zÁ-ú\s]+)\s+(?:a|to)\s+([A-Za-zÁ-ú\s]+)\b/g, '$1 à $2');
  }

  return clean;
}

/**
 * Translates extra luggage options JSON / array.
 */
export function translateLuggageOptions(
  options: LuggageOption[] | string | null | undefined,
  lang: string
): LuggageOption[] {
  let list: LuggageOption[] = [];
  if (typeof options === 'string') {
    try {
      list = JSON.parse(options);
    } catch {
      list = [];
    }
  } else if (Array.isArray(options)) {
    list = options;
  }

  return list.map((opt) => ({
    name: translateItem(opt.name, lang),
    price: opt.price,
  }));
}

/**
 * Generates localized departure dates for the booking calendars.
 */
export function generateLocalizedDates(
  availabilityDays: number[],
  lang: string
): { value: string; label: string }[] {
  const dates: { value: string; label: string }[] = [];
  const today = new Date();
  const locale = lang === 'es' ? 'es-ES' : lang === 'fr' ? 'fr-FR' : 'en-US';

  for (let i = 1; i < 90; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() + i);
    const dayOfWeek = date.getDay();
    if (availabilityDays.includes(dayOfWeek)) {
      dates.push({
        value: date.toISOString().split('T')[0],
        label: date.toLocaleDateString(locale, {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
        }),
      });
    }
  }
  return dates;
}

/**
 * Formats an array of day numbers (0=Sun..6=Sat) into user-friendly text in English, Spanish, or French.
 */
export function formatAvailabilityDays(days: number[], lang: string): string {
  if (!days || days.length === 0) {
    return localizeText(lang, {
      es: 'Sin días disponibles',
      en: 'No available days',
      fr: 'Aucun jour disponible',
    });
  }
  if (days.length === 7) {
    return localizeText(lang, {
      es: 'Todos los días',
      en: 'Every day',
      fr: 'Tous les jours',
    });
  }
  if (days.length === 5 && !days.includes(0) && !days.includes(6)) {
    return localizeText(lang, {
      es: 'Lunes a Viernes',
      en: 'Monday to Friday',
      fr: 'Du lundi au vendredi',
    });
  }
  if (days.length === 2 && days.includes(0) && days.includes(6)) {
    return localizeText(lang, {
      es: 'Fines de semana',
      en: 'Weekends',
      fr: 'Week-ends',
    });
  }
  if (days.length === 2 && days.includes(5) && days.includes(6)) {
    return localizeText(lang, {
      es: 'Viernes y Sábado',
      en: 'Friday and Saturday',
      fr: 'Vendredi et samedi',
    });
  }

  const shortDaysEs = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const shortDaysEn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const shortDaysFr = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
  const shortDays = lang === 'es' ? shortDaysEs : lang === 'fr' ? shortDaysFr : shortDaysEn;

  const sorted = [...days].sort((a, b) => a - b);

  // Check if they form a contiguous sequential range
  let isContiguous = true;
  for (let i = 0; i < sorted.length - 1; i++) {
    if (sorted[i + 1] !== sorted[i] + 1) {
      isContiguous = false;
      break;
    }
  }

  if (isContiguous && sorted.length >= 4) {
    const connector = localizeText(lang, { es: ' a ', en: ' to ', fr: ' au ' });
    return `${shortDays[sorted[0]]}${connector}${shortDays[sorted[sorted.length - 1]]}`;
  }

  // Not contiguous (e.g. Lun, Mié, Vie, Sáb) or 3 or fewer days: list them individually!
  const list = sorted.map((d) => shortDays[d]);
  if (list.length === 1) return list[0];
  const last = list.pop();
  const connector = localizeText(lang, { es: ' y ', en: ' and ', fr: ' et ' });
  return `${list.join(', ')}${connector}${last}`;
}

/**
 * Translates availability summary text.
 */
export function translateAvailability(rawAvailability: string | null | undefined, lang: string): string {
  if (!rawAvailability) {
    return localizeText(lang, {
      es: 'Todos los días',
      en: 'Every day',
      fr: 'Tous les jours',
    });
  }
  const clean = rawAvailability.trim();
  const lower = clean.toLowerCase();

  if (
    lower.includes('every day') ||
    lower.includes('todos los dias') ||
    lower.includes('todos los días') ||
    lower.includes('tous les jours')
  ) {
    return localizeText(lang, {
      es: 'Todos los días',
      en: 'Every day',
      fr: 'Tous les jours',
    });
  }
  if (
    lower.includes('monday to friday') ||
    lower.includes('lunes a viernes') ||
    lower.includes('du lundi au vendredi')
  ) {
    return localizeText(lang, {
      es: 'Lunes a Viernes',
      en: 'Monday to Friday',
      fr: 'Du lundi au vendredi',
    });
  }
  if (lower.includes('weekend') || lower.includes('fines de semana') || lower.includes('week-end')) {
    return localizeText(lang, {
      es: 'Fines de semana',
      en: 'Weekends',
      fr: 'Week-ends',
    });
  }
  if (lower.includes('daily') || lower.includes('diario') || lower.includes('quotidien')) {
    return localizeText(lang, {
      es: 'Diario',
      en: 'Daily',
      fr: 'Quotidien',
    });
  }

  // Handle short ranges like "Lun a Sáb", "Mon to Sat", or "Lun au Sam"
  if (lang === 'en') {
    return clean
      .replace(/\blun\b/gi, 'Mon')
      .replace(/\bmar\b/gi, 'Tue')
      .replace(/\b(?:mié|mie|mer)\b/gi, 'Wed')
      .replace(/\b(?:jue|jeu)\b/gi, 'Thu')
      .replace(/\b(?:vie|ven)\b/gi, 'Fri')
      .replace(/\b(?:sáb|sab|sam)\b/gi, 'Sat')
      .replace(/\b(?:dom|dim)\b/gi, 'Sun')
      .replace(/\s+(?:a|au)\s+/gi, ' to ');
  }
  if (lang === 'fr') {
    return clean
      .replace(/\bmon\b/gi, 'Lun')
      .replace(/\btue\b/gi, 'Mar')
      .replace(/\b(?:wed|mié|mie)\b/gi, 'Mer')
      .replace(/\b(?:thu|jue)\b/gi, 'Jeu')
      .replace(/\b(?:fri|vie)\b/gi, 'Ven')
      .replace(/\b(?:sat|sáb|sab)\b/gi, 'Sam')
      .replace(/\b(?:sun|dom)\b/gi, 'Dim')
      .replace(/\s+(?:to|a)\s+/gi, ' au ');
  }
  return clean
    .replace(/\bmon\b/gi, 'Lun')
    .replace(/\btue\b/gi, 'Mar')
    .replace(/\b(?:wed|mer)\b/gi, 'Mié')
    .replace(/\b(?:thu|jeu)\b/gi, 'Jue')
    .replace(/\b(?:fri|ven)\b/gi, 'Vie')
    .replace(/\b(?:sat|sam)\b/gi, 'Sáb')
    .replace(/\b(?:sun|dim)\b/gi, 'Dom')
    .replace(/\s+(?:to|au)\s+/gi, ' a ');
}

/**
 * Translates country names between English, Spanish, and French.
 */
export function translateCountryName(name: string, lang: string): string {
  if (!name) return '';
  const map: Record<string, { en: string; es: string; fr: string }> = {
    'méxico': { en: 'Mexico', es: 'México', fr: 'Mexique' },
    'mexico': { en: 'Mexico', es: 'México', fr: 'Mexique' },
    'mexique': { en: 'Mexico', es: 'México', fr: 'Mexique' },
    'belice': { en: 'Belize', es: 'Belice', fr: 'Belize' },
    'belize': { en: 'Belize', es: 'Belice', fr: 'Belize' },
    'guatemala': { en: 'Guatemala', es: 'Guatemala', fr: 'Guatemala' },
    'el salvador': { en: 'El Salvador', es: 'El Salvador', fr: 'El Salvador' },
    'honduras': { en: 'Honduras', es: 'Honduras', fr: 'Honduras' },
    'nicaragua': { en: 'Nicaragua', es: 'Nicaragua', fr: 'Nicaragua' },
    'costa rica': { en: 'Costa Rica', es: 'Costa Rica', fr: 'Costa Rica' },
    'panamá': { en: 'Panama', es: 'Panamá', fr: 'Panama' },
    'panama': { en: 'Panama', es: 'Panamá', fr: 'Panama' },
  };
  const key = name.trim().toLowerCase();
  if (map[key]) {
    return localizeText(lang, map[key]);
  }
  return name;
}

/**
 * Translates country descriptions between English, Spanish, and French.
 */
export function translateCountryDescription(desc: string | null | undefined, countryName: string, lang: string): string {
  if (!desc) {
    return localizeText(lang, {
      es: `Descubre los mejores destinos turísticos, traslados y rutas de shuttles disponibles en ${translateCountryName(countryName, 'es')}.`,
      en: `Discover the best tourist destinations, transfers, and shuttle routes available in ${translateCountryName(countryName, 'en')}.`,
      fr: `Découvrez les meilleures destinations touristiques, transferts et itinéraires de navettes disponibles pour ${translateCountryName(countryName, 'fr')}.`,
    });
  }
  const clean = desc.trim();
  const lower = clean.toLowerCase();

  const DESCRIPTIONS: Record<string, { en: string; es: string; fr: string }> = {
    'barrier reef, mayan ruins and caribbean charm.': {
      en: 'Barrier reef, Mayan ruins and Caribbean charm.',
      es: 'Arrecife de coral, ruinas mayas y encanto caribeño.',
      fr: 'Barrière de corail, ruines mayas et charme caribéen.',
    },
    'mayan ruins, caribbean islands and natural parks.': {
      en: 'Mayan ruins, Caribbean islands and natural parks.',
      es: 'Ruinas mayas, islas caribeñas y parques naturales.',
      fr: 'Ruines mayas, îles des Caraïbes et parcs naturels.',
    },
    'beaches, rainforests, biodiversity and adventures.': {
      en: 'Beaches, rainforests, biodiversity and adventures.',
      es: 'Playas, selvas tropicales, biodiversidad y aventuras.',
      fr: 'Plages, forêts tropicales, biodiversité et aventures.',
    },
    'volcanoes, colonial history and lake atitlán.': {
      en: 'Volcanoes, colonial history and Lake Atitlán.',
      es: 'Volcanes, historia colonial y el Lago Atitlán.',
      fr: 'Volcans, histoire coloniale et lac Atitlán.',
    },
    'surfing, volcanoes and vibrant coffee culture.': {
      en: 'Surfing, volcanoes and vibrant coffee culture.',
      es: 'Surf, volcanes y vibrante cultura cafetalera.',
      fr: 'Surf, volcans et culture vibrante du café.',
    },
    'lakes, volcanoes and rich colonial architecture.': {
      en: 'Lakes, volcanoes and rich colonial architecture.',
      es: 'Lagos, volcanes y rica arquitectura colonial.',
      fr: 'Lacs, volcans et riche architecture coloniale.',
    },
    'canal, tropical beaches and rainforests.': {
      en: 'Canal, tropical beaches and rainforests.',
      es: 'Canal, playas tropicales y selvas exuberantes.',
      fr: 'Canal, plages tropicales et forêts tropicales.',
    },
    'ancient ruins, vibrant cities and rich culture.': {
      en: 'Ancient ruins, vibrant cities and rich culture.',
      es: 'Ruinas ancestrales, ciudades vibrantes y rica cultura.',
      fr: 'Ruines anciennes, villes animées et culture riche.',
    },
  };

  if (DESCRIPTIONS[lower]) {
    return localizeText(lang, DESCRIPTIONS[lower]);
  }
  return clean;
}

/**
 * Translates city descriptions between English, Spanish, and French.
 */
export function translateCityDescription(desc: string | null | undefined, lang: string): string {
  if (!desc) return '';
  const clean = desc.trim();
  const lower = clean.toLowerCase();
  const MAP: Record<string, { en: string; es: string; fr: string }> = {
    'arenal volcano, hot springs, waterfalls': {
      en: 'Arenal Volcano, hot springs, waterfalls',
      es: 'Volcán Arenal, aguas termales, cascadas',
      fr: 'Volcan Arenal, sources chaudes, cascades',
    },
    'cloud forests, wildlife, eco-adventures': {
      en: 'Cloud forests, wildlife, eco-adventures',
      es: 'Bosques nubosos, vida silvestre, eco-aventuras',
      fr: 'Forêts nuageuses, faune sauvage, éco-aventures',
    },
    'museums, markets, cultural experiences': {
      en: 'Museums, markets, cultural experiences',
      es: 'Museos, mercados, experiencias culturales',
      fr: 'Musées, marchés, expériences culturelles',
    },
    'beaches, surfing, sunsets': {
      en: 'Beaches, surfing, sunsets',
      es: 'Playas, surf, atardeceres',
      fr: 'Plages, surf, couchers de soleil',
    },
    'caribbean beaches, wildlife, surfing': {
      en: 'Caribbean beaches, wildlife, surfing',
      es: 'Playas caribeñas, vida silvestre, surf',
      fr: 'Plages des Caraïbes, faune sauvage, surf',
    },
    'colonial charm, gateway to guanacaste beaches': {
      en: 'Colonial charm, gateway to Guanacaste beaches',
      es: 'Encanto colonial, entrada a las playas de Guanacaste',
      fr: 'Charme colonial, porte d’accès aux plages du Guanacaste',
    },
    'colonial streets, volcano views, ruins': {
      en: 'Colonial streets, volcano views, ruins',
      es: 'Calles coloniales, vistas al volcán, ruinas',
      fr: 'Rues coloniales, vues sur les volcans, ruines',
    },
    'mayan ruins, lake views, jungle adventures': {
      en: 'Mayan ruins, lake views, jungle adventures',
      es: 'Ruinas mayas, vistas al lago, aventuras en la selva',
      fr: 'Ruines mayas, vues sur le lac, aventures dans la jungle',
    },
    'lake atitlán views, volcanic landscapes': {
      en: 'Lake Atitlán views, volcanic landscapes',
      es: 'Vistas al Lago Atitlán, paisajes volcánicos',
      fr: 'Vues sur le lac Atitlán, paysages volcaniques',
    },
    'lake atitlan views, volcanic landscapes': {
      en: 'Lake Atitlán views, volcanic landscapes',
      es: 'Vistas al Lago Atitlán, paisajes volcánicos',
      fr: 'Vues sur le lac Atitlán, paysages volcaniques',
    },
    'highland culture, volcano hikes': {
      en: 'Highland culture, volcano hikes',
      es: 'Cultura del altiplano, caminatas a volcanes',
      fr: 'Culture des hauts plateaux, randonnées sur les volcans',
    },
    'historic plazas, museums, markets': {
      en: 'Historic plazas, museums, markets',
      es: 'Plazas históricas, museos, mercados',
      fr: 'Places historiques, musées, marchés',
    },
    'beach surfing, sunsets, nightlife': {
      en: 'Beach surfing, sunsets, nightlife',
      es: 'Surf en la playa, atardeceres, vida nocturna',
      fr: 'Surf sur la plage, couchers de soleil, vie nocturne',
    },
    'volcano hikes, colonial architecture': {
      en: 'Volcano hikes, colonial architecture',
      es: 'Caminatas a volcanes, arquitectura colonial',
      fr: 'Randonnées sur les volcans, architecture coloniale',
    },
    'museums, markets, urban culture': {
      en: 'Museums, markets, urban culture',
      es: 'Museos, mercados, cultura urbana',
      fr: 'Musées, marchés, culture urbaine',
    },
    'artisanal town, lake views': {
      en: 'Artisanal town, lake views',
      es: 'Pueblo artesanal, vistas al lago',
      fr: 'Village artisanal, vues sur le lac',
    },
    'colonial architecture, lake views': {
      en: 'Colonial architecture, lake views',
      es: 'Arquitectura colonial, vistas al lago',
      fr: 'Architecture coloniale, vues sur le lac',
    },
    'volcano hikes, colonial streets': {
      en: 'Volcano hikes, colonial streets',
      es: 'Caminatas a volcanes, calles coloniales',
      fr: 'Randonnées sur les volcans, rues coloniales',
    },
    'capital city, lakeside': {
      en: 'Capital city, lakeside',
      es: 'Ciudad capital, frente al lago',
      fr: 'Capitale, au bord du lac',
    },
    'caribbean islands, snorkeling': {
      en: 'Caribbean islands, snorkeling',
      es: 'Islas caribeñas, snorkel',
      fr: 'Îles des Caraïbes, plongée avec tuba',
    },
    'coffee farms, cloud forests': {
      en: 'Coffee farms, cloud forests',
      es: 'Fincas de café, bosques nubosos',
      fr: 'Plantations de café, forêts nuageuses',
    },
    'modern city, canal, historic casco viejo': {
      en: 'Modern city, Canal, historic Casco Viejo',
      es: 'Ciudad moderna, Canal, Casco Viejo histórico',
      fr: 'Ville moderne, canal, Casco Viejo historique',
    },
    'mayan ruins, jungle, waterfalls': {
      en: 'Mayan ruins, jungle, waterfalls',
      es: 'Ruinas mayas, selva, cascadas',
      fr: 'Ruines mayas, jungle, cascades',
    },
    'colonial city, indigenous culture': {
      en: 'Colonial city, indigenous culture',
      es: 'Ciudad colonial, cultura indígena',
      fr: 'Ville coloniale, culture autochtone',
    },
    'caribbean culture, historic sites': {
      en: 'Caribbean culture, historic sites',
      es: 'Cultura caribeña, sitios históricos',
      fr: 'Culture caribéenne, sites historiques',
    },
    'mayan ruins, caves, adventure': {
      en: 'Mayan ruins, caves, adventure',
      es: 'Ruinas mayas, cuevas, aventura',
      fr: 'Ruines mayas, grottes, aventure',
    },
  };

  if (MAP[lower]) {
    return localizeText(lang, MAP[lower]);
  }
  return clean;
}

/**
 * Detects if a country is marked as unavailable in its description or by is_available flag.
 */
export function isCountryUnavailable(desc: string | null | undefined, isAvailable?: boolean | number, name?: string | null): boolean {
  if (isAvailable === 0 || isAvailable === false) return true;
  const combined = `${desc || ''} ${name || ''}`.toLowerCase();
  return (
    combined.includes('no disponible') ||
    combined.includes('no se encuentra disponible') ||
    combined.includes('not available') ||
    combined.includes('unavailable') ||
    combined.includes('non disponible') ||
    combined.includes('indisponible') ||
    combined.includes('no habilitado')
  );
}
