// components/GeneralStatsPrintView.tsx

import React from 'react';
import { League, Player, Team, Standing } from '../types';
import { useTranslation } from '../hooks/useTranslation';
import { ShieldExclamationIcon } from './icons/ShieldExclamationIcon';

interface LeaderboardEntry {
    player: Player;
    team: Team;
    count: number;
}

interface GeneralStatsPrintViewProps {
    league: League;
    stats: {
        matchesPlayed: number;
        totalTeams: number;
        totalReferees: number;
        totalPointsScored: number;
        postponedMatches: number;
        roundsPlayed: number;
        averageMatchDuration: number;
        maleReferees: number;
        femaleReferees: number;
        bestOffense: Standing | null;
        bestDefense: Standing | null;
        most3_0_wins: Standing | null;
        most3_2_wins: Standing | null;
        topStreak: { team: Team | null; streak: number };
        mostActiveVenue: [string, { matches: number; homeWins: number }];
        bestHomeAdvantage: [string, { matches: number; homeWins: number }] | null;
        longestMatch: any;
        shortestMatch: any;
        topScorers: LeaderboardEntry[];
        bestBlockers: LeaderboardEntry[];
        bestServers: LeaderboardEntry[];
    };
}

const GeneralStatsPrintView: React.FC<GeneralStatsPrintViewProps> = ({ league, stats }) => {
    const { t } = useTranslation();

    const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
        <section className="mb-8 printable-card">
            <h2 className="text-xl font-bold border-b-2 border-theme pb-1 mb-4 uppercase tracking-wider">{title}</h2>
            {children}
        </section>
    );

    const StatGrid: React.FC<{ items: { label: string; value: React.ReactNode }[] }> = ({ items }) => (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            {items.map((item, i) => (
                <div key={i} className="text-center p-3 border border-gray-100 rounded">
                    <p className="text-xs text-gray-500 uppercase font-semibold mb-1">{item.label}</p>
                    <p className="text-xl font-bold text-gray-900">{item.value}</p>
                </div>
            ))}
        </div>
    );

    const RecordRow: React.FC<{ label: string; team: Team | null; value: string }> = ({ label, team, value }) => (
        <div className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors">
            <span className="font-semibold text-gray-700">{label}</span>
            <div className="flex items-center gap-4">
                {team && (
                    <div className="flex items-center gap-2">
                        {team.logoUrl ? (
                            <img src={team.logoUrl} alt={team.name} className="w-8 h-8 object-contain" />
                        ) : (
                            <ShieldExclamationIcon className="w-8 h-8 text-gray-300" />
                        )}
                        <span className="font-bold text-gray-900">{team.name}</span>
                    </div>
                )}
                <span className="text-theme font-bold bg-theme/10 px-3 py-1 rounded-full">{value}</span>
            </div>
        </div>
    );

    const LeaderboardTable: React.FC<{ title: string; entries: LeaderboardEntry[] }> = ({ title, entries }) => (
        <div className="flex-1">
            <h3 className="font-bold text-gray-600 mb-2 uppercase text-sm">{title}</h3>
            <table className="w-full text-left text-xs rtl-table-align">
                <thead>
                    <tr className="border-b">
                        <th className="p-1">#</th>
                        <th className="p-1">{t('playerName')}</th>
                        <th className="p-1">{t('team')}</th>
                        <th className="p-1 text-right">{t('awardCount')}</th>
                    </tr>
                </thead>
                <tbody>
                    {entries.map((entry, i) => (
                        <tr key={entry.player.id} className="border-b last:border-0">
                            <td className="p-1.5 font-bold">{i + 1}</td>
                            <td className="p-1.5">{entry.player.name}</td>
                            <td className="p-1.5 text-gray-600">{entry.team.name}</td>
                            <td className="p-1.5 font-bold text-right text-theme">{entry.count}</td>
                        </tr>
                    ))}
                    {entries.length === 0 && (
                        <tr><td colSpan={4} className="p-4 text-center text-gray-400 italic">{t('noDataForChart')}</td></tr>
                    )}
                </tbody>
            </table>
        </div>
    );

    return (
        <div>
            <main>
                <Section title={t('summary')}>
                    <StatGrid items={[
                        { label: t('matchesPlayedStat'), value: stats.matchesPlayed },
                        { label: t('totalPointsScored'), value: stats.totalPointsScored.toLocaleString() },
                        { label: t('registeredTeams'), value: stats.totalTeams },
                        { label: t('registeredReferees'), value: stats.totalReferees },
                        { label: t('roundsPlayed'), value: stats.roundsPlayed },
                        { label: t('postponedMatches'), value: stats.postponedMatches },
                        { label: t('avgMatchDuration'), value: `${stats.averageMatchDuration} ${t('minutesUnit')}` },
                        { label: t('refereeGenderRatio'), value: `${stats.maleReferees} / ${stats.femaleReferees}` },
                    ]} />
                </Section>

                <Section title={t('tournamentRecords')}>
                    <div className="grid grid-cols-1 gap-1">
                        <RecordRow label={t('bestOffense')} team={stats.bestOffense?.team || null} value={`${stats.bestOffense?.pointsWon.toLocaleString()} ${t('pointsScored')}`} />
                        <RecordRow label={t('bestDefense')} team={stats.bestDefense?.team || null} value={`${stats.bestDefense?.pointsLost.toLocaleString()} ${t('pointsConceded')}`} />
                        <RecordRow label={t('longestWinningStreak')} team={stats.topStreak.team} value={`${stats.topStreak.streak} ${t('consecutiveWins')}`} />
                        <RecordRow label={t('cleanSweeps')} team={stats.most3_0_wins?.team || null} value={`${stats.most3_0_wins?.wins30} ${t('wins')}`} />
                        <RecordRow label={t('marathonMatches')} team={stats.most3_2_wins?.team || null} value={`${stats.most3_2_wins?.wins32} ${t('wins')}`} />
                        {stats.longestMatch && (
                            <RecordRow label={t('longestMatch')} team={null} value={`${stats.longestMatch.matchDurationMinutes} ${t('minutes')} (${stats.longestMatch.team1.name} ${t('vs')} ${stats.longestMatch.team2.name})`} />
                        )}
                    </div>
                </Section>

                <Section title={t('playerLeaderboards')}>
                    <div className="flex flex-col md:flex-row gap-8">
                        <LeaderboardTable title={t('topScorer')} entries={stats.topScorers} />
                        <LeaderboardTable title={t('bestBlocker')} entries={stats.bestBlockers} />
                        <LeaderboardTable title={t('bestServer')} entries={stats.bestServers} />
                    </div>
                </Section>

                <Section title={t('venueInsights')}>
                    <div className="grid grid-cols-2 gap-8">
                        <div>
                            <p className="text-sm font-semibold text-gray-500 mb-1">{t('mostActiveVenue')}</p>
                            <p className="text-lg font-bold">{stats.mostActiveVenue[0] || '-'}</p>
                            <p className="text-sm text-gray-600">{stats.mostActiveVenue[1].matches} {t('matchesHosted')}</p>
                        </div>
                        {stats.bestHomeAdvantage && (
                            <div>
                                <p className="text-sm font-semibold text-gray-500 mb-1">{t('bestHomeAdvantage')}</p>
                                <p className="text-lg font-bold">{stats.bestHomeAdvantage[0]}</p>
                                <p className="text-sm text-gray-600">{((stats.bestHomeAdvantage[1].homeWins / stats.bestHomeAdvantage[1].matches) * 100).toFixed(0)}% {t('homeWinRate')}</p>
                            </div>
                        )}
                    </div>
                </Section>
            </main>
        </div>
    );
};

export default GeneralStatsPrintView;
