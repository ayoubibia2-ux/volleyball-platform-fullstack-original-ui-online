// components/PrintableAppointments.tsx

import React, { useMemo } from 'react';
import { League, Match, Referee } from '../types';
import { useTranslation } from '../hooks/useTranslation';
import { ShieldExclamationIcon } from './icons/ShieldExclamationIcon';

interface PrintableAppointmentsProps {
  league: League;
  matches: Match[];
  referees: Referee[];
}

export const PrintableAppointments: React.FC<PrintableAppointmentsProps> = ({ league, matches, referees }) => {
  const { t } = useTranslation();

  // Group name resolution (important when league uses groups but match.phase is not reliable)
  const groupNameByMatchId = useMemo(() => {
    const map: Record<number, string> = {};
    if (!league || league.tournamentType !== 'groups') return map;
    const groups = league.groups || [];

    for (const m of matches) {
      const g = groups.find(gr => gr.teamIds?.includes(m.team1?.id) && gr.teamIds?.includes(m.team2?.id));
      if (g) map[m.id] = g.name;
    }
    return map;
  }, [league, matches]);

  const getRefereeName = (id?: string) => {
    if (!id || id.trim() === '') return '';
    return referees.find(r => r.id === id)?.name || id; // fallback to id if not found
  };

  const AppointmentCard: React.FC<{ match: Match }> = ({ match }) => {
    const { t, tDisplay } = useTranslation();

    const displayRound = (roundStr: string) => {
      if (roundStr?.startsWith('Week ')) {
        return `${t('week')} ${roundStr.substring(5)}`;
      }
      return roundStr;
    };

    const assigned = match.assignedReferees || { lines: [] };
    const officials = [
      { role: t('mainReferee'), name: getRefereeName(assigned.main) },
      { role: t('assistantReferee1'), name: getRefereeName(assigned.assistant1) },
      { role: t('tableOfficial'), name: getRefereeName(assigned.table) },
      ...(assigned.lines || []).filter(Boolean).map((refId, index) => (
        { role: `${t('lineJudge')} ${index + 1}`, name: getRefereeName(refId) }
      ))
    ].filter(o => o.name && o.name.trim() !== '');

    const groupName = groupNameByMatchId[match.id] || (league.tournamentType === 'groups' ? (match.phase ? tDisplay(match.phase) : '') : (match.phase ? tDisplay(match.phase) : ''));

    const time = new Date(match.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
    const dateLabel = new Date(match.date).toLocaleDateString([], { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }).toUpperCase();

    return (
      <div className="break-inside-avoid">
        {/* Card container (Clean white + border) */}
        <div className="rounded-xl overflow-hidden shadow-sm border border-gray-200 bg-white">
          {/* Top strip */}
          <div className="flex items-center justify-between px-4 py-2 bg-gray-100 border-b border-gray-200">
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase tracking-widest text-white/60">{t('match')}</span>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-theme">
                N0.{String(match.matchNumber).padStart(2, '0')}
              </span>
              {groupName && (
                <span className="ml-2 text-[10px] font-bold uppercase tracking-wider text-gray-500">• {groupName}</span>
              )}
            </div>

            {/* Round / Week */}
            <div className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
              {match.round ? displayRound(match.round) : ''}
            </div>
          </div>

          {/* Main row */}
          <div className="px-5 py-4">
            <div className="flex items-center justify-between gap-4">
              {/* Home */}
              <div className="flex items-center gap-3 flex-1 justify-end min-w-0">
                <div className="min-w-0">
                  <div className="text-black font-extrabold uppercase tracking-wide text-lg text-right truncate">
                    {match.team1?.name}
                  </div>
                </div>
                <div className="bg-white rounded-full h-12 w-12 flex items-center justify-center shrink-0">
                  {match.team1?.logoUrl ? (
                    <img src={match.team1.logoUrl} alt={match.team1.name} className="h-10 w-10 object-contain" />
                  ) : (
                    <ShieldExclamationIcon className="h-7 w-7 text-gray-300" />
                  )}
                </div>
              </div>

              {/* Center time block */}
              <div className="shrink-0">
                <div className="bg-white border-2 border-theme rounded-xl px-6 py-3 text-center">
                  <div className="text-4xl font-black text-black tracking-tight leading-none">{time}</div>
                  <div className="mt-1 text-[10px] font-bold uppercase tracking-widest text-gray-500">{dateLabel}</div>
                </div>
              </div>

              {/* Away */}
              <div className="flex items-center gap-3 flex-1 justify-start min-w-0">
                <div className="bg-white rounded-full h-12 w-12 flex items-center justify-center shrink-0">
                  {match.team2?.logoUrl ? (
                    <img src={match.team2.logoUrl} alt={match.team2.name} className="h-10 w-10 object-contain" />
                  ) : (
                    <ShieldExclamationIcon className="h-7 w-7 text-gray-300" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-black font-extrabold uppercase tracking-wide text-lg text-left truncate">
                    {match.team2?.name}
                  </div>
                </div>
              </div>
            </div>

            {/* Venue + Result (if final) */}
            <div className="mt-3 flex items-center justify-between gap-3">
              <div className="text-gray-600 text-xs font-semibold uppercase tracking-wider truncate">
                📍 {match.location || '—'}
              </div>
              {match.isFinal && (
                <div className="text-black font-extrabold text-sm">
                  {match.team1Sets} - {match.team2Sets}
                </div>
              )}
            </div>
          </div>

          {/* Referees footer (this is the part you said was missing) */}
          <div className="px-5 py-3 bg-gray-50 border-t border-gray-100">
            {officials.length > 0 ? (
              <div className="text-[11px] text-gray-800 leading-relaxed">
                <span className="font-bold text-black">{t('matchOfficials')}:</span>{' '}
                {officials.map((o, idx) => (
                  <span key={o.role}>
                    <span className="text-gray-500">{o.role}</span> <span className="font-bold text-black">{o.name}</span>
                    {idx < officials.length - 1 ? <span className="text-gray-300"> • </span> : null}
                  </span>
                ))}
              </div>
            ) : (
              <div className="text-[11px] text-gray-400">{t('selectReferee')}</div>
            )}
          </div>
        </div>
      </div>
    );
  };


  return (
    <div className="font-sans p-6 bg-white text-black min-h-screen">

      {/* Cards */}
      <div className="mt-8 space-y-4">
        {matches
          .slice()
          .sort((a, b) => {
            // Sort by match number first (most important)
            const aNum = a.matchNumber ?? null;
            const bNum = b.matchNumber ?? null;

            if (aNum !== null && bNum !== null && aNum !== bNum) return aNum - bNum;
            if (aNum !== null && bNum === null) return -1;
            if (aNum === null && bNum !== null) return 1;

            // Fallback to date
            return new Date(a.date).getTime() - new Date(b.date).getTime();
          })
          .map(match => (
            <AppointmentCard key={match.id} match={match} />
          ))}
      </div>
    </div>
  );
};