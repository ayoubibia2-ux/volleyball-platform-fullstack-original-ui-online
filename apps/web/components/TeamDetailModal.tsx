// components/TeamDetailModal.tsx

import React, { useState, useMemo } from 'react';
import { Team, League, Player, Match } from '../types';
import { useTranslation } from '../hooks/useTranslation';
import { ShieldExclamationIcon } from './icons/ShieldExclamationIcon';
import { ClipboardListIcon } from './icons/ClipboardListIcon';
import { TrophyIcon } from './icons/TrophyIcon';
import { ChartBarIcon } from './icons/ChartBarIcon';
import { PrinterIcon } from './icons/PrinterIcon';
import PrintableTeamStats from './PrintableTeamStats';
import { MailIcon } from './icons/MailIcon';

interface Stats {
    played: number;
    wins: number;
    losses: number;
    points: number;
}
interface TeamDetailModalProps {
  team: Team;
  league: League;
  onClose: () => void;
  // FIX: Updated onPrint signature to include secondaryThemeColor to match the implementation in App.tsx.
  onPrint: (title: string, content: React.ReactElement, useWrapper?: boolean, withColor?: boolean, themeColor?: string | null, secondaryThemeColor?: string | null) => void;
}

const StatCard: React.FC<{ title: string; value: string | number; icon: React.ReactNode }> = ({ title, value, icon }) => (
    <div className="bg-black/20 p-4 rounded-lg flex items-center gap-4">
        <div className="text-lime-300">{icon}</div>
        <div>
            <div className="text-sm text-gray-300">{title}</div>
            <div className="text-2xl font-bold text-white">{value}</div>
        </div>
    </div>
);


const PlayerCard: React.FC<{ player: Player }> = ({ player }) => (
    <div className="flex items-center gap-3 p-2 bg-black/20 rounded text-left">
      {player.photoUrl ? (
        <img src={player.photoUrl} alt={player.name} className="w-10 h-10 object-cover rounded-full" />
      ) : (
        <div className="w-10 h-10 flex-shrink-0 flex items-center justify-center bg-white/10 rounded-full">
          <ShieldExclamationIcon className="w-6 h-6 text-gray-400" />
        </div>
      )}
      <div>
        <p className="font-semibold text-white text-sm">{player.name}</p>
        <p className="text-xs text-gray-300">#{player.jerseyNumber} - {player.position}</p>
      </div>
    </div>
  );

