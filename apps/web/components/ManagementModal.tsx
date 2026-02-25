// components/ManagementModal.tsx

import React, { useState, useEffect, useId, Fragment, useMemo, useRef } from 'react';
// FIX: Added SportType to the import list to make it available for use in the component.
import { Match, Team, Gender, League, Referee, LeagueGroup, Standing, Pairing, AssignedReferees, UserRole, User, Player, PlayerPosition, MatchStats, Story, Video, VideoCategory, SportType, CompetitionCategory } from '../types';
import { ShieldExclamationIcon } from './icons/ShieldExclamationIcon';
import { PrinterIcon } from './icons/PrinterIcon';
import { CloudArrowUpIcon } from './icons/CloudArrowUpIcon';
import { CloudArrowDownIcon } from './icons/CloudArrowDownIcon';
import { DocumentArrowDownIcon } from './icons/DocumentArrowDownIcon';
import { DocumentArrowUpIcon } from './icons/DocumentArrowUpIcon';
import { BriefcaseIcon } from './icons/BriefcaseIcon';
import { ArrowPathIcon } from './icons/ArrowPathIcon';
import { FolderArrowDownIcon } from './icons/FolderArrowDownIcon';
import { EyeIcon } from './icons/EyeIcon';
import { TrashIcon } from './icons/TrashIcon';
import PrintableMatchCard from './PrintableMatchCard';
import { SchedulePrintView } from './SchedulePrintView';
import { useTranslation } from '../hooks/useTranslation';
import { useAuth } from '../contexts/AuthContext';
import { PrintableAppointments } from './PrintableAppointments';
import { deleteImage, putImageBlob } from '../data/idbImages';
import { getImageBlob } from '../data/idbImages';
import JSZip from 'jszip';

// --- HELPER FUNCTIONS ---

interface ManagementModalProps {
    isOpen: boolean;
    onClose: () => void;
    leagues: League[];
    selectedLeague: League | null;
    selectedLeagueId: string | null;
    onSelectLeague: (leagueId: string | null) => void;
    referees: Referee[];
    onSaveMatch: (match: Match) => void;
    onDeleteMatch: (matchId: number) => void;
    onSaveTeam: (team: Team) => void;
    onDeleteTeam: (teamId: string) => void;
    onSaveLeague: (league: League) => void;
    onDeleteLeague: (leagueId: string) => void;
    onSaveReferee: (referee: Referee) => void;
    onDeleteReferee: (refereeId: string) => void;
    onSavePlayer: (teamId: string, player: Player) => void;
    onDeletePlayer: (teamId: string, playerId: string) => void;
    onSaveStory: (story: Story) => void;
    onDeleteStory: (storyId: string) => void;
    onSaveVideo: (video: Video) => void;
    onDeleteVideo: (videoId: string) => void;
    onUpdateLeague: (leagueId: string, updatedData: Partial<League>) => void;
    onPrint: (
        title: string,
        content: React.ReactElement,
        useWrapper?: boolean,
        withColor?: boolean,
        themeColor?: string | null,
        secondaryThemeColor?: string | null,
        orientation?: 'portrait' | 'landscape'
    ) => void;
    onDownloadFullSchedulePdf: (league: League) => void;
    onDownloadFullScheduleExcel: (league: League) => void;
    onClearSchedule: (leagueId: string) => void;
}

const checkTeamConflicts = (
    teamId: string,
    currentMatch: Partial<Match>,
    allMatches: Match[],
    t: (key: string, options?: { [key: string]: string | number }) => string
): { conflict: boolean; message: string; type?: 'error' | 'warning' } => {
    if (!teamId || !currentMatch.date) return { conflict: false, message: '' };

    const currentMatchDate = new Date(currentMatch.date).toISOString().split('T')[0];
    const MIN_REST_HOURS = 2; // Rest between matches on the same day

    for (const otherMatch of allMatches) {
        if (otherMatch.id === currentMatch.id) continue;
        if (!otherMatch.date || otherMatch.postponed) continue;

        const isTeamInOtherMatch = otherMatch.team1.id === teamId || otherMatch.team2.id === teamId;
        if (isTeamInOtherMatch) {
            const otherMatchDate = new Date(otherMatch.date).toISOString().split('T')[0];

            // Conflict if same day
            if (currentMatchDate === otherMatchDate) {
                const currentMatchTime = new Date(currentMatch.date).getTime();
                const otherMatchTime = new Date(otherMatch.date).getTime();
                const diffHours = Math.abs(currentMatchTime - otherMatchTime) / (1000 * 60 * 60);

                if (diffHours < MIN_REST_HOURS) {
                    return {
                        conflict: true,
                        type: 'error',
                        message: t('teamMatchConflict', {
                            matchNumber: otherMatch.matchNumber,
                            time: new Date(otherMatch.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                        })
                    };
                } else {
                    return {
                        conflict: true,
                        type: 'warning',
                        message: t('teamDoubleHeaderWarning', {
                            matchNumber: otherMatch.matchNumber
                        })
                    };
                }
            }
        }
    }

    return { conflict: false, message: '' };
};

const checkForConflicts = (
    refereeId: string,
    roleToSet: 'main' | 'assistant1' | 'table' | `lines.${number}`,
    currentMatch: Partial<Match>,
    allMatches: Match[],
    t: (key: string, options?: { [key: string]: string | number }) => string
): { conflict: boolean; message: string; type?: 'error' | 'warning' } => {
    if (!refereeId) return { conflict: false, message: '' };

    // 1. Check for conflict within the same match (duplicate roles)
    const assigned = currentMatch.assignedReferees || { lines: [] } as AssignedReferees;
    const roles: { role: string, id?: string }[] = [
        { role: 'main', id: assigned.main },
        { role: 'assistant1', id: assigned.assistant1 },
        { role: 'table', id: assigned.table },
        ...(assigned.lines || []).map((id, i) => ({ role: `lines.${i}`, id: id }))
    ];

    for (const r of roles) {
        if (r.id === refereeId && r.role !== roleToSet) {
            return { conflict: true, type: 'error', message: t('refereeDuplicateRole') };
        }
    }

    // 2. Check for conflict with other matches (time overlap)
    if (!currentMatch.date) return { conflict: false, message: '' };
    const currentMatchTime = new Date(currentMatch.date).getTime();
    const DURATION_MS = 2.5 * 60 * 60 * 1000; // 2.5 hours
    const MIN_REST_MS = 30 * 60 * 1000; // 30 mins rest

    for (const otherMatch of allMatches) {
        if (otherMatch.id === currentMatch.id) continue;
        if (!otherMatch.date || otherMatch.postponed) continue;

        const otherAssigned = otherMatch.assignedReferees;
        const isRefereeInOtherMatch = [
            otherAssigned.main,
            otherAssigned.assistant1,
            otherAssigned.table,
            ...(otherAssigned.lines || [])
        ].includes(refereeId);

        if (isRefereeInOtherMatch) {
            const otherMatchTime = new Date(otherMatch.date).getTime();
            const diff = Math.abs(currentMatchTime - otherMatchTime);

            if (diff < DURATION_MS) {
                return {
                    conflict: true,
                    type: 'error',
                    message: t('refereeScheduleConflict', {
                        matchNumber: otherMatch.matchNumber,
                        time: new Date(otherMatch.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    })
                };
            } else if (diff < (DURATION_MS + MIN_REST_MS)) {
                return {
                    conflict: true,
                    type: 'warning',
                    message: t('refereeBackToBackWarning', {
                        matchNumber: otherMatch.matchNumber
                    })
                };
            }
        }
    }

    return { conflict: false, message: '' };
};

const generateProperSchedule = (teams: Team[], doubleRound: boolean): { round: number; pairings: { home: Team; away: Team }[] }[] => {
    let teamList = [...teams];
    const hasBye = teamList.length % 2 !== 0;
    if (hasBye) {
        teamList.push({ id: 'BYE', name: 'BYE', logoUrl: null, players: {} });
    }

    const n = teamList.length;
    const numRounds = n - 1;
    const rounds: { round: number; pairings: { home: Team; away: Team }[] }[] = [];

    // Use Berger table algorithm for fair pairing and home/away distribution
    for (let r = 0; r < numRounds; r++) {
        const roundPairings: { home: Team; away: Team }[] = [];
        for (let i = 0; i < n / 2; i++) {
            const homeIndex = (r + i) % (n - 1);
            let awayIndex = (n - 1 - i + r) % (n - 1);

            if (i === 0) {
                awayIndex = n - 1; // The last team plays the rotating team
            }

            const homeTeam = teamList[homeIndex];
            const awayTeam = teamList[awayIndex];

            if (homeTeam.id === 'BYE' || awayTeam.id === 'BYE') continue;

            // Alternate home/away for the fixed team (last team) to ensure balance
            if (i === 0 && r % 2 !== 0) {
                roundPairings.push({ home: awayTeam, away: homeTeam });
            } else {
                roundPairings.push({ home: homeTeam, away: awayTeam });
            }
        }
        rounds.push({ round: r + 1, pairings: roundPairings });
    }

    if (doubleRound) {
        const secondLeg = rounds.map(r => ({
            round: r.round + numRounds,
            // Simply reverse home and away for the second leg to ensure perfect balance
            pairings: r.pairings.map(p => ({ home: p.away, away: p.home }))
        }));
        return [...rounds, ...secondLeg];
    }

    return rounds;
};

const calculateSetCounts = (
    scores1: (number | '')[],
    scores2: (number | '')[],
    matchFormat: 'bestOf5' | 'bestOf3',
    sportType: SportType
): { team1Sets: number; team2Sets: number } => {
    let team1Sets = 0;
    let team2Sets = 0;
    const numSets = matchFormat === 'bestOf5' ? 5 : 3;

    for (let i = 0; i < numSets; i++) {
        const s1 = scores1[i];
        const s2 = scores2[i];

        // A set is only counted if both scores are present and are numbers.
        if (s1 !== '' && s2 !== '') {
            const score1 = Number(s1);
            const score2 = Number(s2);
            if (score1 > score2) {
                team1Sets++;
            } else if (score2 > score1) {
                team2Sets++;
            }
        }
    }
    return { team1Sets, team2Sets };
};


type EditableMatch = Omit<Match, 'team1Scores' | 'team2Scores'> & {
    team1Scores: (number | '')[];
    team2Scores: (number | '')[];
};

// --- LEVEL 0 COMPONENTS (no local component dependencies) ---

// --- IMAGE HELPERS (avoid huge base64 strings in localStorage) ---
const resizeImageFileToDataUrl = async (
    file: File,
    {
        maxDim = 256,
        mimeType = 'image/webp',
        quality = 0.82,
    }: { maxDim?: number; mimeType?: string; quality?: number } = {}
): Promise<string> => {
    // Prefer createImageBitmap (fast) but fall back to HTMLImageElement.
    const bitmap = await (async () => {
        if ('createImageBitmap' in window) {
            try { return await createImageBitmap(file); } catch { }
        }
        return null;
    })();

    const img = bitmap
        ? bitmap
        : await new Promise<HTMLImageElement>((resolve, reject) => {
            const el = new Image();
            el.onload = () => resolve(el);
            el.onerror = reject;
            el.src = URL.createObjectURL(file);
        });

    const w = (img as any).width;
    const h = (img as any).height;
    const scale = Math.min(1, maxDim / Math.max(w, h));
    const targetW = Math.max(1, Math.round(w * scale));
    const targetH = Math.max(1, Math.round(h * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas not supported');

    ctx.drawImage(img as any, 0, 0, targetW, targetH);

    // Some browsers may not support webp; fall back to png.
    let dataUrl = '';
    try {
        dataUrl = canvas.toDataURL(mimeType, quality);
        if (!dataUrl.startsWith(`data:${mimeType}`)) throw new Error('mime not supported');
    } catch {
        dataUrl = canvas.toDataURL('image/png');
    }

    // Cleanup
    if (!bitmap) URL.revokeObjectURL((img as HTMLImageElement).src);

    return dataUrl;
};

const resizeImageFileToBlobAndPreview = async (
    file: File,
    {
        maxDim = 256,
        mimeType = 'image/webp',
        quality = 0.82,
    }: { maxDim?: number; mimeType?: string; quality?: number } = {}
): Promise<{ blob: Blob; previewUrl: string }> => {
    // Use the existing resizer to keep behavior consistent, then convert to blob.
    const previewUrl = await resizeImageFileToDataUrl(file, { maxDim, mimeType, quality });
    // fetch(dataUrl) -> blob works for base64 data URLs.
    const blob = await (await fetch(previewUrl)).blob();
    return { blob, previewUrl };
};

type ImageChangePayload = { imageId: string | null; previewUrl: string | null };

const ImageUploadIdb: React.FC<{
    label: string;
    imageUrl: string | null;
    imageId?: string | null;
    onImageChange: (payload: ImageChangePayload) => void;
}> = ({ label, imageUrl, imageId, onImageChange }) => {
    const inputId = useId();

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            try {
                const { blob, previewUrl } = await resizeImageFileToBlobAndPreview(file, { maxDim: 256, mimeType: 'image/webp', quality: 0.82 });
                const newImageId = await putImageBlob(blob);
                // Optionally delete old image
                if (imageId) {
                    try { await deleteImage(imageId); } catch { }
                }
                onImageChange({ imageId: newImageId, previewUrl });
            } catch (err) {
                console.error('Failed to process/store image in IndexedDB', err);
                // Fallback: keep preview only (may not persist after reload).
                const reader = new FileReader();
                reader.onload = (event) => onImageChange({ imageId: null, previewUrl: (event.target?.result as string) || null });
                reader.readAsDataURL(file);
            }
        }
    };

    return (
        <div>
            <label className="text-sm block mb-1">{label}</label>
            <div className="flex items-center gap-4">
                {imageUrl ? (
                    <img src={imageUrl} alt="preview" className="w-12 h-12 object-contain bg-white/10 rounded" />
                ) : (
                    <div className="w-12 h-12 bg-white/5 rounded flex items-center justify-center text-gray-400 text-xs">No Image</div>
                )}
                <input
                    id={inputId}
                    type="file"
                    onChange={handleFileChange}
                    accept="image/*"
                    className="block w-full text-xs text-gray-300 file:mr-2 file:py-1 file:px-2 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-lime-500 file:text-black hover:file:bg-lime-400"
                />
                {imageUrl && (
                    <button
                        type="button"
                        onClick={async () => {
                            if (imageId) {
                                try { await deleteImage(imageId); } catch { }
                            }
                            onImageChange({ imageId: null, previewUrl: null });
                        }}
                        className="text-red-400 text-xs hover:underline"
                    >
                        Remove
                    </button>
                )}
            </div>
        </div>
    );
};

const ImageUpload: React.FC<{
    label: string;
    imageUrl: string | null;
    onImageChange: (base64: string | null) => void;
}> = ({ label, imageUrl, onImageChange }) => {
    const inputId = useId();
    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];

            // Resize/compress before storing (prevents app from freezing due to localStorage quota)
            try {
                const dataUrl = await resizeImageFileToDataUrl(file, { maxDim: 256, mimeType: 'image/webp', quality: 0.82 });
                onImageChange(dataUrl);
            } catch (err) {
                console.error('Failed to process image', err);
                // Fallback: store raw base64 (may still be large)
                const reader = new FileReader();
                reader.onload = (event) => onImageChange(event.target?.result as string);
                reader.readAsDataURL(file);
            }
        }
    };
    return (
        <div>
            <label className="text-sm block mb-1">{label}</label>
            <div className="flex items-center gap-4">
                {imageUrl ? <img src={imageUrl} alt="preview" className="w-12 h-12 object-contain bg-white/10 rounded" /> : <div className="w-12 h-12 bg-white/5 rounded flex items-center justify-center text-gray-400 text-xs">No Image</div>}
                <input id={inputId} type="file" onChange={handleFileChange} accept="image/*" className="block w-full text-xs text-gray-300 file:mr-2 file:py-1 file:px-2 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-lime-500 file:text-black hover:file:bg-lime-400" />
                {imageUrl && <button type="button" onClick={() => onImageChange(null)} className="text-red-400 text-xs hover:underline">Remove</button>}
            </div>
        </div>
    );
};

const PlayerEditForm: React.FC<{
    player: Partial<Player>;
    onSave: (player: Player) => void;
    onClose: () => void;
    sportType: SportType;
}> = ({ player: initialPlayer, onSave, onClose, sportType }) => {
    const { t } = useTranslation();
    const [player, setPlayer] = useState(initialPlayer);
    const photoInputId = useId();
    const isBeach = sportType === SportType.Beach;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const isNameMissing = !player.name;
        const isJerseyMissing = player.jerseyNumber === '' || typeof player.jerseyNumber === 'undefined';
        const isPositionMissing = !isBeach && !player.position;

        if (isNameMissing || isJerseyMissing || isPositionMissing) {
            alert('Name, Jersey #, and Position are required.');
            return;
        }
        const playerToSave: Player = {
            id: player.id || `p-${Date.now()}`,
            name: player.name!,
            photoUrl: player.photoUrl || null,
            position: isBeach ? undefined : player.position,
            jerseyNumber: player.jerseyNumber!,
        };
        onSave(playerToSave);
    };

    const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const reader = new FileReader();
            reader.onload = (event) => {
                setPlayer(prev => ({ ...prev, photoUrl: event.target?.result as string }));
            };
            reader.readAsDataURL(e.target.files[0]);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60] p-4" onClick={onClose}>
            <div className="bg-gradient-to-br from-[#1a0c4b] to-[#0d1e8c] text-white rounded-lg shadow-2xl w-full max-w-lg flex flex-col border border-white/20" onClick={e => e.stopPropagation()}>
                <header className="flex justify-between items-center p-4 border-b border-white/10">
                    <h2 className="text-xl font-bold">{player.id ? t('editPlayer') : t('addNewPlayer')}</h2>
                    <button onClick={onClose} className="text-2xl hover:text-red-500 transition-colors">&times;</button>
                </header>
                <form onSubmit={handleSubmit} className="p-4 space-y-4">
                    <input value={player.name || ''} onChange={e => setPlayer({ ...player, name: e.target.value })} placeholder={t('playerName')} required className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300" />
                    <input value={player.jerseyNumber ?? ''} onChange={e => setPlayer({ ...player, jerseyNumber: e.target.value === '' ? '' : Number(e.target.value) })} placeholder={t('jerseyNumber')} type="number" required className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300" />
                    {!isBeach && (
                        <select value={player.position || ''} onChange={e => setPlayer({ ...player, position: e.target.value as PlayerPosition })} required={!isBeach} className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300 app-select">
                            <option value="">Select Position</option>
                            {Object.values(PlayerPosition).map(pos => <option key={pos} value={pos}>{pos}</option>)}
                        </select>
                    )}
                    <div>
                        <label htmlFor={photoInputId} className="block text-sm font-semibold mb-1">{t('photo')}</label>
                        <input id={photoInputId} type="file" onChange={handlePhotoChange} accept="image/*" className="block w-full text-sm text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-lime-500 file:text-black hover:file:bg-lime-400" />
                        {player.photoUrl && <img src={player.photoUrl} alt="Preview" className="mt-2 h-24 w-24 object-cover rounded-full" />}
                    </div>
                    <div className="flex justify-end gap-2 pt-3">
                        <button type="button" onClick={onClose} className="bg-gray-500 text-white font-bold px-4 py-2 rounded hover:bg-gray-400">{t('cancel')}</button>
                        <button type="submit" className="bg-lime-500 text-black font-bold px-4 py-2 rounded hover:bg-lime-400">{t('savePlayer')}</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const RefereeSelector: React.FC<{
    label?: string;
    value: string | undefined;
    onChange: (refereeId: string) => void;
    referees: Referee[];
    t: (key: string) => string;
}> = ({ label, value, onChange, referees, t }) => {
    const inputId = useId();
    const datalistId = useId();
    const [inputValue, setInputValue] = useState(() => referees.find(r => r.id === value)?.name || '');

    useEffect(() => {
        setInputValue(referees.find(r => r.id === value)?.name || '');
    }, [value, referees]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const currentInputValue = e.target.value;
        setInputValue(currentInputValue);
        const selectedReferee = referees.find(r => r.name.toLowerCase() === currentInputValue.toLowerCase());
        onChange(selectedReferee ? selectedReferee.id : '');
    };

    return (
        <>
            {label && <label htmlFor={inputId} className="text-sm block mb-1">{label}</label>}
            <input
                id={inputId}
                type="text"
                list={datalistId}
                value={inputValue}
                onChange={handleInputChange}
                onBlur={() => { // Ensure consistency if user types and blurs
                    const selectedReferee = referees.find(r => r.name.toLowerCase() === inputValue.toLowerCase());
                    if (!selectedReferee) {
                        setInputValue('');
                        onChange('');
                    } else if (selectedReferee.name !== inputValue) {
                        setInputValue(selectedReferee.name);
                    }
                }}
                placeholder={t('selectReferee')}
                className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300"
            />
            <datalist id={datalistId}>
                {referees.map(r => (
                    <option key={r.id} value={r.name} />
                ))}
            </datalist>
        </>
    );
};

