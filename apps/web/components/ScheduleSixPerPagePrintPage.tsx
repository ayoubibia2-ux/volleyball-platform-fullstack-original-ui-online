// components/ScheduleSixPerPagePrintPage.tsx
import React from 'react';
import { League, Match } from '../types';
import { useTranslation } from '../hooks/useTranslation';
import { ShieldExclamationIcon } from './icons/ShieldExclamationIcon';

interface Props {
  league: League;
  matches: Match[];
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
  return minY === maxY ? `${minY}/${minY + 1}` : `${minY}/${maxY}`;
};

export const ScheduleSixPerPagePrintPage: React.FC<Props> = ({ league, matches, pageIndex, totalPages, title, seasonLabel }) => {
  const { t } = useTranslation();
  const season = (seasonLabel || getSeasonFromMatches(matches)).trim();

  return (
    <div className="w-full h-full bg-white text-black font-sans" style={{ boxSizing: 'border-box', padding: '20px' }}>
      {/* Header */}
      <div className="flex items-center justify-between pb-3 mb-3 border-b-2 border-theme">
        <div className="w-1/4 flex items-center gap-2">
          {league.logoUrl ? (
            <img src={league.logoUrl} alt="League Logo" className="h-14 w-auto object-contain" />
          ) : (
            <div className="h-14 w-14" />
          )}
        </div>

        <div className="w-1/2 text-center">
          <div className="text-xl font-extrabold uppercase tracking-wide text-theme leading-tight">
            {league.name}
          </div>
          <div className="text-sm font-bold text-gray-700 uppercase">
            {title || t('officialMatchSchedule')}
          </div>
          {season && (
            <div className="mt-1 inline-block text-[11px] font-bold px-3 py-1 rounded-full border border-gray-300">
              {t('season')}: {season}
            </div>
          )}
        </div>

        <div className="w-1/4 flex items-center justify-end gap-2">
          {league.federationLogoUrl ? (
            <img src={league.federationLogoUrl} alt="Federation Logo" className="h-14 w-auto object-contain" />
          ) : (
            <div className="h-14 w-14" />
          )}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-lg border border-gray-300 overflow-hidden">
        <table className="w-full text-[12px]" style={{ borderCollapse: 'collapse', tableLayout: 'fixed' }}>
          <thead>
            <tr className="bg-[#d8ebff]">
              <th className="p-2 border-b border-gray-300 text-left w-[12%]">{t('date') || 'Date'}</th>
              <th className="p-2 border-b border-gray-300 text-left w-[10%]">{t('timeLabel')}</th>
              <th className="p-2 border-b border-gray-300 text-left w-[22%]">{t('location')}</th>
              <th className="p-2 border-b border-gray-300 text-left w-[40%]">{t('match') || 'Match'}</th>
              <th className="p-2 border-b border-gray-300 text-center w-[16%]">{t('matchNumber') || 'No.'}</th>
            </tr>
          </thead>
          <tbody>
            {matches.map((m, idx) => {
              const postponed = Boolean((m as any).postponed) && !(m as any).isFinal;
              const bg = idx % 2 === 0 ? 'bg-white' : 'bg-[#f7fbff]';
              return (
                <tr key={m.id} className={`${bg}`}>
                  <td className="p-2 border-b border-gray-200 align-middle">{formatDate(m.date)}</td>
                  <td className="p-2 border-b border-gray-200 align-middle">
                    {postponed ? (
                      <span className="inline-block text-[10px] font-bold bg-orange-400 text-black px-2 py-0.5 rounded-full">
                        {t('postponedStatus')}
                      </span>
                    ) : (
                      <span className="font-bold">{formatTime(m.date)}</span>
                    )}
                  </td>
                  <td className="p-2 border-b border-gray-200 align-middle truncate">{m.location || ''}</td>
                  <td className="p-2 border-b border-gray-200 align-middle">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="h-6 w-6 bg-white rounded-full border border-gray-200 flex items-center justify-center shrink-0">
                          {m.team1?.logoUrl ? (
                            <img src={m.team1.logoUrl} alt={m.team1.name} className="h-5 w-5 object-contain" />
                          ) : (
                            <ShieldExclamationIcon className="h-4 w-4 text-gray-400" />
                          )}
                        </div>
                        <span className="font-semibold truncate">{m.team1?.name}</span>
                      </div>
                      <span className="font-black text-theme shrink-0">#</span>
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="h-6 w-6 bg-white rounded-full border border-gray-200 flex items-center justify-center shrink-0">
                          {m.team2?.logoUrl ? (
                            <img src={m.team2.logoUrl} alt={m.team2.name} className="h-5 w-5 object-contain" />
                          ) : (
                            <ShieldExclamationIcon className="h-4 w-4 text-gray-400" />
                          )}
                        </div>
                        <span className="font-semibold truncate">{m.team2?.name}</span>
                      </div>
                    </div>
                    {/* Phase / Round small line */}
                    <div className="mt-0.5 text-[10px] text-gray-500 truncate">
                      {(m.phase ? m.phase : '')}{m.round ? ` • ${m.round}` : ''}
                    </div>
                  </td>
                  <td className="p-2 border-b border-gray-200 align-middle text-center font-mono font-bold">
                    {m.matchNumber ? String(m.matchNumber) : ''}
                  </td>
                </tr>
              );
            })}
            {/* Pad to 6 rows for consistent look */}
            {Array.from({ length: Math.max(0, 6 - matches.length) }).map((_, i) => (
              <tr key={`pad-${i}`}>
                <td className="p-2 border-b border-gray-200">&nbsp;</td>
                <td className="p-2 border-b border-gray-200">&nbsp;</td>
                <td className="p-2 border-b border-gray-200">&nbsp;</td>
                <td className="p-2 border-b border-gray-200">&nbsp;</td>
                <td className="p-2 border-b border-gray-200">&nbsp;</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div className="mt-3 flex justify-between items-center text-[10px] text-gray-500">
        <div>{t('generatedByApp') || ''}</div>
        <div>{pageIndex}/{totalPages}</div>
      </div>
    </div>
  );
};

export default ScheduleSixPerPagePrintPage;
