// components/AllResultsView.tsx

import React, { useMemo } from 'react';
import { Match, League, Referee } from '../types';
import MatchCard from './MatchCard';
import { useTranslation } from '../hooks/useTranslation';
import { PrinterIcon } from './icons/PrinterIcon';
import ResultsPrintView from './ResultsPrintView';

interface AllResultsViewProps {
  matches: Match[];
  league: League | null;
  referees: Referee[];
  onPrint: (title: string, content: React.ReactElement, useWrapper?: boolean, withColor?: boolean, themeColor?: string | null, secondaryThemeColor?: string | null) => void;
}

const AllResultsView: React.FC<AllResultsViewProps> = ({ matches, league, referees, onPrint }) => {
  const { t, tDisplay } = useTranslation();

  const matchesByRound = useMemo(() => {
    return matches.reduce((acc, match) => {
        const roundKey = `${match.phase} - ${match.round}`;
        if (!acc[roundKey]) acc[roundKey] = [];
        acc[roundKey].push(match);
        return acc;
    }, {} as Record<string, Match[]>);
  }, [matches]);

  const sortedRoundKeys = useMemo(() => Object.keys(matchesByRound).sort((a, b) => {
    const aMatch = matchesByRound[a][0];
    const bMatch = matchesByRound[b][0];
    return new Date(bMatch.date).getTime() - new Date(aMatch.date).getTime();
  }), [matchesByRound]);

  const handlePrint = () => {
    if (!league || matches.length === 0) return;
    const content = <ResultsPrintView matches={matches} league={league} />;
    onPrint(t('allCompletedMatches'), content, true, true, league.themeColor, league.secondaryThemeColor);
  };

  if (matches.length === 0) {
    return (
      <div className="text-center py-12 text-gray-400">
        <p>{t('noResultsFound')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 mt-4">
      <div className="bg-black text-white rounded-lg p-4 flex justify-between items-center">
            <h2 className="font-bold">{league?.name} - {t('allCompletedMatches')}</h2>
            <button onClick={handlePrint} className="flex items-center gap-2 text-sm text-gray-300 hover:text-white font-semibold">
                <PrinterIcon className="w-5 h-5"/> {t('printResults')}
            </button>
      </div>
      
      <div className="space-y-8 text-black">
          {sortedRoundKeys.map(roundKey => {
              const roundMatches = matchesByRound[roundKey];
              const phase = roundMatches[0]?.phase || '';
              const round = roundMatches[0]?.round || '';
              const title = `${tDisplay(phase)} - ${round}`;
              return (
                  <div key={roundKey}>
                      <div className="bg-gray-700 text-white font-bold text-lg p-3 rounded-t-lg">{title.toUpperCase()}</div>
                      <div className="bg-white rounded-b-lg shadow-lg">
                          <div className="p-4 space-y-4 bg-gray-50">
                              {roundMatches.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()).map(match => (
                                  <MatchCard key={match.id} match={match} league={league} referees={referees} onPrint={onPrint} />
                              ))}
                          </div>
                      </div>
                  </div>
              );
          })}
      </div>
    </div>
  );
};

export default AllResultsView;
