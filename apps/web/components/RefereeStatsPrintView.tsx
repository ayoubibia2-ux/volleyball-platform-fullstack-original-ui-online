// components/RefereeStatsPrintView.tsx

import React from 'react';
import { League, Match, Referee } from '../types';
import { ShieldExclamationIcon } from './icons/ShieldExclamationIcon';
import { useTranslation } from '../hooks/useTranslation';

interface RefereeStats {
    matches: Match[];
    roleBreakdown: { main: number; assistant1: number; table: number; lines: number; };
    weeklyActivity: { week: string; active: boolean; }[];
    teamsRefereed: [string, number][];
}

interface LeagueBlock {
    league: League;
    matches: Match[];
    weeklyActivity: { week: string; active: boolean }[];
}

interface SelectedPrintStats {
    summary: boolean;
    roleBreakdown: boolean;
    weeklyActivity: boolean;
    teamsRefereed: boolean;
    matchList: boolean;
}

interface PrintViewProps {
    league: League | null;
    referee: Referee;
    stats: RefereeStats;
    matchesByLeague: LeagueBlock[];
    selectedPrintStats: SelectedPrintStats;
}

const RefereeStatsPrintView: React.FC<PrintViewProps> = ({ league, referee, stats, matchesByLeague, selectedPrintStats }) => {
    const { t } = useTranslation();

    return (
        <div className="p-4 font-sans text-black bg-white">
            <header className="pb-4 mb-4 border-b-4 border-theme">
                {/* Referee specific info */}
                <div className="flex items-center gap-6 pt-4 mt-4 rtl-flex-flip">
                    {referee.photoUrl ? (
                        <img src={referee.photoUrl} alt={referee.name} className="w-24 h-24 object-cover rounded-lg border-2 border-gray-300" />
                    ) : (
                        <div className="w-24 h-24 flex-shrink-0 flex items-center justify-center bg-gray-100 rounded-lg border-2 border-gray-300">
                            <ShieldExclamationIcon className="w-12 h-12 text-gray-400" />
                        </div>
                    )}
                    <div>
                        <h2 className="text-2xl font-bold">{referee.name}</h2>
                        <p className="text-xl font-semibold">{referee.level} - {t(referee.gender.toLowerCase())}</p>
                        <p className="text-lg mt-2">{t('totalMatches')}: <span className="font-bold">{stats.matches.length}</span></p>
                        <p className="text-base text-gray-600">{t('leagues') || 'دوريات'}: <span className="font-bold">{matchesByLeague.length}</span></p>
                    </div>
                </div>
            </header>

            <main className="space-y-6">
                {/* Role Breakdown */}
                {selectedPrintStats.roleBreakdown && (
                    <section className="printable-card">
                        <h2 className="text-xl font-bold mb-2 border-b-2 border-theme pb-1">{t('roleBreakdown')}</h2>
                        <table className="w-full text-left rtl-table-align">
                            <tbody>
                                <tr className="border-b"><td className="p-1 font-semibold">{t('mainRefereeRole')}</td><td className="p-1 font-bold text-right">{stats.roleBreakdown.main}</td></tr>
                                <tr className="border-b"><td className="p-1 font-semibold">{t('assistantRefereeRole')}</td><td className="p-1 font-bold text-right">{stats.roleBreakdown.assistant1}</td></tr>
                                <tr className="border-b"><td className="p-1 font-semibold">{t('tableOfficialRole')}</td><td className="p-1 font-bold text-right">{stats.roleBreakdown.table}</td></tr>
                                <tr><td className="p-1 font-semibold">{t('lineJudgeRole')}</td><td className="p-1 font-bold text-right">{stats.roleBreakdown.lines}</td></tr>
                            </tbody>
                        </table>
                    </section>
                )}

                {/* Teams Refereed */}
                {selectedPrintStats.teamsRefereed && stats.teamsRefereed.length > 0 && (
                    <section className="printable-card">
                        <h2 className="text-xl font-bold mb-2 border-b-2 border-theme pb-1">{t('teamsRefereed')}</h2>
                        <table className="w-full text-left rtl-table-align">
                            <thead><tr className="border-b-2"><th className="p-1">{t('team')}</th><th className="p-1 text-right">{t('matches')}</th></tr></thead>
                            <tbody>
                                {stats.teamsRefereed.map(([name, count]) => (
                                    <tr key={name} className="border-b last:border-0">
                                        <td className="p-1.5">{name}</td>
                                        <td className="p-1.5 font-bold text-right">{count} {t('times')}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </section>
                )}

                {/* Per-League Sections */}
                {(selectedPrintStats.weeklyActivity || selectedPrintStats.matchList) && matchesByLeague.length > 0 && (
                    <section>
                        <div className="mb-8">
                            <h3 className="text-xl font-bold border-b-4 border-theme pb-1 mb-4">{t('matchListAllLeagues')}</h3>
                            <div className="text-sm text-gray-600 mb-2 italic">
                                {t('summary')}: {matchesByLeague.length} {t('leagues')} / {stats.matches.length} {t('matchesCount')}
                            </div>
                        </div>
                        <div className="space-y-6">
                            {matchesByLeague.map(lb => (
                                <div key={lb.league.id} className="printable-card border border-gray-200 rounded-lg overflow-hidden">
                                    {/* League header */}
                                    <div className="flex items-center gap-3 bg-gray-100 px-3 py-2 border-b-2 border-theme">
                                        {lb.league.logoUrl && (
                                            <img src={lb.league.logoUrl} alt={lb.league.name} className="w-8 h-8 object-contain" />
                                        )}
                                        <div className="flex-1">
                                            <h3 className="text-base font-bold text-theme">{lb.league.name}</h3>
                                            <span className="text-xs text-gray-600">
                                                {lb.matches.length} {t('matchesCount') || 'Matches'}
                                                {' · '}
                                                {lb.weeklyActivity.filter(w => w.active).length} {t('weeksCount') || 'Weeks'}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="p-3 space-y-4">
                                        {/* Weekly activity per league */}
                                        {selectedPrintStats.weeklyActivity && lb.weeklyActivity.length > 0 && (
                                            <div>
                                                <h4 className="text-sm font-bold mb-1 text-gray-700">{t('weeklyActivity')}</h4>
                                                <div className="flex flex-wrap gap-1">
                                                    {lb.weeklyActivity.map(({ week, active }) => (
                                                        <span
                                                            key={week}
                                                            className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border ${active
                                                                ? 'bg-green-100 border-green-400 text-green-800'
                                                                : 'bg-gray-100 border-gray-300 text-gray-400'
                                                                }`}
                                                        >
                                                            {week}
                                                            {active ? ' ✓' : ''}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* Match list per league */}
                                        {selectedPrintStats.matchList && lb.matches.length > 0 && (
                                            <div>
                                                <h4 className="text-sm font-bold mb-1 text-gray-700">{t('matchList')}</h4>
                                                <table className="w-full text-left text-sm rtl-table-align border border-gray-200">
                                                    <thead className="bg-gray-50">
                                                        <tr className="border-b-2 border-gray-300">
                                                            <th className="p-1.5 font-semibold">{t('week')}</th>
                                                            <th className="p-1.5 font-semibold">{t('date')}</th>
                                                            <th className="p-1.5 font-semibold">{t('match')}</th>
                                                            <th className="p-1.5 font-semibold text-right">{t('result')}</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {lb.matches.map(m => (
                                                            <tr key={m.id} className="border-b last:border-0 hover:bg-gray-50">
                                                                <td className="p-1.5 font-bold text-theme whitespace-nowrap">{m.round}</td>
                                                                <td className="p-1.5 whitespace-nowrap">{new Date(m.date).toLocaleDateString()}</td>
                                                                <td className="p-1.5 font-semibold">{m.team1.name} vs {m.team2.name}</td>
                                                                <td className="p-1.5 font-bold text-right">
                                                                    {m.isFinal
                                                                        ? <span className="text-green-700">{m.team1Sets} - {m.team2Sets}</span>
                                                                        : <span className="text-gray-400">{t('scheduledStatus')}</span>
                                                                    }
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {/* No matches at all */}
                {matchesByLeague.length === 0 && (
                    <p className="text-center text-gray-400 py-8">{t('noMatchesForReferee')}</p>
                )}
            </main>
        </div>
    );
};

export default RefereeStatsPrintView;