// components/WeeklyScheduleView.tsx
import React, { useMemo, useState } from 'react';
import { Match, League, Referee } from '../types';
import MatchCard from './MatchCard';
import { useTranslation } from '../hooks/useTranslation';
import { PrintableAppointments } from './PrintableAppointments';
import { PrinterIcon } from './icons/PrinterIcon';
import { ChevronDownIcon } from './icons/ChevronDownIcon';

interface WeeklyScheduleViewProps {
  matches: Match[];
  league: League | null;
  referees: Referee[];
  onPrint: (title: string, content: React.ReactElement, useWrapper?: boolean, withColor?: boolean, themeColor?: string | null, secondaryThemeColor?: string | null) => void;
  onDownloadAppointmentsPdf: (matches: Match[]) => void;
  onDownloadWeekReceiptsPdf: (matches: Match[]) => void;
  onDownloadWeekReceiptsZip: (matches: Match[]) => void;
  onDownloadReceiptPdf: (match: Match) => void;
  onDownloadRefereeAssignmentsPdf: (matches: Match[]) => void;
  onDownloadRefereeAssignmentsExcel: (matches: Match[]) => void;
}

const WeeklyScheduleView: React.FC<WeeklyScheduleViewProps> = ({ matches, league, referees, onPrint, onDownloadAppointmentsPdf, onDownloadWeekReceiptsPdf, onDownloadWeekReceiptsZip, onDownloadReceiptPdf, onDownloadRefereeAssignmentsPdf, onDownloadRefereeAssignmentsExcel }) => {
  const { t } = useTranslation();
  const [selectedMatchIds, setSelectedMatchIds] = useState<Set<number>>(new Set());

  // FIX: Explicitly type matchesByDay to help TypeScript's type inference.
  const matchesByDay: Record<string, Match[]> = useMemo(() => {
    return matches.reduce((acc, match) => {
      const date = new Date(match.date).toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
      if (!acc[date]) {
        acc[date] = [];
      }
      acc[date].push(match);
      return acc;
    }, {} as Record<string, Match[]>);
  }, [matches]);

  const toggleMatchSelection = (id: number) => {
    setSelectedMatchIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAll = () => {
    setSelectedMatchIds(new Set(matches.map(m => m.id)));
  };

  const handleDeselectAll = () => {
    setSelectedMatchIds(new Set());
  };

  const handlePrintAppointments = () => {
    if (!league || matches.length === 0) return;

    // Determine title: Use "Round X" if available, otherwise "Match Appointments"
    let title = t('matchAppointments');
    const firstRound = matches[0]?.round;
    if (firstRound) {
      const roundNum = firstRound.replace(/^Week\s+/i, '');
      if (!isNaN(Number(roundNum))) {
        title = `${t('round')} ${roundNum}`;
      } else {
        title = firstRound;
      }
    }

    const content = <PrintableAppointments league={league} matches={matches} referees={referees} />;
    onPrint(title, content, true, true, league.themeColor, league.secondaryThemeColor);
  };

  const handlePrintSelectedAssignments = () => {
    const selectedMatches = matches.filter(m => selectedMatchIds.has(m.id));
    if (selectedMatches.length === 0) {
      alert(t('noMatchesSelected'));
      return;
    }
    onDownloadRefereeAssignmentsPdf(selectedMatches);
  };

  if (matches.length === 0) {
    return (
      <div className="text-center py-12 text-gray-400">
        <p>{t('noMatchesThisWeek')}</p>
      </div>
    );
  }

  const sortedDateKeys = useMemo(() => {
    return Object.keys(matchesByDay).sort((a, b) => new Date(matchesByDay[a][0].date).getTime() - new Date(matchesByDay[b][0].date).getTime());
  }, [matchesByDay]);

  return (
    <div className="space-y-4 mt-4 text-black">
      <div className="flex flex-wrap gap-2 justify-end">
        <div className="flex gap-4 items-center mr-auto">
          <button
            onClick={handleSelectAll}
            className="text-xs font-semibold text-blue-600 hover:text-blue-500 underline"
          >
            {t('selectAll')}
          </button>
          <button
            onClick={handleDeselectAll}
            className="text-xs font-semibold text-gray-600 hover:text-gray-500 underline"
          >
            {t('deselectAll')}
          </button>
        </div>

        <button
          onClick={handlePrintSelectedAssignments}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2 px-4 rounded-full text-xs transition-colors"
        >
          <PrinterIcon className="w-4 h-4" />
          {t('printSelectedAssignmentsPdf')}
        </button>

        <button
          onClick={handlePrintAppointments}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 px-4 rounded-full text-xs transition-colors"
        >
          <PrinterIcon className="w-4 h-4" />
          {t('matchAppointments')}
        </button>
        <button
          onClick={() => onDownloadAppointmentsPdf(matches)}
          className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 px-4 rounded-full text-xs transition-colors"
        >
          {t('downloadAppointmentsPdf')}
        </button>
        <button
          onClick={() => onDownloadRefereeAssignmentsPdf(matches)}
          className="flex items-center gap-2 bg-[#0b1b56] hover:bg-[#0a1545] text-white font-bold py-2 px-4 rounded-full text-xs transition-colors"
        >
          {t('refereeAssignments') || 'Referee Assignments'} (PDF)
        </button>
        <button
          onClick={() => onDownloadRefereeAssignmentsExcel(matches)}
          className="flex items-center gap-2 bg-amber-600 hover:bg-amber-500 text-white font-bold py-2 px-4 rounded-full text-xs transition-colors"
        >
          {t('downloadExcel') || 'Download Excel'}
        </button>

        <button
          onClick={() => onDownloadWeekReceiptsPdf(matches)}
          className="flex items-center gap-2 bg-purple-600 hover:bg-purple-500 text-white font-bold py-2 px-4 rounded-full text-xs transition-colors"
        >
          {t('downloadWeekReceiptsPdf')}
        </button>
        <button
          onClick={() => onDownloadWeekReceiptsZip(matches)}
          className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-white font-bold py-2 px-4 rounded-full text-xs transition-colors"
        >
          {t('downloadWeekReceiptsZip')}
        </button>
      </div>

      {sortedDateKeys.map(dateString => (
        <div key={dateString}>
          <div className="bg-black text-white font-bold text-sm p-2">{dateString.toUpperCase()}</div>
          <div className="bg-white rounded-b-lg shadow-lg">
            <div className="p-4 space-y-4 bg-gray-50">
              {matchesByDay[dateString].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()).map(match => (
                <MatchCard key={match.id} match={match} league={league} referees={referees} onPrint={onPrint} onDownloadReceiptPdf={onDownloadReceiptPdf} isSelected={selectedMatchIds.has(match.id)} onToggleSelection={toggleMatchSelection} />
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default WeeklyScheduleView;