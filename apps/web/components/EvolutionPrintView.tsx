// components/EvolutionPrintView.tsx

import React from 'react';
import { League, Team, Match } from '../types';
import { useTranslation } from '../hooks/useTranslation';
import LineChart from './LineChart';
import { ShieldExclamationIcon } from './icons/ShieldExclamationIcon';

interface EvolutionPrintViewProps {
    league: League;
    chartData: any;
    kpis: any;
    chartMode: string;
    selectedGroupName: string;
    teamColorMap: Record<string, string>;
    formGuide: any[];
}

const EvolutionPrintView: React.FC<EvolutionPrintViewProps> = ({
    league,
    chartData,
    kpis,
    chartMode,
    selectedGroupName,
    teamColorMap,
    formGuide
}) => {
    const { t } = useTranslation();

    const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
        <section className="mb-8 printable-card page-break-inside-avoid">
            <h2 className="text-xl font-bold border-b-2 border-theme pb-1 mb-4 uppercase tracking-wider">{title}</h2>
            {children}
        </section>
    );

    return (
        <div className="print-high-contrast">
            {/* KPI Cards */}
            {kpis && (
                <div className="grid grid-cols-3 gap-4 mb-8">
                    {/* Most Rising */}
                    <div className="border border-green-500/50 rounded-xl p-4 text-center bg-green-50">
                        <p className="text-xs text-green-700 font-bold uppercase tracking-wide">{t('mostRising') || 'Most Rising'}</p>
                        <p className="text-xl font-black text-gray-900 mt-1">{(kpis.mostRising as Team | null)?.name ?? '—'}</p>
                        <p className="text-sm text-green-600 font-bold">
                            {kpis.bestRiseDelta > 0 ? `↑ ${kpis.bestRiseDelta} ${t('ranks') || 'ranks'}` : (t('noChange') || 'No change')}
                        </p>
                    </div>
                    {/* Most Stable */}
                    <div className="border border-blue-500/50 rounded-xl p-4 text-center bg-blue-50">
                        <p className="text-xs text-blue-700 font-bold uppercase tracking-wide">{t('mostStable') || 'Most Stable'}</p>
                        <p className="text-xl font-black text-gray-900 mt-1">{(kpis.mostStable as Team | null)?.name ?? '—'}</p>
                        <p className="text-sm text-blue-600 font-bold">{t('stability') || 'Stability'}: {kpis.bestStabilityStd}</p>
                    </div>
                    {/* Longest Streak */}
                    <div className="border border-yellow-500/50 rounded-xl p-4 text-center bg-yellow-50">
                        <p className="text-xs text-yellow-700 font-bold uppercase tracking-wide">{t('longestStreakLabel') || 'Longest Winning Streak'}</p>
                        <p className="text-xl font-black text-gray-900 mt-1">{(kpis.longestStreakTeam as Team | null)?.name ?? '—'}</p>
                        <p className="text-sm text-yellow-600 font-bold">{kpis.longestStreak} {t('consecutiveWins') || 'consecutive wins'}</p>
                    </div>
                </div>
            )}

            {/* Chart Section */}
            <Section title={
                chartMode === 'points' ? (selectedGroupName === t('allGroups') ? t('pointsEvolution') : t('pointsProgressionByGroup', { groupName: selectedGroupName })) :
                    chartMode === 'rank' ? (selectedGroupName === t('allGroups') ? t('rankEvolution') : t('rankProgressionByGroup', { groupName: selectedGroupName })) :
                        chartMode === 'winRate' ? (t('winRateEvolution') || 'Win Rate % Evolution') :
                            (t('setRatioEvolution') || 'Set Ratio Evolution')
            }>
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 mt-2">
                    {chartData ? (
                        <div className="print-chart-container">
                            <LineChart
                                data={chartData.datasets}
                                labels={chartData.labels}
                                yAxis={chartData.yAxis}
                                valueFormatter={chartData.formatter}
                            />
                        </div>
                    ) : (
                        <p className="text-center py-10 text-gray-400 italic">{t('noDataForChart')}</p>
                    )}
                </div>
            </Section>

            {/* Form Guide Table */}
            {formGuide && formGuide.length > 0 && (
                <Section title={t('last5Matches') || 'Last 5 Matches'}>
                    <table className="w-full text-left text-sm border-collapse rtl-table-align">
                        <thead>
                            <tr className="bg-gray-100 border-b-2 border-gray-200">
                                <th className="p-2 w-10"></th>
                                <th className="p-2 font-bold">{t('team')}</th>
                                <th className="p-2 font-bold text-center">{t('last5Matches')}</th>
                                <th className="p-2 font-bold text-right w-20">{t('wins')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {formGuide.map(({ team, results, wins }) => (
                                <tr key={team.id} className="border-b border-gray-100 hover:bg-gray-50">
                                    <td className="p-2 text-center">
                                        <div className="w-3 h-6 rounded mx-auto" style={{ backgroundColor: teamColorMap[team.id] }} />
                                    </td>
                                    <td className="p-2 font-bold text-gray-900">{team.name}</td>
                                    <td className="p-2">
                                        <div className="flex gap-1 justify-center">
                                            {results.map((r: string, i: number) => (
                                                <span
                                                    key={i}
                                                    className={`w-6 h-6 rounded-full text-[10px] font-black flex items-center justify-center ${r === 'W' ? 'bg-green-100 text-green-700 border border-green-300' : 'bg-red-100 text-red-700 border border-red-300'
                                                        }`}
                                                >
                                                    {r}
                                                </span>
                                            ))}
                                            {results.length === 0 && <span className="text-gray-400 italic text-xs">-</span>}
                                        </div>
                                    </td>
                                    <td className="p-2 text-right font-bold text-theme">
                                        {wins} <span className="text-gray-400 font-normal text-xs">/ {results.length}</span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </Section>
            )}
        </div>
    );
};

export default EvolutionPrintView;
