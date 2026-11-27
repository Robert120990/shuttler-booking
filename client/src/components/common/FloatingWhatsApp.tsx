import { useState, useEffect } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { useContactStore } from '../../stores/contactStore';
import { useLanguageStore, localizeText } from '../../i18n';

export const FloatingWhatsApp = () => {
  const { contact_whatsapp, fetchContactInfo, initialized } = useContactStore();
  const { language } = useLanguageStore();
  const [showTooltip, setShowTooltip] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!initialized) {
      fetchContactInfo();
    }
  }, [initialized, fetchContactInfo]);

  // Show a welcome tooltip after 3 seconds if not dismissed
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowTooltip(true);
    }, 3000);
    return () => clearTimeout(timer);
  }, []);

  const cleanNumber = (contact_whatsapp || '+503 6988 4697').replace(/[^0-9]/g, '');
  const message = localizeText(language, {
    es: '¡Hola! Me gustaría consultar disponibilidad de shuttles en Centroamérica.',
    en: 'Hello! I would like to check shuttle availability across Central America.',
    fr: 'Bonjour ! Je souhaite vérifier la disponibilité des navettes en Amérique centrale.',
  });
  const whatsappUrl = `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`;

  return (
    <div className="fixed bottom-6 right-6 z-40 flex items-end flex-col gap-2">
      {/* Tooltip bubble */}
      {showTooltip && !dismissed && (
        <div className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 p-3 rounded-2xl shadow-xl border border-slate-200/80 dark:border-slate-700 max-w-xs text-xs animate-fade-in flex items-start gap-2 backdrop-blur-md">
          <div className="flex-1">
            <p className="font-semibold text-emerald-600 dark:text-emerald-400">
              {localizeText(language, {
                es: '¿Planeando tu viaje?',
                en: 'Planning your trip?',
                fr: 'Vous planifiez votre voyage ?',
              })}
            </p>
            <p className="text-slate-600 dark:text-slate-300 mt-0.5">
              {localizeText(language, {
                es: 'Escríbenos directamente a WhatsApp para reservas personalizadas y asistencia inmediata.',
                en: 'Chat directly on WhatsApp for customized bookings and instant assistance.',
                fr: 'Écrivez-nous directement sur WhatsApp pour des réservations personnalisées et une assistance immédiate.',
              })}
            </p>
          </div>
          <button
            onClick={() => setDismissed(true)}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 transition-colors"
            title={localizeText(language, { es: 'Cerrar', en: 'Close', fr: 'Fermer' })}
            aria-label={localizeText(language, { es: 'Cerrar', en: 'Close', fr: 'Fermer' })}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Floating Action Button */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Contactar por WhatsApp"
        className="group relative flex items-center gap-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-medium px-4 py-3 rounded-full shadow-lg hover:shadow-emerald-500/30 transition-all duration-300 transform hover:scale-105 active:scale-95 focus:outline-none focus:ring-4 focus:ring-emerald-300 dark:focus:ring-emerald-800"
      >
        {/* Subtle breathing animation pulse */}
        <span className="absolute -inset-1 rounded-full bg-emerald-400/30 animate-ping pointer-events-none opacity-75" />
        
        <MessageCircle className="w-6 h-6 fill-current relative z-10" />
        <span className="text-sm font-semibold tracking-wide hidden sm:inline relative z-10">
          WhatsApp
        </span>
      </a>
    </div>
  );
};
