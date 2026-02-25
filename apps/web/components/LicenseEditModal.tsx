// components/LicenseEditModal.tsx

import React, { useState, useMemo, useId } from 'react';
import { League, License, Player, LicenseStatus, Team } from '../types';
import { useTranslation } from '../hooks/useTranslation';

interface LicenseEditModalProps {
    league: League;
    license: Partial<License>;
    onSave: (license: License) => void;
    onClose: () => void;
}

const DocumentUpload: React.FC<{
    label: string;
    documentUrl: string | null;
    onDocumentChange: (base64: string | null) => void;
    accept: string;
}> = ({ label, documentUrl, onDocumentChange, accept }) => {
    const { t } = useTranslation();
    const inputId = useId();
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const reader = new FileReader();
            reader.onload = (event) => onDocumentChange(event.target?.result as string);
            reader.readAsDataURL(e.target.files[0]);
        }
    };
    const fileName = documentUrl ? `${label}.${documentUrl.split(';')[0].split('/')[1]}` : t('noFileUploaded');

    return (
        <div>
            <label className="text-sm block mb-1">{label}</label>
            <div className="flex items-center gap-2 bg-black/20 p-2 rounded-lg">
                <span className={`text-sm flex-grow ${documentUrl ? 'text-lime-300' : 'text-gray-400'}`}>
                    {documentUrl ? t('documentUploaded') : t('noFileUploaded')}
                </span>
                <input type="file" id={inputId} onChange={handleFileChange} accept={accept} className="hidden" />
                <label htmlFor={inputId} className="text-xs font-semibold bg-gray-500 text-white px-3 py-1 rounded cursor-pointer hover:bg-gray-400">{t('uploadFile')}</label>
                {documentUrl && <button type="button" onClick={() => onDocumentChange(null)} className="text-xs font-semibold bg-red-500 text-white px-3 py-1 rounded hover:bg-red-400">{t('remove')}</button>}
            </div>
        </div>
    );
};

