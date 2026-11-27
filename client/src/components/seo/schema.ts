const rawSiteUrl =
  (import.meta.env.VITE_SITE_URL as string) ||
  (typeof window !== 'undefined' ? window.location.origin : 'https://trailexplorersv.com');
const SITE_URL = rawSiteUrl.replace(/\/+$/, '');
export const SITE_NAME = 'Trail Explorer SV';
export const DEFAULT_IMAGE = `${SITE_URL}/hero-central-america.jpg`;
export { SITE_URL };

export const OrganizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: SITE_NAME,
  alternateName: 'Trail Explorer',
  url: SITE_URL,
  logo: `${SITE_URL}/logo.jpeg`,
  description: 'Book tourist shuttles, shared transfers and reliable transportation between El Salvador, Guatemala, Honduras and Nicaragua.',
  contactPoint: {
    '@type': 'ContactPoint',
    telephone: '+503 6988 4697',
    contactType: 'customer service',
    email: 'trailexplorersv@gmail.com',
    availableLanguage: ['Spanish', 'English', 'French'],
  },
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'San Salvador',
    addressCountry: 'SV',
  },
  sameAs: [
    'https://www.facebook.com/share/19HEU96gE6/',
    'https://instagram.com/trailexplorersv',
    'https://tiktok.com/trail_explorersv',
  ],
};
