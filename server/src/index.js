import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { initDb, prepare } from './db.js';
import authRoutes from './routes/auth.js';
import countriesRoutes from './routes/countries.js';
import citiesRoutes from './routes/cities.js';
import shuttlesRoutes from './routes/shuttles.js';
import bookingsRoutes from './routes/bookings.js';
import faqsRoutes from './routes/faqs.js';
import uploadRoutes from './routes/upload.js';
import usersRoutes from './routes/users.js';
import settingsRoutes from './routes/settings.js';
import hostelsRoutes from './routes/hostels.js';
import reviewsRoutes from './routes/reviews.js';
import paymentsRoutes from './routes/payments.js';
import { PUBLIC_URL, IMAGES_DIR, ensureDir } from './config.js';
import { generateShuttleImage } from './utils/imageUtils.js';
import { securityHeaders } from './middleware/securityHeaders.js';
import { globalApiLimiter } from './middleware/rateLimiter.js';
import { sanitizeRequestBody } from './middleware/sanitizer.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

function syncSeedImages() {
  const repoImages = path.join(__dirname, '../public/images');
  if (!fs.existsSync(repoImages)) return;

  const copyDir = (src, dest) => {
    if (!fs.existsSync(src)) return;
    ensureDir(dest);
    for (const entry of fs.readdirSync(src)) {
      const srcPath = path.join(src, entry);
      const destPath = path.join(dest, entry);
      const stat = fs.statSync(srcPath);
      if (stat.isDirectory()) {
        copyDir(srcPath, destPath);
      } else {
        // Copy if dest doesn't exist or has 0 bytes
        if (!fs.existsSync(destPath) || fs.statSync(destPath).size === 0) {
          try {
            fs.copyFileSync(srcPath, destPath);
          } catch (err) {
            console.error(`Error copying image ${srcPath} to ${destPath}:`, err);
          }
        }
      }
    }
  };

  ensureDir(IMAGES_DIR);
  ensureDir(path.join(IMAGES_DIR, 'countries'));
  ensureDir(path.join(IMAGES_DIR, 'cities'));
  ensureDir(path.join(IMAGES_DIR, 'shuttles'));

  copyDir(repoImages, IMAGES_DIR);
}

// Security Hardening: Disable X-Powered-By to prevent framework fingerprinting
app.disable('x-powered-by');

// Trust upstream reverse proxies (Nginx / Caddy / Cloudflare) for accurate protocol and client IP
app.set('trust proxy', true);

// Security Hardening: Apply protective HTTP headers (clickjacking, MIME-sniffing, XSS filter)
app.use(securityHeaders);

app.use(cors());

// Security Hardening: Enforce 2MB request payload limit to prevent buffer exhaustion DoS
app.use(express.json({ limit: '2mb' }));

// Security Hardening: Deep recursive XSS and script stripping on request body
app.use(sanitizeRequestBody);

// Security Hardening: Global rate limiter shielding the API from scrapers and HTTP floods
app.use('/api', globalApiLimiter);

ensureDir(IMAGES_DIR);
syncSeedImages();

const repoImagesDir = path.join(__dirname, '../public/images');

// 1. Serve runtime & uploaded images from IMAGES_DIR (/data/images in production)
app.use('/images', express.static(IMAGES_DIR));

// 2. Fallback to repo static images directory
if (fs.existsSync(repoImagesDir)) {
  app.use('/images', express.static(repoImagesDir));
}

// 2.5: Dynamic on-demand recovery for missing shuttle fusion banners (handles ephemeral container restarts)
app.get('/images/shuttles/:filename', async (req, res, next) => {
  try {
    const filename = path.basename(req.params.filename);
    const diskPath = path.join(IMAGES_DIR, 'shuttles', filename);
    const repoPath = path.join(repoImagesDir, 'shuttles', filename);

    // If file already exists on disk, serve it
    if (fs.existsSync(diskPath) && fs.statSync(diskPath).size > 0) {
      return res.sendFile(diskPath);
    }
    if (fs.existsSync(repoPath) && fs.statSync(repoPath).size > 0) {
      return res.sendFile(repoPath);
    }

    // Look up shuttle in database to reconstruct on-the-fly
    const cleanId = filename.replace(/\.webp$/i, '').replace(/^shuttle-/, '');
    const shuttle = await prepare(`
      SELECT s.id, s.image_url, o.image_url as origin_image, d.image_url as destination_image
      FROM shuttles s
      JOIN cities o ON s.origin_city_id = o.id
      JOIN cities d ON s.destination_city_id = d.id
      WHERE s.image_url LIKE ? OR s.id = ?
    `).get(`%${filename}%`, cleanId);

    if (shuttle && shuttle.origin_image && shuttle.destination_image) {
      console.log(`⚡ Reconstrucción en tiempo real de banner fusionado: ${filename} (shuttle ${shuttle.id})`);
      const generated = await generateShuttleImage(shuttle.origin_image, shuttle.destination_image, filename);
      if (generated) {
        const finalPath = path.join(IMAGES_DIR, 'shuttles', filename);
        if (fs.existsSync(finalPath) && fs.statSync(finalPath).size > 0) {
          return res.sendFile(finalPath);
        }
      }
    }
  } catch (err) {
    console.error(`Error en auto-recuperación de imagen de shuttle ${req.params.filename}:`, err);
  }
  next();
});

