// components/PrintableMatchCard.tsx

import React from 'react';
import { Match, Referee, UserRole } from '../types';
import { ShieldExclamationIcon } from './icons/ShieldExclamationIcon';
import { useTranslation } from '../hooks/useTranslation';
import { useAuth } from '../contexts/AuthContext';
import { CalendarIcon } from './icons/CalendarIcon';
import { ClockIcon } from './icons/ClockIcon';

// Local Icon component to avoid creating a new file
const LocationMarkerIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" />
  </svg>
);


const PrintableMatchCard: React.FC<{ match: Match; allReferees: Referee[] }> = ({ match, allReferees }) => {
  const { matchNumber, date, location, team1, team2, assignedReferees, isFinal, team1Sets, team2Sets } = match;
  const { t, tDisplay } = useTranslation();
  const { currentUser } = useAuth();
  const isClubUser = currentUser?.role === UserRole.Club;

  const getRefereeName = (id: string | undefined) => {
    if (!id) return null;
    return allReferees.find(r => r.id === id)?.name;
  };

  const officials = [
    { role: t('mainReferee'), name: getRefereeName(assignedReferees.main) },
    { role: t('assistantReferee1'), name: getRefereeName(assignedReferees.assistant1) },
    { role: t('tableOfficial'), name: getRefereeName(assignedReferees.table) },
    ...assignedReferees.lines.map((id, index) => ({
      role: `${t('lineJudge')} ${index + 1}`,
      name: getRefereeName(id)
    }))
  ].filter(o => o.name);

  const matchDate = new Date(date);
  const isPostponed = Boolean((match as any).postponed) && !(match as any).isFinal;

  return (
    <div className="bg-white text-black font-sans p-6 printable-card border-8 border-theme" style={{ display: 'flex', flexDirection: 'column' }}>

      <main className="flex-grow flex flex-col justify-center">
        <div className="flex justify-around items-center my-8">
          <div className="flex flex-col items-center gap-4 w-2/5 text-center">
            {team1.logoUrl ? (
              <img src={team1.logoUrl} alt={team1.name} className="w-40 h-40 object-contain" />
            ) : (
              <ShieldExclamationIcon className="w-40 h-40 text-gray-300" />
            )}
            <h3 className="text-3xl font-bold break-words">{team1.name}</h3>
          </div>

          <div className="flex flex-col items-center">
            {isFinal ? (
              <div className="text-6xl font-bold text-black flex items-center gap-4">
                <span>{team1Sets}</span>
                <span>-</span>
                <span>{team2Sets}</span>
              </div>
            ) : (
              <div className="text-6xl font-bold text-black">VS</div>
            )}
          </div>

          <div className="flex flex-col items-center gap-4 w-2/5 text-center">
            {team2.logoUrl ? (
              <img src={team2.logoUrl} alt={team2.name} className="w-40 h-40 object-contain" />
            ) : (
              <ShieldExclamationIcon className="w-40 h-40 text-gray-300" />
            )}
            <h3 className="text-3xl font-bold break-words">{team2.name}</h3>
          </div>
        </div>

        <div className="bg-white rounded-lg p-4 my-8 grid grid-cols-1 md:grid-cols-3 text-center gap-4 border border-gray-200">
          <div className="flex items-center justify-center gap-2">
            <CalendarIcon className="w-6 h-6 text-theme flex-shrink-0" />
            <span className="font-semibold text-lg">{matchDate.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
          </div>
          <div className="flex items-center justify-center gap-2">
            <ClockIcon className="w-6 h-6 text-theme flex-shrink-0" />
            <span className="font-semibold text-lg">{matchDate.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
          <div className="flex items-center justify-center gap-2">
            <LocationMarkerIcon className="w-6 h-6 text-theme flex-shrink-0" />
            <span className="font-semibold text-lg">{location}</span>
          </div>
        </div>

        {!isClubUser && officials.length > 0 && (
          <div className="mt-auto">
            <h4 className="text-3xl font-bold text-center mb-4 text-theme border-b-2 border-theme pb-2">{t('matchOfficials')}</h4>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2 text-lg">
              {officials.map((official, index) => (
                <li key={index} className="flex justify-between border-b border-dashed border-gray-300 py-1">
                  <span className="font-semibold text-gray-600">{official.role}:</span>
                  <span className="font-bold">{official.name}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </main>
    </div>
  );
};

export default PrintableMatchCard;