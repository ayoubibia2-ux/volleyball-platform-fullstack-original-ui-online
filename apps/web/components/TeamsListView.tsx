// components/TeamsListView.tsx

import React from 'react';
import { League, Team } from '../types';
import { useTranslation } from '../hooks/useTranslation';
import { ShieldExclamationIcon } from './icons/ShieldExclamationIcon';

interface TeamsListViewProps {
  league: League | null;
  onSelectTeam: (team: Team) => void;
}

const TeamsListView: React.FC<TeamsListViewProps> = ({ league, onSelectTeam }) => {
  const { t } = useTranslation();

  if (!league || Object.keys(league.teams).length === 0) {
    return (
      <div className="text-center py-20 text-gray-400">
        <h2 className="text-2xl font-bold mb-2">{t('noTeamsFound')}</h2>
        <p>{t('noTeamsInLeague')}</p>
      </div>
    );
  }

  const teams = (Object.values(league.teams) as Team[]).sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="mt-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {teams.map(team => (
          <div 
            key={team.id} 
            className="bg-white/10 rounded-lg p-4 flex flex-col items-center text-center hover:bg-white/20 transition-colors duration-300 cursor-pointer" 
            onClick={() => onSelectTeam(team)}
            role="button"
            aria-label={`View details for ${team.name}`}
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onSelectTeam(team); }}
          >
            <div className="flex flex-col items-center justify-center transform hover:-translate-y-1 transition-transform w-full">
              {team.logoUrl ? (
                <img src={team.logoUrl} alt={`${team.name} logo`} className="w-24 h-24 object-contain mb-4" />
              ) : (
                <div className="w-24 h-24 mb-4 flex items-center justify-center bg-white/5 rounded-full">
                  <ShieldExclamationIcon className="w-12 h-12 text-gray-400" />
                </div>
              )}
              <h3 className="text-xl font-bold text-white">{team.name}</h3>
              <p className="text-sm font-semibold text-lime-300 tracking-widest">{team.id}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TeamsListView;