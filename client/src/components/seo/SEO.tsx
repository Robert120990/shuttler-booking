import { Helmet } from 'react-helmet-async';
import { SITE_URL, SITE_NAME, DEFAULT_IMAGE } from './schema';
import { useLanguageStore, extractLanguageFromPath, localizePath } from '../../i18n';

interface SEOProps {
  title: string;
  description: string;
  path?: string;
  image?: string;
  type?: string;
  jsonLd?: object[];
  noindex?: boolean;
}

export const SEO = ({
  title,
  description,
  path = '/',
  image = DEFAULT_IMAGE,
  type = 'website',
  jsonLd = [],
  noindex = false,
}: SEOProps) => {
  const { language } = useLanguageStore();
  const normalizedInput = path.startsWith('/') ? path : `/${path}`;
  const { basePath } = extractLanguageFromPath(normalizedInput);

  const esUrl = `${SITE_URL}${basePath}`;
  const enUrl = `${SITE_URL}${localizePath(basePath, 'en')}`;
  const frUrl = `${SITE_URL}${localizePath(basePath, 'fr')}`;
  const canonicalUrl = language === 'en' ? enUrl : language === 'fr' ? frUrl : esUrl;

  const resolvedImage =
    image.startsWith('http://') || image.startsWith('https://')
      ? image
      : `${SITE_URL}${image.startsWith('/') ? '' : '/'}${image}`;
  const fullTitle = title.toLowerCase().includes('trail explorer')
    ? title
    : `${title} | ${SITE_NAME}`;

  const localeMap: Record<string, string> = {
    es: 'es_ES',
    en: 'en_US',
    fr: 'fr_FR',
  };
  const currentOgLocale = localeMap[language] || 'es_ES';
  const alternateOgLocales = Object.entries(localeMap)
    .filter(([code]) => code !== language)
    .map(([, locale]) => locale);

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <meta name="robots" content={noindex ? 'noindex, nofollow' : 'index, follow'} />

      <link rel="canonical" href={canonicalUrl} />

      <link rel="alternate" hrefLang="es" href={esUrl} />
      <link rel="alternate" hrefLang="en" href={enUrl} />
      <link rel="alternate" hrefLang="fr" href={frUrl} />
      <link rel="alternate" hrefLang="x-default" href={esUrl} />

      <meta property="og:type" content={type} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={resolvedImage} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content={currentOgLocale} />
      {alternateOgLocales.map((altLocale) => (
        <meta key={altLocale} property="og:locale:alternate" content={altLocale} />
      ))}

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={resolvedImage} />

      {jsonLd.map((schema, index) => (
        <script key={index} type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      ))}
    </Helmet>
  );
};
