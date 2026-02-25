// components/MatchCard.tsx

import React, { useMemo, useState } from 'react';
import { Match, Team, Referee, UserRole, League, Player } from '../types';
import { ShieldExclamationIcon } from './icons/ShieldExclamationIcon';
import { useTranslation } from '../hooks/useTranslation';
import { PrinterIcon } from './icons/PrinterIcon';
import PrintableMatchCard from './PrintableMatchCard';
import PrintableRefereeReceipts from './PrintableRefereeReceipts';
import { useAuth } from '../contexts/AuthContext';
import { ChevronDownIcon } from './icons/ChevronDownIcon';

interface MatchCardProps {
    match: Match;
    league: League | null;
    referees: Referee[];
    onPrint: (
        title: string,
        content: React.ReactElement,
        useWrapper?: boolean,
        withColor?: boolean,
        themeColor?: string | null,
        secondaryThemeColor?: string | null,
        orientation?: 'portrait' | 'landscape'
    ) => void;
    onDownloadReceiptPdf?: (match: Match) => void;
    isSelected?: boolean;
    onToggleSelection?: (id: number) => void;
}

const DetailsSection: React.FC<{ match: Match; league: League | null; allReferees: Referee[]; onPrint: MatchCardProps['onPrint']; onDownloadReceiptPdf?: MatchCardProps['onDownloadReceiptPdf'] }> = ({ match, league, allReferees, onPrint, onDownloadReceiptPdf }) => {
    const { t } = useTranslation();
    const { currentUser } = useAuth();
    const isClubUser = currentUser?.role === UserRole.Club;

    const allPlayersInMatch = useMemo(() => {
        return { ...match.team1.players, ...match.team2.players };
    }, [match.team1.players, match.team2.players]);

    const getRefereeName = (id?: string) => {
        if (!id) return null;
        return allReferees.find(r => r.id === id)?.name;
    };

    const getPlayerName = (id?: string) => {
        if (!id) return null;
        return allPlayersInMatch[id]?.name;
    }

    const officials = [
        { role: t('mainReferee'), name: getRefereeName(match.assignedReferees.main) },
        { role: t('assistantReferee1'), name: getRefereeName(match.assignedReferees.assistant1) },
        { role: t('tableOfficial'), name: getRefereeName(match.assignedReferees.table) },
        ...match.assignedReferees.lines.map((id, index) => ({
            role: `${t('lineJudge')} ${index + 1}`,
            name: getRefereeName(id)
        }))
    ].filter(o => o.name);

    const awards = [
        { award: t('topScorer'), name: getPlayerName(match.matchStats?.topScorerId) },
        { award: t('bestBlocker'), name: getPlayerName(match.matchStats?.bestBlockerId) },
        { award: t('bestServer'), name: getPlayerName(match.matchStats?.bestServerId) },
    ].filter(a => a.name);


    const handlePrintMatch = () => {
        const content = <PrintableMatchCard match={match} allReferees={allReferees} />;
        onPrint(`${t('matchResult')} - #${match.matchNumber}`, content, true, true, league?.themeColor, league?.secondaryThemeColor);
    };


    const handlePrintReceipt = () => {
        if (!league) return;
        const amountStr = window.prompt(t('enterAmountDigits'), '150');
        if (!amountStr) return;
        const amount = parseFloat(amountStr.replace(',', '.'));
        if (!Number.isFinite(amount)) return;

        const words = window.prompt(t('enterAmountWordsOptional'), '') || '';
        const content = <PrintableRefereeReceipts league={league} match={match} amount={amount} amountWords={words} />;
        onPrint(t('refereeReceipt'), content, false, true, league.themeColor, league.secondaryThemeColor, 'landscape');
    };

    return (
        <div className="p-4 text-sm text-gray-700">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(officials.length > 0 && !isClubUser) && (
                    <div className="md:col-span-1">
                        <h5 className="font-semibold text-gray-600 mb-1">{t('matchOfficials')}</h5>
                        <ul className="list-disc list-inside text-gray-500">
                            {officials.map(o => <li key={o.role}><strong>{o.role}:</strong> {o.name}</li>)}
                        </ul>
                    </div>
                )}
                <div className={(officials.length > 0 && !isClubUser) ? "md:col-span-2 space-y-2" : "md:col-span-3 space-y-2"}>
                    {match.matchDurationMinutes && (
                        <div>
                            <h5 className="font-semibold text-gray-600">{t('duration')}</h5>
                            <p className="text-gray-500">{match.matchDurationMinutes} {t('minutesUnit')}</p>
                        </div>
                    )}
                    <div>
                        <h5 className="font-semibold text-gray-600">{t('notes')}</h5>
                        <p className="text-gray-500 whitespace-pre-wrap">{match.detailsNotes || t('noNotes')}</p>
                    </div>
                </div>
                {(awards.length > 0) && (
                    <div className="md:col-span-3 mt-2 pt-2 border-t border-dashed border-gray-200">
                        <h5 className="font-semibold text-gray-600 mb-1">{t('playerAwards')}</h5>
                        <ul className="list-disc list-inside text-gray-500">
                            {awards.map(a => <li key={a.award}><strong>{a.award}:</strong> {a.name}</li>)}
                        </ul>
                    </div>
                )}
            </div>
            <div className="mt-4 flex justify-end gap-2 flex-wrap">
                <button onClick={handlePrintMatch} className="inline-flex items-center gap-2 bg-gray-200 hover:bg-gray-300 text-gray-700 font-bold py-2 px-4 rounded-full text-xs transition-colors">
                    <PrinterIcon className="w-4 h-4" />
                    {t('printMatch')}
                </button>
                <button onClick={handlePrintReceipt} className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 px-4 rounded-full text-xs transition-colors">
                    <PrinterIcon className="w-4 h-4" />
                    {t('printRefereeReceipt')}
                </button>
                <button
                    onClick={() => onDownloadReceiptPdf?.(match)}
                    className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 px-4 rounded-full text-xs transition-colors"
                >
                    {t('downloadReceiptPdf')}
                </button>

            </div>
        </div>
    );
};


