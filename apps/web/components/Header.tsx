// components/Header.tsx

import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from '../hooks/useTranslation';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { UserRole } from '../types';
import { GlobeIcon } from './icons/GlobeIcon';
import { IdCardIcon } from './icons/IdCardIcon';

const NavItem: React.FC<{ children: React.ReactNode; active?: boolean, onClick?: () => void }> = ({ children, active, onClick }) => (
  <li className="relative">
    <a href="#" onClick={(e) => { e.preventDefault(); onClick?.() }} className="px-3 py-2 text-sm font-semibold tracking-wider uppercase transition-colors hover:text-white/80 cursor-pointer">
      {children}
    </a>
    {active && <div className="absolute bottom-[-16px] left-0 right-0 h-1 bg-orange-500"></div>}
  </li>
);

const SubNavItem: React.FC<{ children: React.ReactNode; active?: boolean, onClick?: () => void }> = ({ children, active, onClick }) => (
    <a href="#" onClick={(e) => { e.preventDefault(); onClick?.() }} className={`px-3 py-2 text-sm font-bold transition-colors ${active ? 'text-lime-300' : 'text-gray-300 hover:text-white'} ${onClick ? 'cursor-pointer' : ''}`}>
        {children}
    </a>
);


interface HeaderProps {
    onOpenManagement: () => void;
    onSelectView: (view: 'schedule' | 'standings' | 'teams' | 'statistics' | 'evolution' | 'weeklySchedule' | 'allResults' | 'bracket' | 'licenses') => void;
    currentView: 'schedule' | 'standings' | 'teams' | 'statistics' | 'evolution' | 'weeklySchedule' | 'allResults' | 'bracket' | 'licenses';
    onLogout: () => void;
}

export const LanguageSwitcher: React.FC = () => {
    const { language, setLanguage } = useLanguage();
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const { t } = useTranslation();

    const languages = [
        { code: 'en', name: 'English' },
        { code: 'fr', name: 'Français' },
        { code: 'ar', name: 'العربية' },
    ];

    const handleLanguageChange = (lang: 'en' | 'fr' | 'ar') => {
        setLanguage(lang);
        setIsOpen(false);
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);


    return (
        <div ref={dropdownRef} className="relative z-20">
            <button 
                onClick={() => setIsOpen(!isOpen)} 
                className="bg-zinc-800 text-white p-2 rounded-full hover:bg-zinc-700 transition-colors border border-zinc-700"
                aria-label="Change language"
                aria-haspopup="true"
                aria-expanded={isOpen}
            >
                <GlobeIcon className="w-5 h-5" />
            </button>

            {isOpen && (
                <div className="absolute right-0 mt-2 w-40 bg-zinc-800 border border-zinc-700 rounded-lg shadow-xl py-1">
                    {languages.map(lang => (
                        <button
                            key={lang.code}
                            onClick={() => handleLanguageChange(lang.code as 'en' | 'fr' | 'ar')}
                            className={`w-full text-left px-4 py-2 text-sm ${language === lang.code ? 'bg-white/20 font-bold text-white' : 'text-gray-300 hover:bg-zinc-700'}`}
                        >
                            {lang.name}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};

const Header: React.FC<HeaderProps> = ({ onOpenManagement, onSelectView, currentView, onLogout }) => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const role = currentUser?.role;
  const isAdminOrClub = (role === UserRole.Admin || role === UserRole.Club);
  const canManage = (role === UserRole.Admin || role === UserRole.RefereeCommittee);
  const isAdmin = (role === UserRole.Admin);

  const handleLogout = () => {
    if (window.confirm(t('confirmLogout'))) {
        onLogout();
    }
  };
  
  const isScheduleResultsView = ['schedule', 'weeklySchedule', 'allResults'].includes(currentView);

  return (
    <header className="bg-transparent pt-4 relative">
      <div className="absolute top-4 right-4 sm:right-6 lg:right-8">
        <LanguageSwitcher />
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center">
            <div className="text-xs text-gray-300">
                {t('loginAs')}: <span className="font-bold text-lime-300">{currentUser?.email}</span>
            </div>
        </div>
        <nav className="flex justify-center mt-2">
          <ul className="flex items-center space-x-4 md:space-x-8">
            {isAdminOrClub && (
              <NavItem active={isScheduleResultsView} onClick={() => onSelectView('schedule')}>
                {t('scheduleAndResults')}
              </NavItem>
            )}
            <NavItem active={currentView === 'standings'} onClick={() => onSelectView('standings')}>
              {t('standings')}
            </NavItem>
            <NavItem active={currentView === 'bracket'} onClick={() => onSelectView('bracket')}>{t('bracket')}
            </NavItem>
            {isAdminOrClub && <NavItem active={currentView === 'teams'} onClick={() => onSelectView('teams')}>{t('teams')}</NavItem>}
            {isAdminOrClub && <NavItem active={currentView === 'licenses'} onClick={() => onSelectView('licenses')}>{t('licenses')}</NavItem>}
             <NavItem active={currentView === 'evolution'} onClick={() => onSelectView('evolution')}>{t('evolution')}</NavItem>
             <NavItem active={currentView === 'statistics'} onClick={() => onSelectView('statistics')}>{t('statistics')}</NavItem>
            {canManage && <NavItem onClick={onOpenManagement}>{t('manage')}</NavItem>}
            <NavItem onClick={handleLogout}>{t('logout')}</NavItem>
          </ul>
        </nav>
        <div className="mt-8 border-b border-white/10 pb-4">
           { isScheduleResultsView && (
             <>
               <SubNavItem active={currentView === 'schedule'} onClick={() => onSelectView('schedule')}>{t('dailyView')}</SubNavItem>
               {isAdmin && <SubNavItem active={currentView === 'weeklySchedule'} onClick={() => onSelectView('weeklySchedule')}>{t('weeklyView')}</SubNavItem>}
               <SubNavItem active={currentView === 'allResults'} onClick={() => onSelectView('allResults')}>{t('allResults')}</SubNavItem>
             </>
           )}
        </div>
      </div>
    </header>
  );
};

export default Header;
