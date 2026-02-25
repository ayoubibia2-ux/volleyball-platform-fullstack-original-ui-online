import React, { useMemo } from 'react';
import { CalendarIcon } from './icons/CalendarIcon';
import { ChevronDownIcon } from './icons/ChevronDownIcon';
import { League, Gender, Match, Team } from '../types';
import { useTranslation } from '../hooks/useTranslation';
import { ChartBarIcon } from './icons/ChartBarIcon';

interface FilterBarProps {
  currentDate: Date;
  onDateChange: (date: Date) => void;
  showLocalTime: boolean;
  setShowLocalTime: (show: boolean) => void;
  leagues: League[];
  selectedLeagueId: string | null;
  onLeagueChange: (leagueId: string) => void;
  lockedLeagueId?: string | null;
  uniquePhases: string[];
  selectedPhase: string;
  onPhaseChange: (phase: string) => void;
  uniqueGenders: (Gender | 'all')[];
  selectedGender: Gender | 'all';
  onGenderChange: (gender: Gender | 'all') => void;
  uniqueRounds: string[];
  selectedRound: string;
  onRoundChange: (round: string) => void;
  teams: Team[];
  selectedTeam: string;
  onTeamChange: (teamId: string) => void;
  lockedTeamId?: string | null;
  uniqueVenues: string[];
  selectedVenue: string;
  onVenueChange: (venue: string) => void;
  // FIX: Added 'bracket' to the viewMode type to align with App's state.
  viewMode: 'schedule' | 'standings' | 'teams' | 'statistics' | 'evolution' | 'weeklySchedule' | 'allResults' | 'bracket';
  matchesToSync: Match[];
  leagueToSync: League | null;
  onViewTeamStats: (teamId: string) => void;
}

const RoundSelector: React.FC<{
  rounds: string[];
  selectedRound: string;
  onChange: (round: string) => void;
}> = ({ rounds, selectedRound, onChange }) => {
    const { t } = useTranslation();
    return (
        <div className="relative">
            <select
                value={selectedRound}
                onChange={(e) => onChange(e.target.value)}
                className="appearance-none bg-white/10 hover:bg-white/20 text-white text-sm font-semibold py-2 pl-3 rounded-full focus:outline-none focus:ring-2 focus:ring-lime-300 transition-colors app-select"
                aria-label="Select Round"
                disabled={rounds.length <= 1}
            >
                <option value="all">{t('allRounds').toUpperCase()}</option>
                {rounds.filter(r => r !== 'all').map(round => (
                    <option key={round} value={round}>{round.toUpperCase()}</option>
                ))}
            </select>
        </div>
    );
};

const TeamSelector: React.FC<{
  teams: Team[];
  selectedTeam: string;
  onChange: (teamId: string) => void;
  lockedTeamId?: string | null;
}> = ({ teams, selectedTeam, onChange, lockedTeamId }) => {
    const { t } = useTranslation();
    const sortedTeams = useMemo(() => [...teams].sort((a,b) => a.name.localeCompare(b.name)), [teams]);
    return (
        <div className="relative">
            <select
                value={selectedTeam}
                onChange={(e) => onChange(e.target.value)}
                className="appearance-none bg-white/10 hover:bg-white/20 text-white text-sm font-semibold py-2 pl-3 rounded-full focus:outline-none focus:ring-2 focus:ring-lime-300 transition-colors app-select"
                aria-label="Select Team"
                disabled={!!lockedTeamId || teams.length === 0}
            >
                <option value="all">{t('allTeams').toUpperCase()}</option>
                {sortedTeams.map(team => (
                    <option key={team.id} value={team.id}>{team.name.toUpperCase()}</option>
                ))}
            </select>
        </div>
    );
};

const VenueSelector: React.FC<{
  venues: string[];
  selectedVenue: string;
  onChange: (venue: string) => void;
}> = ({ venues, selectedVenue, onChange }) => {
    const { t } = useTranslation();
    return (
        <div className="relative">
            <select
                value={selectedVenue}
                onChange={(e) => onChange(e.target.value)}
                className="appearance-none bg-white/10 hover:bg-white/20 text-white text-sm font-semibold py-2 pl-3 rounded-full focus:outline-none focus:ring-2 focus:ring-lime-300 transition-colors app-select"
                aria-label="Select Venue"
                disabled={venues.length <= 1}
            >
                <option value="all">{t('allVenues').toUpperCase()}</option>
                {venues.filter(v => v !== 'all').map(venue => (
                    <option key={venue} value={venue}>{venue.toUpperCase()}</option>
                ))}
            </select>
        </div>
    );
};

