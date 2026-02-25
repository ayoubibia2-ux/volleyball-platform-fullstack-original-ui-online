import React from 'react';
import { Match } from '../types';
import { Button } from './Button';
import { Edit2, Trash2, Clock, MapPin, CheckCircle } from 'lucide-react';

interface MatchListItemProps {
  match: Match;
  onEdit: () => void;
  onDelete: () => void;
  lang: string;
}

const MatchListItem: React.FC<MatchListItemProps> = ({ 
  match, 
  onEdit, 
  onDelete,
  lang 
}) => {
  return (
    <div className={`group relative flex flex-col gap-2 p-3 rounded-lg border transition-all hover:bg-gray-800 ${match.isFinished ? 'bg-indigo-900/10 border-indigo-500/30' : 'bg-gray-800/50 border-gray-700 hover:border-gray-600'}`}>
      
      {/* Header Info */}
      <div className="flex justify-between items-start text-xs text-gray-400">
         <span className="bg-black/30 px-2 py-0.5 rounded text-[10px] font-mono">{match.groupName}</span>
         {match.isFinished ? (
             <span className="flex items-center gap-1 text-indigo-400 font-bold"><CheckCircle size={10} /> FINISHED</span>
         ) : (
             <span className="flex items-center gap-1"><Clock size={10} /> {match.time}</span>
         )}
      </div>

      {/* Teams */}
      <div className="flex items-center justify-between py-1">
          <div className="flex items-center gap-2 flex-1 overflow-hidden">
             {match.homeLogo ? <img src={match.homeLogo} className="w-6 h-6 object-contain" /> : <div className="w-6 h-6 rounded-full bg-gray-700/50 flex-shrink-0"></div>}
             <span className={`font-bold truncate text-sm ${match.isFinished && parseInt(match.homeScore) > parseInt(match.awayScore) ? 'text-white' : 'text-gray-300'}`}>
                {match.homeTeam || 'Home'}
             </span>
          </div>
          
          <div className="px-2 font-mono font-bold text-gray-500">
              {match.isFinished ? (
                  <span className="text-white bg-indigo-600 px-1.5 py-0.5 rounded text-xs">{match.homeScore}-{match.awayScore}</span>
              ) : 'VS'}
          </div>

          <div className="flex items-center gap-2 flex-1 justify-end overflow-hidden">
             <span className={`font-bold truncate text-sm text-right ${match.isFinished && parseInt(match.awayScore) > parseInt(match.homeScore) ? 'text-white' : 'text-gray-300'}`}>
                {match.awayTeam || 'Away'}
             </span>
             {match.awayLogo ? <img src={match.awayLogo} className="w-6 h-6 object-contain" /> : <div className="w-6 h-6 rounded-full bg-gray-700/50 flex-shrink-0"></div>}
          </div>
      </div>

      {/* Footer Info */}
      {match.location && !match.isFinished && (
          <div className="flex items-center gap-1 text-[10px] text-gray-500 mt-1">
              <MapPin size={10} />
              <span className="truncate">{match.location}</span>
          </div>
      )}

      {/* Actions (Appear on Hover) */}
      <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-gray-900/80 rounded-lg p-1 backdrop-blur-sm rtl:left-2 rtl:right-auto">
          <button onClick={onEdit} className="p-1.5 text-blue-400 hover:text-white hover:bg-blue-600 rounded transition">
              <Edit2 size={14} />
          </button>
          <button onClick={onDelete} className="p-1.5 text-red-400 hover:text-white hover:bg-red-600 rounded transition">
              <Trash2 size={14} />
          </button>
      </div>
    </div>
  );
};

export default MatchListItem;