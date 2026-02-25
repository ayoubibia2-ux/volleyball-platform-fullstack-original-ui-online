// components/AllRefereesPrintView.tsx

import React, { useMemo } from 'react';
import { Match, Referee } from '../types';
import { useTranslation } from '../hooks/useTranslation';

interface AllRefereesPrintViewProps {
    referees: Referee[];
    matches: Match[];
}

const AllRefereesPrintView: React.FC<AllRefereesPrintViewProps> = ({ referees, matches }) => {
    const { t } = useTranslation();

    const refereeStats = useMemo(() => {
        return referees.map(referee => {
            const refereedMatches = matches.filter(m => {
                const a = m.assignedReferees;
                return a.main === referee.id || a.assistant1 === referee.id || a.table === referee.id || a.lines.includes(referee.id);
            });
            return {
                ...referee,
                matchCount: refereedMatches.length,
            };
        }).sort((a, b) => b.matchCount - a.matchCount);
    }, [referees, matches]);

    return (
        <div className="p-4 font-sans text-black bg-white">
            <h2 className="text-2xl font-bold mb-4 text-center">{t('allRefereesReport')}</h2>
            <table className="w-full text-left border-collapse rtl-table-align">
                <thead className="bg-theme text-on-theme">
                    <tr className="border-b-2 border-gray-400">
                        <th className="p-2 text-sm font-semibold uppercase">{t('refereeName')}</th>
                        <th className="p-2 text-sm font-semibold uppercase">{t('level')}</th>
                        <th className="p-2 text-sm font-semibold uppercase">{t('gender')}</th>
                        <th className="p-2 text-sm font-semibold uppercase text-right">{t('totalMatches')}</th>
                    </tr>
                </thead>
                <tbody>
                    {refereeStats.map((ref, index) => (
                        <tr key={ref.id} className={`border-b last:border-0 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                            <td className="p-2 font-semibold">{ref.name}</td>
                            <td className="p-2">{ref.level}</td>
                            <td className="p-2">{t(ref.gender.toLowerCase())}</td>
                            <td className="p-2 font-bold text-right">{ref.matchCount}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default AllRefereesPrintView;