// 2.6: Dynamic on-demand recovery for missing city images (handles ephemeral container restarts)
app.get('/images/cities/:filename', async (req, res, next) => {
  try {
    const filename = path.basename(req.params.filename);
    const diskPath = path.join(IMAGES_DIR, 'cities', filename);
    const repoPath = path.join(repoImagesDir, 'cities', filename);

    // If file already exists on disk, serve it immediately
    if (fs.existsSync(diskPath) && fs.statSync(diskPath).size > 0) {
      return res.sendFile(diskPath);
    }
    if (fs.existsSync(repoPath) && fs.statSync(repoPath).size > 0) {
      return res.sendFile(repoPath);
    }

    // 1. Attempt restoring from image_storage in DB
    try {
      const stored = await prepare('SELECT data FROM image_storage WHERE filename = ?').get(filename);
      if (stored && stored.data) {
        ensureDir(path.join(IMAGES_DIR, 'cities'));
        fs.writeFileSync(diskPath, Buffer.from(stored.data, 'base64'));
        return res.sendFile(diskPath);
      }
    } catch (_) {}

    // 2. Look up city in database using this filename
    const city = await prepare(`
      SELECT c.*, co.slug as country_slug, co.name as country_name
      FROM cities c
      LEFT JOIN countries co ON c.country_id = co.id
      WHERE c.image_url LIKE ?
    `).get(`%${filename}%`);

    if (city) {
      const { resolveCityFallbackImage } = await import('./seed.js');
      const fallbackFile = resolveCityFallbackImage(city);
      if (fallbackFile) {
        const sourcePath = path.join(repoImagesDir, 'cities', fallbackFile);
        if (fs.existsSync(sourcePath)) {
          ensureDir(path.join(IMAGES_DIR, 'cities'));
          try { fs.copyFileSync(sourcePath, diskPath); } catch (_) {}
          try {
            await prepare('UPDATE cities SET image_url = ? WHERE id = ?').run(`/images/cities/${fallbackFile}`, city.id);
          } catch (_) {}
          return res.sendFile(sourcePath);
        }
      }
    }

    // 3. Fallback to default Salvadoran premier image rather than plain placeholder
    const defaultCityFile = path.join(repoImagesDir, 'cities', '0a45d200-8afc-468a-a572-db3f8b37fdec.webp');
    if (fs.existsSync(defaultCityFile)) {
      return res.sendFile(defaultCityFile);
    }
  } catch (err) {
    console.error(`Error en auto-recuperación de imagen de ciudad ${req.params.filename}:`, err);
  }
  next();
});