const LicenseEditModal: React.FC<LicenseEditModalProps> = ({ league, license, onSave, onClose }) => {
    const { t } = useTranslation();
    const [formState, setFormState] = useState<Partial<License>>({
        status: LicenseStatus.Pending,
        issueDate: new Date().toISOString().split('T')[0],
        expiryDate: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split('T')[0],
        ...license,
    });
    const [selectedTeamId, setSelectedTeamId] = useState<string>(license.teamId || '');

    const playersInSelectedTeam = useMemo(() => {
        if (!selectedTeamId || !league.teams[selectedTeamId]) return [];
        return (Object.values(league.teams[selectedTeamId].players) as Player[]).sort((a,b) => a.name.localeCompare(b.name));
    }, [selectedTeamId, league.teams]);
    
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormState(prev => ({ ...prev, [name]: value }));
    };
    
    const handleTeamChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const teamId = e.target.value;
        setSelectedTeamId(teamId);
        setFormState(prev => ({ ...prev, teamId: teamId, playerId: '' })); // Reset player when team changes
    };

    const handlePlayerChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const playerId = e.target.value;
        const player = playersInSelectedTeam.find(p => p.id === playerId);
        setFormState(prev => ({...prev, playerId: playerId, fullName: player?.name || ''}));
    };

    const handleSave = (e: React.FormEvent, newStatus?: LicenseStatus) => {
        e.preventDefault();
        if (!formState.teamId || !formState.playerId || !formState.fullName || !formState.dateOfBirth || !formState.ageCategory) {
            alert(t('licenseFieldsRequired'));
            return;
        }

        const licenseToSave: License = {
            id: formState.id || `lic-${Date.now()}`,
            licenseNumber: formState.licenseNumber || `LN-${Math.floor(Math.random() * 100000)}`,
            leagueId: league.id,
            teamId: formState.teamId,
            playerId: formState.playerId,
            fullName: formState.fullName,
            dateOfBirth: formState.dateOfBirth,
            nationality: formState.nationality || '',
            ageCategory: formState.ageCategory,
            status: newStatus || formState.status || LicenseStatus.Pending,
            photoUrl: formState.photoUrl || null,
            medicalCertificateUrl: formState.medicalCertificateUrl || null,
            identityDocumentUrl: formState.identityDocumentUrl || null,
            issueDate: formState.issueDate!,
            expiryDate: formState.expiryDate!,
        };
        onSave(licenseToSave);
    };


    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60] p-4" onClick={onClose}>
            <div className="bg-gradient-to-br from-[#1a0c4b] to-[#0d1e8c] text-white rounded-lg shadow-2xl w-full max-w-3xl flex flex-col border border-white/20 max-h-[90vh]" onClick={e => e.stopPropagation()}>
                <header className="flex justify-between items-center p-4 border-b border-white/10">
                    <h2 className="text-xl font-bold">{license.id ? t('editLicense') : t('newLicense')}</h2>
                    <button onClick={onClose} className="text-2xl hover:text-red-500 transition-colors">&times;</button>
                </header>
                <form className="p-4 space-y-4 overflow-y-auto">
                    {/* Team and Player Selection */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <select value={selectedTeamId} onChange={handleTeamChange} className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300 app-select">
                            <option value="">{t('selectTeam')}</option>
                            {(Object.values(league.teams) as Team[]).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                        </select>
                        <select name="playerId" value={formState.playerId || ''} onChange={handlePlayerChange} disabled={!selectedTeamId} className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300 app-select">
                             <option value="">{t('selectPlayer')}</option>
                             {playersInSelectedTeam.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                        {playersInSelectedTeam.length === 0 && selectedTeamId && <p className="text-xs text-yellow-400 md:col-span-2">{t('selectPlayerFromTeam')}</p>}
                    </div>

                    {/* Personal Information */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         <input name="fullName" value={formState.fullName || ''} onChange={handleInputChange} placeholder={t('playerName')} required className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300" />
                        <input name="nationality" value={formState.nationality || ''} onChange={handleInputChange} placeholder={t('nationality')} required className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300" />
                         <div>
                            <label className="text-xs text-gray-400">{t('dateOfBirth')}</label>
                            <input type="date" name="dateOfBirth" value={formState.dateOfBirth || ''} onChange={handleInputChange} required className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300" />
                        </div>
                        <input name="ageCategory" value={formState.ageCategory || ''} onChange={handleInputChange} placeholder={t('ageCategory')} required className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300" />
                    </div>
                    
                    {/* Documents */}
                    <div className="space-y-3 pt-2">
                        <DocumentUpload label={t('photo')} documentUrl={formState.photoUrl || null} onDocumentChange={base64 => setFormState(prev => ({...prev, photoUrl: base64}))} accept="image/*"/>
                        <DocumentUpload label={t('medicalCertificate')} documentUrl={formState.medicalCertificateUrl || null} onDocumentChange={base64 => setFormState(prev => ({...prev, medicalCertificateUrl: base64}))} accept="image/*,application/pdf"/>
                        <DocumentUpload label={t('identityDocument')} documentUrl={formState.identityDocumentUrl || null} onDocumentChange={base64 => setFormState(prev => ({...prev, identityDocumentUrl: base64}))} accept="image/*,application/pdf"/>
                    </div>
                    
                     {/* Footer Actions */}
                     <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
                        <button type="button" onClick={onClose} className="bg-gray-500 text-white font-bold px-4 py-2 rounded hover:bg-gray-400">{t('cancel')}</button>
                        <button type="submit" onClick={handleSave} className="bg-blue-500 text-white font-bold px-4 py-2 rounded hover:bg-blue-400">{t('saveLicense')}</button>
                        {formState.status !== LicenseStatus.Approved && (
                             <button type="submit" onClick={(e) => handleSave(e, LicenseStatus.Approved)} className="bg-green-500 text-white font-bold px-4 py-2 rounded hover:bg-green-400">{t('approveLicense')}</button>
                        )}
                    </div>
                </form>
            </div>
        </div>
    );
}

export default LicenseEditModal;