const StoryEditForm: React.FC<{
    story: Partial<Story>;
    onSave: (story: Story) => void;
    onClose: () => void;
}> = ({ story, onSave, onClose }) => {
    const { t } = useTranslation();
    const [formState, setFormState] = useState<Partial<Story>>(story);
    const fileInputId = useId();

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formState.title || !formState.category || !formState.imageUrl) {
            alert('Title, Category, and Image are required.');
            return;
        }
        const storyToSave: Story = {
            id: formState.id || `story-${Date.now()}`,
            title: formState.title,
            category: formState.category,
            imageUrl: formState.imageUrl,
            createdAt: formState.createdAt || new Date().toISOString(),
            content: formState.content || '',
        };
        onSave(storyToSave);
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const reader = new FileReader();
            reader.onload = (event) => {
                setFormState(prev => ({ ...prev, imageUrl: event.target?.result as string }));
            };
            reader.readAsDataURL(e.target.files[0]);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60] p-4" onClick={onClose}>
            <div className="bg-gradient-to-br from-[#1a0c4b] to-[#0d1e8c] text-white rounded-lg shadow-2xl w-full max-w-2xl flex flex-col border border-white/20 max-h-[90vh]" onClick={e => e.stopPropagation()}>
                <header className="flex justify-between items-center p-4 border-b border-white/10">
                    <h2 className="text-xl font-bold">{story.id ? t('editStory') : t('addNewStory')}</h2>
                    <button onClick={onClose} className="text-2xl hover:text-red-500 transition-colors">&times;</button>
                </header>
                <form onSubmit={handleSubmit} className="p-4 space-y-4 overflow-y-auto">
                    <input value={formState.title || ''} onChange={e => setFormState({ ...formState, title: e.target.value })} placeholder={t('storyTitle')} required className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300" />
                    <input value={formState.category || ''} onChange={e => setFormState({ ...formState, category: e.target.value })} placeholder={t('storyCategory')} required className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300" />
                    <div>
                        <label htmlFor={fileInputId} className="block text-sm font-semibold mb-1">{t('storyImage')}</label>
                        <input id={fileInputId} type="file" onChange={handleImageChange} accept="image/*" className="block w-full text-sm text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-lime-500 file:text-black hover:file:bg-lime-400" />
                        {formState.imageUrl && <img src={formState.imageUrl} alt="Preview" className="mt-2 h-32 w-auto object-contain rounded-lg" />}
                    </div>
                    <textarea value={formState.content || ''} onChange={e => setFormState({ ...formState, content: e.target.value })} placeholder="Article content..." rows={8} className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300"></textarea>
                    <div className="flex justify-end gap-2 pt-3">
                        <button type="button" onClick={onClose} className="bg-gray-500 text-white font-bold px-4 py-2 rounded hover:bg-gray-400">{t('cancel')}</button>
                        <button type="submit" className="bg-lime-500 text-black font-bold px-4 py-2 rounded hover:bg-lime-400">{t('saveTeam')}</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const VideoEditForm: React.FC<{
    video: Partial<Video>;
    onSave: (video: Video) => void;
    onClose: () => void;
}> = ({ video, onSave, onClose }) => {
    const { t } = useTranslation();
    const [formState, setFormState] = useState<Partial<Video>>(video);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formState.title || !formState.videoUrl || !formState.category || !formState.imageUrl) {
            alert('All fields are required.');
            return;
        }
        const videoToSave: Video = {
            id: formState.id || `video-${Date.now()}`,
            title: formState.title,
            videoUrl: formState.videoUrl,
            imageUrl: formState.imageUrl,
            category: formState.category,
            createdAt: formState.createdAt || new Date().toISOString(),
        };
        onSave(videoToSave);
    };

    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60] p-4" onClick={onClose}>
            <div className="bg-gradient-to-br from-[#1a0c4b] to-[#0d1e8c] text-white rounded-lg shadow-2xl w-full max-w-2xl flex flex-col border border-white/20 max-h-[90vh]" onClick={e => e.stopPropagation()}>
                <header className="flex justify-between items-center p-4 border-b border-white/10">
                    <h2 className="text-xl font-bold">{video.id ? t('editVideo') : t('addNewVideo')}</h2>
                    <button onClick={onClose} className="text-2xl hover:text-red-500 transition-colors">&times;</button>
                </header>
                <form onSubmit={handleSubmit} className="p-4 space-y-4 overflow-y-auto">
                    <input value={formState.title || ''} onChange={e => setFormState({ ...formState, title: e.target.value })} placeholder={t('videoTitle')} required className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300" />
                    <input value={formState.videoUrl || ''} onChange={e => setFormState({ ...formState, videoUrl: e.target.value })} placeholder={t('videoUrl')} required className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300" />
                    <select value={formState.category || ''} onChange={e => setFormState({ ...formState, category: e.target.value as VideoCategory })} required className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300 app-select">
                        <option value="">{t('videoCategory')}</option>
                        <option value={VideoCategory.Live}>{t('liveAndUpcoming')}</option>
                        <option value={VideoCategory.MenReplay}>{t('mensReplay')}</option>
                        <option value={VideoCategory.WomenReplay}>{t('womensReplay')}</option>
                    </select>
                    <ImageUpload label={t('thumbnailImage')} imageUrl={formState.imageUrl || null} onImageChange={base64 => setFormState(prev => ({ ...prev, imageUrl: base64 }))} />
                    <div className="flex justify-end gap-2 pt-3">
                        <button type="button" onClick={onClose} className="bg-gray-500 text-white font-bold px-4 py-2 rounded hover:bg-gray-400">{t('cancel')}</button>
                        <button type="submit" className="bg-lime-500 text-black font-bold px-4 py-2 rounded hover:bg-lime-400">{t('save')}</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const UserManager: React.FC<{ leagues: League[] }> = ({ leagues }) => {
    const { users, addUser, updateUser, deleteUser, currentUser } = useAuth();
    const [editingUser, setEditingUser] = useState<Partial<User> | null>(null);
    const { t } = useTranslation();

    const handleSave = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!editingUser || !editingUser.email) return;

        if (editingUser.id) {
            // Editing - only update password if a new one is provided
            const existingUser = users.find(u => u.id === editingUser.id);
            if (!existingUser) return;
            const updatedUser = { ...existingUser, ...editingUser };
            if (!editingUser.password) {
                delete updatedUser.password;
            }
            updateUser(updatedUser as User);
        } else {
            // Adding
            if (!editingUser.password) {
                alert('Password is required for new users.');
                return;
            }
            addUser(editingUser as Omit<User, 'id'>);
        }
        setEditingUser(null);
    };

    const startNew = () => setEditingUser({ email: '', password: '', role: UserRole.Club, leagueId: '', teamId: '' });

    const leagueForUser = useMemo(() => {
        const leagueId = (editingUser?.leagueId || '').trim();
        return leagues.find(l => l.id === leagueId) || null;
    }, [editingUser?.leagueId, leagues]);

    return (
        <div>
            {editingUser ? (
                <form onSubmit={handleSave} className="bg-white/5 p-4 rounded-lg space-y-4 mb-4">
                    <h3 className="text-lg font-semibold">{editingUser.id ? t('editUser') : t('addNewUser')}</h3>
                    <input value={editingUser.email} onChange={e => setEditingUser({ ...editingUser, email: e.target.value })} placeholder={t('email')} type="email" required className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300" />
                    <input value={editingUser.password || ''} onChange={e => setEditingUser({ ...editingUser, password: e.target.value })} placeholder={editingUser.id ? t('passwordOptional') : t('password')} type="password" required={!editingUser.id} className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300" />
                    <select value={editingUser.role} onChange={e => setEditingUser({ ...editingUser, role: e.target.value as UserRole })} className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300 app-select">
                        {Object.values(UserRole).map(role => <option key={role} value={role}>{t(role.toLowerCase())}</option>)}
                    </select>

                    {/* CLUB scoping: assign league + team */}
                    {editingUser.role === UserRole.Club && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label className="text-sm block mb-1">{t('league')}</label>
                                <select
                                    value={editingUser.leagueId || ''}
                                    onChange={e => setEditingUser({ ...editingUser, leagueId: e.target.value, teamId: '' })}
                                    className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300 app-select"
                                >
                                    <option value="">{t('selectLeague')}</option>
                                    {leagues.map(l => (
                                        <option key={l.id} value={l.id}>{l.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="text-sm block mb-1">{t('team')}</label>
                                <select
                                    value={editingUser.teamId || ''}
                                    onChange={e => setEditingUser({ ...editingUser, teamId: e.target.value })}
                                    disabled={!leagueForUser}
                                    className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300 app-select disabled:opacity-50"
                                >
                                    <option value="">{t('selectTeam')}</option>
                                    {leagueForUser && Object.values(leagueForUser.teams || {}).map((team: any) => (
                                        <option key={team.id} value={team.id}>{team.name}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    )}
                    <div className="flex gap-2">
                        <button type="submit" className="bg-lime-500 text-black font-bold px-4 py-2 rounded hover:bg-lime-400">{t('saveUser')}</button>
                        <button type="button" onClick={() => setEditingUser(null)} className="bg-gray-500 text-white font-bold px-4 py-2 rounded hover:bg-gray-400">{t('cancel')}</button>
                    </div>
                </form>
            ) : (
                <button onClick={startNew} className="bg-lime-500 text-black font-bold px-4 py-2 rounded hover:bg-lime-400 mb-4">{t('addNewUser')}</button>
            )}

            <div className="space-y-2">
                {users.map(user => (
                    <div key={user.id} className="bg-white/5 p-3 rounded-lg flex justify-between items-center">
                        <div>
                            <span className="font-bold">{user.email}</span>
                            <p className="text-sm text-gray-400">
                                {t(user.role.toLowerCase())}
                                {user.role === UserRole.Club && (user.leagueId || user.teamId) && (
                                    <span className="text-xs text-gray-500">{' '}• {user.leagueId || t('league')} {user.teamId ? ` / ${user.teamId}` : ''}</span>
                                )}
                            </p>
                        </div>
                        <div className="flex gap-2">
                            <button onClick={() => setEditingUser({ ...user, password: '' })} className="bg-blue-500 px-3 py-1 rounded text-sm hover:bg-blue-400">{t('edit')}</button>
                            <button onClick={() => {
                                if (currentUser?.id === user.id) {
                                    alert(t('cannotDeleteSelf'));
                                    return;
                                }
                                if (window.confirm(t('confirmDeleteUser'))) deleteUser(user.id);
                            }} className="bg-red-500 px-3 py-1 rounded text-sm hover:bg-red-400">{t('delete')}</button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

const DataManager: React.FC = () => {
    const { t } = useTranslation();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const zipInputRef = useRef<HTMLInputElement>(null);
    const [busy, setBusy] = useState(false);

    const extFromMime = (mime: string) => {
        const m = (mime || '').toLowerCase();
        if (m.includes('png')) return 'png';
        if (m.includes('jpeg')) return 'jpg';
        if (m.includes('jpg')) return 'jpg';
        if (m.includes('webp')) return 'webp';
        if (m.includes('svg')) return 'svg';
        return 'bin';
    };

    const collectImageIdsFromLeagues = (leagues: any[]): string[] => {
        const ids: string[] = [];
        for (const l of leagues || []) {
            const leagueIds = [
                l.logoImageId,
                l.federationLogoImageId,
                l.programmingCommitteeStampImageId,
                l.refereesCommitteeStampImageId,
            ].filter(Boolean);
            ids.push(...leagueIds);

            const teams = l.teams ? Object.values(l.teams) : [];
            for (const tm of teams as any[]) {
                if (tm?.logoImageId) ids.push(tm.logoImageId);
            }
        }
        return Array.from(new Set(ids));
    };

    const handleExport = async () => {
        const data = {
            leagues: JSON.parse(localStorage.getItem('vnl_leagues') || '[]'),
            referees: JSON.parse(localStorage.getItem('vnl_referees') || '[]'),
            users: JSON.parse(localStorage.getItem('vnl_users') || '[]'),
            version: '1.0'
        };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const fileName = `volleyball_app_backup_${new Date().toISOString().split('T')[0]}.json`;

        const vbFile = (window as any)?.vbFile;
        if (vbFile?.saveBytes) {
            const bytes = new Uint8Array(await blob.arrayBuffer());
            await vbFile.saveBytes(fileName, bytes);
        } else {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }
    };

    const handleExportWithImages = async () => {
        if (busy) return;
        setBusy(true);
        try {
            const leagues = JSON.parse(localStorage.getItem('vnl_leagues') || '[]');
            const referees = JSON.parse(localStorage.getItem('vnl_referees') || '[]');
            const users = JSON.parse(localStorage.getItem('vnl_users') || '[]');

            const imageIds = collectImageIdsFromLeagues(leagues);
            const manifest: Array<{ id: string; filename: string; mime: string }> = [];

            const zip = new JSZip();
            const imagesFolder = zip.folder('images');

            for (const id of imageIds) {
                try {
                    const blob = await getImageBlob(id);
                    if (!blob || !imagesFolder) continue;
                    const mime = (blob as any).type || 'application/octet-stream';
                    const filename = `${id}.${extFromMime(mime)}`;
                    imagesFolder.file(filename, blob);
                    manifest.push({ id, filename, mime });
                } catch (e) {
                    console.warn('Skipping image', id, e);
                }
            }

            const data = {
                leagues,
                referees,
                users,
                version: '2.0',
                imagesManifest: manifest,
            };

            zip.file('data.json', JSON.stringify(data, null, 2));

            const blob = await zip.generateAsync({ type: 'blob' });
            const fileName = `volleyball_app_backup_with_images_${new Date().toISOString().split('T')[0]}.zip`;

            const vbFile = (window as any)?.vbFile;
            if (vbFile?.saveBytes) {
                const bytes = new Uint8Array(await blob.arrayBuffer());
                await vbFile.saveBytes(fileName, bytes);
            } else {
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = fileName;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            }
        } catch (err) {
            console.error('Export with images failed', err);
            alert(t('exportWithImagesError'));
        } finally {
            setBusy(false);
        }
    };

    const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        if (!window.confirm(t('confirmImport'))) {
            if (fileInputRef.current) fileInputRef.current.value = "";
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target?.result as string);

                if (!data.leagues) {
                    throw new Error('Invalid file structure: missing leagues data');
                }

                // Always save leagues
                localStorage.setItem('vnl_leagues', JSON.stringify(data.leagues));

                // Handle referees: from top-level key or migrate from old format inside leagues
                if (data.referees) {
                    localStorage.setItem('vnl_referees', JSON.stringify(data.referees));
                } else {
                    console.log("Importing old format: attempting to migrate referees from league data...");
                    const allOldReferees = (data.leagues as any[]).flatMap((l: any) => l.referees || []);
                    const uniqueReferees = Array.from(new Map(allOldReferees.map((r: Referee) => [r.id, r])).values());
                    localStorage.setItem('vnl_referees', JSON.stringify(uniqueReferees));
                }

                // Handle users if they exist in the backup
                if (data.users) {
                    localStorage.setItem('vnl_users', JSON.stringify(data.users));
                }

                alert(t('importSuccess'));
                window.location.reload();

            } catch (error) {
                console.error("Import failed:", error);
                alert(t('importError'));
            } finally {
                if (fileInputRef.current) fileInputRef.current.value = "";
            }
        };
        reader.readAsText(file);
    };

    const handleImportWithImages = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        if (!window.confirm(t('confirmImport'))) {
            if (zipInputRef.current) zipInputRef.current.value = '';
            return;
        }

        if (busy) return;
        setBusy(true);
        try {
            const buf = await file.arrayBuffer();
            const zip = await JSZip.loadAsync(buf);

            const dataFile = zip.file('data.json');
            if (!dataFile) throw new Error('Missing data.json in zip');

            const dataText = await dataFile.async('string');
            const data = JSON.parse(dataText);

            if (!data.leagues) throw new Error('Invalid file structure: missing leagues data');

            localStorage.setItem('vnl_leagues', JSON.stringify(data.leagues));
            if (data.referees) {
                localStorage.setItem('vnl_referees', JSON.stringify(data.referees));
            } else {
                const allOldReferees = (data.leagues as any[]).flatMap((l: any) => l.referees || []);
                const uniqueReferees = Array.from(new Map(allOldReferees.map((r: Referee) => [r.id, r])).values());
                localStorage.setItem('vnl_referees', JSON.stringify(uniqueReferees));
            }
            if (data.users) localStorage.setItem('vnl_users', JSON.stringify(data.users));

            // Restore images into IndexedDB
            const manifest: Array<{ id: string; filename: string; mime?: string }> = data.imagesManifest || [];
            for (const item of manifest) {
                const path = `images/${item.filename || item.id}`;
                const zf = zip.file(path) || zip.file(`images/${item.id}`);
                if (!zf) continue;
                const blob = await zf.async('blob');
                await putImageBlob(blob, item.id);
            }

            alert(t('importSuccess'));
            window.location.reload();
        } catch (error) {
            console.error('Import zip failed:', error);
            alert(t('importWithImagesError'));
        } finally {
            if (zipInputRef.current) zipInputRef.current.value = '';
            setBusy(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="bg-gradient-to-r from-blue-600/20 to-indigo-600/20 p-4 rounded-xl border border-blue-500/30">
                <h3 className="text-lg font-bold mb-2 flex items-center gap-2 text-blue-300">
                    <CloudArrowDownIcon className="w-6 h-6" />
                    {t('backupAndExport') || 'Backup & Export'}
                </h3>
                <p className="text-sm text-gray-300 mb-4">{t('backupDescription') || 'Export your league data and referee database to a single file for safe keeping.'}</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-black/20 p-4 rounded-lg border border-white/5">
                        <h4 className="font-semibold mb-2 flex items-center gap-2">
                            <DocumentArrowDownIcon className="w-5 h-5 text-blue-400" />
                            {t('exportData')}
                        </h4>
                        <p className="text-xs text-gray-400 mb-4">{t('exportDescription')}</p>
                        <button onClick={handleExport} className="w-full bg-blue-600 text-white font-bold px-4 py-2 rounded hover:bg-blue-500 transition-colors">{t('exportData')}</button>
                    </div>

                    <div className="bg-black/20 p-4 rounded-lg border border-white/5">
                        <h4 className="font-semibold mb-2 flex items-center gap-2">
                            <BriefcaseIcon className="w-5 h-5 text-indigo-400" />
                            {t('exportWithImages')}
                        </h4>
                        <p className="text-xs text-gray-400 mb-4">{t('exportWithImagesDescription')}</p>
                        <button disabled={busy} onClick={handleExportWithImages} className={`w-full text-white font-bold px-4 py-2 rounded transition-colors ${busy ? 'bg-gray-500 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-500'}`}>{t('exportWithImages')}</button>
                    </div>
                </div>
            </div>

            <div className="bg-gradient-to-r from-emerald-600/20 to-teal-600/20 p-4 rounded-xl border border-emerald-500/30">
                <h3 className="text-lg font-bold mb-2 flex items-center gap-2 text-emerald-300">
                    <ArrowPathIcon className="w-6 h-6 text-emerald-400" />
                    {t('restoreAndImport') || 'Restore & Import'}
                </h3>
                <p className="text-sm text-gray-300 mb-4">{t('restoreDescription') || 'Restore data from a previously exported backup file.'}</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-black/20 p-4 rounded-lg border border-white/5">
                        <h4 className="font-semibold mb-2 flex items-center gap-2">
                            <DocumentArrowUpIcon className="w-5 h-5 text-lime-400" />
                            {t('importData')}
                        </h4>
                        <p className="text-xs text-gray-400 mb-4">{t('importDescription')}</p>
                        <input type="file" ref={fileInputRef} onChange={handleImport} accept=".json" className="block w-full text-xs text-gray-300 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-lime-500 file:text-black hover:file:bg-lime-400 cursor-pointer" />
                    </div>

                    <div className="bg-black/20 p-4 rounded-lg border border-white/5">
                        <h4 className="font-semibold mb-2 flex items-center gap-2">
                            <FolderArrowDownIcon className="w-5 h-5 text-indigo-400" />
                            {t('importWithImages')}
                        </h4>
                        <p className="text-xs text-gray-400 mb-4">{t('importWithImagesDescription')}</p>
                        <input type="file" ref={zipInputRef} onChange={handleImportWithImages} accept=".zip" className="block w-full text-xs text-gray-300 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-indigo-500 file:text-white hover:file:bg-indigo-400 cursor-pointer" />
                    </div>
                </div>
            </div>
        </div>
    );
};

const ScheduleGenerator: React.FC<{
    league: League;
    onSaveLeague: (league: League) => void;
    onPrint: ManagementModalProps['onPrint'];
    onScheduleGenerated: () => void;
    onDownloadFullSchedulePdf: (league: League) => void;
    onDownloadFullScheduleExcel: (league: League) => void;
    onClearSchedule: (leagueId: string) => void;
}> = ({ league, onSaveLeague, onPrint, onScheduleGenerated, onDownloadFullSchedulePdf, onDownloadFullScheduleExcel, onClearSchedule }) => {
    const { t } = useTranslation();


    // --- PDF template schedule (Tangier–Tetouan–Al Hoceima Regional Volleyball League 2025-2026)
    // Teams must exist in the league with IDs matching the club codes in the PDF (e.g., ASVB, IRT, ...).
    // Time is left as a default value; you can edit date/time/referees later from the match editor.
    const PDF_TEMPLATE_2025_2026: Array<{ group: string; round: number; date: string; venue: string; home: string; away: string; slot: 1 | 2 }> = [
        // GROUP 1
        { group: 'Group 1', round: 1, date: '25/01/2026', venue: 'Tangier', home: 'ASVB', away: 'IRT', slot: 1 },
        { group: 'Group 1', round: 1, date: '25/01/2026', venue: 'Tangier', home: 'AGSVB', away: 'AUST', slot: 2 },
        { group: 'Group 1', round: 2, date: '28/01/2026', venue: 'Tangier', home: 'AUST', away: 'ASVB', slot: 1 },
        { group: 'Group 1', round: 2, date: '28/01/2026', venue: 'Tangier', home: 'IRT', away: 'AGSVB', slot: 2 },
        { group: 'Group 1', round: 3, date: '01/02/2026', venue: 'Tangier', home: 'IRT', away: 'ASVB', slot: 1 },
        { group: 'Group 1', round: 3, date: '01/02/2026', venue: 'Tangier', home: 'AUST', away: 'AGSVB', slot: 2 },
        { group: 'Group 1', round: 4, date: '15/02/2026', venue: 'Tangier', home: 'ASVB', away: 'AUST', slot: 1 },
        { group: 'Group 1', round: 4, date: '15/02/2026', venue: 'Tangier', home: 'AGSVB', away: 'IRT', slot: 2 },

        // GROUP 2
        { group: 'Group 2', round: 1, date: '25/01/2026', venue: 'Larache', home: 'CWLV', away: 'ACL', slot: 1 },
        { group: 'Group 2', round: 2, date: '28/01/2026', venue: 'Ouezzane', home: 'IRO', away: 'CWLV', slot: 1 },
        { group: 'Group 2', round: 3, date: '01/02/2026', venue: 'Larache', home: 'ACL', away: 'IRO', slot: 1 },
        { group: 'Group 2', round: 4, date: '08/02/2026', venue: 'Larache', home: 'ACL', away: 'CWLV', slot: 1 },
        { group: 'Group 2', round: 5, date: '15/02/2026', venue: 'Larache', home: 'CWLV', away: 'IRO', slot: 1 },
        { group: 'Group 2', round: 6, date: '01/03/2026', venue: 'Ouezzane', home: 'IRO', away: 'ACL', slot: 1 },

        // GROUP 3
        { group: 'Group 3', round: 1, date: '25/01/2026', venue: "M'diq", home: 'AMVB', away: 'ARSM', slot: 1 },
        { group: 'Group 3', round: 2, date: '28/01/2026', venue: 'Tétouan', home: 'MAT', away: 'AMVB', slot: 1 },
        { group: 'Group 3', round: 3, date: '01/02/2026', venue: 'Martil', home: 'ARSM', away: 'MAT', slot: 1 },
        { group: 'Group 3', round: 4, date: '08/02/2026', venue: 'Martil', home: 'ARSM', away: 'AMVB', slot: 1 },
        { group: 'Group 3', round: 5, date: '15/02/2026', venue: "M'diq", home: 'AMVB', away: 'MAT', slot: 1 },
        { group: 'Group 3', round: 6, date: '01/03/2026', venue: 'Tétouan', home: 'MAT', away: 'ARSM', slot: 1 },

        // GROUP 4
        { group: 'Group 4', round: 1, date: '25/01/2026', venue: 'Tétouan', home: 'ASTVB', away: 'CET', slot: 1 },
        { group: 'Group 4', round: 2, date: '28/01/2026', venue: 'Tétouan', home: 'KAT', away: 'ASTVB', slot: 1 },
        { group: 'Group 4', round: 3, date: '01/02/2026', venue: 'Tétouan', home: 'CET', away: 'KAT', slot: 1 },
        { group: 'Group 4', round: 4, date: '08/02/2026', venue: 'Tétouan', home: 'CET', away: 'ASTVB', slot: 1 },
        { group: 'Group 4', round: 5, date: '15/02/2026', venue: 'Tétouan', home: 'ASTVB', away: 'KAT', slot: 1 },
        { group: 'Group 4', round: 6, date: '01/03/2026', venue: 'Tétouan', home: 'KAT', away: 'CET', slot: 1 },

        // GROUP 5
        { group: 'Group 5', round: 1, date: '25/01/2026', venue: 'Tétouan', home: 'ASHTV', away: 'TCHV', slot: 1 },
        { group: 'Group 5', round: 2, date: '28/01/2026', venue: 'Al Hoceima', home: 'NCRAV', away: 'ASHTV', slot: 1 },
        { group: 'Group 5', round: 3, date: '01/02/2026', venue: 'Chefchaouen', home: 'TCHV', away: 'NCRAV', slot: 1 },
        { group: 'Group 5', round: 4, date: '08/02/2026', venue: 'Chefchaouen', home: 'TCHV', away: 'ASHTV', slot: 1 },
        { group: 'Group 5', round: 5, date: '15/02/2026', venue: 'Tétouan', home: 'ASHTV', away: 'NCRAV', slot: 1 },
        { group: 'Group 5', round: 6, date: '01/03/2026', venue: 'Al Hoceima', home: 'NCRAV', away: 'TCHV', slot: 1 },
    ];

    const ddmmyyyyToIsoNoonUtc = (ddmmyyyy: string) => {
        const [dd, mm, yyyy] = ddmmyyyy.split('/').map(Number);
        const d = new Date(Date.UTC(yyyy, (mm || 1) - 1, dd || 1, 12, 0, 0));
        return d.toISOString();
    };


    const getNextSaturday = () => {
        const today = new Date();
        const day = today.getUTCDay();
        const diff = 6 - day; // 6 is Saturday
        const nextSat = new Date(today);
        nextSat.setUTCDate(today.getUTCDate() + (diff >= 0 ? diff : diff + 7));
        return nextSat.toISOString().split('T')[0];
    };

    const [startDate, setStartDate] = useState<string>(getNextSaturday);


    const handleGenerate = () => {
        if (league.matches.length > 0 && !window.confirm(t('confirmRegenerateSchedule'))) {
            return;
        }

        const baseDate = new Date(startDate + 'T12:00:00.000Z'); // Use UTC to avoid timezone issues
        let newMatches: Omit<Match, 'id' | 'matchNumber'>[] = [];

        if (league.tournamentType === 'groups') {
            const schedulesByGroup = league.groups.map(group => {
                const groupTeams = group.teamIds.map(id => league.teams[id]).filter(Boolean);
                if (groupTeams.length < 2) return { group, rounds: [] };
                const scheduleRounds = generateProperSchedule(groupTeams, league.roundRobinType === 'double');
                return { group, rounds: scheduleRounds };
            });

            const maxRounds = Math.max(0, ...schedulesByGroup.map(s => s.rounds.length));

            for (let roundIndex = 0; roundIndex < maxRounds; roundIndex++) {
                const matchDate = new Date(baseDate.getTime());
                matchDate.setUTCDate(baseDate.getUTCDate() + roundIndex * 7);

                schedulesByGroup.forEach(({ group, rounds }) => {
                    const roundData = rounds[roundIndex];
                    if (roundData) {
                        const roundMatches = roundData.pairings.map(p => ({
                            date: matchDate.toISOString(),
                            gender: league.gender,
                            phase: group.name,
                            round: `${t('week')} ${roundData.round}`,
                            location: p.home.homeVenue || '',
                            team1: p.home,
                            team2: p.away,
                            team1Sets: 0, team2Sets: 0, team1Scores: [], team2Scores: [],
                            isFinal: false, assignedReferees: { lines: [] },
                            postponed: false,
                        }));
                        newMatches.push(...roundMatches);
                    }
                });
            }
        } else { // Single league table
            const allTeams = Object.values(league.teams) as Team[];
            const scheduleByRound = generateProperSchedule(allTeams, league.roundRobinType === 'double');

            newMatches = scheduleByRound.flatMap(roundData => {
                const matchDate = new Date(baseDate.getTime());
                matchDate.setUTCDate(baseDate.getUTCDate() + (roundData.round - 1) * 7);

                return roundData.pairings.map(p => ({
                    date: matchDate.toISOString(),
                    gender: league.gender,
                    phase: t('regularSeason'),
                    round: `${t('week')} ${roundData.round}`,
                    location: p.home.homeVenue || '',
                    team1: p.home,
                    team2: p.away,
                    team1Sets: 0, team2Sets: 0, team1Scores: [], team2Scores: [],
                    isFinal: false, assignedReferees: { lines: [] },
                    postponed: false,
                }));
            });
        }

        const hydratedMatches = newMatches.map((match, index) => ({
            ...match,
            id: Date.now() + index,
            matchNumber: index + 1
        }));

        onSaveLeague({ ...league, matches: hydratedMatches });
        alert(t('scheduleGeneratedSuccess', { count: hydratedMatches.length }));
        onScheduleGenerated();
    };

    const handleGenerateFromPdfTemplate = () => {
        if (league.matches.length > 0 && !window.confirm(t('confirmRegenerateSchedule'))) {
            return;
        }

        const missingCodes = new Set<string>();
        const newMatches: Omit<Match, 'id' | 'matchNumber'>[] = [];

        // IMPORTANT: Match numbers in the official PDF are sequential across groups by date.
        // Example: on the first date, Group 1 has Match #1 & #2, Group 2 continues with Match #3, etc.
        const rowsSorted = (PDF_TEMPLATE_2025_2026
            .map((row, __idx) => ({ ...row, __idx })) as Array<typeof PDF_TEMPLATE_2025_2026[number] & { __idx: number }>)
            .sort((a, b) => {
                const toKey = (ddmmyyyy: string) => {
                    const [dd, mm, yyyy] = ddmmyyyy.split('/');
                    return `${yyyy}-${mm}-${dd}`;
                };
                const da = toKey(a.date);
                const db = toKey(b.date);
                if (da !== db) return da.localeCompare(db);

                const ga = parseInt((a.group.match(/\d+/)?.[0] ?? '0'), 10);
                const gb = parseInt((b.group.match(/\d+/)?.[0] ?? '0'), 10);
                if (ga !== gb) return ga - gb;

                // Keep the original PDF row order inside the same date/group
                return a.__idx - b.__idx;
            });

        rowsSorted.forEach((row) => {
            const home = league.teams[row.home];
            const away = league.teams[row.away];
            if (!home) missingCodes.add(row.home);
            if (!away) missingCodes.add(row.away);
            if (!home || !away) return;

            newMatches.push({
                date: ddmmyyyyToIsoNoonUtc(row.date),
                gender: league.gender,
                phase: row.group,
                round: `${t('week')} ${row.round}`,
                location: row.venue,
                team1: home,
                team2: away,
                pdfSlot: row.slot,
                team1Sets: 0,
                team2Sets: 0,
                team1Scores: [],
                team2Scores: [],
                isFinal: false,
                assignedReferees: { lines: [] },
                postponed: false,
            });
        });

        const hydratedMatches = newMatches.map((match, index) => ({
            ...match,
            id: Date.now() + index,
            matchNumber: index + 1
        }));

        onSaveLeague({ ...league, matches: hydratedMatches });

        const msg = missingCodes.size > 0
            ? `${t('scheduleGeneratedSuccess', { count: hydratedMatches.length })}\n\n${t('pdfTemplateMissingTeams')}: ${Array.from(missingCodes).join(', ')}`
            : t('scheduleGeneratedSuccess', { count: hydratedMatches.length });

        alert(msg);
        onScheduleGenerated();
    };


    const handlePrint = () => {
        const content = <SchedulePrintView league={league} />;
        onPrint(t('officialMatchSchedule'), content, true, true, league.themeColor, league.secondaryThemeColor);
    };

    return (
        <div className="space-y-6">
            <div className="bg-white/5 p-4 rounded-lg">
                <p className="text-gray-300 mb-4">{t('scheduleGeneratorDescription')}</p>
                <div className="mb-4">
                    <label className="block text-sm font-semibold mb-1">{t('generationStartDate')}</label>
                    <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="bg-white/10 p-2 rounded w-full md:w-1/2 focus:outline-none focus:ring-2 focus:ring-lime-300" />
                    <p className="text-xs text-gray-400 mt-1">{t('startDateHelpText')}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <button onClick={handleGenerate} className="bg-lime-500 text-black font-bold px-4 py-2 rounded hover:bg-lime-400">
                        {league.matches.length > 0 ? t('regenerateSchedule') : t('generateSchedule')}
                    </button>
                    <button onClick={handleGenerateFromPdfTemplate} className="bg-amber-500 text-black font-bold px-4 py-2 rounded hover:bg-amber-400">
                        {t('generateScheduleFromPdfTemplate')}
                    </button>
                    {league.matches.length > 0 && (
                        <>
                            <button onClick={handlePrint} className="bg-blue-500 text-white font-bold px-4 py-2 rounded hover:bg-blue-400 flex items-center gap-2">
                                <PrinterIcon className="w-5 h-5" /> {t('printFullSchedule')}
                            </button>
                            <button onClick={() => league && onDownloadFullSchedulePdf(league)} className="bg-emerald-600 text-white font-bold px-4 py-2 rounded hover:bg-emerald-500 flex items-center gap-2">
                                {t('downloadFullSchedulePdf')}
                            </button>
                            <button onClick={() => league && onDownloadFullScheduleExcel(league)} className="bg-amber-600 text-white font-bold px-4 py-2 rounded hover:bg-amber-500 flex items-center gap-2">
                                {t('downloadExcel') || 'Download Excel'}
                            </button>

                            <button onClick={() => onClearSchedule(league.id)} className="bg-red-500 text-white font-bold px-4 py-2 rounded hover:bg-red-400">{t('clearSchedule')}</button>
                        </>
                    )}
                </div>
                {league.matches.length > 0 && <p className="text-yellow-400 text-sm mt-4">{t('regenerateWarning')}</p>}
            </div>
        </div>
    );
};

const TournamentControl: React.FC<{
    league: League;
    onSaveLeague: (league: League) => void;
}> = ({ league, onSaveLeague }) => {
    const { t } = useTranslation();

    const { allRegularSeasonFinal, knockoutExists } = useMemo(() => {
        const nonKnockoutPhases = new Set(league.groups.map(g => g.name));
        nonKnockoutPhases.add(t('regularSeason'));

        const regularSeasonMatches = league.matches.filter(m => nonKnockoutPhases.has(m.phase));
        const knockoutMatches = league.matches.filter(m => !nonKnockoutPhases.has(m.phase));

        return {
            allRegularSeasonFinal: regularSeasonMatches.length > 0 && regularSeasonMatches.every(m => m.isFinal),
            knockoutExists: knockoutMatches.length > 0,
        };
    }, [league, t]);

    const calculateStandings = (teams: Team[], matches: Match[], matchFormat: 'bestOf5' | 'bestOf3'): Standing[] => {
        const stats: Record<string, Standing> = (teams).reduce((acc, team) => {
            acc[team.id] = { team, matchesPlayed: 0, wins: 0, losses: 0, points: 0, forfeits: 0, wins30: 0, wins31: 0, wins32: 0, losses23: 0, losses13: 0, losses03: 0, setsWon: 0, setsLost: 0, pointsWon: 0, pointsLost: 0, };
            return acc;
        }, {} as Record<string, Standing>);
        matches.forEach(match => {
            if (!match.isFinal || !stats[match.team1.id] || !stats[match.team2.id]) return;
            const t1s = stats[match.team1.id]; const t2s = stats[match.team2.id];
            t1s.matchesPlayed++; t2s.matchesPlayed++;
            t1s.setsWon += match.team1Sets; t1s.setsLost += match.team2Sets; t2s.setsWon += match.team2Sets; t2s.setsLost += match.team1Sets;
            t1s.pointsWon += match.team1Scores.reduce((a, b) => a + b, 0); t1s.pointsLost += match.team2Scores.reduce((a, b) => a + b, 0);
            t2s.pointsWon += match.team2Scores.reduce((a, b) => a + b, 0); t2s.pointsLost += match.team1Scores.reduce((a, b) => a + b, 0);
            if (match.forfeitTeamId) stats[match.forfeitTeamId].forfeits++;
            const processWin = (w: Standing, l: Standing, wSets: number, lSets: number) => {
                w.wins++; l.losses++;
                if (matchFormat === 'bestOf5') {
                    if (wSets === 3 && lSets < 2) { w.points += 3; if (lSets === 0) { w.wins30++; l.losses03++; } else { w.wins31++; l.losses13++; } }
                    else { w.points += 2; l.points += 1; w.wins32++; l.losses23++; }
                } else {
                    if (wSets === 2 && lSets === 0) { w.points += 3; w.wins30++; l.losses03++; }
                    else { w.points += 2; l.points += 1; w.wins31++; l.losses13++; }
                }
            };
            if (match.team1Sets > match.team2Sets) processWin(t1s, t2s, match.team1Sets, match.team2Sets); else if (match.team2Sets > match.team1Sets) processWin(t2s, t1s, match.team2Sets, match.team1Sets);
        });
        return Object.values(stats).sort((a, b) => {
            const aP = a.points - a.forfeits; const bP = b.points - b.forfeits;
            if (bP !== aP) return bP - aP; if (b.wins !== a.wins) return b.wins - a.wins;
            const aSR = a.setsLost === 0 ? (a.setsWon > 0 ? Infinity : 0) : a.setsWon / a.setsLost; const bSR = b.setsLost === 0 ? (b.setsWon > 0 ? Infinity : 0) : b.setsWon / b.setsLost;
            if (bSR !== aSR) return bSR - aSR; const aPR = a.pointsLost === 0 ? (a.pointsWon > 0 ? Infinity : 0) : a.pointsWon / a.pointsLost; const bPR = b.pointsLost === 0 ? (b.pointsWon > 0 ? Infinity : 0) : b.pointsWon / b.pointsLost; return bPR - aPR;
        });
    };

    const calculateBestSeconds = (standingsByGroup: Record<string, Standing[]>): Standing[] => {
        const secondPlaceTeams = Object.values(standingsByGroup)
            .map(s => s[1]) // Index 1 is Rank 2
            .filter(Boolean);

        return secondPlaceTeams.sort((a, b) => {
            const aP = a.points - a.forfeits; const bP = b.points - b.forfeits;
            if (bP !== aP) return bP - aP; if (b.wins !== a.wins) return b.wins - a.wins;
            const aSR = a.setsLost === 0 ? (a.setsWon > 0 ? Infinity : 0) : a.setsWon / a.setsLost; const bSR = b.setsLost === 0 ? (b.setsWon > 0 ? Infinity : 0) : b.setsWon / b.setsLost;
            if (bSR !== aSR) return bSR - aSR; const aPR = a.pointsLost === 0 ? (a.pointsWon > 0 ? Infinity : 0) : a.pointsWon / a.pointsLost; const bPR = b.pointsLost === 0 ? (b.pointsWon > 0 ? Infinity : 0) : b.pointsWon / b.pointsLost; return bPR - aPR;
        });
    };

    const handleGenerate = () => {

        if (knockoutExists) {
            if (!window.confirm(t('confirmRegenerateKnockout'))) return;
        }

        const allTeams = Object.values(league.teams) as Team[];
        const regularSeasonPhases = new Set([t('regularSeason'), ...league.groups.map(g => g.name)]);
        const regularSeasonMatches = league.matches.filter(m => regularSeasonPhases.has(m.phase));

        const standingsByGroup: Record<string, Standing[]> = {};
        if (league.tournamentType === 'groups') {
            league.groups.forEach(group => {
                const groupTeams = group.teamIds.map(id => league.teams[id]).filter(Boolean);
                const groupMatches = regularSeasonMatches.filter(m => group.teamIds.includes(m.team1.id) && group.teamIds.includes(m.team2.id));
                standingsByGroup[group.id] = calculateStandings(groupTeams, groupMatches, league.matchFormat);
            });
        }
        const overallStandings = calculateStandings(allTeams, regularSeasonMatches, league.matchFormat);

        const bestSecondsStandings = league.tournamentType === 'groups' ? calculateBestSeconds(standingsByGroup) : [];

        let newMatches: Match[] = [];
        let matchNumberOffset = Math.max(0, ...league.matches.map(m => m.matchNumber));
        let updatedLeague = { ...league };

        const generateDirectMatches = (pairings: Pairing[], phase: string) => {
            pairings.forEach(pairing => {
                const getStandings = (groupId: string | undefined) => {
                    if (!groupId || groupId === 'overall') return overallStandings;
                    if (groupId === 'best_seconds') return bestSecondsStandings;
                    return standingsByGroup[groupId] || overallStandings;
                };

                const standings1 = getStandings(pairing.fromGroup1Id);
                const standings2 = getStandings(pairing.fromGroup2Id);

                const team1 = standings1?.[pairing.rank1 - 1]?.team;
                const team2 = standings2?.[pairing.rank2 - 1]?.team;

                if (team1 && team2) {
                    matchNumberOffset++;
                    newMatches.push({
                        id: Date.now() + matchNumberOffset, matchNumber: matchNumberOffset, date: new Date().toISOString(), gender: league.gender,
                        phase: phase, round: pairing.roundName, location: '',
                        team1: team1, team2: team2, team1Sets: 0, team2Sets: 0, team1Scores: [], team2Scores: [], isFinal: false,
                        assignedReferees: { lines: [] }, postponed: false,
                    });
                }
            });
        };

        // Playoffs
        if (league.playoffTeamCount > 0) {
            if (league.playoffType === 'direct' && league.playoffPairings.length > 0) {
                generateDirectMatches(league.playoffPairings, t('playoffs'));
            } else if (league.playoffType === 'groups' && league.playoffGroups.length > 0) {
                const topTeams = overallStandings.slice(0, league.playoffTeamCount).map(s => s.team);
                const updatedGroups = league.playoffGroups.map(g => ({ ...g, teamIds: [] as string[] }));
                const numGroups = updatedGroups.length;
                topTeams.forEach((team, i) => {
                    const groupIndex = i % (numGroups * 2) < numGroups ? i % numGroups : numGroups - 1 - (i % numGroups);
                    updatedGroups[groupIndex].teamIds.push(team.id);
                });
                updatedGroups.forEach(group => {
                    const groupTeams = group.teamIds.map(id => league.teams[id]);
                    const schedule = generateProperSchedule(groupTeams, false);
                    schedule.forEach(roundData => {
                        roundData.pairings.forEach(p => {
                            matchNumberOffset++;
                            newMatches.push({
                                id: Date.now() + matchNumberOffset, matchNumber: matchNumberOffset, date: new Date().toISOString(), gender: league.gender,
                                phase: `${t('playoffs')} - ${group.name}`, round: `${t('week')} ${roundData.round}`, location: p.home.homeVenue || '', team1: p.home, team2: p.away,
                                team1Sets: 0, team2Sets: 0, team1Scores: [], team2Scores: [], isFinal: false, assignedReferees: { lines: [] }, postponed: false,
                            });
                        });
                    });
                });
                updatedLeague.playoffGroups = updatedGroups;
            }
        }

        // Relegation
        if (league.relegationTeamCount > 0) {
            if (league.relegationType === 'direct' && league.relegationPairings.length > 0) {
                generateDirectMatches(league.relegationPairings, t('relegation'));
            } else if (league.relegationType === 'groups' && league.relegationGroups.length > 0) {
                const bottomTeams = overallStandings.slice(-league.relegationTeamCount).map(s => s.team);
                const updatedGroups = league.relegationGroups.map(g => ({ ...g, teamIds: [] as string[] }));
                const numGroups = updatedGroups.length;
                bottomTeams.forEach((team, i) => {
                    const groupIndex = i % (numGroups * 2) < numGroups ? i % numGroups : numGroups - 1 - (i % numGroups);
                    updatedGroups[groupIndex].teamIds.push(team.id);
                });
                updatedGroups.forEach(group => {
                    const groupTeams = group.teamIds.map(id => league.teams[id]);
                    const schedule = generateProperSchedule(groupTeams, false);
                    schedule.forEach(roundData => {
                        roundData.pairings.forEach(p => {
                            matchNumberOffset++;
                            newMatches.push({
                                id: Date.now() + matchNumberOffset, matchNumber: matchNumberOffset, date: new Date().toISOString(), gender: league.gender,
                                phase: `${t('relegation')} - ${group.name}`, round: `${t('week')} ${roundData.round}`, location: p.home.homeVenue || '', team1: p.home, team2: p.away,
                                team1Sets: 0, team2Sets: 0, team1Scores: [], team2Scores: [], isFinal: false, assignedReferees: { lines: [] }, postponed: false,
                            });
                        });
                    });
                });
                updatedLeague.relegationGroups = updatedGroups;
            }
        }

        if (newMatches.length > 0) {
            const existingNonRegularMatches = league.matches.filter(m => !regularSeasonPhases.has(m.phase));
            const existingMatchIds = new Set(existingNonRegularMatches.map(m => m.id));
            const uniqueNewMatches = newMatches.filter(m => !existingMatchIds.has(m.id));
            updatedLeague.matches = [...regularSeasonMatches, ...existingNonRegularMatches.filter(m => !newMatches.some(nm => nm.id === m.id)), ...uniqueNewMatches];
            onSaveLeague(updatedLeague);
            alert(t('knockoutMatchesGenerated'));
        } else {
            alert(t('noPairingsDefined'));
        }
    };

    return (
        <div className="bg-white/5 p-4 rounded-lg">
            <h3 className="text-lg font-semibold mb-2">{t('knockoutStageGeneration')}</h3>
            <p className="text-sm text-gray-300 mb-4">{t('knockoutStageDescription')}</p>
            <div className="bg-black/20 p-3 rounded">
                <p className="font-semibold">{t('statusCheck')}</p>
                {!allRegularSeasonFinal && <p className="text-yellow-400">{t('statusWaiting')}</p>}
                {allRegularSeasonFinal && knockoutExists && <p className="text-green-400">{t('statusComplete')}</p>}
                {allRegularSeasonFinal && !knockoutExists && <p className="text-lime-400">{t('statusReady')}</p>}
            </div>
            <button onClick={handleGenerate} disabled={!allRegularSeasonFinal} className="mt-4 bg-lime-500 text-black font-bold px-4 py-2 rounded hover:bg-lime-400 disabled:bg-gray-500 disabled:cursor-not-allowed">
                {knockoutExists ? t('regenerateKnockoutStage') : t('generateKnockoutStage')}
            </button>
        </div>
    );
};

const ResultEditModal: React.FC<{
    match: Match;
    league: League;
    onSave: (match: Match) => void;
    onClose: () => void;
}> = ({ match, league, onSave, onClose }) => {
    const { t } = useTranslation();
    const [scoreError, setScoreError] = useState<string>('');

    const [editedMatch, setEditedMatch] = useState<EditableMatch>(() => {
        const matchCopy = JSON.parse(JSON.stringify(match));
        const numSets = league.matchFormat === 'bestOf5' ? 5 : 3;
        const ensureArrayLength = (arr: (number | '')[]) => {
            const newArr = [...(arr || [])];
            while (newArr.length < numSets) newArr.push('');
            return newArr.slice(0, numSets);
        };
        matchCopy.team1Scores = ensureArrayLength(matchCopy.team1Scores);
        matchCopy.team2Scores = ensureArrayLength(matchCopy.team2Scores);
        if (!matchCopy.matchStats) matchCopy.matchStats = {};
        return matchCopy;
    });

    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleScoreChange = (teamIndex: 0 | 1, setIndex: number, value: string) => {
        setScoreError('');
        const newScores1 = [...editedMatch.team1Scores];
        const newScores2 = [...editedMatch.team2Scores];

        const scoreValue = value === '' ? '' : parseInt(value, 10);
        if (teamIndex === 0) {
            newScores1[setIndex] = scoreValue;
        } else {
            newScores2[setIndex] = scoreValue;
        }

        const { team1Sets, team2Sets } = calculateSetCounts(newScores1, newScores2, league.matchFormat, league.sportType);

        setEditedMatch(prev => ({
            ...prev,
            team1Scores: newScores1,
            team2Scores: newScores2,
            team1Sets,
            team2Sets,
        }));
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        if (name === 'matchDurationMinutes') {
            setEditedMatch(prev => ({ ...prev, [name]: value === '' ? undefined : parseInt(value, 10) }));
        } else {
            setEditedMatch(prev => ({ ...prev, [name]: value }));
        }
    };

    const handleStatChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const { name, value } = e.target;
        setEditedMatch(prev => ({
            ...prev,
            matchStats: {
                ...prev.matchStats,
                [name]: value || undefined,
            }
        }));
    }

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();

        const finalMatch: Partial<EditableMatch> = { ...editedMatch };

        finalMatch.team1Scores = (finalMatch.team1Scores).map(s => (s === '' || s === null ? 0 : Number(s)));
        finalMatch.team2Scores = (finalMatch.team2Scores).map(s => (s === '' || s === null ? 0 : Number(s)));

        const { team1Sets, team2Sets } = calculateSetCounts(finalMatch.team1Scores as number[], finalMatch.team2Scores as number[], league.matchFormat, league.sportType);
        finalMatch.team1Sets = team1Sets;
        finalMatch.team2Sets = team2Sets;

        const requiredSets = league.matchFormat === 'bestOf5' ? 3 : 2;
        if (team1Sets >= requiredSets || team2Sets >= requiredSets) {
            finalMatch.isFinal = true;
            finalMatch.postponed = false; // A final result means it's not postponed
            if (finalMatch.forfeitTeamId) {
                finalMatch.forfeitTeamId = null; // Clear forfeit if scores are entered manually
            }
        } else {
            finalMatch.isFinal = false;
        }

        onSave(finalMatch as Match);
    };

    const handleForfeit = (forfeitingTeamId: string) => {
        if (!window.confirm(t('areYouSure'))) return;

        const isTeam1Forfeit = forfeitingTeamId === match.team1.id;
        const numSets = league.matchFormat === 'bestOf5' ? 3 : 2;
        const scorePerSet = league.sportType === SportType.Beach ? 21 : 25;

        const winningScores = Array(numSets).fill(scorePerSet);
        const losingScores = Array(numSets).fill(0);

        const finalMatch: Match = {
            ...editedMatch,
            team1Scores: isTeam1Forfeit ? losingScores : winningScores,
            team2Scores: isTeam1Forfeit ? winningScores : losingScores,
            team1Sets: isTeam1Forfeit ? 0 : numSets,
            team2Sets: isTeam1Forfeit ? numSets : 0,
            isFinal: true,
            postponed: false,
            forfeitTeamId: forfeitingTeamId,
            detailsNotes: `Match forfeited by ${isTeam1Forfeit ? match.team1.name : match.team2.name}.`,
        };
        onSave(finalMatch);
    };

    const handleUploadSheet = async () => {
        if (window.vbFile?.uploadMatchSheet) {
            try {
                const result = await window.vbFile.uploadMatchSheet();
                if (result.ok && result.filePath) {
                    setEditedMatch(prev => ({
                        ...prev,
                        matchSheetPath: result.filePath
                    }));
                } else if (result.error) {
                    alert(t('errorUploadingFile') + ': ' + result.error);
                }
            } catch (e) {
                console.error('Upload error:', e);
            }
        } else {
            // Browser fallback
            fileInputRef.current?.click();
        }
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            // Use IndexedDB to store the sheet
            const sheetId = await putImageBlob(file, `match-sheet-${match.id}-${Date.now()}`);
            setEditedMatch(prev => ({ ...prev, matchSheetPath: sheetId }));
        } catch (err) {
            console.error('Failed to store match sheet in IndexedDB:', err);
            alert(t('errorUploadingFile') || 'Failed to upload match sheet');
        } finally {
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleViewSheet = async () => {
        const path = editedMatch.matchSheetPath;
        if (!path) return;

        if (window.vbFile?.openPath && (path.includes('/') || path.includes('\\'))) {
            // Electron mode
            try {
                const result = await window.vbFile.openPath(path);
                if (!result.ok && result.error) {
                    alert(t('errorOpeningFile') + ': ' + result.error);
                }
            } catch (e) {
                console.error('Open error:', e);
            }
        } else {
            // Browser fallback or IndexedDB
            try {
                const blob = await getImageBlob(path);
                if (blob) {
                    const url = URL.createObjectURL(blob);
                    window.open(url, '_blank');
                } else {
                    alert(t('errorOpeningFile') || 'Could not find match sheet data');
                }
            } catch (err) {
                console.error('Failed to retrieve match sheet:', err);
                alert(t('errorOpeningFile') || 'Error opening match sheet');
            }
        }
    };

    const handleRemoveSheet = async () => {
        const path = editedMatch.matchSheetPath;
        if (!path) return;

        if (window.confirm(t('confirmRemoveSheet') || 'Are you sure you want to remove the match sheet?')) {
            if (!window.vbFile && !path.includes('/') && !path.includes('\\')) {
                // If browser environment and looks like an ID, delete from IDB
                try {
                    await deleteImage(path);
                } catch (err) {
                    console.error('Error deleting from IDB:', err);
                }
            }
            setEditedMatch(prev => ({
                ...prev,
                matchSheetPath: null
            }));
        }
    };

    const numSets = league.matchFormat === 'bestOf5' ? 5 : 3;
    const requiredSets = league.matchFormat === 'bestOf5' ? 3 : 2;
    const isMatchFinished = editedMatch.team1Sets >= requiredSets || editedMatch.team2Sets >= requiredSets;

    const allPlayersInMatch = useMemo(() => {
        const players: { player: Player; team: Team }[] = [];
        Object.values(match.team1.players || {}).forEach((p: any) => players.push({ player: p, team: match.team1 }));
        Object.values(match.team2.players || {}).forEach((p: any) => players.push({ player: p, team: match.team2 }));
        return players.sort((a, b) => a.player.name.localeCompare(b.player.name));
    }, [match.team1, match.team2]);

    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60] p-4" onClick={onClose}>
            <div className="bg-gradient-to-br from-[#1a0c4b] to-[#0d1e8c] text-white rounded-lg shadow-2xl w-full max-w-3xl flex flex-col border border-white/20 max-h-[90vh]" onClick={e => e.stopPropagation()}>
                <header className="flex justify-between items-center p-4 border-b border-white/10">
                    <h2 className="text-xl font-bold">{t('enterResult')} - Match #{match.matchNumber}</h2>
                    <button onClick={onClose} className="text-2xl hover:text-red-500 transition-colors">&times;</button>
                </header>
                <form onSubmit={handleSave} className="p-4 space-y-4 overflow-y-auto">
                    <div className="bg-white/5 p-3 rounded-lg text-center">
                        <span className="font-bold text-lg">{match.team1.name}</span> <span className="text-gray-400">vs</span> <span className="font-bold text-lg">{match.team2.name}</span>
                    </div>
                    <div>
                        <div className={`grid grid-cols-${numSets + 2} gap-2 items-center text-center`}>
                            <div className="text-left font-bold">{t('team')}</div>
                            {Array.from({ length: numSets }).map((_, i) => <div key={i} className="font-bold">{t('set')} {i + 1}</div>)}
                            <div className="font-bold">{t('finalScore')}</div>

                            {/* Team 1 Scores */}
                            <div className="text-left font-semibold flex items-center gap-2">
                                {match.team1.logoUrl ? (
                                    <img src={match.team1.logoUrl} alt={match.team1.name} className="w-8 h-8 object-contain" />
                                ) : (
                                    <ShieldExclamationIcon className="w-8 h-8 text-gray-400" />
                                )}
                                <span>{match.team1.name}</span>
                            </div>
                            {editedMatch.team1Scores.map((score, i) => {
                                const setHasScores = editedMatch.team1Scores[i] !== '' || editedMatch.team2Scores[i] !== '';
                                const isDisabled = isMatchFinished && !setHasScores;
                                return (
                                    <input key={i} type="number" min="0" value={score} onChange={e => handleScoreChange(0, i, e.target.value)} disabled={isDisabled} className="bg-white/10 p-2 rounded w-full text-center focus:outline-none focus:ring-2 focus:ring-lime-300 disabled:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed" />
                                );
                            })}
                            <div className="font-bold text-2xl text-lime-300">{editedMatch.team1Sets}</div>

                            {/* Team 2 Scores */}
                            <div className="text-left font-semibold flex items-center gap-2">
                                {match.team2.logoUrl ? (
                                    <img src={match.team2.logoUrl} alt={match.team2.name} className="w-8 h-8 object-contain" />
                                ) : (
                                    <ShieldExclamationIcon className="w-8 h-8 text-gray-400" />
                                )}
                                <span>{match.team2.name}</span>
                            </div>
                            {editedMatch.team2Scores.map((score, i) => {
                                const setHasScores = editedMatch.team1Scores[i] !== '' || editedMatch.team2Scores[i] !== '';
                                const isDisabled = isMatchFinished && !setHasScores;
                                return (
                                    <input key={i} type="number" min="0" value={score} onChange={e => handleScoreChange(1, i, e.target.value)} disabled={isDisabled} className="bg-white/10 p-2 rounded w-full text-center focus:outline-none focus:ring-2 focus:ring-lime-300 disabled:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed" />
                                );
                            })}
                            <div className="font-bold text-2xl text-lime-300">{editedMatch.team2Sets}</div>
                        </div>
                        {scoreError && <p className="text-red-400 text-center mt-2 text-sm">{scoreError}</p>}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="text-sm block mb-1">{t('matchDuration')}</label>
                            <input type="number" name="matchDurationMinutes" value={editedMatch.matchDurationMinutes || ''} onChange={handleInputChange} placeholder={t('egMinutes')} className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300" />
                        </div>
                    </div>
                    <div>
                        <label className="text-sm block mb-1">{t('notes')}</label>
                        <textarea name="detailsNotes" value={editedMatch.detailsNotes || ''} onChange={handleInputChange} rows={3} className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300"></textarea>
                    </div>
                    <div className="border-t border-white/10 pt-4">
                        <h4 className="font-semibold mb-2">{t('playerAwards')}</h4>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <div>
                                <label className="text-sm block mb-1">{t('topScorer')}</label>
                                <select name="topScorerId" value={editedMatch.matchStats?.topScorerId || ''} onChange={handleStatChange} className="bg-white/10 p-2 rounded w-full app-select">
                                    <option value="">{t('selectPlayer')}</option>
                                    {allPlayersInMatch.map(({ player, team }) => <option key={player.id} value={player.id}>{player.name} ({team.id})</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="text-sm block mb-1">{t('bestBlocker')}</label>
                                <select name="bestBlockerId" value={editedMatch.matchStats?.bestBlockerId || ''} onChange={handleStatChange} className="bg-white/10 p-2 rounded w-full app-select">
                                    <option value="">{t('selectPlayer')}</option>
                                    {allPlayersInMatch.map(({ player, team }) => <option key={player.id} value={player.id}>{player.name} ({team.id})</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="text-sm block mb-1">{t('bestServer')}</label>
                                <select name="bestServerId" value={editedMatch.matchStats?.bestServerId || ''} onChange={handleStatChange} className="bg-white/10 p-2 rounded w-full app-select">
                                    <option value="">{t('selectPlayer')}</option>
                                    {allPlayersInMatch.map(({ player, team }) => <option key={player.id} value={player.id}>{player.name} ({team.id})</option>)}
                                </select>
                            </div>
                        </div>
                    </div>
                    <div className="border-t border-white/10 pt-4">
                        <h4 className="font-semibold mb-2">{t('forfeitRuleTitle')}</h4>
                        <p className="text-xs text-gray-400 mb-2">{t('forfeitRuleNote')}</p>
                        <div className="flex gap-2">
                            <button type="button" onClick={() => handleForfeit(match.team1.id)} className="bg-red-600 text-white font-bold px-3 py-1 rounded text-sm hover:bg-red-500">{t('markAsForfeit', { teamName: match.team1.name })}</button>
                            <button type="button" onClick={() => handleForfeit(match.team2.id)} className="bg-red-600 text-white font-bold px-3 py-1 rounded text-sm hover:bg-red-500">{t('markAsForfeit', { teamName: match.team2.name })}</button>
                        </div>
                    </div>

                    <div className="border-t border-white/10 pt-4">
                        <h4 className="font-semibold mb-2">{t('matchSheet') || 'Match Sheet'}</h4>

                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleFileChange}
                            accept="image/*,.pdf"
                            className="hidden"
                        />

                        <div className="flex flex-wrap gap-3">
                            {!editedMatch.matchSheetPath ? (
                                <button type="button" onClick={handleUploadSheet} className="bg-blue-600 text-white font-bold px-4 py-2 rounded hover:bg-blue-500 flex items-center gap-2">
                                    <CloudArrowUpIcon className="w-5 h-5" /> {t('uploadMatchSheet') || 'Upload Match Sheet'}
                                </button>
                            ) : (
                                <>
                                    <button type="button" onClick={handleViewSheet} className="bg-emerald-600 text-white font-bold px-4 py-2 rounded hover:bg-emerald-500 flex items-center gap-2">
                                        <EyeIcon className="w-5 h-5" /> {t('viewMatchSheet') || 'View Match Sheet'}
                                    </button>
                                    <button type="button" onClick={handleRemoveSheet} className="bg-red-600 text-white font-bold px-4 py-2 rounded hover:bg-red-500 flex items-center gap-2">
                                        <TrashIcon className="w-5 h-5" /> {t('removeMatchSheet') || 'Remove Match Sheet'}
                                    </button>
                                </>
                            )}
                        </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-3">
                        <button type="button" onClick={onClose} className="bg-gray-500 text-white font-bold px-4 py-2 rounded hover:bg-gray-400">{t('cancel')}</button>
                        <button type="submit" className="bg-lime-500 text-black font-bold px-4 py-2 rounded hover:bg-lime-400">{t('saveResult')}</button>
                    </div>
                </form>
            </div>
        </div>
    );
};


// --- LEVEL 1 COMPONENTS ---

const ContentManager: React.FC<{
    league: League;
    onSaveStory: (story: Story) => void;
    onDeleteStory: (storyId: string) => void;
    onSaveVideo: (video: Video) => void;
    onDeleteVideo: (videoId: string) => void;
    onUpdateLeague: (leagueId: string, data: Partial<League>) => void;
}> = ({ league, onSaveStory, onDeleteStory, onSaveVideo, onDeleteVideo, onUpdateLeague }) => {
    const { t } = useTranslation();
    const [activeContentTab, setActiveContentTab] = useState<'articles' | 'videos'>('articles');
    const [editingStory, setEditingStory] = useState<Partial<Story> | null>(null);
    const [editingVideo, setEditingVideo] = useState<Partial<Video> | null>(null);

    // Story Handlers
    const handleSaveStory = (story: Story) => {
        onSaveStory(story);
        setEditingStory(null);
    };
    const handleDeleteStory = (storyId: string) => {
        if (window.confirm(t('confirmDeleteStory'))) {
            if (league.heroStory?.id === storyId) onUpdateLeague(league.id, { heroStory: null });
            onDeleteStory(storyId);
        }
    };
    const handleHeroSelect = (storyId: string) => {
        const selectedStory = league.stories.find(s => s.id === storyId) || null;
        onUpdateLeague(league.id, { heroStory: selectedStory });
    };

    // Video Handlers
    const handleSaveVideo = (video: Video) => {
        onSaveVideo(video);
        setEditingVideo(null);
    };

    const handleDeleteVideo = (videoId: string) => {
        if (window.confirm(t('confirmDeleteVideo'))) {
            onDeleteVideo(videoId);
        }
    };

    const sortedStories = useMemo(() => [...(league.stories || [])].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()), [league.stories]);
    const sortedVideos = useMemo(() => [...(league.videos || [])].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()), [league.videos]);

    return (
        <div>
            <div className="flex gap-2 border-b border-white/10 mb-4">
                <button onClick={() => setActiveContentTab('articles')} className={`py-2 px-4 ${activeContentTab === 'articles' ? 'border-b-2 border-lime-300 text-white' : 'text-gray-400'}`}>{t('articles')}</button>
                <button onClick={() => setActiveContentTab('videos')} className={`py-2 px-4 ${activeContentTab === 'videos' ? 'border-b-2 border-lime-300 text-white' : 'text-gray-400'}`}>{t('videos')}</button>
            </div>

            {activeContentTab === 'articles' && (
                <div className="space-y-4">
                    <div className="flex flex-wrap gap-4 items-center">
                        <button onClick={() => setEditingStory({})} className="bg-lime-500 text-black font-bold px-4 py-2 rounded hover:bg-lime-400">{t('addNewStory')}</button>
                        <div>
                            <label htmlFor="hero-story-select" className="text-sm font-semibold mr-2">{t('selectHeroStory')}:</label>
                            <select id="hero-story-select" value={league.heroStory?.id || ''} onChange={(e) => handleHeroSelect(e.target.value)} className="bg-white/10 p-2 rounded focus:outline-none focus:ring-2 focus:ring-lime-300 app-select">
                                <option value="">{t('noHeroStory')}</option>
                                {sortedStories.map(story => <option key={story.id} value={story.id}>{story.title}</option>)}
                            </select>
                        </div>
                    </div>
                    <div className="max-h-[60vh] overflow-y-auto pr-2 space-y-2">
                        {sortedStories.length > 0 ? sortedStories.map(story => (
                            <div key={story.id} className="bg-white/5 p-3 rounded-lg flex items-center justify-between"><div className="flex items-center gap-4"><img src={story.imageUrl} alt={story.title} className="w-16 h-16 object-cover rounded" /><div><p className="font-bold">{story.title}</p><p className="text-sm text-gray-400">{story.category}</p></div></div><div className="flex gap-2"><button onClick={() => setEditingStory(story)} className="bg-blue-500 px-3 py-1 rounded text-sm hover:bg-blue-400">{t('edit')}</button><button onClick={() => handleDeleteStory(story.id)} className="bg-red-500 px-3 py-1 rounded text-sm hover:bg-red-400">{t('delete')}</button></div></div>
                        )) : <p className="text-center text-gray-400 py-8">{t('noStories')}</p>}
                    </div>
                    {editingStory && <StoryEditForm story={editingStory} onSave={handleSaveStory} onClose={() => setEditingStory(null)} />}
                </div>
            )}

            {activeContentTab === 'videos' && (
                <div className="space-y-4">
                    <button onClick={() => setEditingVideo({})} className="bg-lime-500 text-black font-bold px-4 py-2 rounded hover:bg-lime-400">{t('addNewVideo')}</button>
                    <div className="max-h-[60vh] overflow-y-auto pr-2 space-y-2">
                        {sortedVideos.length > 0 ? sortedVideos.map(video => (
                            <div key={video.id} className="bg-white/5 p-3 rounded-lg flex items-center justify-between"><div className="flex items-center gap-4"><img src={video.imageUrl} alt={video.title} className="w-24 h-14 object-cover rounded" /><div><p className="font-bold">{video.title}</p><p className="text-sm text-gray-400">{t(video.category)}</p></div></div><div className="flex gap-2"><button onClick={() => setEditingVideo(video)} className="bg-blue-500 px-3 py-1 rounded text-sm hover:bg-blue-400">{t('edit')}</button><button onClick={() => handleDeleteVideo(video.id)} className="bg-red-500 px-3 py-1 rounded text-sm hover:bg-red-400">{t('delete')}</button></div></div>
                        )) : <p className="text-center text-gray-400 py-8">No videos added yet.</p>}
                    </div>
                    {editingVideo && <VideoEditForm video={editingVideo} onSave={handleSaveVideo} onClose={() => setEditingVideo(null)} />}
                </div>
            )}
        </div>
    );
};

const PairingManager: React.FC<{
    title: string;
    pairings: Pairing[];
    onPairingsChange: (pairings: Pairing[]) => void;
    groups: LeagueGroup[];
    tournamentType: 'league' | 'groups';
    t: (key: string, options?: { [key: string]: string | number }) => string;
}> = ({ title, pairings, onPairingsChange, groups, tournamentType, t }) => {
    const [newPairing, setNewPairing] = useState<Omit<Pairing, 'id'>>({
        roundName: '',
        rank1: 1,
        fromGroup1Id: 'overall',
        rank2: 2,
        fromGroup2Id: 'overall',
    });

    useEffect(() => {
        if (tournamentType === 'league') {
            setNewPairing(prev => ({ ...prev, fromGroup1Id: 'overall', fromGroup2Id: 'overall' }));
        }
    }, [tournamentType]);

    const handleAddPairing = () => {
        if (!newPairing.roundName.trim() || !newPairing.rank1 || !newPairing.rank2) {
            alert(t('pairingFormError'));
            return;
        }
        const pairingToAdd: Pairing = { id: `pair-${Date.now()}`, ...newPairing };
        onPairingsChange([...pairings, pairingToAdd]);
        // Reset form
        setNewPairing({ roundName: '', rank1: 1, fromGroup1Id: 'overall', rank2: 2, fromGroup2Id: 'overall' });
    };

    const handleDeletePairing = (id: string) => {
        onPairingsChange(pairings.filter(p => p.id !== id));
    };

    const handleNewPairingChange = (field: keyof typeof newPairing, value: string | number) => {
        setNewPairing(prev => ({ ...prev, [field]: value }));
    };

    const groupOptions = useMemo(() => [
        { id: 'overall', name: t('overallRanking') },
        { id: 'best_seconds', name: t('bestSecondsRanking') },
        ...groups,
    ], [groups, t]);

    const getGroupName = (groupId: string | undefined) => {
        if (!groupId || groupId === 'overall') return t('overallRanking');
        if (groupId === 'best_seconds') return t('bestSecondsRanking');
        return groups.find(g => g.id === groupId)?.name || groupId;
    };

    return (
        <div className="bg-black/20 p-3 rounded mt-2">
            <h4 className="font-medium text-sm mb-2">{title}</h4>
            <div className="space-y-2 mb-4 max-h-40 overflow-y-auto pr-2">
                {pairings.length > 0 ? pairings.map(p => (
                    <div key={p.id} className="bg-white/5 p-2 rounded flex justify-between items-center text-sm">
                        <div>
                            <p className="font-semibold">{p.roundName}</p>
                            <p className="text-xs text-gray-300">
                                {t('pairingDisplay', {
                                    rank1: p.rank1,
                                    group1: getGroupName(p.fromGroup1Id),
                                    rank2: p.rank2,
                                    group2: getGroupName(p.fromGroup2Id),
                                })}
                            </p>
                        </div>
                        <button type="button" onClick={() => handleDeletePairing(p.id)} className="bg-red-500 text-white font-bold px-2 py-1 rounded text-xs hover:bg-red-400">
                            {t('delete')}
                        </button>
                    </div>
                )) : <p className="text-xs text-gray-400 text-center py-2">{t('noPairingsDefined')}</p>}
            </div>

            {/* Add form */}
            <div className="space-y-2 border-t border-white/10 pt-3">
                <h5 className="text-xs font-semibold uppercase">{t('addPairing')}</h5>
                <input
                    type="text"
                    placeholder={t('roundName')}
                    value={newPairing.roundName}
                    onChange={(e) => handleNewPairingChange('roundName', e.target.value)}
                    className="bg-white/10 p-2 rounded w-full text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                    {/* Team 1 */}
                    <div className="bg-black/20 p-2 rounded">
                        <p className="text-xs font-semibold mb-1">Team 1 ({t('ranks')})</p>
                        <div className="flex gap-1">
                            <input type="number" min="1" value={newPairing.rank1} onChange={e => handleNewPairingChange('rank1', parseInt(e.target.value, 10) || 1)} className="bg-white/10 p-1 rounded w-1/3 text-sm" />
                            <select value={newPairing.fromGroup1Id} onChange={e => handleNewPairingChange('fromGroup1Id', e.target.value)} disabled={tournamentType === 'league'} className="app-select bg-white/10 p-1 rounded w-2/3 text-xs">
                                {tournamentType === 'league'
                                    ? <option value="overall">{t('overallRanking')}</option>
                                    : groupOptions.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                            </select>
                        </div>
                    </div>
                    {/* Team 2 */}
                    <div className="bg-black/20 p-2 rounded">
                        <p className="text-xs font-semibold mb-1">Team 2 ({t('ranks')})</p>
                        <div className="flex gap-1">
                            <input type="number" min="1" value={newPairing.rank2} onChange={e => handleNewPairingChange('rank2', parseInt(e.target.value, 10) || 1)} className="bg-white/10 p-1 rounded w-1/3 text-sm" />
                            <select value={newPairing.fromGroup2Id} onChange={e => handleNewPairingChange('fromGroup2Id', e.target.value)} disabled={tournamentType === 'league'} className="app-select bg-white/10 p-1 rounded w-2/3 text-xs">
                                {tournamentType === 'league'
                                    ? <option value="overall">{t('overallRanking')}</option>
                                    : groupOptions.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                            </select>
                        </div>
                    </div>
                </div>
                <button type="button" onClick={handleAddPairing} className="w-full bg-lime-500 text-black font-bold py-1 rounded text-sm hover:bg-lime-400 mt-2">{t('addPairing')}</button>
            </div>
        </div>
    );
};


const LeagueEditForm: React.FC<{ league: Partial<League>, onSave: (league: League) => void, onClose: () => void, teamsInLeague: Team[] }> = ({ league: initialLeague, onSave, onClose, teamsInLeague }) => {
    const { t } = useTranslation();
    const [league, setLeague] = useState<Partial<League>>({
        gender: Gender.Men,
        sportType: SportType.Indoor,
        category: CompetitionCategory.LeaguesAndCups,
        matchFormat: 'bestOf5',
        tournamentType: 'groups',
        roundRobinType: 'single',
        playoffTeamCount: 8,
        relegationTeamCount: 0,
        playoffType: 'direct',
        relegationType: 'direct',
        ...initialLeague,
        groups: initialLeague.groups ? JSON.parse(JSON.stringify(initialLeague.groups)) : [],
        playoffGroups: initialLeague.playoffGroups ? JSON.parse(JSON.stringify(initialLeague.playoffGroups)) : [],
        relegationGroups: initialLeague.relegationGroups ? JSON.parse(JSON.stringify(initialLeague.relegationGroups)) : [],
    });

    useEffect(() => {
        if (league.category === CompetitionCategory.BeachVolleyball) {
            setLeague(prev => ({
                ...prev,
                sportType: SportType.Beach,
                matchFormat: 'bestOf3',
            }));
        } else {
            setLeague(prev => ({
                ...prev,
                sportType: SportType.Indoor,
            }));
        }
    }, [league.category]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setLeague(prev => ({ ...prev, [name]: value }));
    };

    const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setLeague(prev => ({ ...prev, [name]: parseInt(value, 10) || 0 }));
    };

    const handleImageChange = (
        urlField: keyof League,
        idField: keyof League,
        payload: { imageId: string | null; previewUrl: string | null }
    ) => {
        setLeague(prev => ({
            ...prev,
            [urlField]: payload.previewUrl,
            [idField]: payload.imageId,
        }));
    };

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        if (!league.name?.trim()) { alert(t('leagueName') + ' is required.'); return; }

        const fullLeague: League = {
            id: league.id || `l-${Date.now()}`,
            name: league.name,
            logoUrl: league.logoUrl || null,
            federationLogoUrl: league.federationLogoUrl || null,
            programmingCommitteeStampUrl: league.programmingCommitteeStampUrl || null,
            refereesCommitteeStampUrl: league.refereesCommitteeStampUrl || null,
            logoImageId: (league as any).logoImageId || null,
            federationLogoImageId: (league as any).federationLogoImageId || null,
            programmingCommitteeStampImageId: (league as any).programmingCommitteeStampImageId || null,
            refereesCommitteeStampImageId: (league as any).refereesCommitteeStampImageId || null,
            themeColor: league.themeColor || '#3d2c8d', secondaryThemeColor: league.secondaryThemeColor || '#0d1e8c',
            gender: league.gender || Gender.Men,
            sportType: league.sportType || SportType.Indoor,
            category: league.category || CompetitionCategory.LeaguesAndCups,
            matchFormat: league.matchFormat || 'bestOf5', groups: league.groups || [],
            teams: league.teams || {}, matches: league.matches || [], stories: league.stories || [], videos: league.videos || [],
            heroStory: league.heroStory || null,
            tournamentType: league.tournamentType || 'groups', roundRobinType: league.roundRobinType || 'single',
            playoffTeamCount: league.playoffTeamCount ?? 8, relegationTeamCount: league.relegationTeamCount ?? 0,
            playoffType: league.playoffType || 'direct', relegationType: league.relegationType || 'direct',
            playoffGroups: league.playoffGroups || [], relegationGroups: league.relegationGroups || [],
            playoffPairings: league.playoffPairings || [], relegationPairings: league.relegationPairings || [],
            subsequentPlayoffPairings: league.subsequentPlayoffPairings || [], subsequentRelegationPairings: league.subsequentRelegationPairings || [],
        };
        onSave(fullLeague);
    };

    const addGroup = () => setLeague(prev => ({ ...prev, groups: [...(prev.groups || []), { id: `g-${Date.now()}`, name: '', teamIds: [] }] }));
    const updateGroup = (id: string, name: string) => setLeague(prev => ({ ...prev, groups: prev.groups?.map(g => g.id === id ? { ...g, name } : g) }));
    const removeGroup = (id: string) => setLeague(prev => ({ ...prev, groups: prev.groups?.filter(g => g.id !== id) }));
    const toggleTeamInGroup = (groupId: string, teamId: string) => {
        setLeague(prev => ({
            ...prev, groups: prev.groups?.map(g => {
                if (g.id === groupId) {
                    const teamIds = g.teamIds.includes(teamId) ? g.teamIds.filter(id => id !== teamId) : [...g.teamIds, teamId];
                    return { ...g, teamIds };
                }
                return g;
            })
        }));
    };

    const addPlayoffGroup = () => setLeague(prev => ({ ...prev, playoffGroups: [...(prev.playoffGroups || []), { id: `pg-${Date.now()}`, name: '', teamIds: [] }] }));
    const updatePlayoffGroup = (id: string, name: string) => setLeague(prev => ({ ...prev, playoffGroups: prev.playoffGroups?.map(g => g.id === id ? { ...g, name } : g) }));
    const removePlayoffGroup = (id: string) => setLeague(prev => ({ ...prev, playoffGroups: prev.playoffGroups?.filter(g => g.id !== id) }));

    const addRelegationGroup = () => setLeague(prev => ({ ...prev, relegationGroups: [...(prev.relegationGroups || []), { id: `rg-${Date.now()}`, name: '', teamIds: [] }] }));
    const updateRelegationGroup = (id: string, name: string) => setLeague(prev => ({ ...prev, relegationGroups: prev.relegationGroups?.map(g => g.id === id ? { ...g, name } : g) }));
    const removeRelegationGroup = (id: string) => setLeague(prev => ({ ...prev, relegationGroups: prev.relegationGroups?.filter(g => g.id !== id) }));


    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60] p-4" onClick={onClose}>
            <div className="bg-gradient-to-br from-[#1a0c4b] to-[#0d1e8c] text-white rounded-lg shadow-2xl w-full max-w-4xl flex flex-col border border-white/20 max-h-[90vh]" onClick={e => e.stopPropagation()}>
                <header className="flex justify-between items-center p-4 border-b border-white/10">
                    <h2 className="text-xl font-bold">{initialLeague.id ? t('editLeague') : t('addNewLeague')}</h2>
                    <button onClick={onClose} className="text-2xl hover:text-red-500 transition-colors">&times;</button>
                </header>
                <form onSubmit={handleSave} className="p-4 space-y-4 overflow-y-auto">
                    <details open className="bg-white/5 p-3 rounded-lg">
                        <summary className="font-semibold cursor-pointer">{t('general')}</summary>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3">
                            <input name="name" value={league.name || ''} onChange={handleInputChange} placeholder={t('leagueName')} required className="md:col-span-2 bg-white/10 p-2 rounded w-full" />
                            <div>
                                <label className="text-sm block mb-1">{t('leagueCategory')}</label>
                                <select name="category" value={league.category} onChange={handleInputChange} className="app-select bg-white/10 p-2 rounded w-full">
                                    <option value={CompetitionCategory.NationalTeams}>{t('nationalTeams')}</option>
                                    <option value={CompetitionCategory.LeaguesAndCups}>{t('leaguesAndCups')}</option>
                                    <option value={CompetitionCategory.BeachVolleyball}>{t('beachVolleyball')}</option>
                                    <option value={CompetitionCategory.Youth}>{t('youth')}</option>
                                </select>
                            </div>
                            <select name="gender" value={league.gender} onChange={handleInputChange} className="app-select bg-white/10 p-2 rounded w-full"><option value={Gender.Men}>{t('men')}</option><option value={Gender.Women}>{t('women')}</option><option value={Gender.Boys}>{t('boys')}</option><option value={Gender.Girls}>{t('girls')}</option></select>
                            <div>
                                <label className="text-sm block mb-1">{t('sportType')}</label>
                                <select name="sportType" value={league.sportType} onChange={handleInputChange} disabled className="app-select bg-white/10 p-2 rounded w-full disabled:opacity-50"><option value={SportType.Indoor}>{t('indoorVolleyball')}</option><option value={SportType.Beach}>{t('beachVolleyball')}</option></select>
                            </div>
                            <div>
                                <label className="text-sm block mb-1">{t('matchFormat')}</label>
                                <select name="matchFormat" value={league.matchFormat} onChange={handleInputChange} disabled={league.category === CompetitionCategory.BeachVolleyball} className="app-select bg-white/10 p-2 rounded w-full disabled:opacity-50"><option value="bestOf5">{t('bestOf5')}</option><option value="bestOf3">{t('bestOf3')}</option></select>
                            </div>
                        </div>
                    </details>
                    <details className="bg-white/5 p-3 rounded-lg">
                        <summary className="font-semibold cursor-pointer">Branding & Appearance</summary>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3">
                            <div className="flex items-center gap-2"><label>{t('themeColor')}</label><input type="color" name="themeColor" value={league.themeColor || '#3d2c8d'} onChange={handleInputChange} className="bg-transparent" /></div>
                            <div className="flex items-center gap-2"><label>{t('secondaryThemeColor')}</label><input type="color" name="secondaryThemeColor" value={league.secondaryThemeColor || '#0d1e8c'} onChange={handleInputChange} className="bg-transparent" /></div>
                            <ImageUploadIdb
                                label={t('leagueLogo')}
                                imageUrl={league.logoUrl || null}
                                imageId={(league as any).logoImageId || null}
                                onImageChange={(payload) => handleImageChange('logoUrl' as any, 'logoImageId' as any, payload)}
                            />
                            <ImageUploadIdb
                                label={t('federationLogo')}
                                imageUrl={league.federationLogoUrl || null}
                                imageId={(league as any).federationLogoImageId || null}
                                onImageChange={(payload) => handleImageChange('federationLogoUrl' as any, 'federationLogoImageId' as any, payload)}
                            />
                            <ImageUploadIdb
                                label={t('programmingCommitteeStamp')}
                                imageUrl={league.programmingCommitteeStampUrl || null}
                                imageId={(league as any).programmingCommitteeStampImageId || null}
                                onImageChange={(payload) => handleImageChange('programmingCommitteeStampUrl' as any, 'programmingCommitteeStampImageId' as any, payload)}
                            />
                            <ImageUploadIdb
                                label={t('refereesCommitteeStamp')}
                                imageUrl={league.refereesCommitteeStampUrl || null}
                                imageId={(league as any).refereesCommitteeStampImageId || null}
                                onImageChange={(payload) => handleImageChange('refereesCommitteeStampUrl' as any, 'refereesCommitteeStampImageId' as any, payload)}
                            />
                        </div>
                    </details>
                    <details className="bg-white/5 p-3 rounded-lg">
                        <summary className="font-semibold cursor-pointer">{t('tournamentStructure')}</summary>
                        <div className="pt-3 space-y-4">
                            <div>
                                <h4 className="font-medium text-sm mb-1">{t('tournamentStructure')}</h4>
                                <div className="flex gap-4"><label><input type="radio" name="tournamentType" value="league" checked={league.tournamentType === 'league'} onChange={handleInputChange} /> {t('singleLeagueTable')}</label><label><input type="radio" name="tournamentType" value="groups" checked={league.tournamentType === 'groups'} onChange={handleInputChange} /> {t('groups')}</label></div>
                            </div>
                            {league.tournamentType === 'groups' && (
                                <div className="bg-black/20 p-3 rounded">
                                    <h4 className="font-medium text-sm mb-2">{t('groups')}</h4>
                                    {league.groups?.map(g => (
                                        <div key={g.id} className="mb-2"><input value={g.name} onChange={e => updateGroup(g.id, e.target.value)} placeholder="Group Name" className="bg-white/10 p-1 rounded" /><button type="button" onClick={() => removeGroup(g.id)} className="ml-2 text-red-400">X</button></div>
                                    ))}
                                    <button type="button" onClick={addGroup} className="text-lime-300 text-sm">{t('addGroup')}</button>
                                </div>
                            )}
                            {league.tournamentType === 'groups' && teamsInLeague.length > 0 && league.groups && league.groups.length > 0 && (
                                <div className="bg-black/20 p-3 rounded grid grid-cols-2 gap-4">
                                    {league.groups.map(g => {
                                        // Pre-calculate teams assigned to other groups
                                        const assignedElsewhere = new Set<string>();
                                        (league.groups || []).forEach(otherGroup => {
                                            if (otherGroup.id !== g.id) {
                                                otherGroup.teamIds.forEach(teamId => assignedElsewhere.add(teamId));
                                            }
                                        });

                                        return (
                                            <div key={g.id}>
                                                <h4 className="font-medium text-sm mb-1">{g.name}</h4>
                                                <div className="max-h-32 overflow-y-auto pr-2">
                                                    {teamsInLeague.map(t => {
                                                        const isAssignedToCurrentGroup = g.teamIds.includes(t.id);
                                                        const isAssignedToAnotherGroup = assignedElsewhere.has(t.id);

                                                        return (
                                                            <div key={t.id}>
                                                                <label className={`text-sm flex items-center gap-2 ${isAssignedToAnotherGroup ? 'text-gray-500 cursor-not-allowed' : 'cursor-pointer'}`}>
                                                                    <input
                                                                        type="checkbox"
                                                                        checked={isAssignedToCurrentGroup}
                                                                        onChange={() => toggleTeamInGroup(g.id, t.id)}
                                                                        disabled={isAssignedToAnotherGroup}
                                                                        className="form-checkbox bg-transparent border-gray-500 text-lime-400 focus:ring-lime-500 h-4 w-4 disabled:opacity-50 disabled:cursor-not-allowed"
                                                                    />
                                                                    {t.name}
                                                                </label>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                            <div>
                                <h4 className="font-medium text-sm mb-1">{t('roundRobinType')}</h4>
                                <div className="flex gap-4"><label><input type="radio" name="roundRobinType" value="single" checked={league.roundRobinType === 'single'} onChange={handleInputChange} /> {t('singleRound')}</label><label><input type="radio" name="roundRobinType" value="double" checked={league.roundRobinType === 'double'} onChange={handleInputChange} /> {t('doubleRound')}</label></div>
                            </div>
                        </div>
                    </details>
                    <details className="bg-white/5 p-3 rounded-lg">
                        <summary className="font-semibold cursor-pointer">Knockout Phase</summary>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3">
                            <div><label className="text-sm block mb-1">{t('playoffTeams')}</label><input type="number" name="playoffTeamCount" value={league.playoffTeamCount || 0} onChange={handleNumberChange} className="bg-white/10 p-2 rounded w-full" /></div>
                            <div><label className="text-sm block mb-1">{t('relegationTeams')}</label><input type="number" name="relegationTeamCount" value={league.relegationTeamCount || 0} onChange={handleNumberChange} className="bg-white/10 p-2 rounded w-full" /></div>
                        </div>
                        <div className="pt-4 space-y-4">
                            <div className="bg-black/20 p-3 rounded">
                                <h4 className="font-medium text-sm mb-1">{t('playoffFormat')}</h4>
                                <div className="flex gap-4"><label><input type="radio" name="playoffType" value="direct" checked={league.playoffType === 'direct'} onChange={handleInputChange} /> {t('directKnockout')}</label><label><input type="radio" name="playoffType" value="groups" checked={league.playoffType === 'groups'} onChange={handleInputChange} /> {t('groupStage')}</label></div>
                                {league.playoffType === 'direct' && (
                                    <PairingManager
                                        title={t('playoffPairings')}
                                        pairings={league.playoffPairings || []}
                                        onPairingsChange={(newPairings) => setLeague(prev => ({ ...prev, playoffPairings: newPairings }))}
                                        groups={league.groups || []}
                                        tournamentType={league.tournamentType || 'groups'}
                                        t={t}
                                    />
                                )}
                                {league.playoffType === 'groups' && (
                                    <div className="mt-2 pl-4 border-l-2 border-lime-500/50">
                                        <h5 className="font-medium text-xs mb-2 text-gray-300">{t('groups')}</h5>
                                        {league.playoffGroups?.map(g => (
                                            <div key={g.id} className="mb-2 flex items-center gap-2"><input value={g.name} onChange={e => updatePlayoffGroup(g.id, e.target.value)} placeholder="Group Name" className="bg-white/10 p-1 rounded w-full" /><button type="button" onClick={() => removePlayoffGroup(g.id)} className="text-red-400 font-bold text-lg leading-none">×</button></div>
                                        ))}
                                        <button type="button" onClick={addPlayoffGroup} className="text-lime-300 text-sm hover:underline">{t('addGroup')}</button>
                                    </div>
                                )}
                            </div>
                            <div className="bg-black/20 p-3 rounded">
                                <h4 className="font-medium text-sm mb-1">{t('relegationFormat')}</h4>
                                <div className="flex gap-4"><label><input type="radio" name="relegationType" value="direct" checked={league.relegationType === 'direct'} onChange={handleInputChange} /> {t('directKnockout')}</label><label><input type="radio" name="relegationType" value="groups" checked={league.relegationType === 'groups'} onChange={handleInputChange} /> {t('groupStage')}</label></div>
                                {league.relegationType === 'direct' && (
                                    <PairingManager
                                        title={t('relegationPairings')}
                                        pairings={league.relegationPairings || []}
                                        onPairingsChange={(newPairings) => setLeague(prev => ({ ...prev, relegationPairings: newPairings }))}
                                        groups={league.groups || []}
                                        tournamentType={league.tournamentType || 'groups'}
                                        t={t}
                                    />
                                )}
                                {league.relegationType === 'groups' && (
                                    <div className="mt-2 pl-4 border-l-2 border-red-500/50">
                                        <h5 className="font-medium text-xs mb-2 text-gray-300">{t('groups')}</h5>
                                        {league.relegationGroups?.map(g => (
                                            <div key={g.id} className="mb-2 flex items-center gap-2"><input value={g.name} onChange={e => updateRelegationGroup(g.id, e.target.value)} placeholder="Group Name" className="bg-white/10 p-1 rounded w-full" /><button type="button" onClick={() => removeRelegationGroup(g.id)} className="text-red-400 font-bold text-lg leading-none">×</button></div>
                                        ))}
                                        <button type="button" onClick={addRelegationGroup} className="text-lime-300 text-sm hover:underline">{t('addGroup')}</button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </details>

                    <div className="flex justify-end gap-2 pt-3">
                        <button type="button" onClick={onClose} className="bg-gray-500 text-white font-bold px-4 py-2 rounded hover:bg-gray-400">{t('cancel')}</button>
                        <button type="submit" className="bg-lime-500 text-black font-bold px-4 py-2 rounded hover:bg-lime-400">{t('saveLeague')}</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const MatchEditModal: React.FC<{
    match: Partial<Match>;
    league: League;
    referees: Referee[];
    onSave: (match: Match) => void;
    onClose: () => void;
    allMatches: Match[];
}> = ({ match, league, referees, onSave, onClose, allMatches }) => {
    const { t } = useTranslation();
    const { currentUser } = useAuth();
    const isRC = currentUser?.role === UserRole.RefereeCommittee;
    const isNewMatch = !match.id || match.id === 0;

    const [editedMatch, setEditedMatch] = useState<Partial<Match>>(() => ({
        date: new Date().toISOString().substring(0, 16),
        gender: league.gender,
        phase: 'Regular Season',
        round: '',
        location: '',
        team1: undefined,
        team2: undefined,
        team1Sets: 0,
        team2Sets: 0,
        team1Scores: [],
        team2Scores: [],
        isFinal: false,
        assignedReferees: { lines: [] },
        postponed: false,
        ...match,
    }));

    const teams = Object.values(league.teams) as Team[];

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editedMatch.team1?.id || !editedMatch.team2?.id) {
            alert(t('selectBothTeams'));
            return;
        }
        if (editedMatch.team1.id === editedMatch.team2.id) {
            alert('Home and away teams cannot be the same.');
            return;
        }
        const matchToSave = { ...editedMatch };
        if (matchToSave.assignedReferees) {
            matchToSave.assignedReferees.lines = matchToSave.assignedReferees.lines.filter(id => id);
        }
        onSave(matchToSave as Match);
    };

    const handlePostpone = () => {
        const isPostponing = !editedMatch.postponed;
        const matchToSave: Partial<Match> = {
            ...editedMatch,
            postponed: isPostponing,
            isFinal: isPostponing ? false : (editedMatch.isFinal || false),
        };
        onSave(matchToSave as Match);
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setEditedMatch(prev => ({ ...prev, [name]: value }));
    };

    const handleTeamChange = (teamKey: 'team1' | 'team2', teamId: string) => {
        const team = league.teams[teamId];
        setEditedMatch(prev => ({ ...prev, [teamKey]: team }));
    };

    const handleRefereeChange = (role: 'main' | 'assistant1' | 'table', refereeId: string) => {
        const { conflict, message, type } = checkForConflicts(refereeId, role, editedMatch, allMatches, t);
        if (conflict && type === 'error') {
            alert(message);
            return;
        }
        setEditedMatch(prev => {
            const newAssigned = { ...(prev?.assignedReferees || { lines: [] }) };
            newAssigned[role] = refereeId || undefined;
            return { ...prev, assignedReferees: newAssigned };
        });
        if (conflict && type === 'warning') {
            alert(message);
        }
    };

    const handleLineJudgeChange = (index: number, refereeId: string) => {
        const { conflict, message, type } = checkForConflicts(refereeId, `lines.${index}`, editedMatch, allMatches, t);
        if (conflict && type === 'error') {
            alert(message);
            return;
        }
        setEditedMatch(prev => {
            const newLines = [...(prev?.assignedReferees?.lines || [])];
            newLines[index] = refereeId;
            return {
                ...prev,
                assignedReferees: { ...(prev?.assignedReferees || { lines: [] }), lines: newLines }
            };
        });
        if (conflict && type === 'warning') {
            alert(message);
        }
    };

    const team1Conflict = useMemo(() =>
        editedMatch.team1?.id ? checkTeamConflicts(editedMatch.team1.id, editedMatch, allMatches, t) : { conflict: false, message: '' },
        [editedMatch.team1, editedMatch.date, allMatches, t]);

    const team2Conflict = useMemo(() =>
        editedMatch.team2?.id ? checkTeamConflicts(editedMatch.team2.id, editedMatch, allMatches, t) : { conflict: false, message: '' },
        [editedMatch.team2, editedMatch.date, allMatches, t]);

    const mainRefereeConflict = useMemo(() =>
        editedMatch.assignedReferees?.main ? checkForConflicts(editedMatch.assignedReferees.main, 'main', editedMatch, allMatches, t) : { conflict: false, message: '' },
        [editedMatch.assignedReferees?.main, editedMatch.date, allMatches, t]);

    const assistant1RefereeConflict = useMemo(() =>
        editedMatch.assignedReferees?.assistant1 ? checkForConflicts(editedMatch.assignedReferees.assistant1, 'assistant1', editedMatch, allMatches, t) : { conflict: false, message: '' },
        [editedMatch.assignedReferees?.assistant1, editedMatch.date, allMatches, t]);

    const tableRefereeConflict = useMemo(() =>
        editedMatch.assignedReferees?.table ? checkForConflicts(editedMatch.assignedReferees.table, 'table', editedMatch, allMatches, t) : { conflict: false, message: '' },
        [editedMatch.assignedReferees?.table, editedMatch.date, allMatches, t]);

    const addLineJudge = () => {
        setEditedMatch(prev => ({
            ...prev,
            assignedReferees: { ...(prev?.assignedReferees || { lines: [] }), lines: [...(prev?.assignedReferees?.lines || []), ''] }
        }));
    };

    const removeLineJudge = (index: number) => {
        setEditedMatch(prev => {
            const newLines = [...(prev?.assignedReferees?.lines || [])];
            newLines.splice(index, 1);
            return { ...prev, assignedReferees: { ...(prev?.assignedReferees || { lines: [] }), lines: newLines } };
        });
    };

    const uniquePhases = [...new Set(league.matches.map(m => m.phase))];

    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60] p-4" onClick={onClose}>
            <div className="bg-gradient-to-br from-[#1a0c4b] to-[#0d1e8c] text-white rounded-lg shadow-2xl w-full max-w-3xl flex flex-col border border-white/20 max-h-[90vh]" onClick={e => e.stopPropagation()}>
                <header className="flex justify-between items-center p-4 border-b border-white/10">
                    <h2 className="text-xl font-bold">{match.id ? t('editSchedule') : t('scheduleNewMatch')}</h2>
                    <button onClick={onClose} className="text-2xl hover:text-red-500 transition-colors">&times;</button>
                </header>
                <form onSubmit={handleSave} className="p-4 space-y-3 overflow-y-auto">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                            <label className="text-sm font-semibold block mb-1">{t('date')}</label>
                            <input type="datetime-local" name="date" value={editedMatch.date ? editedMatch.date.substring(0, 16) : ''} onChange={handleInputChange} required disabled={isRC} className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300 disabled:opacity-50" />
                        </div>
                        <div>
                            <label className="text-sm font-semibold block mb-1">{t('selectPhase')}</label>
                            <input list="phases" name="phase" value={editedMatch.phase || ''} onChange={handleInputChange} required disabled={!isNewMatch || isRC} className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300 disabled:opacity-50 disabled:cursor-not-allowed" />
                            <datalist id="phases">
                                {uniquePhases.map(p => <option key={p} value={p} />)}
                            </datalist>
                        </div>
                        <div>
                            <label className="text-sm font-semibold block mb-1">{t('round')}</label>
                            <input type="text" name="round" value={editedMatch.round || ''} onChange={handleInputChange} required className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300 disabled:opacity-50 disabled:cursor-not-allowed" disabled={!isNewMatch || isRC} />
                            {!isNewMatch && <p className="text-xs text-yellow-400 mt-1">{t('roundCannotBeChanged')}</p>}
                        </div>
                        <div>
                            <label className="text-sm font-semibold block mb-1">{t('location')}</label>
                            <input type="text" name="location" value={editedMatch.location || ''} onChange={handleInputChange} required disabled={isRC} className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300 disabled:opacity-50" />
                            <button type="button" onClick={() => { if (editedMatch.team1?.homeVenue) { setEditedMatch(prev => ({ ...prev, location: editedMatch.team1?.homeVenue })); } }} disabled={isRC} className="text-xs text-lime-300 hover:underline mt-1 disabled:opacity-50">{t('autofillVenue')}</button>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                            <label className="text-sm font-semibold block mb-1">{t('homeTeam')}</label>
                            <select value={editedMatch.team1?.id || ''} onChange={e => handleTeamChange('team1', e.target.value)} required disabled={!isNewMatch || isRC} className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300 app-select disabled:opacity-50 disabled:cursor-not-allowed">
                                <option value="">{t('selectTeam')}</option>
                                {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                            </select>
                            {team1Conflict.conflict && (
                                <p className={`text-[10px] mt-1 p-1 rounded flex items-center gap-1 ${team1Conflict.type === 'error' ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-400'}`}>
                                    <ShieldExclamationIcon className="w-3 h-3 flex-shrink-0" />
                                    {team1Conflict.message}
                                </p>
                            )}
                        </div>
                        <div>
                            <label className="text-sm font-semibold block mb-1">{t('awayTeam')}</label>
                            <select value={editedMatch.team2?.id || ''} onChange={e => handleTeamChange('team2', e.target.value)} required disabled={!isNewMatch || isRC} className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300 app-select disabled:opacity-50 disabled:cursor-not-allowed">
                                <option value="">{t('selectTeam')}</option>
                                {teams.filter(t => t.id !== editedMatch.team1?.id).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                            </select>
                            {team2Conflict.conflict && (
                                <p className={`text-[10px] mt-1 p-1 rounded flex items-center gap-1 ${team2Conflict.type === 'error' ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-400'}`}>
                                    <ShieldExclamationIcon className="w-3 h-3 flex-shrink-0" />
                                    {team2Conflict.message}
                                </p>
                            )}
                        </div>
                        {!isNewMatch && (
                            <div className="md:col-span-2">
                                <p className="text-xs text-yellow-400 mt-1">{t('teamsCannotBeChanged')}</p>
                            </div>
                        )}
                    </div>

                    <div className="space-y-2 border-t border-white/10 pt-3">
                        <h4 className="font-semibold">{t('matchOfficials')}</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                                <RefereeSelector label={t('mainReferee')} value={editedMatch.assignedReferees?.main} onChange={(id) => handleRefereeChange('main', id)} referees={referees} t={t} />
                                {mainRefereeConflict.conflict && (
                                    <p className={`text-[10px] mt-1 p-1 rounded flex items-center gap-1 ${mainRefereeConflict.type === 'error' ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-400'}`}>
                                        <ShieldExclamationIcon className="w-3 h-3 flex-shrink-0" />
                                        {mainRefereeConflict.message}
                                    </p>
                                )}
                            </div>
                            <div>
                                <RefereeSelector label={t('assistantReferee1')} value={editedMatch.assignedReferees?.assistant1} onChange={(id) => handleRefereeChange('assistant1', id)} referees={referees} t={t} />
                                {assistant1RefereeConflict.conflict && (
                                    <p className={`text-[10px] mt-1 p-1 rounded flex items-center gap-1 ${assistant1RefereeConflict.type === 'error' ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-400'}`}>
                                        <ShieldExclamationIcon className="w-3 h-3 flex-shrink-0" />
                                        {assistant1RefereeConflict.message}
                                    </p>
                                )}
                            </div>
                            <div>
                                <RefereeSelector label={t('tableOfficial')} value={editedMatch.assignedReferees?.table} onChange={(id) => handleRefereeChange('table', id)} referees={referees} t={t} />
                                {tableRefereeConflict.conflict && (
                                    <p className={`text-[10px] mt-1 p-1 rounded flex items-center gap-1 ${tableRefereeConflict.type === 'error' ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-400'}`}>
                                        <ShieldExclamationIcon className="w-3 h-3 flex-shrink-0" />
                                        {tableRefereeConflict.message}
                                    </p>
                                )}
                            </div>
                        </div>
                        <div>
                            <label className="text-sm font-semibold block mb-1">{t('lineJudge')}</label>
                            {(editedMatch.assignedReferees?.lines || []).map((lineRefId, index) => (
                                <div key={index} className="flex items-center gap-2 mb-2">
                                    <div className="flex-grow">
                                        <RefereeSelector value={lineRefId} onChange={(id) => handleLineJudgeChange(index, id)} referees={referees} t={t} />
                                    </div>
                                    <button type="button" onClick={() => removeLineJudge(index)} className="bg-red-500 p-2 rounded text-xs leading-none">X</button>
                                </div>
                            ))}
                            <button type="button" onClick={addLineJudge} className="text-lime-300 text-sm hover:underline">{t('addLineJudge')}</button>
                        </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-3 items-center">
                        <div className="flex-grow">
                            {!!match.id && (
                                <button
                                    type="button"
                                    onClick={handlePostpone}
                                    disabled={isRC}
                                    className={`font-bold px-4 py-2 rounded transition-colors ${editedMatch.postponed ? "bg-green-600 text-white hover:bg-green-500" : "bg-orange-500 text-white hover:bg-orange-400"} disabled:opacity-50`}
                                >
                                    {editedMatch.postponed ? t('reschedule') : t('postpone')}
                                </button>
                            )}
                        </div>
                        <button type="button" onClick={onClose} className="bg-gray-500 text-white font-bold px-4 py-2 rounded hover:bg-gray-400">{t('cancel')}</button>
                        <button type="submit" className="bg-lime-500 text-black font-bold px-4 py-2 rounded hover:bg-lime-400">{t('saveSchedule')}</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const PlayerManager: React.FC<{
    team: Team;
    league: League;
    onBack: () => void;
    onSavePlayer: (player: Player) => void;
    onDeletePlayer: (playerId: string) => void;
}> = ({ team, league, onBack, onSavePlayer, onDeletePlayer }) => {
    const { t } = useTranslation();
    const [editingPlayer, setEditingPlayer] = useState<Partial<Player> | null>(null);

    const players = useMemo(() => {
        return (Object.values(team.players || {}) as Player[]).sort((a, b) => {
            const numA = a.jerseyNumber === '' ? 999 : Number(a.jerseyNumber);
            const numB = b.jerseyNumber === '' ? 999 : Number(b.jerseyNumber);
            return numA - numB;
        });
    }, [team.players]);

    const handleSaveAndClose = (player: Player) => {
        onSavePlayer(player);
        setEditingPlayer(null);
    };

    const handleDelete = (playerId: string) => {
        if (window.confirm(t('areYouSure'))) {
            onDeletePlayer(playerId);
        }
    };

    const canAddPlayer = league.sportType !== SportType.Beach || players.length < 2;

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-semibold">{t('managePlayersFor')} <span className="text-lime-300">{team.name}</span></h3>
                <button onClick={onBack} className="bg-gray-500 text-white font-bold px-4 py-2 rounded hover:bg-gray-400 text-sm">{t('backToTeams')}</button>
            </div>
            <button onClick={() => setEditingPlayer({})} disabled={!canAddPlayer} className="bg-lime-500 text-black font-bold px-4 py-2 rounded hover:bg-lime-400 mb-4 disabled:bg-gray-500 disabled:cursor-not-allowed">{t('addNewPlayer')}</button>

            <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-2">
                {players.length > 0 ? players.map(player => (
                    <div key={player.id} className="bg-white/5 p-3 rounded-lg flex justify-between items-center">
                        <div className="flex items-center gap-3">
                            {player.photoUrl ? <img src={player.photoUrl} alt={player.name} className="w-10 h-10 rounded-full object-cover" /> : <ShieldExclamationIcon className="w-10 h-10 text-gray-500" />}
                            <div>
                                <span className="font-bold">{player.name} (#{player.jerseyNumber})</span>
                                <p className="text-sm text-gray-400">{player.position}</p>
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <button onClick={() => setEditingPlayer(player)} className="bg-blue-500 px-3 py-1 rounded text-sm hover:bg-blue-400">{t('edit')}</button>
                            <button onClick={() => handleDelete(player.id)} className="bg-red-500 px-3 py-1 rounded text-sm hover:bg-red-400">{t('delete')}</button>
                        </div>
                    </div>
                )) : <p className="text-center text-gray-400 py-8">{t('noPlayersFound')}</p>}
            </div>
            {editingPlayer && <PlayerEditForm player={editingPlayer} onSave={handleSaveAndClose} onClose={() => setEditingPlayer(null)} sportType={league.sportType} />}
        </div>
    );
};


const RefereeEditForm: React.FC<{
    referee: Partial<Referee>;
    onSave: (referee: Referee) => void;
    onClose: () => void;
    existingNames: string[];
}> = ({ referee: initialReferee, onSave, onClose, existingNames }) => {
    const { t } = useTranslation();
    const [referee, setReferee] = useState<Partial<Referee>>({ gender: Gender.Men, ...initialReferee });
    const [nameError, setNameError] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const finalName = referee.name?.trim();
        if (!finalName) return;

        if (!referee.id && existingNames.map(n => n.toLowerCase()).includes(finalName.toLowerCase())) {
            setNameError(t('refereeNameExists'));
            return;
        }

        const refereeToSave: Referee = {
            id: referee.id || `ref-${Date.now()}`,
            name: finalName,
            photoUrl: referee.photoUrl || null,
            level: referee.level || REFEREE_LEVELS[0],
            gender: referee.gender || Gender.Men,
            email: referee.email || '',
            city: (referee.city || '').trim(),
            cin: (referee.cin || '').trim(),
            phone: (referee.phone || '').trim(),
        };
        onSave(refereeToSave);
    };

    const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setNameError('');
        setReferee({ ...referee, name: e.target.value });
    };

    const handleImageChange = (base64: string | null) => {
        setReferee(prev => ({ ...prev, photoUrl: base64 }));
    };

    // Includes common Moroccan federation labels (from the provided PDF) + generic fallbacks.
    const REFEREE_LEVELS = [
        'INTERNATIONAL',
        'NATIONAL',
        'FÉDÉRAL 1 D',
        'FÉDÉRAL 2 D',
        'RÉGIONAL 1 D',
        'RÉGIONAL 2 D',
        'STAGIAIRE',
        // Fallbacks (older data)
        'International',
        'National',
        'Grade 1',
        'Grade 2',
        'Grade 3',
        'Trainee',
    ];

    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60] p-4" onClick={onClose}>
            <div className="bg-gradient-to-br from-[#1a0c4b] to-[#0d1e8c] text-white rounded-lg shadow-2xl w-full max-w-lg flex flex-col border border-white/20" onClick={e => e.stopPropagation()}>
                <header className="flex justify-between items-center p-4 border-b border-white/10">
                    <h2 className="text-xl font-bold">{referee.id ? t('editReferee') : t('addNewReferee')}</h2>
                    <button onClick={onClose} className="text-2xl hover:text-red-500 transition-colors">&times;</button>
                </header>
                <form onSubmit={handleSubmit} className="p-4 space-y-4">
                    <div>
                        <label className="text-sm block mb-1">{t('refereeName')}</label>
                        <input value={referee.name || ''} onChange={handleNameChange} placeholder={t('refereeName')} required className={`bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 ${nameError ? 'ring-red-500' : 'focus:ring-lime-300'}`} />
                        {nameError && <p className="text-red-400 text-sm mt-1">{nameError}</p>}
                    </div>
                    <div>
                        <label className="text-sm block mb-1">{t('level')}</label>
                        <select value={referee.level || ''} onChange={e => setReferee({ ...referee, level: e.target.value })} required className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300 app-select">
                            <option value="">Select Level</option>
                            {REFEREE_LEVELS.map(level => <option key={level} value={level}>{level}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="text-sm block mb-1">{t('gender')}</label>
                        <select value={referee.gender || ''} onChange={e => setReferee({ ...referee, gender: e.target.value as (Gender.Men | Gender.Women) })} required className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300 app-select">
                            <option value={Gender.Men}>{t('men')}</option>
                            <option value={Gender.Women}>{t('women')}</option>
                        </select>
                    </div>
                    <div>
                        <label className="text-sm block mb-1">{t('email')}</label>
                        <input value={referee.email || ''} onChange={e => setReferee({ ...referee, email: e.target.value })} placeholder={t('email')} type="email" className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300" />
                    </div>

                    <div>
                        <label className="text-sm block mb-1">{t('city')}</label>
                        <input value={referee.city || ''} onChange={e => setReferee({ ...referee, city: e.target.value })} placeholder={t('city')} className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300" />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="text-sm block mb-1">{t('cin')}</label>
                            <input value={referee.cin || ''} onChange={e => setReferee({ ...referee, cin: e.target.value })} placeholder={t('cin')} className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300" />
                        </div>
                        <div>
                            <label className="text-sm block mb-1">{t('phone')}</label>
                            <input value={referee.phone || ''} onChange={e => setReferee({ ...referee, phone: e.target.value })} placeholder={t('phone')} className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300" />
                        </div>
                    </div>

                    <ImageUpload label={t('photo')} imageUrl={referee.photoUrl || null} onImageChange={handleImageChange} />

                    <div className="flex justify-end gap-2 pt-3">
                        <button type="button" onClick={onClose} className="bg-gray-500 text-white font-bold px-4 py-2 rounded hover:bg-gray-400">{t('cancel')}</button>
                        <button type="submit" className="bg-lime-500 text-black font-bold px-4 py-2 rounded hover:bg-lime-400">{t('saveReferee')}</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const ResultsManager: React.FC<{ league: League, onSave: (match: Match) => void }> = ({ league, onSave }) => {
    const { t } = useTranslation();
    const [editingMatch, setEditingMatch] = useState<Match | null>(null);
    const [showCompleted, setShowCompleted] = useState(false);

    const matchesToDisplay = useMemo(() => {
        const filtered = league.matches.filter(m => showCompleted ? m.isFinal : !m.isFinal);
        return filtered.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    }, [league.matches, showCompleted]);

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-semibold">{showCompleted ? t('editCompletedResults') : t('enterMatchResults')}</h3>
                <div className="flex items-center border border-gray-500 rounded-full text-sm font-semibold">
                    <button onClick={() => setShowCompleted(false)} className={`px-4 py-1 rounded-full ${!showCompleted ? 'bg-lime-500 text-black' : 'text-gray-300'}`}>{t('scheduled')}</button>
                    <button onClick={() => setShowCompleted(true)} className={`px-4 py-1 rounded-full ${showCompleted ? 'bg-lime-500 text-black' : 'text-gray-300'}`}>{t('finalStatus')}</button>
                </div>
            </div>
            <div className="space-y-2 max-h-[65vh] overflow-y-auto pr-2">
                {matchesToDisplay.length > 0 ? matchesToDisplay.map(match => (
                    <div key={match.id} className="bg-white/5 p-3 rounded-lg flex justify-between items-center">
                        <div>
                            <span className="font-bold">{match.team1.name} <span className="text-gray-400">vs</span> {match.team2.name}</span>
                            <p className="text-sm text-gray-400">#{match.matchNumber} - {new Date(match.date).toLocaleString()}</p>
                        </div>
                        <button onClick={() => setEditingMatch(match)} className="bg-blue-500 px-3 py-1 rounded text-sm hover:bg-blue-400">{showCompleted ? t('editResult') : t('enterResult')}</button>
                    </div>
                )) : <p className="text-center text-gray-400 py-8">{showCompleted ? t('noCompletedMatches') : t('noMatchesAwaitingResults')}</p>}
            </div>
            {editingMatch && <ResultEditModal match={editingMatch} league={league} onSave={(m) => { onSave(m); setEditingMatch(null); }} onClose={() => setEditingMatch(null)} />}
        </div>
    );
};

const TeamManager: React.FC<{
    league: League;
    onSave: (team: Team) => void;
    onDelete: (teamId: string) => void;
    onSavePlayer: (teamId: string, player: Player) => void;
    onDeletePlayer: (teamId: string, playerId: string) => void;
}> = ({ league, onSave, onDelete, onSavePlayer, onDeletePlayer }) => {
    const [editingTeam, setEditingTeam] = useState<Partial<Team> | null>(null);
    const [managingPlayersOf, setManagingPlayersOf] = useState<Team | null>(null);
    const { t } = useTranslation();
    const [nameError, setNameError] = useState('');

    useEffect(() => {
        if (managingPlayersOf) {
            const updatedTeam = league.teams[managingPlayersOf.id];
            if (updatedTeam) {
                setManagingPlayersOf(updatedTeam);
            } else {
                setManagingPlayersOf(null);
            }
        }
    }, [league.teams]);

    const handleSaveTeam = (team: Team) => {
        onSave(team);
        setEditingTeam(null);
    };

    const TeamEditForm: React.FC<{
        team: Partial<Team>;
        onSave: (team: Team) => void;
        onClose: () => void;
        sportType: SportType;
    }> = ({ team, onSave: onSaveTeam, onClose, sportType }) => {
        const { t } = useTranslation();
        const [formState, setFormState] = useState(team);
        const isBeach = sportType === SportType.Beach;

        const handleSubmit = (e: React.FormEvent) => {
            e.preventDefault();
            const id = formState.id?.trim().toUpperCase();
            if (!id) {
                setNameError(t('teamIdRequired'));
                return;
            }
            if (!formState.id && league.teams[id]) { // Check for duplicate ID only on new teams
                setNameError(t('teamIdExists'));
                return;
            }
            const name = isBeach ? id : formState.name;
            onSaveTeam({ ...formState, id, name } as Team);
        };

        const handleImageChange = (payload: { imageId: string | null; previewUrl: string | null }) => {
            setFormState(prev => ({ ...prev, logoUrl: payload.previewUrl, logoImageId: payload.imageId }));
        };

        const handleIdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
            setNameError('');
            setFormState({ ...formState, id: e.target.value });
        };

        return (
            <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60] p-4" onClick={onClose}>
                <div className="bg-gradient-to-br from-[#1a0c4b] to-[#0d1e8c] text-white rounded-lg shadow-2xl w-full max-w-lg flex flex-col border border-white/20" onClick={e => e.stopPropagation()}>
                    <header className="flex justify-between items-center p-4 border-b border-white/10">
                        <h2 className="text-xl font-bold">{team.id ? t('editTeam') : t('addNewTeam')}</h2>
                        <button onClick={onClose} className="text-2xl hover:text-red-500 transition-colors">&times;</button>
                    </header>
                    <form onSubmit={handleSubmit} className="p-4 space-y-4">
                        {!isBeach && <input value={formState.name || ''} onChange={e => setFormState({ ...formState, name: e.target.value })} placeholder={t('teamName')} required className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300" />}
                        {isBeach && <p className="text-sm text-gray-400 p-2 bg-black/20 rounded">Team name will be auto-generated from player names.</p>}
                        <div>
                            <input value={formState.id || ''} onChange={handleIdChange} placeholder={t('teamIdPlaceholder')} required disabled={!!team.id} className={`bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 disabled:opacity-50 ${nameError ? 'ring-red-500' : 'focus:ring-lime-300'}`} />
                            {nameError && <p className="text-red-400 text-sm mt-1">{nameError}</p>}
                        </div>
                        <input value={formState.homeVenue || ''} onChange={e => setFormState({ ...formState, homeVenue: e.target.value })} placeholder={t('homeVenue')} className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300" />
                        <input value={formState.email || ''} onChange={e => setFormState({ ...formState, email: e.target.value })} placeholder={t('email')} type="email" className="bg-white/10 p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-lime-300" />

                        <ImageUploadIdb
                            label={t('logoUpload')}
                            imageUrl={formState.logoUrl || null}
                            imageId={(formState as any).logoImageId || null}
                            onImageChange={handleImageChange}
                        />

                        <div className="flex justify-end gap-2 pt-3">
                            <button type="button" onClick={onClose} className="bg-gray-500 text-white font-bold px-4 py-2 rounded hover:bg-gray-400">{t('cancel')}</button>
                            <button type="submit" className="bg-lime-500 text-black font-bold px-4 py-2 rounded hover:bg-lime-400">{t('saveTeam')}</button>
                        </div>
                    </form>
                </div>
            </div>
        );
    };

    if (managingPlayersOf) {
        return <PlayerManager team={managingPlayersOf} league={league} onBack={() => setManagingPlayersOf(null)} onSavePlayer={(player) => onSavePlayer(managingPlayersOf.id, player)} onDeletePlayer={(playerId) => onDeletePlayer(managingPlayersOf.id, playerId)} />
    }

    return (
        <div>
            <button onClick={() => setEditingTeam({})} className="bg-lime-500 text-black font-bold px-4 py-2 rounded hover:bg-lime-400 mb-4">{t('addNewTeam')}</button>
            <div className="space-y-2 max-h-[65vh] overflow-y-auto pr-2">
                {Object.values(league.teams).length > 0 ? (Object.values(league.teams) as Team[]).sort((a, b) => a.name.localeCompare(b.name)).map(team => (
                    <div key={team.id} className="bg-white/5 p-3 rounded-lg flex justify-between items-center">
                        <div className="flex items-center gap-3">
                            {team.logoUrl ? <img src={team.logoUrl} alt={team.name} className="w-10 h-10 object-contain" /> : <ShieldExclamationIcon className="w-10 h-10 text-gray-500" />}
                            <div>
                                <span className="font-bold">{team.name}</span>
                                <p className="text-sm text-gray-400">{team.id}</p>
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <button onClick={() => setManagingPlayersOf(team as Team)} className="bg-green-500 px-3 py-1 rounded text-sm hover:bg-green-400">{t('managePlayers')}</button>
                            <button onClick={() => setEditingTeam(team as Team)} className="bg-blue-500 px-3 py-1 rounded text-sm hover:bg-blue-400">{t('edit')}</button>
                            <button onClick={() => { if (window.confirm(t('areYouSure'))) onDelete(team.id) }} className="bg-red-500 px-3 py-1 rounded text-sm hover:bg-red-400">{t('delete')}</button>
                        </div>
                    </div>
                )) : <p className="text-center text-gray-400 py-8">{t('noTeamsFound')}</p>}
            </div>
            {editingTeam && <TeamEditForm team={editingTeam} onSave={handleSaveTeam} onClose={() => setEditingTeam(null)} sportType={league.sportType} />}
        </div>
    );
};

const LeagueManager: React.FC<{
    leagues: League[];
    selectedLeague: League | null;
    onSave: (league: League) => void;
    onDelete: (leagueId: string) => void;
    onSelectLeague: (id: string | null) => void;
}> = ({ leagues, selectedLeague, onSave, onDelete, onSelectLeague }) => {
    const { t } = useTranslation();
    const [editingLeague, setEditingLeague] = useState<Partial<League> | null>(null);

    const handleSaveAndClose = (league: League) => {
        onSave(league);
        setEditingLeague(null);
    };

    return (
        <div>
            <button onClick={() => setEditingLeague({})} className="bg-lime-500 text-black font-bold px-4 py-2 rounded hover:bg-lime-400 mb-4">{t('addNewLeague')}</button>
            <div className="space-y-2 max-h-[65vh] overflow-y-auto pr-2">
                {leagues.length > 0 ? leagues.map(league => (
                    <div key={league.id} className="bg-white/5 p-3 rounded-lg flex justify-between items-center">
                        <div className="flex items-center gap-3">
                            {league.logoUrl ? <img src={league.logoUrl} alt={league.name} className="w-10 h-10 object-contain" /> : <ShieldExclamationIcon className="w-10 h-10 text-gray-500" />}
                            <span className="font-bold">{league.name}</span>
                        </div>
                        <div className="flex gap-2">
                            <button onClick={() => setEditingLeague(league)} className="bg-blue-500 px-3 py-1 rounded text-sm hover:bg-blue-400">{t('edit')}</button>
                            <button onClick={() => { if (window.confirm(t('confirmDeleteLeague'))) onDelete(league.id) }} className="bg-red-500 px-3 py-1 rounded text-sm hover:bg-red-400">{t('delete')}</button>
                        </div>
                    </div>
                )) : <p className="text-center text-gray-400 py-8">No leagues found. Create your first one!</p>}
            </div>
            {editingLeague && <LeagueEditForm league={editingLeague} onSave={handleSaveAndClose} onClose={() => setEditingLeague(null)} teamsInLeague={Object.values(selectedLeague?.teams || {}) as Team[]} />}
        </div>
    );
};

const RefereeManager: React.FC<{
    referees: Referee[];
    onSave: (referee: Referee) => void;
    onDelete: (refereeId: string) => void;
    onPrint: ManagementModalProps['onPrint'];
    league: League | null;
}> = ({ referees, onSave, onDelete, onPrint, league }) => {
    const { t } = useTranslation();
    const [editingReferee, setEditingReferee] = useState<Partial<Referee> | null>(null);
    const [error, setError] = useState('');
    const [cityFilter, setCityFilter] = useState<string>('all');

    const cities = useMemo(() => {
        const set = new Set(referees.map(r => (r.city || '').trim()).filter(Boolean));
        return Array.from(set).sort((a: any, b: any) => a.localeCompare(b));
    }, [referees]);

    const refereesForDisplay = useMemo(() => {
        const filtered = cityFilter === 'all'
            ? referees
            : referees.filter(r => (r.city || '').trim() === cityFilter);
        // Sort by city then name to keep groups tidy
        return [...filtered].sort((a, b) => {
            const cityA = (a.city || '').localeCompare(b.city || '');
            if (cityA !== 0) return cityA;
            return a.name.localeCompare(b.name);
        });
    }, [referees, cityFilter]);

    const handleSaveAndClose = (referee: Referee) => {
        onSave(referee);
        setEditingReferee(null);
    };

    const handleDelete = (refereeId: string) => {
        try {
            if (window.confirm(t('areYouSure'))) {
                onDelete(refereeId);
            }
        } catch (e: any) {
            setError(e.message);
            // Auto-hide error after 5 seconds
            setTimeout(() => setError(''), 5000);
        }
    };

    return (
        <div>
            {error && <div className="bg-red-500/20 border border-red-500 text-red-300 p-3 rounded-lg mb-4" role="alert">{error}</div>}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
                <button onClick={() => setEditingReferee({})} className="bg-lime-500 text-black font-bold px-4 py-2 rounded hover:bg-lime-400">{t('addNewReferee')}</button>
                <div className="flex items-center gap-2">
                    <label className="text-sm text-gray-300">{t('city')}</label>
                    <select value={cityFilter} onChange={e => setCityFilter(e.target.value)} className="bg-white/10 p-2 rounded focus:outline-none focus:ring-2 focus:ring-lime-300 app-select">
                        <option value="all">{t('allCities')}</option>
                        {cities.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                </div>
            </div>
            <div className="space-y-2 max-h-[65vh] overflow-y-auto pr-2">
                {refereesForDisplay.map((referee, idx) => {
                    const showCityHeader = cityFilter === 'all' && (idx === 0 || referee.city !== refereesForDisplay[idx - 1].city);
                    return (
                        <React.Fragment key={referee.id}>
                            {showCityHeader && (
                                <div className="sticky top-0 z-10 bg-[#0d1e8c] bg-opacity-90 backdrop-blur border border-white/10 rounded-lg px-3 py-2">
                                    <span className="font-bold">{referee.city || t('unknown')}</span>
                                </div>
                            )}
                            <div className="bg-white/5 p-3 rounded-lg flex justify-between items-center">
                                <div className="flex items-center gap-3">
                                    {referee.photoUrl ? <img src={referee.photoUrl} alt={referee.name} className="w-10 h-10 object-cover rounded-full" /> : <ShieldExclamationIcon className="w-10 h-10 text-gray-500" />}
                                    <div>
                                        <span className="font-bold">{referee.name}</span>
                                        <p className="text-sm text-gray-400">{referee.level}{referee.city ? ` • ${referee.city}` : ''}</p>
                                        {(referee.cin || referee.phone) && (
                                            <p className="text-xs text-gray-500">
                                                {referee.cin ? `${t('cin')}: ${referee.cin}` : ''}{referee.cin && referee.phone ? ' • ' : ''}{referee.phone ? `${t('phone')}: ${referee.phone}` : ''}
                                            </p>
                                        )}
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    <button onClick={() => setEditingReferee(referee)} className="bg-blue-500 px-3 py-1 rounded text-sm hover:bg-blue-400">{t('edit')}</button>
                                    <button onClick={() => handleDelete(referee.id)} className="bg-red-500 px-3 py-1 rounded text-sm hover:bg-red-400">{t('delete')}</button>
                                </div>
                            </div>
                        </React.Fragment>
                    );
                })}
            </div>
            {editingReferee && <RefereeEditForm referee={editingReferee} onSave={handleSaveAndClose} onClose={() => setEditingReferee(null)} existingNames={referees.map(r => r.name)} />}
        </div>
    );
};

const ScheduleManager: React.FC<{
    league: League;
    referees: Referee[];
    onSaveMatch: (match: Match) => void;
    onDeleteMatch: (matchId: number) => void;
    onPrint: ManagementModalProps['onPrint'];
    onSaveLeague: (league: League) => void;
    onDownloadFullSchedulePdf: (league: League) => void;
    onDownloadFullScheduleExcel: (league: League) => void;
    onClearSchedule: (leagueId: string) => void;
}> = ({ league, referees, onSaveMatch, onDeleteMatch, onPrint, onSaveLeague, onDownloadFullSchedulePdf, onDownloadFullScheduleExcel, onClearSchedule }) => {
    const { t } = useTranslation();
    const [activeSubTab, setActiveSubTab] = useState('generator');
    const [editingMatch, setEditingMatch] = useState<Partial<Match> | null>(null);
    const [selectedMatches, setSelectedMatches] = useState<Set<number>>(new Set());

    const toggleMatchSelection = (matchId: number) => {
        const newSelection = new Set(selectedMatches);
        if (newSelection.has(matchId)) {
            newSelection.delete(matchId);
        } else {
            newSelection.add(matchId);
        }
        setSelectedMatches(newSelection);
    };

    const handlePrintSelected = () => {
        if (selectedMatches.size === 0) return;
        const matchesToPrint = league.matches.filter(m => selectedMatches.has(m.id));

        // Determine the title based on the rounds of selected matches
        const rounds = Array.from(new Set(matchesToPrint.map(m => m.round))).filter(Boolean) as string[];
        let dynamicTitle = t('selectedMatches');

        if (rounds.length === 1) {
            const r = rounds[0];
            if (r.startsWith('Week ')) {
                dynamicTitle = `${t('week')} ${r.substring(5)}`;
            } else if (/^\d+$/.test(r)) {
                // If it's just a number, prefix with "Round"
                dynamicTitle = `${t('round')} ${r}`;
            } else {
                dynamicTitle = r;
            }
        } else if (rounds.length > 1) {
            dynamicTitle = rounds.join(' - ');
        }

        const content = <PrintableAppointments league={league} matches={matchesToPrint} referees={referees} />;
        onPrint(dynamicTitle, content, true, true, league.themeColor, league.secondaryThemeColor);
    };

    return (
        <div>
            <div className="flex gap-2 border-b border-white/10 mb-4">
                <button onClick={() => setActiveSubTab('generator')} className={`py-2 px-4 ${activeSubTab === 'generator' ? 'border-b-2 border-lime-300 text-white' : 'text-gray-400'}`}>{t('scheduleGenerator')}</button>
                <button onClick={() => setActiveSubTab('schedule')} className={`py-2 px-4 ${activeSubTab === 'schedule' ? 'border-b-2 border-lime-300 text-white' : 'text-gray-400'}`}>{t('scheduleAndPrint')}</button>
                <button onClick={() => setActiveSubTab('tournament')} className={`py-2 px-4 ${activeSubTab === 'tournament' ? 'border-b-2 border-lime-300 text-white' : 'text-gray-400'}`}>{t('tournamentControl')}</button>
            </div>
            {activeSubTab === 'generator' && (
                <ScheduleGenerator
                    league={league}
                    onSaveLeague={onSaveLeague}
                    onPrint={onPrint}
                    onScheduleGenerated={() => setActiveSubTab('schedule')}
                    onDownloadFullSchedulePdf={onDownloadFullSchedulePdf}
                    onDownloadFullScheduleExcel={onDownloadFullScheduleExcel}
                    onClearSchedule={onClearSchedule}
                />
            )}
            {activeSubTab === 'schedule' && (
                <div>
                    <div className="flex gap-2 mb-4">
                        <button onClick={() => setEditingMatch({ id: 0 })} className="bg-lime-500 text-black font-bold px-4 py-2 rounded hover:bg-lime-400">{t('scheduleNewMatch')}</button>
                        <button onClick={handlePrintSelected} disabled={selectedMatches.size === 0} className="bg-blue-500 text-white font-bold px-4 py-2 rounded hover:bg-blue-400 disabled:bg-gray-500 flex items-center gap-2"><PrinterIcon className="w-5 h-5" />{t('printSelected')} ({selectedMatches.size})</button>
                    </div>
                    <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-2">
                        {league.matches.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()).map(match => (
                            <div key={match.id} className={`p-3 rounded-lg flex justify-between items-center ${match.postponed ? 'bg-orange-800/20' : 'bg-white/5'}`}>
                                <div className="flex items-center gap-3">
                                    <input type="checkbox" checked={selectedMatches.has(match.id)} onChange={() => toggleMatchSelection(match.id)} className="form-checkbox h-5 w-5 bg-transparent border-gray-500 text-lime-400 focus:ring-lime-500 rounded" />
                                    <div>
                                        <span className="font-bold">{match.team1?.name || '?'} <span className="text-gray-400">vs</span> {match.team2?.name || '?'}</span>
                                        <p className="text-sm text-gray-400">#{match.matchNumber} - {new Date(match.date).toLocaleString()}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    {match.isFinal && <span className="text-xs font-bold bg-green-500 text-black px-2 py-1 rounded-full">{t('finalStatus')}</span>}
                                    {match.postponed && <span className="text-xs font-bold bg-orange-500 text-black px-2 py-1 rounded-full">{t('postponedStatus')}</span>}
                                    <button onClick={() => setEditingMatch(match)} className="bg-blue-500 px-3 py-1 rounded text-sm hover:bg-blue-400">{t('edit')}</button>
                                    <button onClick={() => { if (window.confirm(t('areYouSure'))) onDeleteMatch(match.id) }} className="bg-red-500 px-3 py-1 rounded text-sm hover:bg-red-400">{t('delete')}</button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
            {activeSubTab === 'tournament' && <TournamentControl league={league} onSaveLeague={onSaveLeague} />}
            {editingMatch && <MatchEditModal match={editingMatch} league={league} referees={referees} onSave={(m) => { onSaveMatch(m); setEditingMatch(null); }} onClose={() => setEditingMatch(null)} allMatches={league.matches} />}
        </div>
    );
};


// --- LEVEL 2: THE MAIN MODAL ---

const ManagementModal: React.FC<ManagementModalProps> = ({
    isOpen,
    onClose,
    leagues,
    selectedLeague,
    selectedLeagueId,
    onSelectLeague,
    referees,
    onSaveMatch,
    onDeleteMatch,
    onSaveTeam,
    onDeleteTeam,
    onSaveLeague,
    onDeleteLeague,
    onSaveReferee,
    onDeleteReferee,
    onSavePlayer,
    onDeletePlayer,
    onSaveStory,
    onDeleteStory,
    onSaveVideo,
    onDeleteVideo,
    onUpdateLeague,
    onPrint,
    onDownloadFullSchedulePdf,
    onDownloadFullScheduleExcel,
    onClearSchedule,
}) => {
    const [activeTab, setActiveTab] = useState('leagues');
    const { currentUser } = useAuth();
    const role = currentUser?.role;

    useEffect(() => {
        if (role === UserRole.RefereeCommittee) {
            setActiveTab('referees');
        } else {
            setActiveTab('leagues');
        }
    }, [role, isOpen]);

    const { t } = useTranslation();

    const handleClose = () => {
        onClose();
    };

    if (!isOpen) {
        return null;
    }

    const isAdmin = role === UserRole.Admin;
    const canManageReferees = role === UserRole.Admin || role === UserRole.RefereeCommittee;

    const tabs = [
        { id: 'leagues', label: t('leagues'), condition: isAdmin },
        { id: 'teams', label: t('teams'), condition: isAdmin },
        { id: 'schedule', label: t('scheduleAndPrint'), condition: isAdmin },
        { id: 'results', label: t('enterResults'), condition: isAdmin },
        { id: 'referees', label: t('referees'), condition: canManageReferees },
        { id: 'content', label: t('content'), condition: isAdmin },
        { id: 'users', label: t('users'), condition: isAdmin },
        { id: 'data', label: t('data'), condition: isAdmin },
    ].filter(tab => tab.condition);

    return (
        <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={handleClose}
            role="dialog"
            aria-modal="true"
        >
            <div
                className="bg-gradient-to-br from-[#1a0c4b] to-[#0d1e8c] text-white rounded-lg shadow-2xl w-full max-w-6xl h-[90vh] flex flex-col border border-white/20"
                onClick={e => e.stopPropagation()}
            >
                <header className="flex justify-between items-center p-4 border-b border-white/10">
                    <h2 className="text-xl font-bold">{t('leagueAdministration')}</h2>
                    <select
                        value={selectedLeagueId || ''}
                        onChange={e => onSelectLeague(e.target.value || null)}
                        className="appearance-none bg-white/10 hover:bg-white/20 text-white text-sm font-semibold py-2 pl-3 rounded-full focus:outline-none focus:ring-2 focus:ring-lime-300 transition-colors app-select"
                        aria-label="Select League"
                    >
                        <option value="">{t('noLeagueSelected')}</option>
                        {leagues.map(l => (
                            <option key={l.id} value={l.id}>
                                {l.name}
                            </option>
                        ))}
                    </select>
                    <button onClick={handleClose} className="text-2xl hover:text-red-500 transition-colors">
                        &times;
                    </button>
                </header>

                <div className="flex flex-grow overflow-hidden">
                    <aside className="w-1/5 bg-black/20 p-4 border-r border-white/10">
                        <nav>
                            <ul className="space-y-2">
                                {tabs.map(tab => (
                                    <li key={tab.id}>
                                        <button
                                            onClick={() => setActiveTab(tab.id)}
                                            className={`w-full text-left font-semibold p-2 rounded transition-colors ${activeTab === tab.id
                                                ? 'bg-lime-500 text-black'
                                                : 'hover:bg-white/10'
                                                }`}
                                        >
                                            {tab.label}
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </nav>
                    </aside>

                    <main className="w-4/5 p-6 overflow-y-auto">
                        {!selectedLeague && activeTab !== 'leagues' && activeTab !== 'users' && activeTab !== 'data' ? (
                            <div className="text-center py-20 text-gray-400">
                                <ShieldExclamationIcon className="w-16 h-16 mx-auto text-gray-500 mb-4" />
                                <h3 className="text-xl font-bold">{t('pleaseSelectLeague')}</h3>
                            </div>
                        ) : (
                            <Fragment>
                                {activeTab === 'leagues' && <LeagueManager leagues={leagues} selectedLeague={selectedLeague} onSave={onSaveLeague} onDelete={onDeleteLeague} onSelectLeague={onSelectLeague} />}
                                {activeTab === 'teams' && selectedLeague && <TeamManager league={selectedLeague} onSave={onSaveTeam} onDelete={onDeleteTeam} onSavePlayer={onSavePlayer} onDeletePlayer={onDeletePlayer} />}
                                {activeTab === 'referees' && <RefereeManager referees={referees} onSave={onSaveReferee} onDelete={onDeleteReferee} onPrint={onPrint} league={selectedLeague} />}
                                {activeTab === 'schedule' && selectedLeague && <ScheduleManager league={selectedLeague} referees={referees} onSaveMatch={onSaveMatch} onDeleteMatch={onDeleteMatch} onPrint={onPrint} onSaveLeague={onSaveLeague} onClearSchedule={onClearSchedule} />}
                                {activeTab === 'results' && selectedLeague && <ResultsManager league={selectedLeague} onSave={onSaveMatch} />}
                                {activeTab === 'content' && selectedLeague && <ContentManager league={selectedLeague} onSaveStory={onSaveStory} onDeleteStory={onDeleteStory} onSaveVideo={onSaveVideo} onDeleteVideo={onDeleteVideo} onUpdateLeague={onUpdateLeague} />}
                                {activeTab === 'users' && <UserManager leagues={leagues} />}
                                {activeTab === 'data' && <DataManager />}
                            </Fragment>
                        )}
                    </main>
                </div>
            </div>
        </div>
    );
};

export default ManagementModal;