// 3. Fallback for any missing /images/* file: serve placeholder image instead of 404 JSON
const fallbackPlaceholder = path.join(repoImagesDir, 'cities', 'placeholder.png');
app.use('/images', (req, res, next) => {
  if (fs.existsSync(fallbackPlaceholder)) {
    return res.sendFile(fallbackPlaceholder);
  }
  res.status(404).end();
});

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/countries', countriesRoutes);
app.use('/api/cities', citiesRoutes);
app.use('/api/shuttles', shuttlesRoutes);
app.use('/api/bookings', bookingsRoutes);
app.use('/api/faqs', faqsRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/hostels', hostelsRoutes);
app.use('/api/reviews', reviewsRoutes);
app.use('/api/payments', paymentsRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

function getRequestBaseUrl(req) {
  const host = req.get('x-forwarded-host') || req.get('host') || 'trailexplorersv.com';
  const rawProto = req.get('x-forwarded-proto') || req.protocol || 'https';
  const protocol = String(rawProto).split(',')[0].trim();
  return process.env.PUBLIC_URL ? process.env.PUBLIC_URL.replace(/\/$/, '') : `${protocol}://${host}`;
}

function isUnavailableEntity(row) {
  if (!row) return true;
  if (row.is_available === 0 || row.is_available === false || row.is_available === '0') {
    return true;
  }
  const combined = `${row.description || ''} ${row.name || ''}`.toLowerCase();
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

function extractLanguageFromServerPath(reqPath) {
  const clean = reqPath ? (reqPath.startsWith('/') ? reqPath : `/${reqPath}`) : '/';
  if (clean === '/en' || clean.startsWith('/en/')) {
    return { lang: 'en', basePath: clean.replace(/^\/en(?=\/|$)/, '') || '/', hasEsPrefix: false };
  }
  if (clean === '/fr' || clean.startsWith('/fr/')) {
    return { lang: 'fr', basePath: clean.replace(/^\/fr(?=\/|$)/, '') || '/', hasEsPrefix: false };
  }
  if (clean === '/es' || clean.startsWith('/es/')) {
    return { lang: 'es', basePath: clean.replace(/^\/es(?=\/|$)/, '') || '/', hasEsPrefix: true };
  }
  return { lang: 'es', basePath: clean, hasEsPrefix: false };
}

function localizeServerPath(basePath, lang) {
  const cleanBase = basePath && basePath !== '/' ? basePath.replace(/\/+$/, '') : '/';
  if (lang === 'en') {
    return cleanBase === '/' ? '/en' : `/en${cleanBase}`;
  }
  if (lang === 'fr') {
    return cleanBase === '/' ? '/fr' : `/fr${cleanBase}`;
  }
  return cleanBase;
}

function formatIsoDate(value) {
  if (value) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString().split('T')[0];
    }
  }
  return new Date().toISOString().split('T')[0];
}

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function localizeRouteLabel(origin, destination, lang) {
  if (lang === 'fr') return `${origin} à ${destination}`;
  if (lang === 'es') return `${origin} a ${destination}`;
  return `${origin} to ${destination}`;
}

app.get('/robots.txt', (req, res) => {
  const baseUrl = getRequestBaseUrl(req);

  const robots = `User-agent: *
Allow: /
Disallow: /admin
Disallow: /login
Disallow: /register
Disallow: /api/

# AI Crawlers & Large Language Models
User-agent: GPTBot
Allow: /
Disallow: /admin
Disallow: /api/

User-agent: ClaudeBot
Allow: /
Disallow: /admin
Disallow: /api/

User-agent: PerplexityBot
Allow: /
Disallow: /admin
Disallow: /api/

User-agent: Google-Extended
Allow: /

Sitemap: ${baseUrl}/sitemap.xml
`;
  res.header('Content-Type', 'text/plain; charset=utf-8');
  res.send(robots);
});

app.get('/llms.txt', (req, res) => {
  const filePath = path.join(clientDistPath, 'llms.txt');
  if (fs.existsSync(filePath)) {
    return res.sendFile(filePath);
  }
  const fallbackPath = path.join(__dirname, '../../client/public/llms.txt');
  if (fs.existsSync(fallbackPath)) {
    return res.sendFile(fallbackPath);
  }
  res.status(404).send('Not found');
});

app.get('/sitemap.xml', async (req, res) => {
  try {
    const countries = await prepare('SELECT id, slug, name, description, is_available, created_at FROM countries ORDER BY name').all();
    const cities = await prepare(`
      SELECT c.id, c.slug, c.name, c.description, c.is_available, c.created_at,
             co.is_available as country_is_available, co.description as country_description, co.name as country_name
      FROM cities c
      LEFT JOIN countries co ON c.country_id = co.id
      ORDER BY c.name
    `).all();
    const shuttles = await prepare(`
      SELECT s.slug, s.name, s.is_available, s.created_at,
             o.is_available as origin_is_available, o.description as origin_description, o.name as origin_name,
             d.is_available as dest_is_available, d.description as dest_description, d.name as dest_name,
             co.is_available as origin_country_available, co.description as origin_country_desc, co.name as origin_country_name,
             cd.is_available as dest_country_available, cd.description as dest_country_desc, cd.name as dest_country_name
      FROM shuttles s
      JOIN cities o ON s.origin_city_id = o.id
      JOIN cities d ON s.destination_city_id = d.id
      JOIN countries co ON o.country_id = co.id
      JOIN countries cd ON d.country_id = cd.id
      ORDER BY s.name
    `).all();

    const baseUrl = getRequestBaseUrl(req);
    const todayIso = formatIsoDate(null);

    const activeCountries = countries.filter((c) => !isUnavailableEntity(c));
    const activeCities = cities.filter(
      (c) =>
        !isUnavailableEntity(c) &&
        !isUnavailableEntity({
          is_available: c.country_is_available,
          description: c.country_description,
          name: c.country_name,
        })
    );
    const activeShuttles = shuttles.filter(
      (s) =>
        !isUnavailableEntity({ is_available: s.is_available, name: s.name }) &&
        !isUnavailableEntity({ is_available: s.origin_is_available, description: s.origin_description, name: s.origin_name }) &&
        !isUnavailableEntity({ is_available: s.dest_is_available, description: s.dest_description, name: s.dest_name }) &&
        !isUnavailableEntity({ is_available: s.origin_country_available, description: s.origin_country_desc, name: s.origin_country_name }) &&
        !isUnavailableEntity({ is_available: s.dest_country_available, description: s.dest_country_desc, name: s.dest_country_name })
    );

    const entries = [
      { basePath: '/', changefreq: 'daily', priority: '1.0', lastmod: todayIso },
      { basePath: '/about', changefreq: 'monthly', priority: '0.6', lastmod: todayIso },
      { basePath: '/faqs', changefreq: 'monthly', priority: '0.6', lastmod: todayIso },
      { basePath: '/contact', changefreq: 'monthly', priority: '0.6', lastmod: todayIso },
      ...activeCountries.map((country) => ({
        basePath: `/countries/${country.slug}`,
        changefreq: 'weekly',
        priority: '0.8',
        lastmod: formatIsoDate(country.created_at),
      })),
      ...activeCities.map((city) => ({
        basePath: `/cities/${city.slug}`,
        changefreq: 'weekly',
        priority: '0.8',
        lastmod: formatIsoDate(city.created_at),
      })),
      ...activeShuttles.map((shuttle) => ({
        basePath: `/shuttles/${shuttle.slug}`,
        changefreq: 'weekly',
        priority: '0.9',
        lastmod: formatIsoDate(shuttle.created_at),
      })),
    ];

    let xml = '<?xml version="1.0" encoding="UTF-8"?>';
    xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">';

    const langs = ['es', 'en', 'fr'];
    for (const entry of entries) {
      const esHref = escapeXml(`${baseUrl}${localizeServerPath(entry.basePath, 'es')}`);
      const enHref = escapeXml(`${baseUrl}${localizeServerPath(entry.basePath, 'en')}`);
      const frHref = escapeXml(`${baseUrl}${localizeServerPath(entry.basePath, 'fr')}`);

      for (const lang of langs) {
        const locHref = lang === 'en' ? enHref : lang === 'fr' ? frHref : esHref;
        xml += `<url>`;
        xml += `<loc>${locHref}</loc>`;
        xml += `<lastmod>${entry.lastmod}</lastmod>`;
        xml += `<changefreq>${entry.changefreq}</changefreq>`;
        xml += `<priority>${entry.priority}</priority>`;
        xml += `<xhtml:link rel="alternate" hreflang="es" href="${esHref}" />`;
        xml += `<xhtml:link rel="alternate" hreflang="en" href="${enHref}" />`;
        xml += `<xhtml:link rel="alternate" hreflang="fr" href="${frHref}" />`;
        xml += `<xhtml:link rel="alternate" hreflang="x-default" href="${esHref}" />`;
        xml += `</url>`;
      }
    }

    xml += '</urlset>';

    res.header('Content-Type', 'application/xml; charset=utf-8');
    res.send(xml);
  } catch (error) {
    console.error('Error generating sitemap:', error);
    res.status(500).send('Error generating sitemap');
  }
});

const clientDistPath = process.env.CLIENT_DIST || path.join(__dirname, '../../client/dist');
app.use(express.static(clientDistPath, { index: false }));

// Redirect /es and /es/* permanently to canonical unprefixed Spanish URLs
app.get(['/es', '/es/*'], (req, res) => {
  const { basePath } = extractLanguageFromServerPath(req.path);
  const queryIdx = req.originalUrl.indexOf('?');
  const queryString = queryIdx !== -1 ? req.originalUrl.slice(queryIdx) : '';
  return res.redirect(301, `${basePath}${queryString}`);
});

app.get('*', async (req, res) => {
  if (req.path.startsWith('/api/') || req.path.startsWith('/images/')) {
    return res.status(404).json({ error: 'Not found' });
  }

  const indexPath = path.join(clientDistPath, 'index.html');
  if (!fs.existsSync(indexPath)) {
    return res.status(404).send('Application client not found');
  }

  try {
    let html = fs.readFileSync(indexPath, 'utf8');

    const baseUrl = getRequestBaseUrl(req);
    const { lang, basePath } = extractLanguageFromServerPath(req.path);
    const normalizedBase = basePath.length > 1 ? basePath.replace(/\/+$/, '') : '/';

    const esUrl = `${baseUrl}${localizeServerPath(normalizedBase, 'es')}`;
    const enUrl = `${baseUrl}${localizeServerPath(normalizedBase, 'en')}`;
    const frUrl = `${baseUrl}${localizeServerPath(normalizedBase, 'fr')}`;
    const canonicalUrl = lang === 'en' ? enUrl : lang === 'fr' ? frUrl : esUrl;

    const ogLocaleMap = { es: 'es_ES', en: 'en_US', fr: 'fr_FR' };
    const currentOgLocale = ogLocaleMap[lang] || 'es_ES';
    const alternateOgLocales = Object.entries(ogLocaleMap)
      .filter(([code]) => code !== lang)
      .map(([, loc]) => loc);

    let metaTitle =
      lang === 'en'
        ? 'Book Shuttles Across Central America | Trail Explorer SV'
        : lang === 'fr'
        ? 'Navettes et transport en Amérique centrale | Trail Explorer SV'
        : 'Shuttles y Transporte en Centroamérica | Trail Explorer SV';
    let metaDesc =
      lang === 'en'
        ? 'Book safe tourist shuttles and shared transfers across El Salvador, Guatemala, Honduras and Nicaragua. Door-to-door service, affordable rates and instant booking.'
        : lang === 'fr'
        ? 'Réservez des navettes touristiques sûres et transferts partagés entre le Salvador, le Guatemala, le Honduras et le Nicaragua. Service porte-à-porte et confirmation immédiate.'
        : 'Reserva shuttles turísticos seguros y traslados compartidos entre El Salvador, Guatemala, Honduras y Nicaragua. Servicio puerta a puerta, tarifas accesibles y confirmación inmediata.';
    let rawImg = '/hero-central-america.jpg';
    let ogType = 'website';
    let httpStatus = 200;
    let isNoindex = false;
    const jsonLdSchemas = [];
    let crawlableBodyHtml = '';

    const staticMeta = {
      '/faqs': {
        title: {
          es: 'Preguntas Frecuentes | Trail Explorer SV',
          en: 'Frequently Asked Questions | Trail Explorer SV',
          fr: 'Foire aux questions | Trail Explorer SV',
        },
        desc: {
          es: 'Encuentra respuestas sobre reservas de shuttles, equipaje, cruce de fronteras, pagos y cancelaciones.',
          en: 'Find answers about shuttle bookings, luggage policies, border crossings, payments, and cancellations.',
          fr: 'Trouvez des réponses sur les réservations de navettes, bagages, passages frontaliers, paiements et annulations.',
        },
      },
      '/about': {
        title: {
          es: 'Sobre Nosotros | Trail Explorer SV',
          en: 'About Us | Trail Explorer SV',
          fr: 'À propos de nous | Trail Explorer SV',
        },
        desc: {
          es: 'Trail Explorer SV es tu socio de confianza para reservar shuttles, traslados y transporte en Centroamérica desde 2011.',
          en: 'Trail Explorer SV is your trusted partner for booking shuttles, transfers, and transportation across Central America since 2011.',
          fr: "Trail Explorer SV est votre partenaire de confiance pour réserver des navettes et transports à travers l'Amérique centrale depuis 2011.",
        },
      },
      '/contact': {
        title: {
          es: 'Contáctanos | Trail Explorer SV',
          en: 'Contact Us | Trail Explorer SV',
          fr: 'Contactez-nous | Trail Explorer SV',
        },
        desc: {
          es: '¿Tienes preguntas sobre reservar un shuttle? Nuestro equipo está disponible 24/7 en español, inglés y francés.',
          en: 'Have questions about booking a shuttle? Our team is here to help 24/7 in English, Spanish, and French.',
          fr: 'Vous avez une question sur la réservation d’une navette ? Notre équipe vous accompagne 24/7 en français, espagnol et anglais.',
        },
      },
      '/terms': {
        title: {
          es: 'Términos y Condiciones | Trail Explorer SV',
          en: 'Terms & Conditions | Trail Explorer SV',
          fr: 'Conditions générales | Trail Explorer SV',
        },
        desc: {
          es: 'Consulta los términos y condiciones de uso de Trail Explorer SV.',
          en: 'Read the terms and conditions for using Trail Explorer SV.',
          fr: 'Consultez les conditions générales d’utilisation de Trail Explorer SV.',
        },
      },
      '/privacy': {
        title: {
          es: 'Política de Privacidad | Trail Explorer SV',
          en: 'Privacy Policy | Trail Explorer SV',
          fr: 'Politique de confidentialité | Trail Explorer SV',
        },
        desc: {
          es: 'Conoce cómo Trail Explorer SV protege y gestiona tu información personal.',
          en: 'Understand how Trail Explorer SV collects, uses, and protects your personal information.',
          fr: 'Découvrez comment Trail Explorer SV protège vos données personnelles.',
        },
      },
      '/cookies': {
        title: {
          es: 'Política de Cookies | Trail Explorer SV',
          en: 'Cookie Policy | Trail Explorer SV',
          fr: 'Politique relative aux cookies | Trail Explorer SV',
        },
        desc: {
          es: 'Información sobre el uso de cookies en Trail Explorer SV.',
          en: 'Learn how Trail Explorer SV uses cookies.',
          fr: 'Découvrez comment Trail Explorer SV utilise les cookies.',
        },
      },
    };

    const isNonIndexedAppRoute =
      normalizedBase === '/login' ||
      normalizedBase === '/register' ||
      normalizedBase === '/admin' ||
      normalizedBase.startsWith('/admin/');

    const shuttleMatch = normalizedBase.match(/^\/shuttles\/([^\/]+)$/);
    const cityMatch = normalizedBase.match(/^\/cities\/([^\/]+)$/);
    const countryMatch = normalizedBase.match(/^\/countries\/([^\/]+)$/);

    if (isNonIndexedAppRoute) {
      isNoindex = true;
      metaTitle = 'Trail Explorer SV';
    } else if (normalizedBase === '/' || normalizedBase === '/search') {
      jsonLdSchemas.push(
        {
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'Trail Explorer SV',
          alternateName: 'Trail Explorer',
          url: canonicalUrl,
          potentialAction: {
            '@type': 'SearchAction',
            target: `${baseUrl}${localizeServerPath('/search', lang)}?q={search_term_string}`,
            'query-input': 'required name=search_term_string',
          },
        },
        {
          '@context': 'https://schema.org',
          '@type': 'TravelAgency',
          name: 'Trail Explorer SV',
          image: `${baseUrl}/logo.jpeg`,
          url: canonicalUrl,
          telephone: '+503 6988 4697',
          email: 'trailexplorersv@gmail.com',
          priceRange: '$$',
          address: {
            '@type': 'PostalAddress',
            addressLocality: 'San Salvador',
            addressCountry: 'SV',
          },
          areaServed: ['El Salvador', 'Guatemala', 'Honduras', 'Nicaragua', 'Costa Rica'],
        }
      );
      crawlableBodyHtml = `<main><h1>${escapeHtml(metaTitle)}</h1><p>${escapeHtml(metaDesc)}</p></main>`;
    } else if (staticMeta[normalizedBase]) {
      metaTitle = staticMeta[normalizedBase].title[lang] || staticMeta[normalizedBase].title.es;
      metaDesc = staticMeta[normalizedBase].desc[lang] || staticMeta[normalizedBase].desc.es;
      crawlableBodyHtml = `<main><h1>${escapeHtml(metaTitle)}</h1><p>${escapeHtml(metaDesc)}</p></main>`;
    } else if (shuttleMatch) {
      const shuttleParam = shuttleMatch[1];
      const s = await prepare(`
        SELECT s.*,
               o.name as origin_name, o.slug as origin_slug, o.image_url as origin_image,
               d.name as destination_name, d.slug as destination_slug, d.image_url as destination_image
        FROM shuttles s
        JOIN cities o ON s.origin_city_id = o.id
        JOIN cities d ON s.destination_city_id = d.id
        WHERE s.id = ? OR s.slug = ?
      `).get(shuttleParam, shuttleParam);

      if (!s) {
        httpStatus = 404;
        isNoindex = true;
        metaTitle = '404 - Shuttle Not Found | Trail Explorer SV';
      } else {
        const routeLabel = localizeRouteLabel(s.origin_name, s.destination_name, lang);
        metaTitle =
          lang === 'en'
            ? `${routeLabel} Shuttle | From $${s.price} USD | Trail Explorer SV`
            : lang === 'fr'
            ? `Navette ${routeLabel} | Dès $${s.price} USD | Trail Explorer SV`
            : `Shuttle ${routeLabel} | Desde $${s.price} USD | Trail Explorer SV`;
        metaDesc =
          lang === 'en'
            ? `Book a safe shuttle from ${s.origin_name} to ${s.destination_name} from $${s.price} USD (${s.duration_hours}h). Door-to-door pickup and instant confirmation.`
            : lang === 'fr'
            ? `Réservez votre navette de ${s.origin_name} à ${s.destination_name} dès $${s.price} USD (${s.duration_hours}h). Prise en charge porte-à-porte et confirmation immédiate.`
            : `Viaja cómodo y seguro de ${s.origin_name} a ${s.destination_name} desde $${s.price} USD (${s.duration_hours}h). Recogida puerta a puerta y confirmación inmediata.`;
        rawImg = s.image_url || s.destination_image || s.origin_image || '/logo.jpeg';
        ogType = 'product';

        const isShuttlePaused = s.is_available === 0 || s.is_available === false || s.is_available === '0';
        const reviewCount = Number(s.review_count) || 0;
        const productSchema = {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: `${routeLabel} Shuttle`,
          description: metaDesc,
          sku: `shuttle-${s.slug}`,
          brand: { '@type': 'Organization', name: s.operator || 'Trail Explorer SV' },
          ...(reviewCount > 0
            ? {
                aggregateRating: {
                  '@type': 'AggregateRating',
                  ratingValue: Number(s.rating) || 5.0,
                  reviewCount,
                },
              }
            : {}),
          offers: {
            '@type': 'Offer',
            price: Number(s.price),
            priceCurrency: 'USD',
            availability: isShuttlePaused ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
            url: canonicalUrl,
          },
        };
        const breadcrumbSchema = {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Trail Explorer SV', item: `${baseUrl}${localizeServerPath('/', lang)}` },
            { '@type': 'ListItem', position: 2, name: s.origin_name, item: `${baseUrl}${localizeServerPath(`/cities/${s.origin_slug}`, lang)}` },
            { '@type': 'ListItem', position: 3, name: routeLabel, item: canonicalUrl },
          ],
        };
        jsonLdSchemas.push(productSchema, breadcrumbSchema);
        crawlableBodyHtml = `<main><h1>${escapeHtml(routeLabel)}</h1><p>${escapeHtml(metaDesc)}</p></main>`;
      }
    } else if (cityMatch) {
      const citySlug = cityMatch[1];
      const c = await prepare(`
        SELECT c.*, co.name as country_name, co.slug as country_slug
        FROM cities c
        LEFT JOIN countries co ON c.country_id = co.id
        WHERE c.slug = ?
      `).get(citySlug);

      if (!c) {
        httpStatus = 404;
        isNoindex = true;
        metaTitle = '404 - City Not Found | Trail Explorer SV';
      } else {
        metaTitle =
          lang === 'en'
            ? `Shuttles to and from ${c.name} | Trail Explorer SV`
            : lang === 'fr'
            ? `Navettes et transferts vers ${c.name} | Trail Explorer SV`
            : `Shuttles y Transporte hacia ${c.name}${c.country_name ? `, ${c.country_name}` : ''} | Trail Explorer SV`;
        metaDesc =
          c.description ||
          (lang === 'en'
            ? `Explore all daily shuttle routes, schedules and prices to or from ${c.name}.`
            : lang === 'fr'
            ? `Découvrez toutes les navettes quotidiennes, horaires et tarifs au départ ou à destination de ${c.name}.`
            : `Explora todas las rutas de shuttle, horarios y precios desde o hacia ${c.name}. Reserva tu viaje seguro en Centroamérica.`);
        rawImg = c.image_url || '/logo.jpeg';
        jsonLdSchemas.push({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Trail Explorer SV', item: `${baseUrl}${localizeServerPath('/', lang)}` },
            ...(c.country_slug
              ? [{ '@type': 'ListItem', position: 2, name: c.country_name, item: `${baseUrl}${localizeServerPath(`/countries/${c.country_slug}`, lang)}` }]
              : []),
            { '@type': 'ListItem', position: c.country_slug ? 3 : 2, name: c.name, item: canonicalUrl },
          ],
        });
        crawlableBodyHtml = `<main><h1>${escapeHtml(c.name)}</h1><p>${escapeHtml(metaDesc)}</p></main>`;
      }
    } else if (countryMatch) {
      const countrySlug = countryMatch[1];
      const co = await prepare(`SELECT * FROM countries WHERE slug = ?`).get(countrySlug);
      if (!co) {
        httpStatus = 404;
        isNoindex = true;
        metaTitle = '404 - Country Not Found | Trail Explorer SV';
      } else {
        if (isUnavailableEntity(co)) {
          isNoindex = true;
        }
        metaTitle =
          lang === 'en'
            ? `Shuttles & Transfers in ${co.name} | Trail Explorer SV`
            : lang === 'fr'
            ? `Navettes et transferts : ${co.name} | Trail Explorer SV`
            : `Shuttles y Rutas Turísticas en ${co.name} | Trail Explorer SV`;
        metaDesc =
          co.description ||
          (lang === 'en'
            ? `Find the best shuttle connections and tourist transport in ${co.name}.`
            : lang === 'fr'
            ? `Trouvez les meilleures liaisons de navettes et transports touristiques pour ${co.name}.`
            : `Encuentra las mejores conexiones de shuttle y transporte turístico en ${co.name}. Reserva fácil y rápido.`);
        rawImg = co.image_url || '/logo.jpeg';
        jsonLdSchemas.push({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Trail Explorer SV', item: `${baseUrl}${localizeServerPath('/', lang)}` },
            { '@type': 'ListItem', position: 2, name: co.name, item: canonicalUrl },
          ],
        });
        crawlableBodyHtml = `<main><h1>${escapeHtml(co.name)}</h1><p>${escapeHtml(metaDesc)}</p></main>`;
      }
    } else {
      httpStatus = 404;
      isNoindex = true;
      metaTitle = '404 - Page Not Found | Trail Explorer SV';
    }

    // Ensure image is absolute URL
    let metaImage = rawImg;
    if (metaImage && !metaImage.startsWith('http://') && !metaImage.startsWith('https://')) {
      metaImage = `${baseUrl}${metaImage.startsWith('/') ? '' : '/'}${metaImage}`;
    }

    const safeTitle = escapeHtml(metaTitle);
    const safeDesc = escapeHtml(metaDesc);
    const safeImage = escapeHtml(metaImage);
    const safeCanonical = escapeHtml(canonicalUrl);
    const safeEsUrl = escapeHtml(esUrl);
    const safeEnUrl = escapeHtml(enUrl);
    const safeFrUrl = escapeHtml(frUrl);

    // Update <html lang="...">
    html = html.replace(/<html\s+lang="[^"]*"/i, `<html lang="${lang}"`);

    // Replace <title> and description meta
    html = html.replace(/<title>.*?<\/title>/i, `<title>${safeTitle}</title>`);
    html = html.replace(/<meta\s+name="description"\s+content=".*?"\s*\/?>/i, `<meta name="description" content="${safeDesc}" />`);

    const jsonLdScripts = jsonLdSchemas
      .map((schema) => `<script type="application/ld+json">${JSON.stringify(schema)}</script>`)
      .join('\n    ');

    const alternateLocaleMeta = alternateOgLocales
      .map((alt) => `<meta property="og:locale:alternate" content="${alt}" />`)
      .join('\n    ');

    // Build SEO, hreflang, OpenGraph & Twitter tags
    const seoTags = `
    <!-- Dynamic SEO, Canonical, Hreflang & Social Media Meta Tags -->
    <meta name="robots" content="${isNoindex ? 'noindex, nofollow' : 'index, follow'}" />
    <link rel="canonical" href="${safeCanonical}" />
    <link rel="alternate" hreflang="es" href="${safeEsUrl}" />
    <link rel="alternate" hreflang="en" href="${safeEnUrl}" />
    <link rel="alternate" hreflang="fr" href="${safeFrUrl}" />
    <link rel="alternate" hreflang="x-default" href="${safeEsUrl}" />
    <meta property="og:type" content="${ogType}" />
    <meta property="og:site_name" content="Trail Explorer SV" />
    <meta property="og:title" content="${safeTitle}" />
    <meta property="og:description" content="${safeDesc}" />
    <meta property="og:image" content="${safeImage}" />
    <meta property="og:url" content="${safeCanonical}" />
    <meta property="og:locale" content="${currentOgLocale}" />
    ${alternateLocaleMeta}
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${safeTitle}" />
    <meta name="twitter:description" content="${safeDesc}" />
    <meta name="twitter:image" content="${safeImage}" />
    ${jsonLdScripts}
`;

    // Inject before </head>
    html = html.replace('</head>', `${seoTags}\n  </head>`);

    // Replace initial #root fallback cleanly (React mounts over it without leaving duplicate H1s)
    if (crawlableBodyHtml) {
      html = html.replace(/<div id="root">[\s\S]*?<\/div>/i, `<div id="root">${crawlableBodyHtml}</div>`);
    }

    res.status(httpStatus).header('Content-Type', 'text/html; charset=utf-8').send(html);
  } catch (error) {
    console.error('Error serving dynamic HTML:', error);
    res.sendFile(indexPath);
  }
});

