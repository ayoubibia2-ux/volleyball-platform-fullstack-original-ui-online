// components/LicensesView.tsx

import React, { useState, useMemo } from 'react';
import { League, License, LicenseStatus, Player, Team } from '../types';
import { useTranslation } from '../hooks/useTranslation';
import { IdCardIcon } from './icons/IdCardIcon';
import LicenseEditModal from './LicenseEditModal';
import PrintableLicense from './PrintableLicense';

interface LicensesViewProps {
  league: League | null;
  onSaveLicense: (license: License) => void;
  onDeleteLicense: (licenseId: string) => void;
  onPrint: (title: string, content: React.ReactElement, useWrapper?: boolean, withColor?: boolean, themeColor?: string | null, secondaryThemeColor?: string | null) => void;
}

const LicensesView: React.FC<LicensesViewProps> = ({ league, onSaveLicense, onDeleteLicense, onPrint }) => {
    const { t } = useTranslation();
    const [editingLicense, setEditingLicense] = useState<Partial<License> | null>(null);
    const [statusFilter, setStatusFilter] = useState<LicenseStatus | 'all'>('all');

    const licenses = useMemo(() => {
        if (!league?.licenses) return [];
        let licenseList = Object.values(league.licenses);
        if (statusFilter !== 'all') {
            licenseList = licenseList.filter((l: License) => l.status === statusFilter);
        }
        return licenseList.sort((a: License, b: License) => a.fullName.localeCompare(b.fullName));
    }, [league?.licenses, statusFilter]);

    const handleSave = (license: License) => {
        onSaveLicense(license);
        setEditingLicense(null);
    };
    
    const handlePrint = (license: License) => {
        if (!league) return;
        const player = league.teams[license.teamId]?.players[license.playerId];
        const team = league.teams[license.teamId];
        if (!player || !team) return;

        const content = <PrintableLicense license={license} player={player} team={team} league={league} />;
        onPrint(
            `${t('printLicense')} - ${license.fullName}`,
            content,
            false, // no wrapper
            true, // with color
            league.themeColor,
            league.secondaryThemeColor
        );
    };

    if (!league) {
        return (
            <div className="text-center py-20 text-gray-400">
                <p>{t('pleaseSelectLeague')}</p>
            </div>
        );
    }

    const getStatusColor = (status: LicenseStatus) => {
        switch (status) {
            case LicenseStatus.Approved: return 'bg-green-500';
            case LicenseStatus.Pending: return 'bg-yellow-500';
            case LicenseStatus.Rejected: return 'bg-red-500';
            case LicenseStatus.Expired: return 'bg-gray-500';
            default: return 'bg-gray-400';
        }
    };
    
    return (
        <div className="mt-6 text-white">
            <div className="bg-white/10 rounded-lg p-4 flex justify-between items-center mb-6 flex-wrap gap-4">
                <div className="flex items-center gap-4">
                    <IdCardIcon className="w-10 h-10 text-lime-300" />
                    <div>
                        <h1 className="text-2xl font-bold">{t('playerLicenseManagement')}</h1>
                        <p className="text-sm text-gray-300">{league.name}</p>
                    </div>
                </div>
                <button
                    onClick={() => setEditingLicense({})}
                    className="bg-lime-500 text-black font-bold px-4 py-2 rounded-full hover:bg-lime-400 text-sm"
                >
                    {t('registerNewLicense')}
                </button>
            </div>

            <div className="mb-4">
                <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as LicenseStatus | 'all')}
                    className="appearance-none bg-white/10 hover:bg-white/20 text-white text-sm font-semibold py-2 pl-3 rounded-full focus:outline-none focus:ring-2 focus:ring-lime-300 transition-colors app-select"
                >
                    <option value="all">All Statuses</option>
                    {Object.values(LicenseStatus).map(status => (
                        <option key={status} value={status}>{t(`licenseStatus_${status}`)}</option>
                    ))}
                </select>
            </div>

            {licenses.length > 0 ? (
                <div className="space-y-3">
                    {licenses.map(license => {
                        const team = league.teams[license.teamId];
                        return (
                        <div key={license.id} className="bg-white/5 p-3 rounded-lg flex items-center justify-between gap-4 flex-wrap">
                            <div className="flex items-center gap-4">
                                {license.photoUrl ? (
                                    <img src={license.photoUrl} alt={license.fullName} className="w-12 h-12 object-cover rounded-full"/>
                                ) : (
                                    <IdCardIcon className="w-12 h-12 p-2 text-gray-400 bg-black/20 rounded-full"/>
                                )}
                                <div>
                                    <p className="font-bold">{license.fullName}</p>
                                    <p className="text-sm text-gray-300">{team?.name || 'Unknown Team'}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-4">
                                <span className={`px-3 py-1 text-xs font-bold rounded-full text-black ${getStatusColor(license.status)}`}>
                                    {t(`licenseStatus_${license.status}`)}
                                </span>
                                <div className="flex gap-2">
                                    <button onClick={() => handlePrint(license)} className="bg-gray-600 px-3 py-1 rounded text-sm hover:bg-gray-500">{t('print')}</button>
                                    <button onClick={() => setEditingLicense(license)} className="bg-blue-500 px-3 py-1 rounded text-sm hover:bg-blue-400">{t('edit')}</button>
                                    <button onClick={() => { if(window.confirm(t('confirmDeleteLicense'))) onDeleteLicense(license.id) }} className="bg-red-500 px-3 py-1 rounded text-sm hover:bg-red-400">{t('delete')}</button>
                                </div>
                            </div>
                        </div>
                        );
                    })}
                </div>
            ) : (
                <div className="text-center py-16 text-gray-400 bg-white/5 rounded-lg">
                    <p>{t('noLicensesRegistered')}</p>
                </div>
            )}
            
            {editingLicense && (
                <LicenseEditModal
                    league={league}
                    license={editingLicense}
                    onSave={handleSave}
                    onClose={() => setEditingLicense(null)}
                />
            )}
        </div>
    );
};

export default LicensesView;
