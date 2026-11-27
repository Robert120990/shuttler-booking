import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Menu, X, Globe, ChevronDown, User, LogOut, Sun, Moon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../../stores/authStore';
import { useLanguageStore, localizeText, localizePath, isNonLocalizedPath } from '../../i18n';
import { useThemeStore } from '../../stores/themeStore';
import { useCountryStore } from '../../stores/countryStore';
import { Button } from '../ui/Button';
import { translateCountryName } from '../../utils/shuttleTranslator';

export const Header = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const { t } = useTranslation();
  const { user, isAuthenticated, logout } = useAuthStore();
  const { language, setLanguage } = useLanguageStore();
  const { isDark, toggleTheme } = useThemeStore();
  const { availableCountries, fetchCountries, initialized: countriesInitialized } = useCountryStore();
  const navigate = useNavigate();
  const location = useLocation();
  const langDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!countriesInitialized) {
      fetchCountries();
    }
  }, [countriesInitialized, fetchCountries]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (langDropdownRef.current && !langDropdownRef.current.contains(event.target as Node)) {
        setLangOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  const handleLogout = () => {
    logout();
    navigate(localizePath('/', language));
  };

  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 15);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLanguageChange = (lang: string) => {
    setLanguage(lang);
    setLangOpen(false);
    if (!isNonLocalizedPath(location.pathname)) {
      const targetPath = localizePath(location.pathname, lang);
      navigate(`${targetPath}${location.search}${location.hash}`);
    }
  };

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        isScrolled
          ? 'bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-md border-b border-slate-200/80 dark:border-slate-800'
          : 'bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm border-b border-slate-200/50 dark:border-slate-800/50'
      }`}
    >
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-8">
            <Link to={localizePath('/', language)} className="flex items-center gap-2.5">
              <div className="bg-white p-1 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 flex items-center justify-center">
                <img src="/logo.jpeg" alt="Trail Explorer" className="h-8 w-8 object-contain rounded-md" />
              </div>
              <span className="font-bold text-lg text-slate-900 dark:text-white hidden sm:block">Trail Explorer</span>
            </Link>

            <div className="hidden md:flex items-center gap-6">
              <div className="relative group">
                <button className="flex items-center gap-1 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors py-6">
                  {t('nav.countries')}
                  <ChevronDown className="w-4 h-4 transition-transform group-hover:rotate-180" />
                </button>
                <div className="absolute top-full left-1/2 -translate-x-1/2 pt-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200">
                  <div className="w-48 bg-white dark:bg-slate-800 rounded-lg shadow-xl border border-slate-200 dark:border-slate-700 py-2 min-w-40">
                    {availableCountries.map((country) => (
                      <Link
                        key={country.slug}
                        to={localizePath(`/countries/${country.slug}`, language)}
                        className="block px-4 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                      >
                        {translateCountryName(country.name, language)}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
              <Link to={localizePath('/faqs', language)} className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors">
                {t('nav.faqs')}
              </Link>
              <Link to={localizePath('/about', language)} className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors">
                {t('nav.about')}
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title={isDark ? 'Light mode' : 'Dark mode'}
            >
              {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            <div className="relative" ref={langDropdownRef}>
              <button
                onClick={() => setLangOpen(!langOpen)}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <Globe className="w-4 h-4" />
                {language.toUpperCase()}
              </button>
              {langOpen && (
                <div className="absolute top-full right-0 mt-2 w-36 bg-white dark:bg-slate-800 rounded-lg shadow-lg border border-slate-200 dark:border-slate-700 py-1">
                  <button
                    onClick={() => handleLanguageChange('en')}
                    className={`w-full text-left px-4 py-2 text-sm flex items-center gap-2 ${language === 'en' ? 'text-emerald-600 dark:text-emerald-400 font-medium bg-emerald-50 dark:bg-emerald-900/20' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'}`}
                  >
                    {language === 'en' && <span className="w-2 h-2 rounded-full bg-emerald-500" />}
                    English
                  </button>
                  <button
                    onClick={() => handleLanguageChange('es')}
                    className={`w-full text-left px-4 py-2 text-sm flex items-center gap-2 ${language === 'es' ? 'text-emerald-600 dark:text-emerald-400 font-medium bg-emerald-50 dark:bg-emerald-900/20' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'}`}
                  >
                    {language === 'es' && <span className="w-2 h-2 rounded-full bg-emerald-500" />}
                    Español
                  </button>
                  <button
                    onClick={() => handleLanguageChange('fr')}
                    className={`w-full text-left px-4 py-2 text-sm flex items-center gap-2 ${language === 'fr' ? 'text-emerald-600 dark:text-emerald-400 font-medium bg-emerald-50 dark:bg-emerald-900/20' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'}`}
                  >
                    {language === 'fr' && <span className="w-2 h-2 rounded-full bg-emerald-500" />}
                    Français
                  </button>
                </div>
              )}
            </div>

            {isAuthenticated ? (
              <div className="hidden sm:flex items-center gap-3">
                <Link to="/admin">
                  <Button variant="ghost" size="sm">
                    <User className="w-4 h-4 mr-1" />
                    {user?.name}
                  </Button>
                </Link>
                <Button variant="outline" size="sm" onClick={handleLogout}>
                  <LogOut className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <Link to="/login" className="hidden sm:block">
                <Button size="sm">{t('nav.login')}</Button>
              </Link>
            )}

            <button
              className="md:hidden p-2 text-slate-500 dark:text-slate-400"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden py-4 border-t border-slate-200 dark:border-slate-700">
            <div className="space-y-1">
              <div className="px-2 py-1 text-sm font-medium text-slate-400">{t('nav.countries')}</div>
              {availableCountries.map((country) => (
                <Link
                  key={country.slug}
                  to={localizePath(`/countries/${country.slug}`, language)}
                  className="block px-4 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {translateCountryName(country.name, language)}
                </Link>
              ))}
              <div className="border-t border-slate-200 dark:border-slate-700 my-2" />
              <div className="px-4 py-2">
                <div className="text-sm font-medium text-slate-400 mb-2">
                  {localizeText(language, { es: 'Idioma', en: 'Language', fr: 'Langue' })}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => handleLanguageChange('en')}
                    className={`px-3 py-1 rounded text-sm ${language === 'en' ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 font-medium' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}
                  >
                    English
                  </button>
                  <button
                    onClick={() => handleLanguageChange('es')}
                    className={`px-3 py-1 rounded text-sm ${language === 'es' ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 font-medium' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}
                  >
                    Español
                  </button>
                  <button
                    onClick={() => handleLanguageChange('fr')}
                    className={`px-3 py-1 rounded text-sm ${language === 'fr' ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 font-medium' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}
                  >
                    Français
                  </button>
                </div>
              </div>
              <div className="px-4 py-2">
                <button
                  onClick={toggleTheme}
                  className="flex items-center gap-2 px-3 py-1.5 rounded text-sm bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                >
                  {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                  {isDark ? 'Light Mode' : 'Dark Mode'}
                </button>
              </div>
              <Link to={localizePath('/faqs', language)} className="block px-4 py-2 text-sm text-slate-600 dark:text-slate-300" onClick={() => setMobileMenuOpen(false)}>
                {t('nav.faqs')}
              </Link>
              <Link to={localizePath('/about', language)} className="block px-4 py-2 text-sm text-slate-600 dark:text-slate-300" onClick={() => setMobileMenuOpen(false)}>
                {t('nav.about')}
              </Link>
              {!isAuthenticated && (
                <Link to="/login" className="block px-4 py-2" onClick={() => setMobileMenuOpen(false)}>
                  <Button size="sm" className="w-full">{t('nav.login')}</Button>
                </Link>
              )}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
};
