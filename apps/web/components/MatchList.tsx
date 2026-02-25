import React, { useState } from 'react';
import { Match, League, Referee } from '../types';
import MatchCard from './MatchCard';
import { useTranslation } from '../hooks/useTranslation';
import { PrinterIcon } from './icons/PrinterIcon';
import ResultsPrintView from './ResultsPrintView';
import { ChevronDownIcon } from './icons/ChevronDownIcon';

interface MatchListProps {
  matches: Match[];
  league: League | null;
  referees: Referee[];
  onPrint: (
    title: string,
    content: React.ReactElement,
    useWrapper?: boolean,
    withColor?: boolean,
    themeColor?: string | null,
    secondaryThemeColor?: string | null,
    orientation?: 'portrait' | 'landscape'
  ) => void;
  onDownloadReceiptPdf: (match: Match) => void;
}

const MatchList: React.FC<MatchListProps> = ({ matches, league, referees, onPrint, onDownloadReceiptPdf }) => {
  const { t } = useTranslation();
  const [isLeagueVisible, setIsLeagueVisible] = useState(true);

  // Runtime-safe helpers (data may come from form inputs/localStorage as strings).
  const getMatchNumber = (m: Match): number | null => {
    const raw: any = (m as any).matchNumber;
    const n = typeof raw === 'number'
      ? raw
      : parseInt(String(raw ?? '').replace(/[^0-9]/g, ''), 10);
    return Number.isFinite(n) ? n : null;
  };

  const getGroupName = (m: Match): string => {
    if (!league || !Array.isArray((league as any).groups) || (league as any).groups.length === 0) return '';
    const t1 = (m as any).team1?.id;
    const t2 = (m as any).team2?.id;
    if (!t1 || !t2) return '';
    const g = (league as any).groups.find((grp: any) => (grp.teamIds || []).includes(t1) && (grp.teamIds || []).includes(t2));
    return (g?.name || '').trim();
  };

  if (matches.length === 0) {
    return (
      <div className="text-center py-12 text-gray-400">
        <p>No matches scheduled for this date.</p>
      </div>
    );
  }

  const handlePrintList = () => {
    if (!league || matches.length === 0) return;
    
    const uniqueRounds = [...new Set(matches.map(m => m.round))];
    let printTitle: string;
    
    if (uniqueRounds.length === 1 && uniqueRounds[0]) {
        printTitle = `${t('matchResult')} - ${uniqueRounds[0]}`;
    } else {
        const matchDateForTitle = new Date(matches[0].date);
        printTitle = `${t('matchResult')} - ${matchDateForTitle.toLocaleDateString()}`;
    }

    const content = <ResultsPrintView matches={matches} league={league} />;
    onPrint(printTitle, content, true, true, league.themeColor, league.secondaryThemeColor);
  };
  
  const matchDate = new Date(matches[0].date);
  const dateString = matchDate.toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).toUpperCase();


  return (
    <div className="space-y-0 mt-4">
      <div className="bg-black text-white font-bold text-sm p-2">{dateString}</div>
      <div className="bg-white rounded-b-lg shadow-lg text-black">
        <div className="p-3 border-b border-gray-200 flex justify-between items-center">
          <div className="flex items-center gap-3">
            {league?.logoUrl && <img src={league.logoUrl} alt={league.name} className="h-6 object-contain"/>}
            <h2 className="font-bold">{league?.name}</h2>
          </div>
          <button onClick={() => setIsLeagueVisible(!isLeagueVisible)} className="flex items-center gap-1 text-sm font-semibold text-gray-600">
            {isLeagueVisible ? 'Hide' : 'Show'} <ChevronDownIcon className={`w-4 h-4 transition-transform ${isLeagueVisible ? 'rotate-180' : ''}`} />
          </button>
        </div>
        {isLeagueVisible && (
          <div className="p-4 space-y-4 bg-gray-50">
            {[...matches]
              // IMPORTANT:
              // 1) In Regular Season, if groups exist, sort matches by GROUP (A,B,...) then by match number.
              // 2) Otherwise sort by match number.
              // 3) Fallback to kickoff time when needed.
              .sort((a, b) => {
                const aNum = getMatchNumber(a);
                const bNum = getMatchNumber(b);

                const normalizePhase = (p: any) => String(p ?? '').trim().toLowerCase();
                const regularSeasonLabels = new Set([
                  normalizePhase(t('regularSeason')),
                  'regular season'
                ]);
                const isRegularSeason = (m: Match) => regularSeasonLabels.has(normalizePhase((m as any).phase));

                if (league && isRegularSeason(a) && isRegularSeason(b)) {
                  const aGroup = getGroupName(a);
                  const bGroup = getGroupName(b);

                  if (aGroup || bGroup) {
                    if (aGroup !== bGroup) {
                      const groups: any[] = (league as any).groups || [];
                      const aIdx = aGroup ? groups.findIndex(g => String(g?.name ?? '').trim() === aGroup) : -1;
                      const bIdx = bGroup ? groups.findIndex(g => String(g?.name ?? '').trim() === bGroup) : -1;
                      // Known group order comes first; unknowns go last.
                      if (aIdx !== bIdx) {
                        if (aIdx === -1) return 1;
                        if (bIdx === -1) return -1;
                        return aIdx - bIdx;
                      }
                      // If both unknown, sort group names alphabetically.
                      if (aIdx === -1 && bIdx === -1) {
                        return aGroup.localeCompare(bGroup);
                      }
                    }
                  }
                }

                if (aNum !== null && bNum !== null && aNum !== bNum) return aNum - bNum;
                if (aNum !== null && bNum === null) return -1;
                if (aNum === null && bNum !== null) return 1;

                return new Date(a.date).getTime() - new Date(b.date).getTime();
              })
              .map(match => (
              <MatchCard key={match.id} match={match} league={league} referees={referees} onPrint={onPrint} onDownloadReceiptPdf={onDownloadReceiptPdf} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MatchList;
