// components/PrintableTeamStats.tsx

import React from 'react';
import { Team, League, Player, Match } from '../types';
import { useTranslation } from '../hooks/useTranslation';
import { ShieldExclamationIcon } from './icons/ShieldExclamationIcon';

interface Stats {
    played: number;
    wins: number;
    losses: number;
    points: number;
}

interface PrintableTeamStatsProps {
    team: Team;
    league: League;
    stats: Stats;
    teamMatches: Match[];
}

const PrintableTeamStats: React.FC<PrintableTeamStatsProps> = ({ team, league, stats, teamMatches }) => {
    const { t } = useTranslation();

    const players = (Object.values(team.players) as Player[])
        .sort((a, b) => (a.jerseyNumber || 999) - (b.jerseyNumber || 0));

    return (
        <div className="p-4 font-sans text-black bg-white">
            <div className="text-center mb-6">
                <div className="flex items-center justify-center gap-4">
                    {team.logoUrl ? (
                        <img src={team.logoUrl} alt={`${team.name} logo`} className="w-16 h-16 object-contain printable-logo" />
                    ) : (
                        <div className="w-16 h-16 flex items-center justify-center">
                            <ShieldExclamationIcon className="w-12 h-12 text-gray-400" />
                        </div>
                    )}
                    <h1 className="text-3xl font-bold text-theme">{team.name}</h1>
                </div>
                <p className="text-lg text-gray-600">{t('teamStatisticsReport', { teamName: '' }).replace(' for ', '')}</p>
            </div>

            <section className="mb-6">
                <h2 className="text-xl font-bold border-b-2 border-theme pb-1 mb-2">{t('summary')}</h2>
                <div className="grid grid-cols-4 gap-4 text-center">
                    <div>
                        <p className="text-sm text-gray-500">{t('played')}</p>
                        <p className="text-2xl font-bold">{stats.played}</p>
                    </div>
                    <div>
                        <p className="text-sm text-gray-500">{t('wins')}</p>
                        <p className="text-2xl font-bold">{stats.wins}</p>
                    </div>
                    <div>
                        <p className="text-sm text-gray-500">{t('losses')}</p>
                        <p className="text-2xl font-bold">{stats.losses}</p>
                    </div>
                    <div>
                        <p className="text-sm text-gray-500">{t('points')}</p>
                        <p className="text-2xl font-bold">{stats.points}</p>
                    </div>
                </div>
            </section>

            <section className="mb-6 printable-card">
                <h2 className="text-xl font-bold border-b-2 border-theme pb-1 mb-2">{t('matchList')}</h2>
                <table className="w-full text-left text-sm rtl-table-align">
                    <thead>
                        <tr className="border-b-2">
                            <th className="p-1">{t('date')}</th>
                            <th className="p-1">{t('opponent')}</th>
                            <th className="p-1 text-center">{t('result')}</th>
                            <th className="p-1 text-center">{t('score')}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {teamMatches.map(match => {
                            const isTeam1 = match.team1.id === team.id;
                            const opponent = isTeam1 ? match.team2 : match.team1;
                            const teamSets = isTeam1 ? match.team1Sets : match.team2Sets;
                            const opponentSets = isTeam1 ? match.team2Sets : match.team1Sets;
                            const isWinner = teamSets > opponentSets;

                            return (
                                <tr key={match.id} className="border-b last:border-0">
                                    <td className="p-1.5 whitespace-nowrap">{new Date(match.date).toLocaleDateString()}</td>
                                    <td className="p-1.5 font-semibold">
                                        <div className="flex items-center gap-2">
                                            {opponent.logoUrl ? (
                                                <img src={opponent.logoUrl} alt={opponent.name} className="w-6 h-6 object-contain printable-logo" />
                                            ) : (
                                                <ShieldExclamationIcon className="w-6 h-6 text-gray-400 flex-shrink-0" />
                                            )}
                                            <span>{opponent.name}</span>
                                        </div>
                                    </td>
                                    {match.isFinal ? (
                                        <>
                                            <td className={`p-1.5 font-bold text-center ${isWinner ? 'text-green-600' : 'text-red-600'}`}>
                                                {isWinner ? t('win').toUpperCase() : t('loss').toUpperCase()}
                                            </td>
                                            <td className="p-1.5 font-semibold text-center">{teamSets} - {opponentSets}</td>
                                        </>
                                    ) : (
                                        <td colSpan={2} className="p-1.5 text-center text-gray-500">{t('scheduledStatus')}</td>
                                    )}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                 {teamMatches.length === 0 && <p className="text-center text-gray-500 p-4">{t('noMatchesScheduled')}</p>}
            </section>
            
            <section className="printable-card">
                 <h2 className="text-xl font-bold border-b-2 border-theme pb-1 mb-2">{t('roster')}</h2>
                 <div className="grid grid-cols-2 gap-x-8 gap-y-2">
                    {players.length > 0 ? (
                        players.map(player => (
                            <div key={player.id} className="text-sm">
                                <span className="font-bold">#{player.jerseyNumber}</span> {player.name} <span className="text-gray-600">({player.position})</span>
                            </div>
                        ))
                    ) : (
                        <p className="text-gray-500 p-4 col-span-2">{t('noPlayersFound')}</p>
                    )}
                 </div>
            </section>
        </div>
    );
};

export default PrintableTeamStats;