const TeamDetailModal: React.FC<TeamDetailModalProps> = ({ team, league, onClose, onPrint }) => {
    const { t } = useTranslation();
    const [activeTab, setActiveTab] = useState<'matches' | 'roster'>('matches');

    const { stats, teamMatches } = useMemo(() => {
        const teamMatches = league.matches
            .filter(m => m.team1.id === team.id || m.team2.id === team.id)
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        
        const finalMatches = teamMatches.filter(m => m.isFinal);

        const stats: Stats = { played: 0, wins: 0, losses: 0, points: 0 };
        stats.played = finalMatches.length;

        finalMatches.forEach(match => {
            const isTeam1 = match.team1.id === team.id;
            const teamSets = isTeam1 ? match.team1Sets : match.team2Sets;
            const opponentSets = isTeam1 ? match.team2Sets : match.team1Sets;

            if (teamSets > opponentSets) stats.wins++;
            else stats.losses++;

            if (league.matchFormat === 'bestOf5') {
                if (teamSets === 3 && opponentSets < 2) stats.points += 3;
                else if (teamSets === 3 && opponentSets === 2) stats.points += 2;
                else if (teamSets === 2 && opponentSets === 3) stats.points += 1;
            } else { // bestOf3
                if (teamSets === 2 && opponentSets === 0) stats.points += 3;
                else if (teamSets === 2 && opponentSets === 1) stats.points += 2;
                else if (teamSets === 1 && opponentSets === 2) stats.points += 1;
            }
        });

        return { stats, teamMatches };
    }, [team, league]);
    
    const players = (Object.values(team.players) as Player[])
        // FIX: Correctly sort by jersey number, treating empty strings as high numbers and handling 0 correctly.
        .sort((a, b) => (a.jerseyNumber !== '' ? a.jerseyNumber : 999) - (b.jerseyNumber !== '' ? b.jerseyNumber : 999));

    const handlePrint = () => {
        const content = <PrintableTeamStats team={team} league={league} stats={stats} teamMatches={teamMatches} />;
        onPrint(
            t('teamStatisticsReport', { teamName: team.name }),
            content,
            true,
            false,
            league.themeColor,
            league.secondaryThemeColor
        );
    };

    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="team-details-title">
            <div className="bg-gradient-to-br from-[#1a0c4b] to-[#0d1e8c] rounded-lg shadow-2xl w-full max-w-3xl h-[80vh] flex flex-col border border-white/20" onClick={e => e.stopPropagation()}>
                <header className="flex items-start justify-between p-4 border-b border-white/10">
                    <div className="flex items-center gap-4">
                        {team.logoUrl ? (
                            <img src={team.logoUrl} alt={`${team.name} logo`} className="w-16 h-16 object-contain" />
                        ) : (
                            <div className="w-16 h-16 flex items-center justify-center bg-white/5 rounded-full">
                                <ShieldExclamationIcon className="w-8 h-8 text-gray-400" />
                            </div>
                        )}
                        <div>
                            <h2 id="team-details-title" className="text-2xl font-bold text-white">{team.name}</h2>
                            <p className="text-md font-semibold text-lime-300 tracking-widest">{team.id}</p>
                        </div>
                    </div>
                     <div className="flex items-center gap-2">
                        {team.email && (
                            <a href={`mailto:${team.email}`} className="bg-green-600 text-white p-2 rounded-full hover:bg-green-500 transition-colors" aria-label={t('contactTeam')}>
                                <MailIcon className="w-5 h-5"/>
                            </a>
                        )}
                        <button onClick={handlePrint} className="bg-blue-500 text-white p-2 rounded-full hover:bg-blue-400 transition-colors" aria-label={t('printReport')}>
                            <PrinterIcon className="w-5 h-5" />
                        </button>
                        <button onClick={onClose} className="text-2xl hover:text-red-500 transition-colors" aria-label={t('cancel')}>&times;</button>
                    </div>
                </header>
                
                <div className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4 border-b border-white/10">
                   <StatCard title={t('played')} value={stats.played} icon={<ClipboardListIcon className="w-6 h-6"/>} />
                   <StatCard title={t('wins')} value={stats.wins} icon={<TrophyIcon className="w-6 h-6"/>} />
                   <StatCard title={t('losses')} value={stats.losses} icon={<ShieldExclamationIcon className="w-6 h-6"/>} />
                   <StatCard title={t('points')} value={stats.points} icon={<ChartBarIcon className="w-6 h-6"/>} />
                </div>
                
                <div className="flex p-2 border-b border-white/10">
                    <button onClick={() => setActiveTab('matches')} className={`px-4 py-2 font-semibold rounded-md w-1/2 ${activeTab === 'matches' ? 'bg-white/10 text-lime-300' : 'text-gray-300'}`}>{t('matches')}</button>
                    <button onClick={() => setActiveTab('roster')} className={`px-4 py-2 font-semibold rounded-md w-1/2 ${activeTab === 'roster' ? 'bg-white/10 text-lime-300' : 'text-gray-300'}`}>{t('roster')}</button>
                </div>

                <div className="flex-grow p-4 overflow-y-auto">
                    {activeTab === 'matches' && (
                        <div className="space-y-3">
                            {teamMatches.length > 0 ? teamMatches.map(match => {
                                const isTeam1 = match.team1.id === team.id;
                                const opponent = isTeam1 ? match.team2 : match.team1;
                                const teamSets = isTeam1 ? match.team1Sets : match.team2Sets;
                                const opponentSets = isTeam1 ? match.team2Sets : match.team1Sets;
                                const isWinner = teamSets > opponentSets;

                                return (
                                    <div key={match.id} className="bg-white/5 p-3 rounded-lg flex items-center justify-between gap-2 flex-wrap">
                                        <div className="flex items-center gap-3 flex-grow">
                                            <span className="text-xs text-gray-400 w-24 whitespace-nowrap">{new Date(match.date).toLocaleDateString()}</span>
                                            <div className="flex items-center gap-2">
                                                {opponent.logoUrl ? <img src={opponent.logoUrl} alt={opponent.name} className="w-6 h-6 object-contain" /> : <ShieldExclamationIcon className="w-6 h-6 text-gray-500" />}
                                                <span className="font-semibold">{opponent.name}</span>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            {match.isFinal ? (
                                                <>
                                                    <span className={`font-bold text-lg px-3 py-1 rounded-full ${isWinner ? 'bg-green-500/80 text-white' : 'bg-red-500/80 text-white'}`}>
                                                        {isWinner ? t('win') : t('loss')}
                                                    </span>
                                                    <span className="font-bold text-xl w-16 text-center">{teamSets} - {opponentSets}</span>
                                                </>
                                            ) : (
                                                 <span className="font-semibold text-sm bg-yellow-500/80 text-black px-3 py-1 rounded-full">{t('scheduled')}</span>
                                            )}
                                        </div>
                                    </div>
                                )
                            }) : <p className="text-center text-gray-400 py-10">{t('noMatchesScheduled')}</p>}
                        </div>
                    )}
                     {activeTab === 'roster' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                             {players.length > 0 ? (
                                players.map(player => <PlayerCard key={player.id} player={player} />)
                            ) : (
                                <p className="text-center text-gray-400 py-10 sm:col-span-2">{t('noPlayersFound')}</p>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default TeamDetailModal;