const PhaseSelector: React.FC<{
  phases: string[];
  selectedPhase: string;
  onChange: (phase: string) => void;
}> = ({ phases, selectedPhase, onChange }) => {
    const { t, tDisplay } = useTranslation();
    return (
        <div className="relative">
            <select 
                value={selectedPhase}
                onChange={(e) => onChange(e.target.value)}
                className="appearance-none bg-white/10 hover:bg-white/20 text-white text-sm font-semibold py-2 pl-3 rounded-full focus:outline-none focus:ring-2 focus:ring-lime-300 transition-colors app-select"
                aria-label="Select Phase"
                disabled={phases.length <= 1}
            >
                {phases.map(phase => (
                    <option key={phase} value={phase}>
                        {phase === 'all' ? t('allPhases') : tDisplay(phase).toUpperCase()}
                    </option>
                ))}
            </select>
        </div>
    );
};

const GenderSelector: React.FC<{
  genders: (Gender | 'all')[];
  selectedGender: Gender | 'all';
  onChange: (gender: Gender | 'all') => void;
}> = ({ genders, selectedGender, onChange }) => {
    const { t } = useTranslation();
    return (
        <div className="relative">
            <select 
                value={selectedGender}
                onChange={(e) => onChange(e.target.value as Gender | 'all')}
                className="appearance-none bg-white/10 hover:bg-white/20 text-white text-sm font-semibold py-2 pl-3 rounded-full focus:outline-none focus:ring-2 focus:ring-lime-300 transition-colors app-select"
                aria-label="Select Gender"
                disabled={genders.length <= 1}
            >
                {genders.map(gender => (
                    <option key={gender} value={gender}>
                        {gender === 'all' ? t('allGenders').toUpperCase() : t(gender.toLowerCase()).toUpperCase()}
                    </option>
                ))}
            </select>
        </div>
    );
};


const LeagueSelector: React.FC<{
  leagues: League[];
  selectedLeagueId: string | null;
  onChange: (id: string) => void;
  lockedLeagueId?: string | null;
}> = ({ leagues, selectedLeagueId, onChange, lockedLeagueId }) => (
    <div className="relative">
        <select 
            value={selectedLeagueId ?? ''}
            onChange={(e) => onChange(e.target.value)}
            className="appearance-none bg-white/10 hover:bg-white/20 text-white text-sm font-semibold py-2 pl-3 rounded-full focus:outline-none focus:ring-2 focus:ring-lime-300 transition-colors app-select"
            aria-label="Select League"
            disabled={!!lockedLeagueId}
        >
            {leagues.map(league => (
                <option key={league.id} value={league.id}>{league.name.toUpperCase()}</option>
            ))}
        </select>
    </div>
);