async function healMissingShuttleImages() {
  try {
    const shuttles = await prepare(`
      SELECT s.id, s.name, s.image_url, o.image_url as origin_image, d.image_url as destination_image
      FROM shuttles s
      JOIN cities o ON s.origin_city_id = o.id
      JOIN cities d ON s.destination_city_id = d.id
    `).all();

    if (!shuttles || shuttles.length === 0) return;

    let healedCount = 0;
    for (const s of shuttles) {
      if (!s.origin_image || !s.destination_image) continue;

      let filename = null;
      if (s.image_url && s.image_url.includes('/images/shuttles/')) {
        filename = path.basename(s.image_url.split('?')[0]);
      } else {
        filename = `shuttle-${s.id}.webp`;
      }

      const diskPath = path.join(IMAGES_DIR, 'shuttles', filename);
      const repoPath = path.join(repoImagesDir, 'shuttles', filename);

      const exists = (fs.existsSync(diskPath) && fs.statSync(diskPath).size > 0) ||
                     (fs.existsSync(repoPath) && fs.statSync(repoPath).size > 0);

      if (!exists) {
        console.log(`🔄 Auto-sanación en arranque: regenerando banner fusionado para "${s.name}" (${filename})...`);
        const generated = await generateShuttleImage(s.origin_image, s.destination_image, filename);
        if (generated && (!s.image_url || !s.image_url.includes(filename))) {
          await prepare('UPDATE shuttles SET image_url = ? WHERE id = ?').run(generated, s.id);
        }
        healedCount++;
      }
    }

    if (healedCount > 0) {
      console.log(`✅ Auto-sanación completada: ${healedCount} imágenes fusionadas restauradas exitosamente.`);
    } else {
      console.log('✅ Todas las imágenes fusionadas de los shuttles están presentes en disco.');
    }
  } catch (error) {
    console.warn('Aviso en auto-sanación de imágenes:', error.message);
  }
}

