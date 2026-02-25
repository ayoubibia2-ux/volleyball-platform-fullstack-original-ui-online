import React, { useMemo, useState } from 'react';
import { Match, Team, Standing, League, LeagueGroup } from '../types';
import { ShieldExclamationIcon } from './icons/ShieldExclamationIcon';
import { PrinterIcon } from './icons/PrinterIcon';
import { useTranslation } from '../hooks/useTranslation';

interface StandingsTableProps {
  league: League | null;
  onPrint: (
    title: string,
    content: React.ReactElement,
    useWrapper?: boolean,
    withColor?: boolean,
    themeColor?: string | null,
    secondaryThemeColor?: string | null,
    orientation?: 'portrait' | 'landscape'
  ) => void;
}

const StandingsTable: React.FC<StandingsTableProps> = ({ league, onPrint }) => {
  const [view, setView] = useState<'BASIC' | 'ADVANCED'>('BASIC');
  const [selectedGroupId, setSelectedGroupId] = useState<string>('all');
  const [printWithColor, setPrintWithColor] = useState(true);
  const { t } = useTranslation();

  const teams = league?.teams || {};
  const matches = league?.matches || [];
  const matchFormat = league?.matchFormat || 'bestOf5';

  const standings = useMemo(() => {
    // Cast `Object.values(teams)` to `Team[]` to ensure `team` is correctly typed in the reducer.
    const stats: Record<string, Standing> = (Object.values(teams) as Team[]).reduce((acc, team: Team) => {
      acc[team.id] = {
        team,
        matchesPlayed: 0,
        wins: 0,
        losses: 0,
        points: 0,
        forfeits: 0,
        wins30: 0,
        wins31: 0,
        wins32: 0,
        losses23: 0,
        losses13: 0,
        losses03: 0,
        setsWon: 0,
        setsLost: 0,
        pointsWon: 0,
        pointsLost: 0,
      };
      return acc;
    }, {} as Record<string, Standing>);

    matches.forEach(match => {
      if (!match.isFinal || !stats[match.team1.id] || !stats[match.team2.id]) return;

      const team1Stats = stats[match.team1.id];
      const team2Stats = stats[match.team2.id];

      team1Stats.matchesPlayed++;
      team2Stats.matchesPlayed++;

      team1Stats.setsWon += match.team1Sets;
      team1Stats.setsLost += match.team2Sets;
      team2Stats.setsWon += match.team2Sets;
      team2Stats.setsLost += match.team1Sets;

      const team1PointsWon = match.team1Scores.reduce((a, b) => a + b, 0);
      const team2PointsWon = match.team2Scores.reduce((a, b) => a + b, 0);

      team1Stats.pointsWon += team1PointsWon;
      team1Stats.pointsLost += team2PointsWon;
      team2Stats.pointsWon += team2PointsWon;
      team2Stats.pointsLost += team1PointsWon;

      if (match.forfeitTeamId) {
        stats[match.forfeitTeamId].forfeits++;
      }

      const isBestOf5 = matchFormat === 'bestOf5';

      const processWin = (winner: Standing, loser: Standing, winnerSets: number, loserSets: number) => {
        winner.wins++;
        loser.losses++;

        if (isBestOf5) {
          if (winnerSets === 3 && loserSets < 2) { // 3-0 or 3-1
            winner.points += 3;
            if (loserSets === 0) { winner.wins30++; loser.losses03++; }
            else { winner.wins31++; loser.losses13++; }
          } else { // 3-2
            winner.points += 2;
            loser.points += 1;
            winner.wins32++;
            loser.losses23++;
          }
        } else { // Best of 3
          if (winnerSets === 2 && loserSets === 0) { // 2-0
            winner.points += 3;
            winner.wins30++; // Re-using for 2-0
            loser.losses03++; // Re-using for 0-2
          } else { // 2-1
            winner.points += 2;
            loser.points += 1;
            winner.wins31++; // Re-using for 2-1
            loser.losses13++; // Re-using for 1-2
          }
        }
      };

      if (match.team1Sets > match.team2Sets) {
        processWin(team1Stats, team2Stats, match.team1Sets, match.team2Sets);
      } else if (match.team2Sets > match.team1Sets) {
        processWin(team2Stats, team1Stats, match.team2Sets, match.team1Sets);
      }
    });

    return Object.values(stats).sort((a, b) => {
      const aTotalPoints = a.points - a.forfeits;
      const bTotalPoints = b.points - b.forfeits;
      if (bTotalPoints !== aTotalPoints) return bTotalPoints - aTotalPoints;
      if (b.wins !== a.wins) return b.wins - a.wins;
      const aSetRatio = a.setsLost === 0 ? (a.setsWon > 0 ? Infinity : 0) : a.setsWon / a.setsLost;
      const bSetRatio = b.setsLost === 0 ? (b.setsWon > 0 ? Infinity : 0) : b.setsWon / b.setsLost;
      if (bSetRatio !== aSetRatio) return bSetRatio - aSetRatio;
      const aPointRatio = a.pointsLost === 0 ? (a.pointsWon > 0 ? Infinity : 0) : a.pointsWon / a.pointsLost;
      const bPointRatio = b.pointsLost === 0 ? (b.pointsWon > 0 ? Infinity : 0) : b.pointsWon / b.pointsLost;
      return bPointRatio - aPointRatio;
    });

  }, [teams, matches, matchFormat]);

  const getSetRatio = (stat: Standing) => (stat.setsLost === 0 ? (stat.setsWon > 0 ? Infinity : 0) : stat.setsWon / stat.setsLost).toFixed(3);
  const getPointRatio = (stat: Standing) => (stat.pointsLost === 0 ? (stat.pointsWon > 0 ? Infinity : 0) : stat.pointsWon / stat.pointsLost).toFixed(3);

  const advancedHeaders = matchFormat === 'bestOf5'
    ? ['3-0', '3-1', '3-2', '2-3', '1-3', '0-3']
    : ['2-0', '2-1', '1-2', '0-2'];

  const groupsToDisplay = useMemo(() => {
    if (!league) return [];
    if (league.tournamentType === 'groups') {
      if (selectedGroupId === 'all') return league.groups;
      if (selectedGroupId === 'best_seconds') {
        const secondPlaceTeams = league.groups.map(g => {
          const groupStandings = standings.filter(s => g.teamIds.includes(s.team.id));
          return groupStandings[1]; // Rank 2
        }).filter(Boolean);

        return [{
          id: 'best_seconds',
          name: t('bestSecondsRanking'),
          teamIds: secondPlaceTeams.map(s => s.team.id),
          isBestSeconds: true
        }];
      }
      return league.groups.filter(g => g.id === selectedGroupId);
    }
    return [{ id: 'league', name: t('overallStandings'), teamIds: Object.keys(league.teams) }];
  }, [league, selectedGroupId, t, standings]);

  const handlePrintClick = () => {
    if (!league) return;
    const content = (
      <div className="bg-white text-black p-4 space-y-8">
        {groupsToDisplay.map(group => {
          let groupStandings = standings.filter(s => group.teamIds.includes(s.team.id));
          if ((group as any).isBestSeconds) {
            // For Best Seconds, we need to re-sort them among themselves
            groupStandings = [...groupStandings].sort((a, b) => {
              const aP = a.points - a.forfeits; const bP = b.points - b.forfeits;
              if (bP !== aP) return bP - aP; if (b.wins !== a.wins) return b.wins - a.wins;
              const aSR = a.setsLost === 0 ? (a.setsWon > 0 ? Infinity : 0) : a.setsWon / a.setsLost; const bSR = b.setsLost === 0 ? (b.setsWon > 0 ? Infinity : 0) : b.setsWon / b.setsLost;
              if (bSR !== aSR) return bSR - aSR; const aPR = a.pointsLost === 0 ? (a.pointsWon > 0 ? Infinity : 0) : a.pointsWon / a.pointsLost; const bPR = b.pointsLost === 0 ? (b.pointsWon > 0 ? Infinity : 0) : b.pointsWon / b.pointsLost; return bPR - aPR;
            });
          }
          return (
            <div key={group.id} className="break-inside-avoid">
              {league?.tournamentType === 'groups' && <h2 className="text-2xl font-bold mb-2 text-theme">{group.name}</h2>}
              <StandingsTableForPrint
                league={league}
                standings={groupStandings}
                getSetRatio={getSetRatio}
                getPointRatio={getPointRatio}
                advancedHeaders={advancedHeaders}
                matchFormat={matchFormat}
                t={t}
              />
            </div>
          );
        })}
      </div>
    );

    let printTitle = t('officialStandings');
    if (league.tournamentType === 'groups' && selectedGroupId !== 'all' && groupsToDisplay[0]) {
      printTitle = `${t('officialStandings')} - ${groupsToDisplay[0].name}`;
    }

    // Standings are wide -> print in landscape.
    onPrint(printTitle, content, true, printWithColor, league.themeColor, league.secondaryThemeColor, 'landscape');
  };

  if (!league || Object.keys(teams).length === 0) {
    return (
      <div className="text-center py-12 text-gray-400">
        <p>{t('noTeamsForStandings')}</p>
        <p className="text-sm">{t('addTeamsInManage')}</p>
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-6">
      <div className="bg-white rounded-lg p-4 flex justify-between items-center text-gray-800 flex-wrap gap-4">
        <div className="flex items-center gap-4 flex-wrap">
          {league.tournamentType === 'groups' && league.groups.length > 1 && (
            <select
              value={selectedGroupId}
              onChange={e => setSelectedGroupId(e.target.value)}
              className="bg-gray-100 border border-gray-300 rounded-full px-4 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              <option value="all">{t('allGroups')}</option>
              <option value="best_seconds">{t('bestSecondsRanking')}</option>
              {league.groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          )}
          <button onClick={handlePrintClick} className="flex items-center gap-2 text-sm text-gray-600 hover:text-black font-semibold">
            <PrinterIcon className="w-5 h-5" /> {t('print')}
          </button>
          <div className="flex items-center space-x-2">
            <label htmlFor="color-print-toggle" className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" id="color-print-toggle" className="sr-only peer" checked={printWithColor} onChange={(e) => setPrintWithColor(e.target.checked)} />
              <div className="w-11 h-6 bg-gray-600 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-lime-500"></div>
            </label>
            <span className="text-sm font-semibold text-gray-600">{t('printWithColor')}</span>
          </div>
        </div>
        <div className="flex items-center border border-gray-300 rounded-full text-sm font-semibold">
          <button onClick={() => setView('BASIC')} className={`px-4 py-1 rounded-full ${view === 'BASIC' ? 'bg-red-600 text-white' : 'text-gray-500'}`}>{t('basic')}</button>
          <button onClick={() => setView('ADVANCED')} className={`px-4 py-1 rounded-full ${view === 'ADVANCED' ? 'bg-red-600 text-white' : 'text-gray-500'}`}>{t('advanced')}</button>
        </div>
      </div>
      {groupsToDisplay.map(group => {
        let groupStandings = standings.filter(s => group.teamIds.includes(s.team.id));
        if ((group as any).isBestSeconds) {
          groupStandings = [...groupStandings].sort((a, b) => {
            const aP = a.points - a.forfeits; const bP = b.points - b.forfeits;
            if (bP !== aP) return bP - aP; if (b.wins !== a.wins) return b.wins - a.wins;
            const aSR = a.setsLost === 0 ? (a.setsWon > 0 ? Infinity : 0) : a.setsWon / a.setsLost; const bSR = b.setsLost === 0 ? (b.setsWon > 0 ? Infinity : 0) : b.setsWon / b.setsLost;
            if (bSR !== aSR) return bSR - aSR; const aPR = a.pointsLost === 0 ? (a.pointsWon > 0 ? Infinity : 0) : a.pointsWon / a.pointsLost; const bPR = b.pointsLost === 0 ? (b.pointsWon > 0 ? Infinity : 0) : b.pointsWon / b.pointsLost; return bPR - aPR;
          });
        }
        if (groupStandings.length === 0) return null;
        return (
          <div key={group.id} className="bg-white rounded-lg overflow-hidden shadow-xl text-gray-800">
            <div className="p-4 border-b border-gray-200">
              <h3 className="text-lg font-bold text-gray-700">{group.name}</h3>
            </div>
            <div className="overflow-x-auto">
              <StandingsTableForPrint
                league={league}
                standings={groupStandings}
                getSetRatio={getSetRatio}
                getPointRatio={getPointRatio}
                advancedHeaders={advancedHeaders}
                matchFormat={matchFormat}
                view={view}
                t={t}
              />
            </div>
          </div>
        )
      })}
    </div>
  );
};


// Extracted table content to a separate component for reuse in printing
const StandingsTableForPrint: React.FC<{
  league: League | null;
  standings: Standing[],
  getSetRatio: (stat: Standing) => string,
  getPointRatio: (stat: Standing) => string,
  advancedHeaders: string[],
  matchFormat: 'bestOf5' | 'bestOf3',
  t: (key: string) => string;
  view?: 'BASIC' | 'ADVANCED'
}> = ({ league, standings, getSetRatio, getPointRatio, advancedHeaders, matchFormat, t, view = 'ADVANCED' }) => {
  if (view === 'BASIC') {
    return (
      <table className="w-full text-sm text-left rtl-table-align">
        <thead className="text-gray-500 text-xs">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">{t('rank')}</th>
            <th scope="col" className="px-6 py-3 font-medium"></th>
            <th scope="col" className="px-4 py-3 font-medium text-right">{t('won')}</th>
            <th scope="col" className="px-4 py-3 font-medium text-right">{t('points')}</th>
            <th scope="col" className="px-4 py-3 font-medium text-right">{t('setRatio')}</th>
            <th scope="col" className="px-4 py-3 font-medium text-right">{t('pointRatio')}</th>
          </tr>
        </thead>
        <tbody>
          {standings.map((stat, index) => {
            const isPlayoff = index < (league?.playoffTeamCount ?? 8);
            const isRelegation = league && league.relegationTeamCount > 0 && index >= standings.length - league.relegationTeamCount;
            const totalPoints = stat.points - stat.forfeits;

            return (
              <tr key={stat.team.id} className="border-t border-gray-200 text-gray-900">
                <td className="px-4 py-4 text-center">
                  <div className="flex items-center">
                    <span className="font-bold text-base w-6">{index + 1}</span>
                    <div className={`h-6 w-1 ${isPlayoff ? 'bg-green-500' : isRelegation ? 'bg-red-500' : 'bg-gray-300'}`}></div>
                  </div>
                </td>
                <td className="px-6 py-4 font-bold whitespace-nowrap">
                  <div className="flex items-center gap-3">
                    {stat.team.logoUrl ? (
                      <img src={stat.team.logoUrl} alt={stat.team.name} className="w-8 h-8 object-contain printable-logo" />
                    ) : (
                      <div className="w-8 h-8 flex items-center justify-center bg-gray-200 rounded-full">
                        <ShieldExclamationIcon className="w-5 h-5 text-gray-500" />
                      </div>
                    )}
                    {stat.team.name}
                  </div>
                </td>
                <td className="px-4 py-4 text-right font-semibold">{stat.wins}</td>
                <td className="px-4 py-4 text-right font-bold">{totalPoints}</td>
                <td className="px-4 py-4 text-right font-semibold">{getSetRatio(stat)}</td>
                <td className="px-4 py-4 text-right font-semibold">{getPointRatio(stat)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  }

  return (
    <table className="w-full text-sm text-left rtl-table-align">
      <thead className="text-gray-500 text-xs uppercase">
        <tr className="border-b-2 border-secondary-theme">
          <th rowSpan={2} className="px-2 py-2 font-semibold">{t('rank')}</th>
          <th rowSpan={2} className="px-2 py-2 font-semibold"></th>
          <th colSpan={3} className="px-2 py-2 text-center font-semibold border-l border-gray-200">{t('matches')}</th>
          <th colSpan={matchFormat === 'bestOf5' ? 7 : 5} className="px-2 py-2 text-center font-semibold border-l border-gray-200">{t('resultDetails')}</th>
          <th colSpan={3} className="px-2 py-2 text-center font-semibold border-l border-gray-200">{t('sets')}</th>
          <th colSpan={3} className="px-2 py-2 text-center font-semibold border-l border-gray-200">{t('points')}</th>
        </tr>
        <tr className="border-b-2 border-secondary-theme">
          <th className="px-2 py-2 text-center font-semibold border-l border-gray-200">{t('total')}</th>
          <th className="px-2 py-2 text-center font-semibold">{t('won')}</th>
          <th className="px-2 py-2 text-center font-semibold">{t('lost')}</th>

          {advancedHeaders.map(h => <th key={h} className={`px-2 py-2 text-center font-semibold ${h === advancedHeaders[0] ? 'border-l border-gray-200' : ''}`}>{h}</th>)}
          <th className="px-2 py-2 text-center font-semibold">{t('points')}</th>

          <th className="px-2 py-2 text-center font-semibold border-l border-gray-200">{t('won')}</th>
          <th className="px-2 py-2 text-center font-semibold">{t('lost')}</th>
          <th className="px-2 py-2 text-center font-semibold">{t('ratio')}</th>

          <th className="px-2 py-2 text-center font-semibold border-l border-gray-200">{t('won')}</th>
          <th className="px-2 py-2 text-center font-semibold">{t('lost')}</th>
          <th className="px-2 py-2 text-center font-semibold">{t('ratio')}</th>
        </tr>
      </thead>
      <tbody>
        {standings.map((stat, index) => {
          const isPlayoff = index < (league?.playoffTeamCount ?? 0);
          const isRelegation = league && league.relegationTeamCount > 0 && index >= standings.length - league.relegationTeamCount;
          const totalPoints = stat.points - stat.forfeits;

          return (
            <tr key={stat.team.id} className={`border-b border-gray-200 last:border-0 relative text-gray-800 ${isPlayoff ? 'bg-green-50' : ''} ${isRelegation ? 'bg-red-50' : ''}`}>
              <td className="px-2 py-4 text-center font-bold">{index + 1}</td>
              <td className="px-2 py-4 font-bold whitespace-nowrap">
                <div className="flex items-center gap-2">
                  {stat.team.logoUrl ? <img src={stat.team.logoUrl} alt={stat.team.name} className="w-6 h-6 object-contain printable-logo" /> : <ShieldExclamationIcon className="w-6 h-6 text-gray-400" />}
                  {stat.team.name}
                </div>
              </td>
              <td className="px-2 py-4 text-center font-semibold border-l border-gray-200">{stat.matchesPlayed}</td>
              <td className="px-2 py-4 text-center">{stat.wins}</td>
              <td className="px-2 py-4 text-center">{stat.losses}</td>

              {matchFormat === 'bestOf5' ? (
                <>
                  <td className="px-2 py-4 text-center border-l border-gray-200">{stat.wins30}</td>
                  <td className="px-2 py-4 text-center">{stat.wins31}</td>
                  <td className="px-2 py-4 text-center">{stat.wins32}</td>
                  <td className="px-2 py-4 text-center">{stat.losses23}</td>
                  <td className="px-2 py-4 text-center">{stat.losses13}</td>
                  <td className="px-2 py-4 text-center">{stat.losses03}</td>
                </>
              ) : (
                <>
                  <td className="px-2 py-4 text-center border-l border-gray-200">{stat.wins30}</td>
                  <td className="px-2 py-4 text-center">{stat.wins31}</td>
                  <td className="px-2 py-4 text-center">{stat.losses13}</td>
                  <td className="px-2 py-4 text-center">{stat.losses03}</td>
                </>
              )}

              <td className="px-2 py-4 text-center font-bold">{totalPoints}</td>
              <td className="px-2 py-4 text-center border-l border-gray-200">{stat.setsWon}</td>
              <td className="px-2 py-4 text-center">{stat.setsLost}</td>
              <td className="px-2 py-4 text-center font-bold">{getSetRatio(stat)}</td>
              <td className="px-2 py-4 text-center border-l border-gray-200">{stat.pointsWon}</td>
              <td className="px-2 py-4 text-center">{stat.pointsLost}</td>
              <td className="px-2 py-4 text-center font-bold">{getPointRatio(stat)}</td>
              {isPlayoff && index === (league?.playoffTeamCount ?? 0) - 1 && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-green-500"></div>}
              {isRelegation && index === standings.length - (league?.relegationTeamCount ?? 0) && <div className="absolute top-0 left-0 right-0 h-0.5 bg-red-500"></div>}
            </tr>
          )
        })}
      </tbody>
    </table>
  );
}

export default StandingsTable;