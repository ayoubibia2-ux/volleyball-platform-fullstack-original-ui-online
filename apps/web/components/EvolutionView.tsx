import React, { useMemo, useState, useRef } from 'react';
import { League, Match, Team, Standing } from '../types';
import { useTranslation } from '../hooks/useTranslation';
import LineChart from './LineChart';
import { ShieldExclamationIcon } from './icons/ShieldExclamationIcon';
import { PrinterIcon } from './icons/PrinterIcon';
import EvolutionPrintView from './EvolutionPrintView';

interface EvolutionViewProps {
    league: League;
    onPrint?: (title: string, content: React.ReactElement, useWrapper?: boolean, withColor?: boolean, themeColor?: string | null, secondaryThemeColor?: string | null, orientation?: 'portrait' | 'landscape', leagueNameOverride?: string) => void;
}

const COLOR_PALETTE = [
    '#34d399', '#f87171', '#60a5fa', '#facc15', '#a78bfa', '#fb923c',
    '#2dd4bf', '#f472b6', '#93c5fd', '#d9f99d', '#c4b5fd', '#fdba74',
    '#86efac', '#fca5a5', '#bfdbfe', '#fef08a'
];

type ChartMode = 'points' | 'rank' | 'winRate' | 'setRatio';

const calculateMatchPoints = (match: Match, matchFormat: 'bestOf5' | 'bestOf3'): { team1Points: number; team2Points: number } => {
    if (!match.isFinal) return { team1Points: 0, team2Points: 0 };
    const { team1Sets, team2Sets } = match;
    if (team1Sets === team2Sets) return { team1Points: 0, team2Points: 0 };
    const winnerIsTeam1 = team1Sets > team2Sets;
    const winnerSets = winnerIsTeam1 ? team1Sets : team2Sets;
    const loserSets = winnerIsTeam1 ? team2Sets : team1Sets;
    let winnerPoints = 0, loserPoints = 0;
    if (matchFormat === 'bestOf5') {
        if (winnerSets === 3 && loserSets < 2) { winnerPoints = 3; }
        else { winnerPoints = 2; loserPoints = 1; }
    } else {
        if (winnerSets === 2 && loserSets === 0) { winnerPoints = 3; }
        else { winnerPoints = 2; loserPoints = 1; }
    }
    return { team1Points: winnerIsTeam1 ? winnerPoints : loserPoints, team2Points: winnerIsTeam1 ? loserPoints : winnerPoints };
};

const calculateStandings = (teams: Team[], matches: Match[], matchFormat: 'bestOf5' | 'bestOf3'): Standing[] => {
    const stats: Record<string, Standing> = teams.reduce((acc, team) => {
        acc[team.id] = { team, matchesPlayed: 0, wins: 0, losses: 0, points: 0, forfeits: 0, wins30: 0, wins31: 0, wins32: 0, losses23: 0, losses13: 0, losses03: 0, setsWon: 0, setsLost: 0, pointsWon: 0, pointsLost: 0 };
        return acc;
    }, {} as Record<string, Standing>);

    matches.forEach(match => {
        if (!match.isFinal || !stats[match.team1.id] || !stats[match.team2.id]) return;
        const t1 = stats[match.team1.id]; const t2 = stats[match.team2.id];
        t1.matchesPlayed++; t2.matchesPlayed++;
        t1.setsWon += match.team1Sets; t1.setsLost += match.team2Sets;
        t2.setsWon += match.team2Sets; t2.setsLost += match.team1Sets;
        t1.pointsWon += match.team1Scores.reduce((a, b) => a + b, 0);
        t1.pointsLost += match.team2Scores.reduce((a, b) => a + b, 0);
        t2.pointsWon += match.team2Scores.reduce((a, b) => a + b, 0);
        t2.pointsLost += match.team1Scores.reduce((a, b) => a + b, 0);
        if (match.forfeitTeamId) stats[match.forfeitTeamId].forfeits++;
        const { team1Points, team2Points } = calculateMatchPoints(match, matchFormat);
        t1.points += team1Points; t2.points += team2Points;
        if (match.team1Sets > match.team2Sets) { t1.wins++; t2.losses++; }
        else if (match.team2Sets > match.team1Sets) { t2.wins++; t1.losses++; }
    });

    return Object.values(stats).sort((a, b) => {
        const aTp = a.points - a.forfeits; const bTp = b.points - b.forfeits;
        if (bTp !== aTp) return bTp - aTp;
        if (b.wins !== a.wins) return b.wins - a.wins;
        const aSetR = a.setsLost === 0 ? (a.setsWon > 0 ? Infinity : 0) : a.setsWon / a.setsLost;
        const bSetR = b.setsLost === 0 ? (b.setsWon > 0 ? Infinity : 0) : b.setsWon / b.setsLost;
        if (bSetR !== aSetR) return bSetR - aSetR;
        const aPtR = a.pointsLost === 0 ? (a.pointsWon > 0 ? Infinity : 0) : a.pointsWon / a.pointsLost;
        const bPtR = b.pointsLost === 0 ? (b.pointsWon > 0 ? Infinity : 0) : b.pointsWon / b.pointsLost;
        return bPtR - aPtR;
    });
};

