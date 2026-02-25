// components/RefereeAssignmentsSixPerPagePrintPage.tsx
import React from 'react';
import { League, Match, Referee } from '../types';
import { useTranslation } from '../hooks/useTranslation';

interface Props {
  league: League;
  matches: Match[];
  referees: Referee[];
  pageIndex: number;
  totalPages: number;
  title?: string;
  seasonLabel?: string;
}

const formatDate = (iso: string) => {
  const d = new Date(iso);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
};

const formatTime = (iso: string) => {
  const d = new Date(iso);
  return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: false });
};

const getSeasonFromMatches = (ms: Match[]) => {
  if (!ms || ms.length === 0) return '';
  const years = ms.map(m => new Date(m.date).getFullYear()).filter(y => Number.isFinite(y));
  if (years.length === 0) return '';
  const minY = Math.min(...years);
  const maxY = Math.max(...years);
  return minY === maxY ? `${minY}` : `${minY}/${maxY}`;
};

const nameById = (referees: Referee[], id?: string) => {
  if (!id) return '';
  return referees.find(r => r.id === id)?.name || id;
};

export const RefereeAssignmentsSixPerPagePrintPage: React.FC<Props> = ({ league, matches, referees, pageIndex, totalPages, title, seasonLabel }) => {
  const { t } = useTranslation();
  // Calculate common round if all matches belong to same round
  const commonRound = React.useMemo(() => {
    if (matches.length === 0) return '';
    const first = matches[0].round;
    if (!matches.every(m => m.round === first)) return '';
    // If it's a number, prepend localized "Week"
    if (!isNaN(Number(first))) {
      return `${t('week')} ${first}`;
    }
    return first;
  }, [matches, t]);

  return (
    <div className="w-full h-full bg-white text-black font-sans" style={{ boxSizing: 'border-box', padding: '18px' }}>
      <style>{`
        @media print {
          @page { 
            size: landscape; 
            margin: 0; 
          }
          body { 
            margin: 1cm;
          }
        }
      `}</style>
      {/* Header (PDF-like): federation + league names + logos */}
      <div className="flex items-center justify-between pb-2 mb-2 border-b-2 border-theme">
        <div className="w-1/4 flex items-center">
          {league.federationLogoUrl ? (
            <img src={league.federationLogoUrl} alt="Federation Logo" className="h-12 w-auto object-contain" />
          ) : (
            <div className="h-12 w-12" />
          )}
        </div>

        <div className="w-1/2 text-center">
          <div className="text-[13px] font-extrabold uppercase tracking-wide text-theme leading-tight">
            {t('refereeAssignments') || 'Referee Assignments'}
          </div>
          <div className="text-[12px] font-bold uppercase text-gray-800 leading-tight">
            {league.name}
          </div>
          {commonRound && (
            <div className="mt-0.5 text-[11px] font-bold text-gray-600">
              {commonRound}
            </div>
          )}
          {title && (
            <div className="mt-0.5 text-[10px] font-semibold uppercase text-gray-500">
              {title}
            </div>
          )}
        </div>

        <div className="w-1/4 flex items-center justify-end">
          {league.logoUrl ? (
            <img src={league.logoUrl} alt="League Logo" className="h-12 w-auto object-contain" />
          ) : (
            <div className="h-12 w-12" />
          )}
        </div>
      </div>

      <div className="rounded-lg border border-gray-300 overflow-hidden flex-grow">
        <table className="w-full text-[12px]" style={{ borderCollapse: 'collapse', tableLayout: 'fixed' }}>
          <thead>
            <tr className="bg-[#d8ebff]">
              <th className="p-1 border-b border-gray-300 text-left w-[11%] text-[10px] font-bold">{t('date') || 'Date'}</th>
              <th className="p-1 border-b border-gray-300 text-left w-[7%] text-[10px] font-bold">{t('timeLabel')}</th>
              <th className="p-1 border-b border-gray-300 text-left w-[16%] text-[10px] font-bold">{t('location')}</th>
              <th className="p-1 border-b border-gray-300 text-center w-[26%] text-[10px] font-bold">{t('match') || 'Match'}</th>
              <th className="p-1 border-b border-gray-300 text-left w-[13%] text-[10px] font-bold">{t('mainReferee') || '1er Arbitre'}</th>
              <th className="p-1 border-b border-gray-300 text-left w-[13%] text-[10px] font-bold">{t('assistantReferee1') || '2ème Arbitre'}</th>
              <th className="p-1 border-b border-gray-300 text-left w-[14%] text-[10px] font-bold">{t('tableOfficial') || 'Marqueur'}</th>
            </tr>
          </thead>
          <tbody>
            {matches.map((m, idx) => {
              const bg = idx % 2 === 0 ? 'bg-white' : 'bg-[#f7fbff]';
              const assigned = (m as any).assignedReferees || {};
              return (
                <tr key={m.id} className={bg}>
                  <td className="p-2 border-b border-gray-200 align-middle whitespace-nowrap">{formatDate(m.date)}</td>
                  <td className="p-2 border-b border-gray-200 align-middle font-bold text-base">{formatTime(m.date)}</td>
                  <td className="p-2 border-b border-gray-200 align-middle font-medium text-[10px] leading-tight">{m.location || ''}</td>
                  <td className="p-2 border-b border-gray-200 align-middle">
                    <div className="flex items-center justify-center gap-2 mb-1">
                      {/* Team 1 Logo */}
                      <div className="w-6 h-6 flex-shrink-0 flex items-center justify-center">
                        {m.team1.logoUrl ? <img src={m.team1.logoUrl} className="max-w-full max-h-full object-contain" /> : <div className="w-5 h-5 bg-gray-200 rounded-full" />}
                      </div>
                      <div className="font-bold text-[11px] leading-normal px-2 text-center whitespace-nowrap">
                        {m.team1?.name} <span className="text-theme font-black mx-1">#</span> {m.team2?.name}
                      </div>
                      {/* Team 2 Logo */}
                      <div className="w-6 h-6 flex-shrink-0 flex items-center justify-center">
                        {m.team2.logoUrl ? <img src={m.team2.logoUrl} className="max-w-full max-h-full object-contain" /> : <div className="w-5 h-5 bg-gray-200 rounded-full" />}
                      </div>
                    </div>
                    <div className="text-[9px] text-gray-500 leading-normal text-center">
                      {(() => {
                        const group = league.groups?.find(g => g.teamIds.includes(m.team1.id));
                        return group ? <span className="font-bold text-gray-700">{group.name}</span> : null;
                      })()}
                      {
                        // Show round only if NOT common round
                        !commonRound && m.round ? ` • ${m.round}` : ''
                      }
                      {m.matchNumber ? ` • ${t('matchNumber') || '#'} ${m.matchNumber}` : ''}
                    </div>
                  </td>
                  <td className="p-2 border-b border-gray-200 align-middle font-medium text-[11px]">{nameById(referees, assigned.main)}</td>
                  <td className="p-2 border-b border-gray-200 align-middle font-medium text-[11px]">{nameById(referees, assigned.assistant1)}</td>
                  <td className="p-2 border-b border-gray-200 align-middle font-medium text-[11px]">{nameById(referees, assigned.table)}</td>
                </tr>
              );
            })}
            {/* Minimal padding rows if needed, or remove if filling page naturally */}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex justify-between items-end">
        <div className="text-[10px] text-gray-400">
          {new Date().toLocaleDateString()}
        </div>

        {/* Referee Stamp Footer */}
        {league.refereesCommitteeStampUrl && (
          <div className="flex flex-col items-center">
            <img src={league.refereesCommitteeStampUrl} alt="Stamp" className="h-24 object-contain opacity-90" />
          </div>
        )}

        <div className="text-[10px] text-gray-500 font-bold">
          {pageIndex}/{totalPages}
        </div>
      </div>
    </div>
  );
};

export default RefereeAssignmentsSixPerPagePrintPage;