const MatchCard: React.FC<MatchCardProps> = ({ match, league, referees, onPrint, onDownloadReceiptPdf, isSelected, onToggleSelection }) => {
    const { gender, phase, round, matchNumber, location, team1, team2, team1Sets, team2Sets, team1Scores, team2Scores, isFinal } = match;
    const { t, tDisplay } = useTranslation();
    const [isDetailsVisible, setIsDetailsVisible] = useState(false);

    if (!league) return null;

    const isTeam1Winner = isFinal && team1Sets > team2Sets;
    const isTeam2Winner = isFinal && team2Sets > team1Sets;
    const totalSetsPlayed = team1Sets + team2Sets;

    const displayRound = (roundStr: string) => {
        if (roundStr?.startsWith('Week ')) {
            return `${t('week')} ${roundStr.substring(5)}`;
        }
        return roundStr;
    };

    const TeamRow: React.FC<{ team: Team, sets: number, scores: number[], isWinner: boolean }> = ({ team, sets, scores, isWinner }) => (
        <div className="grid grid-cols-6 items-center">
            <div className="col-span-3 flex items-center gap-2">
                {team.logoUrl ? (
                    <img src={team.logoUrl} alt={team.name} className="w-6 h-6 object-contain" />
                ) : (
                    <ShieldExclamationIcon className="w-6 h-6 text-gray-400" />
                )}
                <span className={`font-bold ${isWinner ? 'text-black' : 'text-gray-700'}`}>{team.name}</span>
            </div>
            <div className="col-span-1 text-center">
                <span className={`text-2xl font-bold ${isWinner ? 'text-black' : 'text-gray-700'}`}>{isFinal ? sets : ''}</span>
            </div>
            <div className="col-span-2 text-left font-mono text-gray-500 text-sm">
                {isFinal ? scores.slice(0, totalSetsPlayed).join(' ') : ''}
            </div>
        </div>
    );

    return (
        <div className="bg-gray-100 rounded-lg shadow-md text-black">
            <div className="p-4 grid grid-cols-12 gap-4 items-center">
                {/* Info */}
                <div className="col-span-12 md:col-span-3 text-gray-600 text-sm flex items-start gap-3">
                    {onToggleSelection && (
                        <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => onToggleSelection(match.id)}
                            className="mt-1 w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                        />
                    )}
                    <div>
                        <span className="bg-black text-white text-xs font-bold px-2 py-1 uppercase rounded">{gender}</span>
                        <p className="font-semibold mt-2">{tDisplay(phase)}{phase ? ' - ' : ''}{displayRound(round)} #{matchNumber}</p>
                        <p>{location}</p>
                    </div>
                </div>

                {/* Teams and Scores */}
                <div className="col-span-12 md:col-span-9 space-y-2">
                    <TeamRow team={team1} sets={team1Sets} scores={team1Scores} isWinner={isTeam1Winner} />
                    <TeamRow team={team2} sets={team2Sets} scores={team2Scores} isWinner={isTeam2Winner} />
                </div>
            </div>

            <div className="border-t border-gray-200">
                <button
                    onClick={() => setIsDetailsVisible(!isDetailsVisible)}
                    className="w-full text-center p-2 font-bold text-gray-600 hover:bg-gray-200 transition-colors flex justify-center items-center gap-2 uppercase text-sm tracking-wider"
                    aria-expanded={isDetailsVisible}
                >
                    {t('matchDetails')}
                    <ChevronDownIcon className={`w-4 h-4 transition-transform ${isDetailsVisible ? 'rotate-180' : ''}`} />
                </button>
                {isDetailsVisible && (
                    <DetailsSection match={match} league={league} allReferees={referees} onPrint={onPrint} onDownloadReceiptPdf={onDownloadReceiptPdf} />
                )}
            </div>
        </div>
    );
};

export default MatchCard;