const EvolutionView: React.FC<EvolutionViewProps> = ({ league, onPrint }) => {
    const { t } = useTranslation();
    const [selectedGroupId, setSelectedGroupId] = useState<string>('all');
    const [chartMode, setChartMode] = useState<ChartMode>('points');
    const [focusedTeam, setFocusedTeam] = useState<string | null>(null);
    const [showRoundTable, setShowRoundTable] = useState(false);

    // ─── Compute base data ────────────────────────────────────────────────────
    const { finalMatches, teamsToShow, orderedRounds, teamColorMap } = useMemo(() => {
        if (!league || league.matches.length === 0) return { finalMatches: [], teamsToShow: [], orderedRounds: [], teamColorMap: {} };

        const group = league.groups.find(g => g.id === selectedGroupId);
        const teamsToShow = selectedGroupId === 'all'
            ? Object.values(league.teams) as Team[]
            : group?.teamIds.map(id => league.teams[id]).filter(Boolean) as Team[] || [];

        const teamIds = new Set(teamsToShow.map(t => t.id));
        const finalMatches = league.matches
            .filter(m => m.isFinal && teamIds.has(m.team1.id) && teamIds.has(m.team2.id))
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

        const orderedRounds = [...new Map(finalMatches.map(m => [m.round, m])).keys()];
        const teamColorMap: Record<string, string> = {};
        teamsToShow.forEach((t, i) => { teamColorMap[t.id] = COLOR_PALETTE[i % COLOR_PALETTE.length]; });

        return { finalMatches, teamsToShow, orderedRounds, teamColorMap };
    }, [league, selectedGroupId]);

    // ─── Chart datasets ───────────────────────────────────────────────────────
    const chartData = useMemo(() => {
        if (!league || finalMatches.length === 0 || orderedRounds.length < 2) return null;

        if (chartMode === 'points') {
            const cumPts: Record<string, number> = {};
            teamsToShow.forEach(t => cumPts[t.id] = 0);
            const byRound: Record<string, number[]> = {};
            teamsToShow.forEach(t => byRound[t.id] = []);

            orderedRounds.forEach(round => {
                finalMatches.filter(m => m.round === round).forEach(m => {
                    const { team1Points, team2Points } = calculateMatchPoints(m, league.matchFormat);
                    cumPts[m.team1.id] += team1Points;
                    cumPts[m.team2.id] += team2Points;
                });
                teamsToShow.forEach(t => byRound[t.id].push(cumPts[t.id]));
            });
            return {
                labels: orderedRounds,
                datasets: teamsToShow.map(t => ({ label: t.name, values: byRound[t.id], color: teamColorMap[t.id] })),
                formatter: (v: number) => String(v),
            };
        }

        if (chartMode === 'rank') {
            const byRound: Record<string, number[]> = {};
            teamsToShow.forEach(t => byRound[t.id] = []);
            orderedRounds.forEach((_, i) => {
                const matchesUpTo = finalMatches.filter(m => orderedRounds.indexOf(m.round) <= i);
                const standings = calculateStandings(teamsToShow, matchesUpTo, league.matchFormat);
                teamsToShow.forEach(t => {
                    const rank = standings.findIndex(s => s.team.id === t.id) + 1;
                    byRound[t.id].push(rank || teamsToShow.length);
                });
            });
            return {
                labels: orderedRounds,
                datasets: teamsToShow.map(t => ({ label: t.name, values: byRound[t.id], color: teamColorMap[t.id] })),
                yAxis: { min: 1, max: teamsToShow.length, inverted: true },
                formatter: (v: number) => `#${v}`,
            };
        }

        if (chartMode === 'winRate') {
            const cumWins: Record<string, number> = {};
            const cumPlayed: Record<string, number> = {};
            teamsToShow.forEach(t => { cumWins[t.id] = 0; cumPlayed[t.id] = 0; });
            const byRound: Record<string, number[]> = {};
            teamsToShow.forEach(t => byRound[t.id] = []);

            orderedRounds.forEach(round => {
                finalMatches.filter(m => m.round === round).forEach(m => {
                    cumPlayed[m.team1.id]++;
                    cumPlayed[m.team2.id]++;
                    if (m.team1Sets > m.team2Sets) cumWins[m.team1.id]++;
                    else cumWins[m.team2.id]++;
                });
                teamsToShow.forEach(t => {
                    const rate = cumPlayed[t.id] === 0 ? 0 : Math.round((cumWins[t.id] / cumPlayed[t.id]) * 100);
                    byRound[t.id].push(rate);
                });
            });
            return {
                labels: orderedRounds,
                datasets: teamsToShow.map(t => ({ label: t.name, values: byRound[t.id], color: teamColorMap[t.id] })),
                yAxis: { min: 0, max: 100 },
                formatter: (v: number) => `${v}%`,
            };
        }

        if (chartMode === 'setRatio') {
            const cumSW: Record<string, number> = {};
            const cumSL: Record<string, number> = {};
            teamsToShow.forEach(t => { cumSW[t.id] = 0; cumSL[t.id] = 0; });
            const byRound: Record<string, number[]> = {};
            teamsToShow.forEach(t => byRound[t.id] = []);

            orderedRounds.forEach(round => {
                finalMatches.filter(m => m.round === round).forEach(m => {
                    cumSW[m.team1.id] += m.team1Sets; cumSL[m.team1.id] += m.team2Sets;
                    cumSW[m.team2.id] += m.team2Sets; cumSL[m.team2.id] += m.team1Sets;
                });
                teamsToShow.forEach(t => {
                    const ratio = cumSL[t.id] === 0 ? cumSW[t.id] : Math.round((cumSW[t.id] / Math.max(cumSL[t.id], 1)) * 100) / 100;
                    byRound[t.id].push(ratio);
                });
            });
            const allVals = teamsToShow.flatMap(t => byRound[t.id]);
            const maxRatio = Math.ceil(Math.max(...allVals, 1) * 10) / 10;
            return {
                labels: orderedRounds,
                datasets: teamsToShow.map(t => ({ label: t.name, values: byRound[t.id], color: teamColorMap[t.id] })),
                yAxis: { min: 0, max: maxRatio },
                formatter: (v: number) => v.toFixed(2),
            };
        }

        return null;
    }, [league, finalMatches, teamsToShow, orderedRounds, teamColorMap, chartMode]);

    // ─── Form Guide (last 5 matches per team) ────────────────────────────────
    const formGuide = useMemo(() => {
        return teamsToShow.map(team => {
            const teamMatches = finalMatches
                .filter(m => m.team1.id === team.id || m.team2.id === team.id)
                .slice(-5);
            const results = teamMatches.map(m => {
                const isTeam1 = m.team1.id === team.id;
                const won = isTeam1 ? m.team1Sets > m.team2Sets : m.team2Sets > m.team1Sets;
                return won ? 'W' : 'L';
            });
            const wins = results.filter(r => r === 'W').length;
            return { team, results, wins };
        });
    }, [teamsToShow, finalMatches]);

    // ─── KPI Cards ────────────────────────────────────────────────────────────
    const kpis = useMemo(() => {
        if (!league || orderedRounds.length < 2) return null;

        // Most rising: biggest drop in rank (best = rank 1)
        const ranksByTeam: Record<string, number[]> = {};
        teamsToShow.forEach(t => ranksByTeam[t.id] = []);
        orderedRounds.forEach((_, i) => {
            const matchesUpTo = finalMatches.filter(m => orderedRounds.indexOf(m.round) <= i);
            const standings = calculateStandings(teamsToShow, matchesUpTo, league.matchFormat);
            teamsToShow.forEach(t => {
                const rank = standings.findIndex(s => s.team.id === t.id) + 1;
                ranksByTeam[t.id].push(rank || teamsToShow.length);
            });
        });

        let mostRising: Team | null = null, bestRiseDelta = -Infinity;
        let mostStable: Team | null = null, bestStabilityStd = Infinity;
        teamsToShow.forEach(t => {
            const ranks = ranksByTeam[t.id];
            if (ranks.length >= 2) {
                const delta = ranks[0] - ranks[ranks.length - 1]; // positive = rose
                if (delta > bestRiseDelta) { bestRiseDelta = delta; mostRising = t; }
                const mean = ranks.reduce((a, b) => a + b, 0) / ranks.length;
                const std = Math.sqrt(ranks.reduce((a, b) => a + (b - mean) ** 2, 0) / ranks.length);
                if (std < bestStabilityStd) { bestStabilityStd = std; mostStable = t; }
            }
        });

        // Longest win streak
        let longestStreakTeam: Team | null = null, longestStreak = 0;
        teamsToShow.forEach(team => {
            const teamMatches = finalMatches.filter(m => m.team1.id === team.id || m.team2.id === team.id);
            let streak = 0, maxStreak = 0;
            teamMatches.forEach(m => {
                const isT1 = m.team1.id === team.id;
                const won = isT1 ? m.team1Sets > m.team2Sets : m.team2Sets > m.team1Sets;
                if (won) { streak++; maxStreak = Math.max(maxStreak, streak); }
                else streak = 0;
            });
            if (maxStreak > longestStreak) { longestStreak = maxStreak; longestStreakTeam = team; }
        });

        return { mostRising, bestRiseDelta, mostStable, bestStabilityStd: Math.round(bestStabilityStd * 10) / 10, longestStreakTeam, longestStreak };
    }, [league, teamsToShow, finalMatches, orderedRounds]);

    const handleFocusTeam = (label: string) => {
        const teamName = label;
        if (focusedTeam === teamName) setFocusedTeam(null);
        else setFocusedTeam(teamName);
    };

    const modeButtons: { key: ChartMode; label: string }[] = [
        { key: 'points', label: t('points') || 'Points' },
        { key: 'rank', label: t('rankShort') || t('rank') || 'Rank' },
        { key: 'winRate', label: t('winRate') || 'Win Rate %' },
        { key: 'setRatio', label: t('setRatioShort') || t('setRatio') || 'Sets' },
    ];

    if (!league) {
        return (
            <div className="text-center py-20 text-gray-400">
                <h2 className="text-2xl font-bold mb-2">{t('noStatsAvailable')}</h2>
                <p>{t('selectLeagueToViewStats')}</p>
            </div>
        );
    }

    const selectedGroupName = league.groups.find(g => g.id === selectedGroupId)?.name || t('allGroups');

    return (
        <div className="mt-6 space-y-6">

            {/* ── KPI Cards ─────────────────────────────────────────────── */}
            {kpis && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Most Rising */}
                    <div className="bg-gradient-to-br from-green-900/40 to-green-800/20 border border-green-500/30 rounded-xl p-4 flex items-start gap-3">
                        <div className="text-3xl">🚀</div>
                        <div>
                            <p className="text-xs text-green-400 font-semibold uppercase tracking-wide">{t('mostRising') || 'Most Rising'}</p>
                            <p className="text-lg font-bold text-white mt-0.5">{(kpis.mostRising as Team | null)?.name ?? '—'}</p>
                            <p className="text-xs text-green-300">
                                {kpis.bestRiseDelta > 0 ? `↑ ${kpis.bestRiseDelta} ${t('ranks') || 'ranks'}` : (t('noChange') || 'No change')}
                            </p>
                        </div>
                    </div>
                    {/* Most Stable */}
                    <div className="bg-gradient-to-br from-blue-900/40 to-blue-800/20 border border-blue-500/30 rounded-xl p-4 flex items-start gap-3">
                        <div className="text-3xl">🏆</div>
                        <div>
                            <p className="text-xs text-blue-400 font-semibold uppercase tracking-wide">{t('mostStable') || 'Most Stable'}</p>
                            <p className="text-lg font-bold text-white mt-0.5">{(kpis.mostStable as Team | null)?.name ?? '—'}</p>
                            <p className="text-xs text-blue-300">{t('stability') || 'Stability'}: {kpis.bestStabilityStd}</p>
                        </div>
                    </div>
                    {/* Longest Streak */}
                    <div className="bg-gradient-to-br from-yellow-900/40 to-yellow-800/20 border border-yellow-500/30 rounded-xl p-4 flex items-start gap-3">
                        <div className="text-3xl">⚡</div>
                        <div>
                            <p className="text-xs text-yellow-400 font-semibold uppercase tracking-wide">{t('longestStreakLabel') || 'Longest Winning Streak'}</p>
                            <p className="text-lg font-bold text-white mt-0.5">{(kpis.longestStreakTeam as Team | null)?.name ?? '—'}</p>
                            <p className="text-xs text-yellow-300">{kpis.longestStreak} {t('consecutiveWins') || 'consecutive wins'}</p>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Main Chart Card ────────────────────────────────────────── */}
            <div className="bg-white/5 p-6 rounded-xl border border-white/10">
                <div className="flex flex-wrap justify-between items-center mb-4 gap-4">
                    <h2 className="text-2xl font-bold">
                        {chartMode === 'points' && (selectedGroupId === 'all' ? t('pointsEvolution') : t('pointsProgressionByGroup', { groupName: selectedGroupName }))}
                        {chartMode === 'rank' && (selectedGroupId === 'all' ? t('rankEvolution') : t('rankProgressionByGroup', { groupName: selectedGroupName }))}
                        {chartMode === 'winRate' && (t('winRateEvolution') || 'Win Rate % Evolution')}
                        {chartMode === 'setRatio' && (t('setRatioEvolution') || 'Set Ratio Evolution')}
                    </h2>

                    <div className="flex items-center gap-3 flex-wrap">
                        {/* Group selector */}
                        {league.tournamentType === 'groups' && league.groups.length > 1 && (
                            <select
                                value={selectedGroupId}
                                onChange={e => setSelectedGroupId(e.target.value)}
                                className="appearance-none bg-white/10 hover:bg-white/20 text-white text-sm font-semibold py-2 pl-3 rounded-full focus:outline-none focus:ring-2 focus:ring-lime-300 transition-colors app-select"
                            >
                                <option value="all">{t('allGroups')}</option>
                                {league.groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                            </select>
                        )}

                        {/* Mode toggle — 4 buttons */}
                        <div className="relative flex items-center rounded-full bg-black/20 p-1 text-xs font-semibold gap-0.5">
                            {modeButtons.map(btn => (
                                <button
                                    key={btn.key}
                                    onClick={() => setChartMode(btn.key)}
                                    className={`relative z-10 px-3 py-1.5 rounded-full transition-all duration-200 ${chartMode === btn.key
                                        ? 'bg-lime-500 text-black font-bold shadow'
                                        : 'text-white hover:bg-white/10'
                                        }`}
                                >
                                    {btn.label}
                                </button>
                            ))}
                        </div>
                        {/* Print button */}
                        {onPrint && league && (
                            <button
                                onClick={() => onPrint(
                                    `${t('evolution') || 'Evolution'} — ${league.name}`,
                                    <EvolutionPrintView
                                        league={league}
                                        chartData={chartData}
                                        kpis={kpis}
                                        chartMode={chartMode}
                                        selectedGroupName={selectedGroupName}
                                        teamColorMap={teamColorMap}
                                        formGuide={formGuide}
                                    />,
                                    true, true, league.themeColor, league.secondaryThemeColor, 'landscape'
                                )}
                                className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold px-3 py-2 rounded-full transition-colors"
                            >
                                <PrinterIcon className="w-4 h-4" /> {t('print') || 'Print'}
                            </button>
                        )}
                    </div>
                </div>

                {chartData && chartData.datasets.length > 0 ? (
                    <LineChart
                        data={chartData.datasets}
                        labels={chartData.labels}
                        yAxis={(chartData as { labels: string[]; datasets: { label: string; values: number[]; color: string }[]; yAxis?: { min: number; max: number; inverted?: boolean }; formatter?: (v: number) => string }).yAxis}
                        focusedLabel={focusedTeam}
                        onLabelClick={handleFocusTeam}
                        valueFormatter={(chartData as { labels: string[]; datasets: { label: string; values: number[]; color: string }[]; yAxis?: { min: number; max: number; inverted?: boolean }; formatter?: (v: number) => string }).formatter}
                    />
                ) : (
                    <div className="text-center py-20 text-gray-400">
                        <ShieldExclamationIcon className="w-16 h-16 mx-auto mb-4 text-gray-500" />
                        <h3 className="text-xl font-bold">{t('noDataForChart') || 'No Data'}</h3>
                        <p className="text-sm mt-1 text-gray-500">{t('minRoundsRequired') || 'At least two rounds required.'}</p>
                    </div>
                )}
            </div>

            {/* ── Form Guide ────────────────────────────────────────────── */}
            {formGuide.length > 0 && finalMatches.length > 0 && (
                <div className="bg-white/5 border border-white/10 rounded-xl p-5">
                    <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                        <span>{t('last5Matches') || 'Last 5 Matches'}</span>
                        <span className="text-xs text-gray-400 font-normal">({t('clickToFilter') || 'Click team to filter'})</span>
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                        {formGuide.map(({ team, results, wins }) => (
                            <div
                                key={team.id}
                                className={`flex items-center gap-3 p-3 rounded-lg border transition-all cursor-pointer ${focusedTeam === team.name
                                    ? 'border-lime-400 bg-lime-900/20'
                                    : 'border-white/10 bg-white/5 hover:border-white/20'
                                    }`}
                                onClick={() => handleFocusTeam(team.name)}
                            >
                                <div className="w-3 h-10 rounded-full flex-shrink-0" style={{ backgroundColor: teamColorMap[team.id] }} />
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-bold truncate">{team.name}</p>
                                    <div className="flex gap-1 mt-1">
                                        {results.length === 0
                                            ? <span className="text-xs text-gray-500">{t('noMatches') || 'No matches'}</span>
                                            : results.map((r, i) => (
                                                <span
                                                    key={i}
                                                    className={`w-5 h-5 rounded-full text-xs font-bold flex items-center justify-center ${r === 'W' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
                                                        }`}
                                                >
                                                    {r === 'W' ? (t('win') || 'W') : (t('loss') || 'L')}
                                                </span>
                                            ))
                                        }
                                    </div>
                                </div>
                                <div className="text-right flex-shrink-0">
                                    <span className="text-lg font-black text-lime-400">{wins}</span>
                                    <span className="text-xs text-gray-400">/{results.length}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* ── Round Summary Table ───────────────────────────────────── */}
            {finalMatches.length > 0 && (
                <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
                    <button
                        onClick={() => setShowRoundTable(p => !p)}
                        className="w-full flex items-center justify-between px-5 py-3 text-left hover:bg-white/5 transition-colors"
                    >
                        <h3 className="text-lg font-bold">{t('roundResultsTable') || 'Round Results Table'}</h3>
                        <span className="text-gray-400 text-sm">{showRoundTable ? `▲ ${t('hide') || 'Hide'}` : `▼ ${t('show') || 'Show'}`}</span>
                    </button>

                    {showRoundTable && (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left rtl-table-align">
                                <thead className="bg-white/10 text-gray-300 text-xs uppercase">
                                    <tr>
                                        <th className="px-4 py-2">{t('round') || 'Round'}</th>
                                        <th className="px-4 py-2">{t('date') || 'Date'}</th>
                                        <th className="px-4 py-2">{t('team') || 'Team'} 1</th>
                                        <th className="px-4 py-2 text-center">{t('sets') || 'Sets'}</th>
                                        <th className="px-4 py-2">{t('team') || 'Team'} 2</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5">
                                    {finalMatches.map(m => {
                                        const t1Won = m.team1Sets > m.team2Sets;
                                        const isFocused = focusedTeam
                                            ? m.team1.name === focusedTeam || m.team2.name === focusedTeam
                                            : true;
                                        return (
                                            <tr
                                                key={m.id}
                                                className={`transition-opacity ${isFocused ? 'opacity-100' : 'opacity-20'}`}
                                            >
                                                <td className="px-4 py-2 font-semibold text-lime-300 whitespace-nowrap">{m.round}</td>
                                                <td className="px-4 py-2 text-gray-400 whitespace-nowrap">{new Date(m.date).toLocaleDateString()}</td>
                                                <td className={`px-4 py-2 font-semibold whitespace-nowrap ${t1Won ? 'text-green-400' : 'text-gray-300'}`}>
                                                    {m.team1.name} {t1Won ? '✓' : ''}
                                                </td>
                                                <td className="px-4 py-2 text-center font-black text-white whitespace-nowrap">
                                                    {m.team1Sets} — {m.team2Sets}
                                                </td>
                                                <td className={`px-4 py-2 font-semibold whitespace-nowrap ${!t1Won ? 'text-green-400' : 'text-gray-300'}`}>
                                                    {m.team2.name} {!t1Won ? '✓' : ''}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

        </div>
    );
};

export default EvolutionView;