async function restoreStoredImages() {
  try {
    const images = await prepare('SELECT filename, category, data FROM image_storage').all();
    if (!images || images.length === 0) return;

    let restored = 0;
    for (const img of images) {
      const targetDir = path.join(IMAGES_DIR, img.category || 'cities');
      ensureDir(targetDir);
      const targetFile = path.join(targetDir, img.filename);
      if (!fs.existsSync(targetFile) || fs.statSync(targetFile).size === 0) {
        fs.writeFileSync(targetFile, Buffer.from(img.data, 'base64'));
        restored++;
      }
    }
    if (restored > 0) {
      console.log(`✅ Restauradas ${restored} imágenes de usuarios desde el almacenamiento permanente de la BD.`);
    }
  } catch (err) {
    console.warn('Aviso restaurando imágenes de usuario desde BD:', err.message);
  }
}

// Start listening immediately so Railway health checks pass instantly
app.listen(PORT, '0.0.0.0', async () => {
  console.log(`🚀 Server running on port ${PORT}`);
  
  try {
    await initDb();
    await restoreStoredImages();
    const { seedData, healMissingCityImages } = await import('./seed.js');
    await seedData();
    await healMissingCityImages();
    await healMissingShuttleImages();
    console.log('✨ Sistema y base de datos listos para procesar solicitudes.');
  } catch (err) {
    console.error('⚠️ Error inicializando base de datos:', err);
  }
});
