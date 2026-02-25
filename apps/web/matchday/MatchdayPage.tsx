import React from 'react';
import { useNavigate } from 'react-router-dom';
import MatchdayApp from './MatchdayApp';

const MatchdayPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-black">
      <div className="px-4 py-3 flex items-center justify-between border-b border-zinc-800 bg-zinc-950">
        <button
          onClick={() => navigate(-1)}
          className="text-sm font-semibold text-white hover:text-zinc-300 transition-colors"
        >
          ← الرجوع
        </button>
        <div className="text-xs text-zinc-400">
          Matchday Generator
        </div>
      </div>

      <MatchdayApp />
    </div>
  );
};

export default MatchdayPage;
