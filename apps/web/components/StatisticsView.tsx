// components/StatisticsView.tsx

import React, { useMemo, useState } from 'react';
import { League, Match, Referee, UserRole, Gender, Standing, Team, Player } from '../types';
import { ShieldExclamationIcon } from './icons/ShieldExclamationIcon';
import { ClipboardListIcon } from './icons/ClipboardListIcon';
import { CalendarWeekIcon } from './icons/CalendarWeekIcon';
import { UsersIcon } from './icons/UsersIcon';
import { WhistleIcon } from './icons/WhistleIcon';
import { useTranslation } from '../hooks/useTranslation';
import { TrophyIcon } from './icons/TrophyIcon';
import { CalendarXMarkIcon } from './icons/CalendarXMarkIcon';
import { ClockIcon } from './icons/ClockIcon';
import BarChart from './BarChart';
import { CheckCircleIcon } from './icons/CheckCircleIcon';
import { XCircleIcon } from './icons/XCircleIcon';
import { PrinterIcon } from './icons/PrinterIcon';
import RefereeStatsPrintView from './RefereeStatsPrintView';
import { useAuth } from '../contexts/AuthContext';
import AllRefereesPrintView from './AllRefereesPrintView';
import { MailIcon } from './icons/MailIcon';
import { ChartBarIcon } from './icons/ChartBarIcon';
import GeneralStatsPrintView from './GeneralStatsPrintView';


interface StatisticsViewProps {
    league: League | null;
    leagues: League[];
    referees: Referee[];
    onPrint: (title: string, content: React.ReactElement, useWrapper?: boolean, withColor?: boolean, themeColor?: string | null, secondaryThemeColor?: string | null, orientation?: 'portrait' | 'landscape', leagueNameOverride?: string) => void;
}

interface StatCardProps {
    title: string;
    value: React.ReactNode;
    icon: React.ReactNode;
    children?: React.ReactNode;
    valueClassName?: string;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon, children, valueClassName = "text-5xl" }) => (
    <div className="bg-white/5 p-6 rounded-xl flex flex-col border border-white/10">
        <div className="flex items-center">
            <div className="bg-white/10 p-2 rounded-lg">
                {icon}
            </div>
            <h3 className="text-base font-semibold text-gray-300 ml-4 uppercase tracking-wider">{title}</h3>
        </div>
        <div className={`${valueClassName} font-bold text-white mt-4`}>{value}</div>
        {children && <div className="mt-2 text-sm text-gray-400">{children}</div>}
    </div>
);

