import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import i18n, {
  useLanguageStore,
  extractLanguageFromPath,
  isNonLocalizedPath,
} from '../../i18n';

export const LanguageSetter = () => {
  const { language, setLanguage } = useLanguageStore();
  const location = useLocation();

  useEffect(() => {
    if (!isNonLocalizedPath(location.pathname)) {
      const { lang } = extractLanguageFromPath(location.pathname);
      if (language !== lang) {
        setLanguage(lang);
        return;
      }
    }
    document.documentElement.setAttribute('lang', language);
    if (i18n.language !== language) {
      i18n.changeLanguage(language);
    }
  }, [location.pathname, language, setLanguage]);

  return null;
};
