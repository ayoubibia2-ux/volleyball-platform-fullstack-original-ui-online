import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTranslation } from '../hooks/useTranslation';
import { ShieldExclamationIcon } from './icons/ShieldExclamationIcon';

interface LoginScreenProps {
  onClose: () => void;
  // When true, the login screen becomes mandatory (no close button / no click-outside close)
  hideClose?: boolean;
}

const LoginScreen: React.FC<LoginScreenProps> = ({ onClose, hideClose = false }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login } = useAuth();
  const { t } = useTranslation();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await login(email, password);
      // No need to call onClose, successful login will re-render App
    } catch (err: any) {
      setError(t(err.message || 'invalidPassword'));
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
      onClick={hideClose ? undefined : onClose}
    >
      <div className="w-full max-w-md bg-white/10 backdrop-blur-lg rounded-xl shadow-2xl border border-white/20" onClick={e => e.stopPropagation()}>
        <div className="p-8 text-center relative">
            {!hideClose && (
              <button onClick={onClose} className="absolute top-4 right-4 text-3xl text-gray-400 hover:text-white transition-colors">&times;</button>
            )}
            <ShieldExclamationIcon className="w-16 h-16 text-lime-300 mx-auto mb-4" />
          <h1 className="text-3xl font-bold mb-2">{t('login')}</h1>
          <p className="text-gray-300 mb-6">{t('pleaseEnterEmail')}</p>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="email" className="sr-only">
                {t('emailAddress')}
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t('emailAddress')}
                required
                className="w-full bg-white/10 p-3 rounded-lg border-2 border-transparent focus:border-lime-400 focus:outline-none focus:ring-0 text-center text-lg"
              />
            </div>
             <div>
              <label htmlFor="password" className="sr-only">
                {t('password')}
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('password')}
                required
                className="w-full bg-white/10 p-3 rounded-lg border-2 border-transparent focus:border-lime-400 focus:outline-none focus:ring-0 text-center text-lg"
              />
            </div>

            {error && <p className="text-red-400 text-sm pt-2">{error}</p>}

            <button
              type="submit"
              className="w-full bg-lime-500 text-black font-bold text-lg py-3 rounded-lg hover:bg-lime-400 transition-transform transform hover:scale-105 mt-4"
            >
              {t('login')}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default LoginScreen;