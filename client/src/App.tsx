import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { Layout } from './components/layout/Layout';
import { HomePage } from './components/public/HomePage';
import { CountryPage } from './components/public/CountryPage';
import { CityPage } from './components/public/CityPage';
import { ShuttlePage } from './components/public/ShuttlePage';
import { ScrollToTop } from './components/common/ScrollToTop';
import { extractLanguageFromPath, localizePath, useLanguageStore } from './i18n';

const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const FAQsPage = lazy(() => import('./pages/FAQsPage').then((m) => ({ default: m.FAQsPage })));
const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const TermsPage = lazy(() => import('./pages/TermsPage').then((m) => ({ default: m.TermsPage })));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage').then((m) => ({ default: m.PrivacyPage })));
const CookiesPage = lazy(() => import('./pages/CookiesPage').then((m) => ({ default: m.CookiesPage })));
const ContactPage = lazy(() => import('./pages/ContactPage').then((m) => ({ default: m.ContactPage })));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));

const AdminLayout = lazy(() => import('./components/admin/AdminLayout').then((m) => ({ default: m.AdminLayout })));
const AdminDashboard = lazy(() => import('./components/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard })));
const AdminCountries = lazy(() => import('./components/admin/AdminCountries').then((m) => ({ default: m.AdminCountries })));
const AdminCities = lazy(() => import('./components/admin/AdminCities').then((m) => ({ default: m.AdminCities })));
const AdminShuttles = lazy(() => import('./components/admin/AdminShuttles').then((m) => ({ default: m.AdminShuttles })));
const AdminPopularRoutes = lazy(() => import('./components/admin/AdminPopularRoutes').then((m) => ({ default: m.AdminPopularRoutes })));
const AdminBookings = lazy(() => import('./components/admin/AdminBookings').then((m) => ({ default: m.AdminBookings })));
const AdminFAQs = lazy(() => import('./components/admin/AdminFAQs').then((m) => ({ default: m.AdminFAQs })));
const AdminUsers = lazy(() => import('./components/admin/AdminUsers').then((m) => ({ default: m.AdminUsers })));
const AdminSettings = lazy(() => import('./components/admin/AdminSettings').then((m) => ({ default: m.AdminSettings })));
const AdminHostels = lazy(() => import('./components/admin/AdminHostels').then((m) => ({ default: m.AdminHostels })));
const AdminContact = lazy(() => import('./components/admin/AdminContact').then((m) => ({ default: m.AdminContact })));
const AdminReviews = lazy(() => import('./components/admin/AdminReviews').then((m) => ({ default: m.AdminReviews })));
const AdminManifest = lazy(() => import('./components/admin/AdminManifest').then((m) => ({ default: m.AdminManifest })));

const queryClient = new QueryClient();

const PageLoader = () => (
  <div className="min-h-[60vh] flex items-center justify-center bg-slate-50">
    <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
  </div>
);

const SpanishPrefixRedirect = () => {
  const location = useLocation();
  const { basePath } = extractLanguageFromPath(location.pathname);
  return <Navigate to={`${basePath}${location.search}${location.hash}`} replace />;
};

const LocalizedHomeRedirect = () => {
  const { language } = useLanguageStore();
  return <Navigate to={localizePath('/', language)} replace />;
};

const publicChildRoutes = (
  <>
    <Route index element={<HomePage />} />
    <Route path="countries" element={<LocalizedHomeRedirect />} />
    <Route path="countries/:slug" element={<CountryPage />} />
    <Route path="cities/:slug" element={<CityPage />} />
    <Route path="shuttles/:id" element={<ShuttlePage />} />
    <Route path="faqs" element={<FAQsPage />} />
    <Route path="about" element={<AboutPage />} />
    <Route path="terms" element={<TermsPage />} />
    <Route path="privacy" element={<PrivacyPage />} />
    <Route path="cookies" element={<CookiesPage />} />
    <Route path="contact" element={<ContactPage />} />
    <Route path="search" element={<HomePage />} />
    <Route path="*" element={<NotFoundPage />} />
  </>
);

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ScrollToTop />
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/es" element={<SpanishPrefixRedirect />} />
            <Route path="/es/*" element={<SpanishPrefixRedirect />} />

            <Route path="/en" element={<Layout />}>
              {publicChildRoutes}
            </Route>

            <Route path="/fr" element={<Layout />}>
              {publicChildRoutes}
            </Route>

            <Route path="/" element={<Layout />}>
              {publicChildRoutes}
            </Route>

            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboard />} />
              <Route path="countries" element={<AdminCountries />} />
              <Route path="cities" element={<AdminCities />} />
              <Route path="hostels" element={<AdminHostels />} />
              <Route path="shuttles" element={<AdminShuttles />} />
              <Route path="popular-routes" element={<AdminPopularRoutes />} />
              <Route path="bookings" element={<AdminBookings />} />
              <Route path="manifest" element={<AdminManifest />} />
              <Route path="reviews" element={<AdminReviews />} />
              <Route path="faqs" element={<AdminFAQs />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="contact" element={<AdminContact />} />
              <Route path="settings" element={<AdminSettings />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