const FilterBar: React.FC<FilterBarProps> = ({ 
  currentDate, 
  onDateChange, 
  showLocalTime, 
  setShowLocalTime,
  leagues,
  selectedLeagueId,
  onLeagueChange,
  lockedLeagueId,
  uniquePhases,
  selectedPhase,
  onPhaseChange,
  uniqueGenders,
  selectedGender,
  onGenderChange,
  uniqueRounds,
  selectedRound,
  onRoundChange,
  teams,
  selectedTeam,
  onTeamChange,
  lockedTeamId,
  uniqueVenues,
  selectedVenue,
  onVenueChange,
  viewMode,
  matchesToSync,
  leagueToSync,
  onViewTeamStats,
}) => {
  const { t, language } = useTranslation();
  const isWeeklyView = viewMode === 'weeklySchedule';
  const showDateNav = viewMode === 'schedule' || viewMode === 'weeklySchedule';

  const toICSDate = (isoDate: string): string => {
    const date = new Date(isoDate);
    return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  };

  const handleSyncCalendar = async () => {
    if (!matchesToSync || matchesToSync.length === 0 || !leagueToSync) return;
  
    const events = matchesToSync.map(match => {
      const startTime = new Date(match.date);
      const endTime = new Date(startTime.getTime() + (2 * 60 * 60 * 1000)); // Assume 2 hour duration
  
      const event = [
        'BEGIN:VEVENT',
        `UID:${match.id}@volleyball-app.com`,
        `DTSTAMP:${toICSDate(new Date().toISOString())}`,
        `DTSTART:${toICSDate(match.date)}`,
        `DTEND:${toICSDate(endTime.toISOString())}`,
        `SUMMARY:${match.team1.name} ${t('vs')} ${match.team2.name}`,
        `DESCRIPTION:Match #${match.matchNumber} - ${leagueToSync.name} - ${match.phase}`,
        `LOCATION:${match.location}`,
        'END:VEVENT'
      ].join('\r\n');
      return event;
    }).join('\r\n');
  
    const calendar = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//VolleyballApp//ayoub//EN',
      events,
      'END:VCALENDAR'
    ].join('\r\n');
  
    const blob = new Blob([calendar], { type: 'text/calendar' });
    const fileName = 'volleyball_schedule.ics';

    const vbFile = (window as any)?.vbFile;
    if (vbFile?.saveBytes) {
      const bytes = new Uint8Array(await blob.arrayBuffer());
      await vbFile.saveBytes(fileName, bytes);
    } else {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };
  
  const handlePrev = () => {
    const newDate = new Date(currentDate);
    const offset = isWeeklyView ? 7 : 1;
    newDate.setUTCDate(currentDate.getUTCDate() - offset);
    onDateChange(newDate);
  };

  const handleNext = () => {
    const newDate = new Date(currentDate);
    const offset = isWeeklyView ? 7 : 1;
    newDate.setUTCDate(currentDate.getUTCDate() + offset);
    onDateChange(newDate);
  };

  const formatDate = (date: Date) => {
    const locale = language === 'ar' ? 'ar-SA' : language === 'fr' ? 'fr-FR' : 'en-US';
     if (isWeeklyView) {
        const startOfWeek = new Date(date.valueOf());
        startOfWeek.setUTCHours(0, 0, 0, 0);
        const day = startOfWeek.getUTCDay();
        const diff = startOfWeek.getUTCDate() - day + (day === 0 ? -6 : 1);
        startOfWeek.setUTCDate(diff);

        const endOfWeek = new Date(startOfWeek.valueOf());
        endOfWeek.setUTCDate(endOfWeek.getUTCDate() + 6);
      
        const startMonth = startOfWeek.toLocaleString(locale, { month: 'short', timeZone: 'UTC' }).toUpperCase();
        const endMonth = endOfWeek.toLocaleString(locale, { month: 'short', timeZone: 'UTC' }).toUpperCase();

        if (startOfWeek.getUTCMonth() === endOfWeek.getUTCMonth()) {
            return `${startOfWeek.getUTCDate()} - ${endOfWeek.getUTCDate()} ${startMonth} ${startOfWeek.getUTCFullYear()}`;
        }
        return `${startOfWeek.getUTCDate()} ${startMonth} - ${endOfWeek.getUTCDate()} ${endMonth} ${endOfWeek.getUTCFullYear()}`;
    } else {
      const day = date.getUTCDate();
      const month = date.toLocaleString(locale, { month: 'short', timeZone: 'UTC' }).toUpperCase();
      const year = date.getUTCFullYear();
      return `${day} ${month} ${year}`;
    }
  };

  return (
    <div className="bg-transparent py-4 text-sm text-gray-300">
        <div className="flex flex-wrap items-center gap-3">
            {showDateNav && (
              <div className="flex items-center bg-white/10 rounded-full">
                  <button onClick={handlePrev} className="p-2.5 hover:bg-white/20 rounded-l-full transition-colors">&lt;</button>
                  <div className="flex items-center gap-2 px-4 font-semibold text-white">
                      <span>{formatDate(currentDate)}</span>
                      <CalendarIcon className="w-4 h-4" />
                  </div>
                  <button onClick={handleNext} className="p-2.5 hover:bg-white/20 rounded-r-full transition-colors">&gt;</button>
              </div>
            )}
            <LeagueSelector leagues={leagues} selectedLeagueId={selectedLeagueId} onChange={onLeagueChange} lockedLeagueId={lockedLeagueId} />
            <PhaseSelector phases={uniquePhases} selectedPhase={selectedPhase} onChange={onPhaseChange} />
            <RoundSelector rounds={uniqueRounds} selectedRound={selectedRound} onChange={onRoundChange} />
            <GenderSelector genders={uniqueGenders} selectedGender={selectedGender} onChange={onGenderChange} />
            <div className="flex items-center gap-2">
            <TeamSelector teams={teams} selectedTeam={selectedTeam} onChange={onTeamChange} lockedTeamId={lockedTeamId} />
                 <button
                    onClick={() => onViewTeamStats(selectedTeam)}
                    disabled={selectedTeam === 'all'}
                    className="bg-lime-500 text-black font-bold px-3 py-2 rounded-full text-sm hover:bg-lime-400 disabled:bg-gray-600 disabled:cursor-not-allowed disabled:text-gray-400 flex items-center gap-2"
                    title={t('viewStats')}
                >
                    <ChartBarIcon className="w-4 h-4" />
                    <span>{t('viewStats')}</span>
                </button>
            </div>
            <VenueSelector venues={uniqueVenues} selectedVenue={selectedVenue} onChange={onVenueChange} />
            <div className="flex-grow"></div>
             <button onClick={handleSyncCalendar} className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white text-sm font-semibold py-2 px-4 rounded-full transition-colors">
                <CalendarIcon className="w-4 h-4" />
                {t('syncToCalendar').toUpperCase()}
            </button>
        </div>
        <div className="flex items-center mt-4 space-x-2">
            <span>{t('showLocalMatchTime')}</span>
            <label htmlFor="local-time-toggle" className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" id="local-time-toggle" className="sr-only peer" checked={showLocalTime} onChange={(e) => setShowLocalTime(e.target.checked)} />
                <div className="w-11 h-6 bg-gray-600 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-lime-500"></div>
            </label>
        </div>
    </div>
  );
};

export default FilterBar;