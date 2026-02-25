
// components/SchedulePrintView.tsx

import React, { useMemo } from 'react';
import { League, Match } from '../types';
import { useTranslation } from '../hooks/useTranslation';
import { ShieldExclamationIcon } from './icons/ShieldExclamationIcon';

// This component is designed to be self-contained for printing.
export const SchedulePrintView: React.FC<{ league: League }> = ({ league }) => {
    const { t, tDisplay } = useTranslation();

    // Group name resolution (match teams to groups by teamIds)
    const groupNameByMatchId = useMemo(() => {
        const map: Record<number, string> = {};
        if (!league || league.tournamentType !== 'groups') return map;
        const groups = league.groups || [];

        for (const m of league.matches) {
            const g = groups.find(gr => gr.teamIds?.includes(m.team1?.id) && gr.teamIds?.includes(m.team2?.id));
            if (g) map[m.id] = g.name;
        }
        return map;
    }, [league]);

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

    if (!league || league.matches.length === 0) {
        return <div className="p-8 text-center text-black bg-white">{t('noScheduleToPrint')}</div>;
    }

    // Helper to get referee name (assuming referees are loaded in league context or passed down, 
    // but here we might need to rely on the match object structure if it contains names, 
    // otherwise we just show the location if referee names aren't fully populated in this view scope.
    // Note: In the main App, we hydrate matches with referee objects if available.
    // For this view, we'll try to display what's available in match.assignedReferees if hydrated, 
    // or fallback gracefully.


    // --- PDF-style layout (matches grouped by Group/Week, with Match 1 / Match 2 columns)
    const isPdfLike = useMemo(() => {
        return league.matches.some(m => (m as any).pdfSlot) || league.matches.some(m => String((m as any).phase || '').startsWith('Group '));
    }, [league.matches]);

    const pdfGroups = useMemo(() => {
        const byGroup: Record<string, Match[]> = {};
        league.matches.forEach(m => {
            const g = String((m as any).phase || '');
            if (!g) return;
            if (!byGroup[g]) byGroup[g] = [];
            byGroup[g].push(m);
        });
        // sort groups by number (Group 1, Group 2, ...)
        const ordered = Object.entries(byGroup).sort(([ga], [gb]) => {
            const na = parseInt((ga.match(/\d+/)?.[0] ?? '0'), 10);
            const nb = parseInt((gb.match(/\d+/)?.[0] ?? '0'), 10);
            return na - nb;
        });
        return ordered;
    }, [league.matches]);

    const extractWeekNumber = (roundStr: string): number => {
        const m = String(roundStr || '').match(/(\d+)/);
        return m ? parseInt(m[1], 10) : 0;
    };

    const formatDateDdMmYyyy = (iso: string): string => {
        const d = new Date(iso);
        const dd = String(d.getDate()).padStart(2, '0');
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const yyyy = d.getFullYear();
        return `${dd}/${mm}/${yyyy}`;
    };

    const formatTime = (iso: string): string => {
        const d = new Date(iso);
        return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    };

    const matchLabel = (m?: Match): string => {
        if (!m) return '';
        const t1 = (m as any).team1?.id ?? (m as any).team1?.name ?? '';
        const t2 = (m as any).team2?.id ?? (m as any).team2?.name ?? '';
        return `${t1} vs ${t2}`.trim();
    };


    const renderMatchCell = (m?: Match) => {
        if (!m) return null;
        const label = matchLabel(m);
        const isPostponed = !!(m as any).postponed && !(m as any).isFinal;
        return (
            <div className="flex items-center gap-2">
                <span>{label}</span>
                {isPostponed && (
                    <span className="text-[10px] font-bold bg-orange-500 text-black px-2 py-0.5 rounded-full">{t('postponedStatus')}</span>
                )}
            </div>
        );
    };

    // Build rows per group/week: { round, date, time, venue, m1, m2 }
    const pdfRowsByGroup = useMemo(() => {
        const result: Record<string, Array<{ round: number; date: string; time: string; venue: string; m1?: Match; m2?: Match }>> = {};
        pdfGroups.forEach(([groupName, ms]) => {
            const byWeek: Record<number, Match[]> = {};
            ms.forEach(m => {
                const w = extractWeekNumber((m as any).round);
                if (!byWeek[w]) byWeek[w] = [];
                byWeek[w].push(m);
            });
            const weeks = Object.keys(byWeek).map(n => parseInt(n, 10)).sort((a, b) => a - b);
            result[groupName] = weeks.map(w => {
                const arr = byWeek[w].slice().sort((a, b) => {
                    const sa = (a as any).pdfSlot ?? 1;
                    const sb = (b as any).pdfSlot ?? 1;
                    if (sa !== sb) return sa - sb;
                    const na = getMatchNumber(a) ?? 0;
                    const nb = getMatchNumber(b) ?? 0;
                    return na - nb;
                });
                const first = arr[0];
                const date = first ? formatDateDdMmYyyy(first.date) : '';
                const time = first ? formatTime(first.date) : '';
                const venue = first ? String((first as any).location || '') : '';
                const m1 = arr.find(m => (m as any).pdfSlot === 1) ?? arr[0];
                const m2 = arr.find(m => (m as any).pdfSlot === 2) ?? arr[1];
                return { round: w, date, time, venue, m1, m2 };
            });
        });
        return result;
    }, [pdfGroups]);

    // Fallback: original list-by-date layout if not PDF-like
    const matchesByDate = useMemo(() => {
        const groups: Record<string, Match[]> = {};
        league.matches.forEach(match => {
            const dateObj = new Date(match.date);
            const dateKey = dateObj.toLocaleDateString(undefined, {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
                year: 'numeric'
            }).toUpperCase();

            if (!groups[dateKey]) {
                groups[dateKey] = [];
            }
            groups[dateKey].push(match);
        });
        return groups;
    }, [league.matches]);

    // Sort dates
    const sortedDates = Object.keys(matchesByDate).sort((a, b) => {
        const matchA = matchesByDate[a][0];
        const matchB = matchesByDate[b][0];
        return new Date(matchA.date).getTime() - new Date(matchB.date).getTime();
    });
    const MatchStrip: React.FC<{ match: Match }> = ({ match }) => {
        const time = new Date(match.date).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: false });
        const isPostponed = Boolean((match as any).postponed) && !(match as any).isFinal;
        const matchNum = getMatchNumber(match);

        // Determine Group Name - use the pre-computed map for better accuracy
        const groupName = groupNameByMatchId[match.id] || '';

        // Referee Name logic (simple display)
        // In a real scenario, you might need to pass the full referees array to map IDs to names.
        // Assuming match might have hydrated objects or we just show location for now if simple.
        // If you need referee names here, ensure `league.matches` has them populated.

        return (
            <div className="break-inside-avoid mb-4">
                {/* Match Number Badge */}
                {matchNum !== null && (
                    <div className="flex justify-start mb-1 ml-2">
                        <div className="bg-theme text-on-theme px-3 py-1 rounded-t-lg text-xs font-bold uppercase tracking-wider">
                            {t('match')} #{String(matchNum).padStart(2, '0')}
                            {groupName && <span className="ml-2 text-[10px]">• {groupName}</span>}
                        </div>
                    </div>
                )}
                {/* Main Strip */}
                <div className="flex h-20 bg-secondary-theme text-on-secondary-theme overflow-hidden shadow-sm relative">


                    {match.postponed && !match.isFinal && (
                        <div className="absolute top-1 right-2 z-30 text-[10px] font-extrabold bg-orange-400 text-black px-2 py-0.5 rounded-full">
                            {t('postponedStatus')}
                        </div>
                    )}
                    {/* Home Team (Left) */}
                    <div className="flex-1 flex items-center justify-end pr-4 gap-4 relative z-10">
                        <span className="text-xl font-bold uppercase tracking-wide text-right leading-tight">
                            {match.team1.name}
                        </span>
                        <div className="bg-white p-1 rounded-full flex-shrink-0 h-14 w-14 flex items-center justify-center">
                            {match.team1.logoUrl ? (
                                <img src={match.team1.logoUrl} className="h-12 w-12 object-contain" alt={match.team1.name} />
                            ) : (
                                <ShieldExclamationIcon className="h-8 w-8 text-gray-300" />
                            )}
                        </div>
                    </div>

                    {/* Center Information (Time & Group) - The Slanted/Trapezoid look simulated via CSS or simple box */}
                    <div className="w-32 bg-white flex flex-col items-center justify-center relative z-20 mx-2 clip-custom-shape border-x-4 border-theme">
                        <span className="text-[10px] font-bold uppercase text-gray-500 tracking-wider mb-0.5 whitespace-nowrap px-1">
                            {groupName}
                        </span>
                        <span className="text-3xl font-black text-theme tracking-tighter">
                            {isPostponed ? t('postponedStatus') : time}
                        </span>
                        {!isPostponed && <span className="text-[9px] font-bold text-gray-400">GMT</span>}
                    </div>

                    {/* Away Team (Right) */}
                    <div className="flex-1 flex items-center justify-start pl-4 gap-4 relative z-10">
                        <div className="bg-white p-1 rounded-full flex-shrink-0 h-14 w-14 flex items-center justify-center">
                            {match.team2.logoUrl ? (
                                <img src={match.team2.logoUrl} className="h-12 w-12 object-contain" alt={match.team2.name} />
                            ) : (
                                <ShieldExclamationIcon className="h-8 w-8 text-gray-300" />
                            )}
                        </div>
                        <span className="text-xl font-bold uppercase tracking-wide text-left leading-tight">
                            {match.team2.name}
                        </span>
                    </div>

                    {/* Background decorations (optional, purely aesthetic) */}
                    <div className="absolute top-0 right-0 h-full w-24 bg-white/5 skew-x-12 -mr-10"></div>
                    <div className="absolute bottom-0 left-0 h-full w-24 bg-white/5 skew-x-12 -ml-10"></div>
                </div>

                {/* Footer Info (Location & Referees) */}
                <div className="bg-gray-100 flex justify-between items-center px-4 py-1 text-xs text-gray-600 border-x border-b border-gray-300 rounded-b-md mx-2">
                    <div className="font-semibold uppercase flex items-center gap-1">
                        <span>📍 {match.location || 'Venue TBD'}</span>
                    </div>
                    {/* Note: To show actual referee names, we need the `referees` array passed to this component or hydrated in matches */}
                    {/* For now, displaying a placeholder or the IDs if strictly needed, but design-wise putting it here */}
                    <div className="uppercase tracking-wider">
                        {match.assignedReferees?.main ? `Ref: Main Official` : ''}
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="p-8 bg-white text-black font-sans print:p-2 min-h-screen">
            <main className="space-y-8">
                {isPdfLike ? (
                    pdfGroups.map(([groupName]) => (
                        <section key={groupName} className="break-inside-avoid">
                            <h2 className="text-xl font-bold mb-2">{groupName}</h2>
                            <div className="overflow-hidden rounded-lg border border-gray-300">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="bg-gray-200">
                                            <th className="p-2 text-left">Round</th>
                                            <th className="p-2 text-left">Date</th>
                                            <th className="p-2 text-left">{t('date')}</th>
                                            <th className="p-2 text-left">Venue</th>
                                            <th className="p-2 text-left">Match #</th>
                                            <th className="p-2 text-left">Match 1</th>
                                            <th className="p-2 text-left">Match #</th>
                                            <th className="p-2 text-left">Match 2</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {(pdfRowsByGroup[groupName] || []).map((row) => (
                                            <tr key={`${groupName}-${row.round}`} className="border-t border-gray-300">
                                                <td className="p-2 font-bold">{row.round}</td>
                                                <td className="p-2">{row.date}</td>
                                                <td className="p-2">{row.time}</td>
                                                <td className="p-2">{row.venue}</td>
                                                <td className="p-2 text-center font-bold">{row.m1 ? `#${getMatchNumber(row.m1) ?? ''}` : ''}</td>
                                                <td className="p-2">{renderMatchCell(row.m1)}</td>
                                                <td className="p-2 text-center font-bold">{row.m2 ? `#${getMatchNumber(row.m2) ?? ''}` : ''}</td>
                                                <td className="p-2">{renderMatchCell(row.m2)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    ))
                ) : (
                    sortedDates.map((dateKey) => (
                        <div key={dateKey} className="break-inside-avoid">
                            {/* Date Header */}
                            <div className="flex justify-center mb-4">
                                <div className="bg-gray-800 text-white px-8 py-2 rounded-t-lg shadow-md uppercase font-bold text-lg tracking-widest relative">
                                    {dateKey}
                                    {/* Triangle decoration at bottom to point to matches */}
                                    <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-l-[8px] border-l-transparent border-r-[8px] border-r-transparent border-t-[8px] border-t-gray-800"></div>
                                </div>
                            </div>

                            {/* Matches for this date */}
                            <div className="space-y-1">
                                {matchesByDate[dateKey]
                                    .sort((a, b) => {
                                        // Sort by match number first (most important)
                                        const aNum = getMatchNumber(a);
                                        const bNum = getMatchNumber(b);

                                        if (aNum !== null && bNum !== null && aNum !== bNum) return aNum - bNum;
                                        if (aNum !== null && bNum === null) return -1;
                                        if (aNum === null && bNum !== null) return 1;

                                        // Fallback to date/time
                                        return new Date(a.date).getTime() - new Date(b.date).getTime();
                                    })
                                    .map((match) => (
                                        <MatchStrip key={match.id} match={match} />
                                    ))
                                }
                            </div>
                        </div>
                    ))
                )}
            </main>
        </div>
    );
};
