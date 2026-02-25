// components/ResultsPrintView.tsx

import React, { useMemo } from 'react';
import { League, Match } from '../types';
import { useTranslation } from '../hooks/useTranslation';
import { ShieldExclamationIcon } from './icons/ShieldExclamationIcon';

interface ResultsPrintViewProps {
    matches: Match[];
    league: League | null;
}

const ResultsPrintView: React.FC<ResultsPrintViewProps> = ({ matches, league }) => {
    const { t, tDisplay } = useTranslation();

    if (!league || matches.length === 0) {
        return <div className="p-8 text-center text-black bg-white">{t('noScheduleToPrint')}</div>;
    }

    const numSetsToDisplay = league.matchFormat === 'bestOf5' ? 5 : 3;

    // Group name resolution (match teams to groups by teamIds)
    const groupNameByMatchId = useMemo(() => {
        const map: Record<number, string> = {};
        if (!league || league.tournamentType !== 'groups') return map;
        const groups = league.groups || [];

        for (const m of matches) {
            const g = groups.find(gr => gr.teamIds?.includes(m.team1?.id) && gr.teamIds?.includes(m.team2?.id));
            if (g) map[m.id] = g.name;
        }
        return map;
    }, [league, matches]);

    const MatchRow: React.FC<{ match: Match, isEven: boolean }> = ({ match, isEven }) => {
        const matchNumber = match.matchNumber ?? null;
        const sets = Array.from({ length: numSetsToDisplay }).map((_, i) => {
            const team1Score = match.team1Scores[i];
            const team2Score = match.team2Scores[i];
            if (team1Score === undefined && team2Score === undefined) {
                return <td key={i} className="p-3 text-center text-sm">-</td>;
            }
            return (
                <td key={i} className="p-3 text-center text-sm font-mono">
                    {team1Score ?? 0}-{team2Score ?? 0}
                </td>
            );
        });

        return (
            <tr className={`border-b border-gray-200 last:border-0 ${isEven ? 'bg-gray-50' : 'bg-white'}`}>
                <td className="p-3 text-center font-bold text-sm">{matchNumber !== null ? `#${String(matchNumber).padStart(2, '0')}` : '-'}</td>
                <td className="p-3 text-sm">{new Date(match.date).toLocaleDateString([], { day: '2-digit', month: '2-digit', year: 'numeric' })}</td>
                <td className="p-3">
                    <div className="flex items-center gap-3 font-semibold text-gray-800">
                        {match.team1.logoUrl ? (
                            <img src={match.team1.logoUrl} alt={match.team1.name} className="w-6 h-6 object-contain printable-logo" />
                        ) : (
                            <ShieldExclamationIcon className="w-6 h-6 text-gray-400 flex-shrink-0" />
                        )}
                        <span>{match.team1.name}</span>
                    </div>
                </td>
                <td className="p-3">
                    <div className="flex items-center gap-3 font-semibold text-gray-800">
                        {match.team2.logoUrl ? (
                            <img src={match.team2.logoUrl} alt={match.team2.name} className="w-6 h-6 object-contain printable-logo" />
                        ) : (
                            <ShieldExclamationIcon className="w-6 h-6 text-gray-400 flex-shrink-0" />
                        )}
                        <span>{match.team2.name}</span>
                    </div>
                </td>
                {match.postponed ? (
                    <td colSpan={numSetsToDisplay + 1} className="p-3 text-center font-bold text-orange-600 uppercase text-base">
                        {t('postponedStatus')}
                    </td>
                ) : (
                    <>
                        <td className="p-3 text-center font-bold text-xl text-gray-900">
                            {match.isFinal ? `${match.team1Sets} - ${match.team2Sets}` : '-'}
                        </td>
                        {sets}
                    </>
                )}
                <td className="p-3 text-sm text-gray-600">{match.location}</td>
            </tr>
        );
    };

    const matchesByGroup: Record<string, Match[]> = useMemo(() => {
        return matches.reduce((acc, match) => {
            // Group by group name (not by round)
            const groupName = groupNameByMatchId[match.id] || match.phase || 'Unknown';

            if (!acc[groupName]) {
                acc[groupName] = [];
            }
            acc[groupName].push(match);
            return acc;
        }, {} as Record<string, Match[]>);
    }, [matches, groupNameByMatchId]);


    return (
        <div className="font-sans text-black bg-white">
            {Object.entries(matchesByGroup)
                .sort(([groupA], [groupB]) => groupA.localeCompare(groupB)) // Sort groups alphabetically
                .map(([groupName, groupMatches]) => {
                    return (
                        <div key={groupName} className="mb-8 printable-card overflow-hidden border border-gray-300 rounded-lg">
                            <h3 className="text-lg font-bold bg-theme text-on-theme p-3">{groupName}</h3>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left rtl-table-align">
                                    <thead className="bg-gray-200">
                                        <tr className="border-b-2 border-theme">
                                            <th className="p-3 text-xs font-bold uppercase text-gray-600 text-center">{t('match')} #</th>
                                            <th className="p-3 text-xs font-bold uppercase text-gray-600">{t('date')}</th>
                                            <th className="p-3 text-xs font-bold uppercase text-gray-600">{t('homeTeam')}</th>
                                            <th className="p-3 text-xs font-bold uppercase text-gray-600">{t('awayTeam')}</th>
                                            <th className="p-3 text-xs font-bold uppercase text-gray-600 text-center">{t('finalScore')}</th>
                                            {Array.from({ length: numSetsToDisplay }).map((_, i) => (
                                                <th key={i} className="p-3 text-xs font-bold uppercase text-gray-600 text-center">{t('set')} {i + 1}</th>
                                            ))}
                                            <th className="p-3 text-xs font-bold uppercase text-gray-600">{t('location')}</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {groupMatches
                                            .sort((a, b) => {
                                                // Sort by match number first
                                                const aNum = a.matchNumber ?? null;
                                                const bNum = b.matchNumber ?? null;
                                                if (aNum !== null && bNum !== null && aNum !== bNum) return aNum - bNum;
                                                if (aNum !== null && bNum === null) return -1;
                                                if (aNum === null && bNum !== null) return 1;
                                                // Fallback to date
                                                return new Date(a.date).getTime() - new Date(b.date).getTime();
                                            })
                                            .map((match, index) => <MatchRow key={match.id} match={match} isEven={index % 2 === 1} />)}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )
                })}
        </div>
    );
};

export default ResultsPrintView;