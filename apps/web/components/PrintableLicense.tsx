// components/PrintableLicense.tsx

import React from 'react';
import { League, License, Player, Team } from '../types';
import { useTranslation } from '../hooks/useTranslation';

interface PrintableLicenseProps {
    license: License;
    player: Player;
    team: Team;
    league: League;
}

const PrintableLicense: React.FC<PrintableLicenseProps> = ({ license, player, team, league }) => {
    const { t } = useTranslation();

    return (
        <div className="p-0 m-2 printable-license-card font-sans" style={{ backgroundColor: league.secondaryThemeColor }}>
            <div className="relative w-full h-full text-white flex flex-col p-2 overflow-hidden">
                {/* Header */}
                <header className="flex items-center justify-between z-10">
                    {league.logoUrl && <img src={league.logoUrl} alt="League Logo" className="h-8 object-contain" />}
                    <div className="text-right">
                        <h1 className="font-bold text-sm leading-tight uppercase">{league.name}</h1>
                        <p className="text-xs opacity-80">{t('playerLicenseManagement')}</p>
                    </div>
                </header>

                {/* Main Content */}
                <main className="flex-grow flex items-center gap-2 mt-2 z-10">
                    <div className="w-1/3 flex-shrink-0">
                        {license.photoUrl ? (
                            <img src={license.photoUrl} alt={license.fullName} className="w-full aspect-[3/4] object-cover rounded border-2 border-white/50" />
                        ) : (
                            <div className="w-full aspect-[3/4] bg-black/30 rounded border-2 border-dashed border-white/50 flex items-center justify-center text-xs text-center p-1">
                                Player Photo
                            </div>
                        )}
                    </div>
                    <div className="w-2/3 text-[0.6rem] space-y-1">
                        <div className="bg-black/20 p-1 rounded">
                            <p className="opacity-70 uppercase text-[0.5rem] font-semibold">{t('playerName')}</p>
                            <p className="font-bold text-base leading-tight">{license.fullName}</p>
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                             <div className="bg-black/20 p-1 rounded">
                                <p className="opacity-70 uppercase text-[0.5rem] font-semibold">{t('dateOfBirth')}</p>
                                <p className="font-bold">{new Date(license.dateOfBirth).toLocaleDateString()}</p>
                            </div>
                            <div className="bg-black/20 p-1 rounded">
                                <p className="opacity-70 uppercase text-[0.5rem] font-semibold">{t('ageCategory')}</p>
                                <p className="font-bold">{license.ageCategory}</p>
                            </div>
                        </div>
                        <div className="bg-black/20 p-1 rounded">
                            <p className="opacity-70 uppercase text-[0.5rem] font-semibold">{t('team')}</p>
                            <p className="font-bold">{team.name}</p>
                        </div>
                        <div className="bg-black/20 p-1 rounded">
                            <p className="opacity-70 uppercase text-[0.5rem] font-semibold">{t('licenseNumber')}</p>
                            <p className="font-mono font-bold">{license.licenseNumber}</p>
                        </div>
                    </div>
                </main>
                
                {/* Footer */}
                <footer className="grid grid-cols-2 gap-1 text-[0.5rem] mt-1 z-10">
                     <div className="bg-black/20 p-1 rounded">
                        <p className="opacity-70 uppercase font-semibold">{t('issueDate')}</p>
                        <p className="font-bold">{new Date(license.issueDate).toLocaleDateString()}</p>
                    </div>
                    <div className="bg-black/20 p-1 rounded">
                        <p className="opacity-70 uppercase font-semibold">{t('expiryDate')}</p>
                        <p className="font-bold">{new Date(license.expiryDate).toLocaleDateString()}</p>
                    </div>
                </footer>

                 {/* Background decoration */}
                <div className="absolute -bottom-8 -right-8 w-24 h-24 rounded-full" style={{ backgroundColor: league.themeColor, opacity: 0.3 }}></div>
                <div className="absolute -top-4 -left-12 w-24 h-24 rounded-full" style={{ backgroundColor: league.themeColor, opacity: 0.3 }}></div>

            </div>
        </div>
    );
};

export default PrintableLicense;
