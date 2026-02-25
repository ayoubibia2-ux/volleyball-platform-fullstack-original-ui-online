import { useLanguage } from '../contexts/LanguageContext';
import { translations } from '../translations';

export const useTranslation = () => {
  const { language } = useLanguage();

  const t = (key: string, options?: { [key: string]: string | number }): string => {
    let translation = translations[language][key] || translations['en'][key] || key;
    if (options) {
      Object.keys(options).forEach(optionKey => {
        translation = translation.replace(`{{${optionKey}}}`, String(options[optionKey]));
      });
    }
    return translation;
  };

  const tDisplay = (text: string): string => {
    if (text === 'Regular Season' || text === 'SYSTEM_PHASE_REGULAR_SEASON') {
        return t('regularSeason');
    }
    return text;
  };

  return { t, language, tDisplay };
};
