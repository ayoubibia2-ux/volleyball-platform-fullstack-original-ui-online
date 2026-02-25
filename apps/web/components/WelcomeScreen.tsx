import React from 'react';
import { useTranslation } from '../hooks/useTranslation';

interface WelcomeScreenProps {
  onOpenManagement: () => void;
}

const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onOpenManagement }) => {
  const { t } = useTranslation();

  return (
    <div className="text-center py-20 px-4">
      <h1 className="text-3xl md:text-4xl font-bold mb-4 text-white">{t('welcomeTitle')}</h1>
      <p className="text-lg text-gray-300 mb-8 max-w-2xl mx-auto">
        {t('welcomeMessage')}
      </p>
      <button
        onClick={onOpenManagement}
        className="bg-lime-500 text-black font-bold px-8 py-3 rounded-full hover:bg-lime-400 transition-transform transform hover:scale-105 shadow-lg"
      >
        {t('createFirstLeague')}
      </button>
    </div>
  );
};

export default WelcomeScreen;