const StatisticsView: React.FC<StatisticsViewProps> = ({ league, leagues, referees, onPrint }) => {
    const [selectedRefereeId, setSelectedRefereeId] = useState<string>('');
    const { t } = useTranslation();
    const { currentUser } = useAuth();
    const isClubUser = currentUser?.role === UserRole.Club;

    const [selectedPrintStats, setSelectedPrintStats] = useState({
        summary: true,
        roleBreakdown: true,
        weeklyActivity: true,
        teamsRefereed: true,
        matchList: true,
    });


    const stats = useMemo(() => {
        if (!league) return null;

        const { matches, teams, matchFormat } = league;
        const totalTeams = Object.keys(teams).length;
        const totalReferees = referees.length;
        const finalMatches = matches.filter(m => m.isFinal);
        const totalPointsScored = finalMatches.reduce((total, match) => total + [...match.team1Scores, ...match.team2Scores].reduce((s, c) => s + c, 0), 0);

        const postponedMatches = matches.filter(m => m.postponed === true && !m.isFinal).length;
        const roundsPlayed = new Set(finalMatches.map(m => m.round)).size;
        const matchesWithDuration = finalMatches.filter(m => typeof m.matchDurationMinutes === 'number' && m.matchDurationMinutes > 0);
        const totalDuration = matchesWithDuration.reduce((sum, m) => sum + m.matchDurationMinutes!, 0);
        const averageMatchDuration = matchesWithDuration.length > 0 ? Math.round(totalDuration / matchesWithDuration.length) : 0;

        const maleReferees = referees.filter(r => r.gender === Gender.Men).length;
        const femaleReferees = referees.filter(r => r.gender === Gender.Women).length;

        // Standings calculation for team stats
        // FIX: Changed type of standings from Standing[] to Record<string, Standing> to match the value returned by reduce.
        const standings: Record<string, Standing> = (Object.values(teams) as Team[]).reduce((acc, team: Team) => {
            acc[team.id] = { team, matchesPlayed: 0, wins: 0, losses: 0, points: 0, forfeits: 0, wins30: 0, wins31: 0, wins32: 0, losses23: 0, losses13: 0, losses03: 0, setsWon: 0, setsLost: 0, pointsWon: 0, pointsLost: 0, };
            return acc;
        }, {} as Record<string, Standing>);

        finalMatches.forEach(match => {
            if (!standings[match.team1.id] || !standings[match.team2.id]) return;
            const team1Stats = standings[match.team1.id];
            const team2Stats = standings[match.team2.id];
            // ... (rest of standings logic)
            team1Stats.matchesPlayed++; team2Stats.matchesPlayed++;
            team1Stats.setsWon += match.team1Sets; team1Stats.setsLost += match.team2Sets;
            team2Stats.setsWon += match.team2Sets; team2Stats.setsLost += match.team1Sets;
            team1Stats.pointsWon += match.team1Scores.reduce((a, b) => a + b, 0);
            team1Stats.pointsLost += match.team2Scores.reduce((a, b) => a + b, 0);
            team2Stats.pointsWon += match.team2Scores.reduce((a, b) => a + b, 0);
            team2Stats.pointsLost += match.team1Scores.reduce((a, b) => a + b, 0);

            if (match.forfeitTeamId) { standings[match.forfeitTeamId].forfeits++; }

            const processWin = (winner: Standing, loser: Standing, winnerSets: number, loserSets: number) => {
                winner.wins++; loser.losses++;
                if (matchFormat === 'bestOf5') {
                    if (winnerSets === 3 && loserSets < 2) { winner.points += 3; if (loserSets === 0) { winner.wins30++; loser.losses03++; } else { winner.wins31++; loser.losses13++; } }
                    else { winner.points += 2; loser.points += 1; winner.wins32++; loser.losses23++; }
                } else {
                    if (winnerSets === 2 && loserSets === 0) { winner.points += 3; winner.wins30++; loser.losses03++; }
                    else { winner.points += 2; loser.points += 1; winner.wins31++; loser.losses13++; }
                }
            };
            if (match.team1Sets > match.team2Sets) processWin(team1Stats, team2Stats, match.team1Sets, match.team2Sets);
            else if (match.team2Sets > match.team1Sets) processWin(team2Stats, team1Stats, match.team2Sets, match.team1Sets);
        });
        const standingsArray = Object.values(standings);

        // Team Records
        const bestOffense = standingsArray.reduce((prev, curr) => (!prev || curr.pointsWon > prev.pointsWon ? curr : prev), null);
        const bestDefense = standingsArray.reduce((prev, curr) => (!prev || curr.pointsLost < prev.pointsLost ? curr : prev), null);
        const most3_0_wins = standingsArray.reduce((prev, curr) => (!prev || curr.wins30 > prev.wins30 ? curr : prev), null);
        const most3_2_wins = standingsArray.reduce((prev, curr) => (!prev || curr.wins32 > prev.wins32 ? curr : prev), null);

        // Winning Streaks
        const winningStreaks: { [teamId: string]: number } = {};
        for (const teamId in teams) {
            const teamMatches = matches.filter(m => m.isFinal && (m.team1.id === teamId || m.team2.id === teamId)).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
            let maxStreak = 0; let currentStreak = 0;
            teamMatches.forEach(match => {
                const isWinner = (match.team1.id === teamId && match.team1Sets > match.team2Sets) || (match.team2.id === teamId && match.team2Sets > match.team1Sets);
                if (isWinner) { currentStreak++; } else { maxStreak = Math.max(maxStreak, currentStreak); currentStreak = 0; }
            });
            winningStreaks[teamId] = Math.max(maxStreak, currentStreak);
        }
        const topStreakEntry = Object.entries(winningStreaks).reduce((top, current) => (current[1] > top[1] ? current : top), ["", 0]);
        const topStreak = { team: teams[topStreakEntry[0]], streak: topStreakEntry[1] };

        // Venue Insights
        const venueStats: { [venue: string]: { matches: number, homeWins: number, isHomeVenueFor: Set<string> } } = {};
        finalMatches.forEach(match => {
            if (!venueStats[match.location]) venueStats[match.location] = { matches: 0, homeWins: 0, isHomeVenueFor: new Set() };
            venueStats[match.location].matches++;
            if (match.team1.homeVenue === match.location) venueStats[match.location].isHomeVenueFor.add(match.team1.id);
            if (match.team2.homeVenue === match.location) venueStats[match.location].isHomeVenueFor.add(match.team2.id);

            const team1IsHome = match.team1.homeVenue === match.location;
            if (team1IsHome && match.team1Sets > match.team2Sets) venueStats[match.location].homeWins++;
        });
        // FIX: Added a type assertion to the initial value of reduce to prevent TypeScript from inferring a union array type, which caused a type error when accessing properties. The line number from the error (151) was slightly off; this is the correct location for the fix.
        const mostActiveVenue = Object.entries(venueStats).reduce((top, current) => (current[1].matches > top[1].matches ? current : top), ["", { matches: 0, homeWins: 0 }] as [string, { matches: number, homeWins: number }]);
        const bestHomeAdvantage = Object.entries(venueStats).filter(v => v[1].matches > 2 && v[1].isHomeVenueFor.size > 0).reduce((top, current) => {
            const currentRate = current[1].homeWins / current[1].matches;
            const topRate = top ? (top[1].homeWins / top[1].matches) : 0;
            return currentRate > topRate ? current : top;
        }, null as [string, { matches: number; homeWins: number; }] | null);

        // Result Distribution
        const resultDistribution = { '3-0': 0, '3-1': 0, '3-2': 0 };
        finalMatches.forEach(m => {
            const sets = [m.team1Sets, m.team2Sets].sort((a, b) => b - a);
            const key = `${sets[0]}-${sets[1]}` as keyof typeof resultDistribution;
            if (key in resultDistribution) resultDistribution[key]++;
        });
        const resultDistributionData = [{ label: '3-0', value: resultDistribution['3-0'] }, { label: '3-1', value: resultDistribution['3-1'] }, { label: '3-2', value: resultDistribution['3-2'] },];

        // Longest/Shortest Match
        const longestMatch = matchesWithDuration.reduce((max, m) => (!max || m.matchDurationMinutes! > max.matchDurationMinutes! ? m : max), null);
        const shortestMatch = matchesWithDuration.reduce((min, m) => (!min || m.matchDurationMinutes! < min.matchDurationMinutes! ? m : min), null);

        // Player Leaderboards
        const allPlayersMap: Record<string, { player: Player, team: Team }> = {};
        for (const teamId in league.teams) {
            const team = league.teams[teamId];
            for (const playerId in team.players) {
                allPlayersMap[playerId] = { player: team.players[playerId], team };
            }
        }

        const leaderboards: Record<string, Record<string, number>> = { topScorers: {}, bestBlockers: {}, bestServers: {} };
        finalMatches.forEach(match => {
            if (!match.matchStats) return;
            if (match.matchStats.topScorerId) leaderboards.topScorers[match.matchStats.topScorerId] = (leaderboards.topScorers[match.matchStats.topScorerId] || 0) + 1;
            if (match.matchStats.bestBlockerId) leaderboards.bestBlockers[match.matchStats.bestBlockerId] = (leaderboards.bestBlockers[match.matchStats.bestBlockerId] || 0) + 1;
            if (match.matchStats.bestServerId) leaderboards.bestServers[match.matchStats.bestServerId] = (leaderboards.bestServers[match.matchStats.bestServerId] || 0) + 1;
        });

        const createSortedLeaderboard = (board: Record<string, number>) => {
            return Object.entries(board)
                .map(([playerId, count]) => ({ ...allPlayersMap[playerId], count }))
                .filter(p => p.player) // Filter out any potential inconsistencies
                .sort((a, b) => b.count - a.count)
                .slice(0, 5);
        };
        const topScorers = createSortedLeaderboard(leaderboards.topScorers);
        const bestBlockers = createSortedLeaderboard(leaderboards.bestBlockers);
        const bestServers = createSortedLeaderboard(leaderboards.bestServers);

        // Detailed referee stats - aggregate from ALL leagues
        const selectedReferee = referees.find(r => r.id === selectedRefereeId);
        let refereeDetails = null;

        if (selectedReferee) {
            // Collect matches from all leagues
            const isAssigned = (m: Match) => {
                const a = m.assignedReferees;
                return a.main === selectedRefereeId || a.assistant1 === selectedRefereeId || a.table === selectedRefereeId || a.lines.includes(selectedRefereeId);
            };

            // Build per-league data
            const matchesByLeague = leagues
                .map(lg => {
                    const lgMatches = lg.matches
                        .filter(isAssigned)
                        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
                    if (lgMatches.length === 0) return null;

                    const allLgWeeks = [...new Set(lg.matches.map(m => m.round).filter(Boolean))].sort((a, b) => {
                        const numA = parseInt(String(a).match(/\d+/)?.[0] || '0', 10);
                        const numB = parseInt(String(b).match(/\d+/)?.[0] || '0', 10);
                        return numA - numB;
                    });
                    const workedLgWeeks = new Set(lgMatches.map(m => m.round));
                    const weeklyActivity = allLgWeeks.map(week => ({ week, active: workedLgWeeks.has(week) }));

                    return { league: lg, matches: lgMatches, weeklyActivity };
                })
                .filter(Boolean) as { league: League; matches: Match[]; weeklyActivity: { week: string; active: boolean }[] }[];

            // Flatten all matches for aggregate stats
            const refereedMatches = matchesByLeague
                .flatMap(lb => lb.matches)
                .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

            const roleBreakdown = { main: 0, assistant1: 0, table: 0, lines: 0 };
            refereedMatches.forEach(m => {
                const a = m.assignedReferees;
                if (a.main === selectedRefereeId) roleBreakdown.main++;
                if (a.assistant1 === selectedRefereeId) roleBreakdown.assistant1++;
                if (a.table === selectedRefereeId) roleBreakdown.table++;
                a.lines.forEach(id => { if (id === selectedRefereeId) roleBreakdown.lines++; });
            });

            // Overall weekly activity from current league only (for the summary panel)
            const allWeeks = [...new Set(matches.map(m => m.round).filter((r): r is string => !!r))].sort((a, b) => {
                const numA = parseInt(String(a).match(/\d+/)?.[0] || '0', 10);
                const numB = parseInt(String(b).match(/\d+/)?.[0] || '0', 10);
                return numA - numB;
            });
            const workedWeeks = new Set(refereedMatches.map(m => m.round)) as Set<string>;
            const weeklyActivity = allWeeks.map(week => ({ week, active: workedWeeks.has(week) }));

            const teamFrequency: Record<string, number> = {};
            refereedMatches.forEach(m => {
                teamFrequency[m.team1.name] = (teamFrequency[m.team1.name] || 0) + 1;
                teamFrequency[m.team2.name] = (teamFrequency[m.team2.name] || 0) + 1;
            });
            const teamsRefereed = Object.entries(teamFrequency).sort((a, b) => b[1] - a[1]).slice(0, 5);

            refereeDetails = {
                referee: selectedReferee,
                matches: refereedMatches,
                matchesByLeague,
                roleBreakdown,
                weeklyActivity,
                teamsRefereed,
            };
        }

        return {
            matchesPlayed: finalMatches.length, totalTeams, totalReferees, totalPointsScored, postponedMatches, roundsPlayed, averageMatchDuration, refereeDetails, maleReferees, femaleReferees,
            bestOffense, bestDefense, most3_0_wins, most3_2_wins, topStreak, mostActiveVenue, bestHomeAdvantage, resultDistributionData, longestMatch, shortestMatch,
            topScorers, bestBlockers, bestServers,
        };
    }, [league, leagues, referees, selectedRefereeId]);

    const handlePrintStatsToggle = (stat: keyof typeof selectedPrintStats) => {
        setSelectedPrintStats(prev => ({ ...prev, [stat]: !prev[stat] }));
    };

    const handlePrintRefereeReport = () => {
        if (!stats?.refereeDetails || !league) return;
        const { referee, matchesByLeague, ...refStats } = stats.refereeDetails;
        const content = (
            <RefereeStatsPrintView
                league={league}
                referee={referee}
                stats={refStats}
                matchesByLeague={matchesByLeague}
                selectedPrintStats={selectedPrintStats}
            />
        );

        // If data comes from multiple leagues, use a generic header name
        const leagueNameOverride = matchesByLeague.length > 1 ? t('allLeagues') : undefined;

        onPrint(t('refereeReport') + ` - ${referee.name}`, content, true, true, league.themeColor, league.secondaryThemeColor, 'portrait', leagueNameOverride);
    };

    const handlePrintGeneralStats = () => {
        if (!league || !stats) return;
        const content = (
            <GeneralStatsPrintView
                league={league}
                stats={stats as any}
            />
        );
        onPrint(t('statistics'), content, true, true, league.themeColor, league.secondaryThemeColor);
    };


    const handlePrintAllReferees = () => {
        if (!league) return;
        const content = (
            <AllRefereesPrintView
                referees={referees}
                matches={league.matches}
            />
        );
        onPrint(t('allRefereesReport'), content, true, false, league.themeColor, league.secondaryThemeColor);
    };

    if (!league || !stats) {
        return <div className="text-center py-20 text-gray-400"><h2 className="text-2xl font-bold mb-2">{t('noStatsAvailable')}</h2><p>{t('selectLeagueToViewStats')}</p></div>;
    }

    const emailSubject = encodeURIComponent(t('emailReportSubject', { leagueName: league.name }));
    const emailBody = encodeURIComponent(t('emailReportBody', { refereeName: stats.refereeDetails?.referee.name || '' }));

    const TeamRecordCard: React.FC<{ title: string, record: Standing | null, children: React.ReactNode }> = ({ title, record, children }) => {
        if (!record || !record.team) return null;
        return (
            <StatCard
                title={title}
                icon={<TrophyIcon className="w-6 h-6 text-lime-300" />}
                valueClassName="text-3xl"
                value={
                    <div className="flex items-center gap-3">
                        {record.team.logoUrl ?
                            <img src={record.team.logoUrl} alt={record.team.name} className="w-12 h-12 object-contain rounded-full bg-white/10 p-1" />
                            : <ShieldExclamationIcon className="w-12 h-12 text-gray-400" />
                        }
                        <div>
                            <span className="block">{record.team.name}</span>
                            <span className="block text-lg font-semibold text-lime-300 tracking-widest">{record.team.id}</span>
                        </div>
                    </div>
                }
            >
                {children}
            </StatCard>
        );
    };

    const LeaderboardCard: React.FC<{ title: string; leaders: ({ player: Player, team: Team, count: number })[] }> = ({ title, leaders }) => (
        <div className="bg-black/20 p-4 rounded-lg">
            <h4 className="font-semibold text-lime-300 mb-3 text-center">{title}</h4>
            {leaders.length > 0 ? (
                <ul className="space-y-2">
                    {leaders.map(({ player, team, count }, index) => (
                        <li key={player.id} className="flex items-center gap-3 bg-white/5 p-2 rounded">
                            <span className="font-bold text-lg w-6">#{index + 1}</span>
                            {player.photoUrl ? (
                                <img src={player.photoUrl} alt={player.name} className="w-10 h-10 object-cover rounded-full" />
                            ) : (
                                <ShieldExclamationIcon className="w-10 h-10 text-gray-400 p-2 bg-black/20 rounded-full" />
                            )}
                            <div className="flex-grow">
                                <p className="font-bold text-white text-sm">{player.name}</p>
                                <p className="text-xs text-gray-300">{team.name}</p>
                            </div>
                            <div className="text-right">
                                <p className="font-bold text-xl text-lime-300">{count}</p>
                                <p className="text-xs text-gray-400">{t('awardCount')}</p>
                            </div>
                        </li>
                    ))}
                </ul>
            ) : <p className="text-center text-gray-400 text-sm py-8">{t('noDataForChart')}</p>}
        </div>
    );

    return (
        <div className="mt-6 space-y-8">
            <div className="flex justify-end mb-2">
                <button
                    onClick={handlePrintGeneralStats}
                    className="flex items-center gap-2 bg-theme text-on-theme font-bold px-6 py-2 rounded-full hover:opacity-90 transition-all shadow-lg text-sm"
                >
                    <PrinterIcon className="w-5 h-5" /> {t('print')} {t('statistics')}
                </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard title={t('matchesPlayedStat')} value={stats.matchesPlayed} icon={<ClipboardListIcon className="w-6 h-6 text-lime-300" />} />
                <StatCard title={t('totalPointsScored')} value={stats.totalPointsScored.toLocaleString()} icon={<TrophyIcon className="w-6 h-6 text-lime-300" />} />
                <StatCard title={t('registeredTeams')} value={stats.totalTeams} icon={<UsersIcon className="w-6 h-6 text-lime-300" />} />
                <StatCard title={t('registeredReferees')} value={stats.totalReferees} icon={<WhistleIcon className="w-6 h-6 text-lime-300" />} />
                <StatCard title={t('roundsPlayed')} value={stats.roundsPlayed} icon={<CalendarWeekIcon className="w-6 h-6 text-lime-300" />} />
                <StatCard title={t('postponedMatches')} value={stats.postponedMatches} icon={<CalendarXMarkIcon className="w-6 h-6 text-lime-300" />} />
                <StatCard title={t('avgMatchDuration')} value={`${stats.averageMatchDuration} ${t('minutesUnit')}`} icon={<ClockIcon className="w-6 h-6 text-lime-300" />} />
                <StatCard title={t('refereeGenderRatio')} value={`${stats.maleReferees} / ${stats.femaleReferees}`} icon={<UsersIcon className="w-6 h-6 text-lime-300" />} />
            </div>

            <div className="bg-white/5 p-6 rounded-xl border border-white/10">
                <h3 className="text-xl font-bold text-white mb-4">{t('tournamentRecords')}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <TeamRecordCard title={t('bestOffense')} record={stats.bestOffense}><p>{stats.bestOffense?.pointsWon.toLocaleString()} {t('pointsScored')}</p></TeamRecordCard>
                    <TeamRecordCard title={t('bestDefense')} record={stats.bestDefense}><p>{stats.bestDefense?.pointsLost.toLocaleString()} {t('pointsConceded')}</p></TeamRecordCard>
                    <TeamRecordCard title={t('longestWinningStreak')} record={stats.topStreak.team ? { team: stats.topStreak.team } as Standing : null}><p>{stats.topStreak.streak} {t('consecutiveWins')}</p></TeamRecordCard>
                    <TeamRecordCard title={t('cleanSweeps')} record={stats.most3_0_wins}><p>{stats.most3_0_wins?.wins30} {t('wins')}</p></TeamRecordCard>
                    <TeamRecordCard title={t('marathonMatches')} record={stats.most3_2_wins}><p>{stats.most3_2_wins?.wins32} {t('wins')}</p></TeamRecordCard>
                    {stats.longestMatch && <StatCard title={t('longestMatch')} value={`${stats.longestMatch.matchDurationMinutes} ${t('minutes')}`} icon={<ClockIcon className="w-6 h-6 text-lime-300" />}><p>{stats.longestMatch.team1.name} {t('vs')} {stats.longestMatch.team2.name}</p></StatCard>}
                </div>
            </div>

            <div className="bg-white/5 p-6 rounded-xl border border-white/10">
                <h3 className="text-xl font-bold text-white mb-4">{t('playerLeaderboards')}</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <LeaderboardCard title={t('topScorer')} leaders={stats.topScorers} />
                    <LeaderboardCard title={t('bestBlocker')} leaders={stats.bestBlockers} />
                    <LeaderboardCard title={t('bestServer')} leaders={stats.bestServers} />
                </div>
            </div>


            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white/5 p-6 rounded-xl border border-white/10">
                    <h3 className="text-xl font-bold text-white mb-4">{t('venueInsights')}</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {stats.mostActiveVenue[0] && <StatCard title={t('mostActiveVenue')} value={stats.mostActiveVenue[0]} icon={<CalendarWeekIcon className="w-6 h-6 text-lime-300" />}><p>{stats.mostActiveVenue[1].matches} {t('matchesHosted')}</p></StatCard>}
                        {stats.bestHomeAdvantage && <StatCard title={t('bestHomeAdvantage')} value={stats.bestHomeAdvantage[0]} icon={<ShieldExclamationIcon className="w-6 h-6 text-lime-300" />}><p>{((stats.bestHomeAdvantage[1].homeWins / stats.bestHomeAdvantage[1].matches) * 100).toFixed(0)}% {t('homeWinRate')}</p></StatCard>}
                    </div>
                </div>
                <div className="bg-white/5 p-6 rounded-xl border border-white/10">
                    <h3 className="text-xl font-bold text-white mb-4">{t('matchResultDistribution')}</h3>
                    <BarChart data={stats.resultDistributionData} />
                </div>
            </div>

            {!isClubUser && (
                <div className="bg-white/5 p-6 rounded-xl border border-white/10">
                    <h3 className="text-xl font-bold text-white mb-4">{t('refereeStatistics')}</h3>
                    <div className="flex flex-wrap gap-4 items-center">
                        <select value={selectedRefereeId} onChange={e => setSelectedRefereeId(e.target.value)} className="appearance-none bg-white/10 hover:bg-white/20 text-white text-sm font-semibold py-2 pl-3 rounded-full focus:outline-none focus:ring-2 focus:ring-lime-300 transition-colors app-select w-full md:w-1/2" aria-label={t('searchReferee')}>
                            <option value="">-- {t('searchReferee')} --</option>
                            {referees.map(ref => <option key={ref.id} value={ref.id}>{ref.name}</option>)}
                        </select>
                        <button
                            onClick={handlePrintAllReferees}
                            className="flex items-center gap-2 bg-gray-600 text-white font-bold px-4 py-2 rounded-full hover:bg-gray-500 transition-colors text-sm"
                        >
                            <PrinterIcon className="w-4 h-4" /> {t('printAll')}
                        </button>
                    </div>

                    {stats.refereeDetails && (
                        <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
                            <div className="lg:col-span-1 flex flex-col gap-6">
                                {/* Referee Card */}
                                <div className="bg-white/5 border border-white/10 rounded-lg p-4 text-center">
                                    {stats.refereeDetails.referee.photoUrl ? (
                                        <img src={stats.refereeDetails.referee.photoUrl} alt={stats.refereeDetails.referee.name} className="w-32 h-32 object-cover rounded-full mx-auto border-4 border-lime-400" />
                                    ) : (
                                        <div className="w-32 h-32 mx-auto flex items-center justify-center bg-white/10 rounded-full border-4 border-gray-500"><ShieldExclamationIcon className="w-16 h-16 text-gray-400" /></div>
                                    )}
                                    <h4 className="mt-4 text-2xl font-bold">{stats.refereeDetails.referee.name}</h4>
                                    <p className="text-lime-300 font-semibold">{stats.refereeDetails.referee.level}</p>
                                    <p className="mt-2 text-gray-300">{t('totalMatches')}: <span className="font-bold text-white text-lg">{stats.refereeDetails.matches.length}</span></p>
                                    {stats.refereeDetails.referee.email && (
                                        <a
                                            href={`mailto:${stats.refereeDetails.referee.email}?subject=${emailSubject}&body=${emailBody}`}
                                            className="mt-4 w-full flex items-center justify-center gap-2 bg-green-600 text-white font-bold px-4 py-2 rounded-full hover:bg-green-500 transition-colors"
                                        >
                                            <MailIcon className="w-5 h-5" /> {t('emailReport')}
                                        </a>
                                    )}
                                </div>
                                {/* Print Options */}
                                <div className="bg-white/5 border border-white/10 rounded-lg p-4">
                                    <h4 className="font-semibold mb-3">{t('selectStatsToPrint')}</h4>
                                    <div className="space-y-2 text-sm">
                                        {Object.keys(selectedPrintStats).map(key => (
                                            <label key={key} className="flex items-center gap-2 cursor-pointer hover:text-lime-300">
                                                <input type="checkbox" checked={selectedPrintStats[key as keyof typeof selectedPrintStats]} onChange={() => handlePrintStatsToggle(key as keyof typeof selectedPrintStats)} className="form-checkbox bg-transparent border-gray-500 text-lime-400 focus:ring-lime-500 h-4 w-4 rounded" />
                                                {t(key)}
                                            </label>
                                        ))}
                                    </div>
                                    <button onClick={handlePrintRefereeReport} className="mt-4 w-full flex items-center justify-center gap-2 bg-blue-500 text-white font-bold px-4 py-2 rounded hover:bg-blue-400 transition-colors">
                                        <PrinterIcon className="w-5 h-5" /> {t('printReport')}
                                    </button>
                                </div>
                            </div>

                            <div className="lg:col-span-2 space-y-6">
                                {/* New Stats */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="bg-white/5 border border-white/10 rounded-lg p-4">
                                        <h4 className="font-semibold mb-2">{t('roleBreakdown')}</h4>
                                        <BarChart data={[
                                            { label: t('mainRefereeRole'), value: stats.refereeDetails.roleBreakdown.main },
                                            { label: t('assistantRefereeRole'), value: stats.refereeDetails.roleBreakdown.assistant1 },
                                            { label: t('tableOfficialRole'), value: stats.refereeDetails.roleBreakdown.table },
                                            { label: t('lineJudgeRole'), value: stats.refereeDetails.roleBreakdown.lines },
                                        ]} />
                                    </div>
                                    <div className="bg-white/5 border border-white/10 rounded-lg p-4">
                                        <h4 className="font-semibold mb-2">{t('weeklyActivity')}</h4>
                                        <ul className="space-y-1.5 max-h-48 overflow-y-auto text-sm">
                                            {stats.refereeDetails.weeklyActivity.map(({ week, active }) => (
                                                <li key={week} className="flex justify-between items-center bg-black/20 p-1.5 rounded">
                                                    <span>{week}</span>
                                                    {active ? <span className="flex items-center gap-1 font-semibold text-green-400"><CheckCircleIcon className="w-4 h-4" /> {t('active')}</span>
                                                        : <span className="flex items-center gap-1 text-gray-400"><XCircleIcon className="w-4 h-4" /> {t('inactive')}</span>}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>

                                {/* Match List grouped by league */}
                                <div className="bg-white/5 border border-white/10 rounded-lg p-4">
                                    <h4 className="font-semibold mb-2">{t('matchList')} ({stats.refereeDetails.matches.length})</h4>
                                    <div className="max-h-[500px] overflow-y-auto space-y-4">
                                        {stats.refereeDetails.matchesByLeague.length === 0 && <p className="text-center text-gray-400 p-8">{t('noMatchesForReferee')}</p>}
                                        {stats.refereeDetails.matchesByLeague.map(lb => (
                                            <div key={lb.league.id}>
                                                <div className="flex items-center gap-2 mb-1 sticky top-0 bg-[#1a0c4b]/90 backdrop-blur-sm py-1">
                                                    {lb.league.logoUrl && <img src={lb.league.logoUrl} alt={lb.league.name} className="w-5 h-5 object-contain" />}
                                                    <span className="text-lime-300 font-bold text-sm">{lb.league.name}</span>
                                                    <span className="text-gray-400 text-xs">({lb.matches.length})</span>
                                                </div>
                                                <table className="w-full text-sm text-left rtl-table-align">
                                                    <thead className="text-gray-300 uppercase text-xs">
                                                        <tr>
                                                            <th className="p-2">{String(t('week') || 'الجولة')}</th>
                                                            <th className="p-2">{t('date')}</th>
                                                            <th className="p-2">{t('match')}</th>
                                                            <th className="p-2">{t('result')}</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-white/10">
                                                        {lb.matches.map(m => (
                                                            <tr key={m.id}>
                                                                <td className="p-2 whitespace-nowrap text-lime-300 font-semibold">{m.round}</td>
                                                                <td className="p-2 whitespace-nowrap">{new Date(m.date).toLocaleDateString()}</td>
                                                                <td className="p-2 font-semibold">{m.team1.name} {t('vs')} {m.team2.name}</td>
                                                                <td className="p-2 font-bold">{m.isFinal ? `${m.team1Sets} - ${m.team2Sets}` : t('scheduledStatus')}</td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default StatisticsView;