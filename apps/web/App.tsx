// App.tsx

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import ReactDOM from 'react-dom/client';
import * as ReactDOMServer from 'react-dom/server';
import Header, { LanguageSwitcher } from './components/Header';
import FilterBar from './components/FilterBar';
import MatchList from './components/MatchList';
import StandingsTable from './components/StandingsTable';
import ManagementModal from './components/ManagementModal';
import WelcomeScreen from './components/WelcomeScreen';
import PrintView from './components/PrintView';
import { Match, Team, League, Referee, Gender, AssignedReferees, UserRole, Player, LeagueGroup, Story, Standing, Video, License, SportType, CompetitionCategory } from './types';
import StatisticsView from './components/StatisticsView';
import EvolutionView from './components/EvolutionView';
import WeeklyScheduleView from './components/WeeklyScheduleView';
import { useTranslation } from './hooks/useTranslation';
import { LanguageProvider } from './contexts/LanguageContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import LoginScreen from './components/LoginScreen';
import { INITIAL_LEAGUES, INITIAL_REFEREES } from './initialData';
import { blobToDataUrl, dataUrlToBlob, getImageBlob, putImageBlob } from './data/idbImages';
import TeamsListView from './components/TeamsListView';
import TeamDetailModal from './components/TeamDetailModal';
import AllResultsView from './components/AllResultsView';
import StoryDetailModal from './components/StoryDetailModal';
import { ShieldExclamationIcon } from './components/icons/ShieldExclamationIcon';
import BracketView from './components/BracketView';
import { FLAGS } from './components/flags';
import LicensesView from './components/LicensesView';

import JSZip from 'jszip';

import { exportReactPagesToPdf, exportReactPagesToPdfBlob } from './services/pdfExportService';

import PrintableRefereeReceipts from './components/PrintableRefereeReceipts';

import { PrintableAppointments } from './components/PrintableAppointments';

import { SchedulePrintView } from './components/SchedulePrintView';
import ScheduleSixPerPagePrintPage from './components/ScheduleSixPerPagePrintPage';
import RefereeAssignmentsSixPerPagePrintPage from './components/RefereeAssignmentsSixPerPagePrintPage';
import { exportRefereeAssignmentsToExcel, exportScheduleToExcel } from './services/excelExportService';

import { useLanguage } from './contexts/LanguageContext';

import { fileNameWeeklyAppointments, fileNameReceipt, fileNameWeekReceipts, fileNameWeekReceiptsZip, fileNameFullSchedule } from './utils/fileNames';

const isColorLight = (color: string | null): boolean => {
  if (!color) return false;
  let r: number, g: number, b: number;
  if (color.match(/^rgb/)) {
    const colorMatch = color.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*(\d(?:\.\d+)?))?\)$/);
    if (!colorMatch) return false;
    [r, g, b] = [parseInt(colorMatch[1]), parseInt(colorMatch[2]), parseInt(colorMatch[3])];
  } else {
    const hex = +("0x" + color.slice(1).replace(color.length < 5 && /./g, '$&$&'));
    r = hex >> 16;
    g = (hex >> 8) & 255;
    b = hex & 255;
  }
  const hsp = Math.sqrt(0.299 * (r * r) + 0.587 * (g * g) + 0.114 * (b * b));
  return hsp > 127.5;
};

// Darken a HEX color by a factor (0..1). Example: factor=0.7 makes it much darker.
const darkenHex = (hexColor: string | null, factor: number): string => {
  const fallback = '#02083A';
  if (!hexColor || !hexColor.startsWith('#')) return fallback;
  const hex = hexColor.replace('#', '');
  const full = hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex;
  if (full.length !== 6) return fallback;
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  const d = (v: number) => Math.max(0, Math.min(255, Math.round(v * factor)));
  const out = (d(r) << 16) | (d(g) << 8) | d(b);
  return `#${out.toString(16).padStart(6, '0')}`;
};

// --- NEW PUBLIC PAGE COMPONENTS ---

const CompetitionsMenu: React.FC<{ leagues: League[] }> = ({ leagues }) => {
  const { t, language } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<CompetitionCategory>(CompetitionCategory.NationalTeams);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const categories = [
    { id: CompetitionCategory.NationalTeams, name: t('nationalTeams') },
    { id: CompetitionCategory.LeaguesAndCups, name: t('leaguesAndCups') },
    { id: CompetitionCategory.BeachVolleyball, name: t('beachVolleyball') },
    { id: CompetitionCategory.Youth, name: t('youth') },
  ];

  const leaguesForCategory = useMemo(() => leagues.filter(l => l.category === activeCategory), [leagues, activeCategory]);

  return (
    <div className="bg-white border-b border-gray-200 text-black" ref={menuRef}>
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center h-16 gap-8">
          <div className="relative">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="flex items-center gap-2 border border-gray-300 rounded-full px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-100"
            >
              <span>All competitions</span>
              <svg className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
            </button>
            {isOpen && (
              <div className="absolute top-full mt-2 w-[60vw] max-w-4xl bg-white rounded-lg shadow-lg border border-gray-200 z-40 p-6">
                <div className="flex">
                  <div className="w-1/3 pr-6 border-r border-gray-200">
                    <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-4">Competitions</h3>
                    <nav className="space-y-2">
                      {categories.map(cat => (
                        <button
                          key={cat.id}
                          onClick={() => setActiveCategory(cat.id)}
                          className={`w-full text-left text-lg font-semibold ${activeCategory === cat.id ? 'text-gray-900' : 'text-gray-500 hover:text-gray-900'}`}
                        >
                          {cat.name}
                        </button>
                      ))}
                    </nav>
                  </div>
                  <div className="w-2/3 pl-6">
                    <div className="grid grid-cols-2 gap-x-8 gap-y-4">
                      {leaguesForCategory.map(league => (
                        <a href="#" key={league.id} className="flex items-center gap-3 group">
                          {league.logoUrl ? (
                            <img src={league.logoUrl} alt={league.name} className="w-10 h-10 object-contain" />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-500 font-bold text-xs">
                              {league.name.substring(0, 3)}
                            </div>
                          )}
                          <span className="font-semibold text-gray-700 group-hover:text-black">{league.name}</span>
                        </a>
                      ))}
                      {leaguesForCategory.length === 0 && (
                        <p className="text-gray-500 col-span-2">No competitions in this category.</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="flex items-center gap-3 overflow-x-auto flex-grow pb-2">
            {leagues.map(league => (
              <a href="#" key={league.id} title={league.name} className="flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-full overflow-hidden">
                {league.logoUrl ? (
                  <img src={league.logoUrl} alt={league.name} className="w-full h-full object-contain" />
                ) : (
                  <div className="w-full h-full bg-gray-200 flex items-center justify-center text-gray-500 font-bold text-xs">
                    {league.name.substring(0, 3)}
                  </div>
                )}
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

const PublicHeader: React.FC<{ onLoginClick: () => void; leagues: League[]; }> = ({ onLoginClick, leagues }) => {
  const { t, language } = useTranslation();
  const handleScroll = (e: React.MouseEvent<HTMLAnchorElement>, targetId: string) => {
    e.preventDefault();
    const element = document.getElementById(targetId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };
  return (
    <header className="sticky top-0 left-0 right-0 z-30 bg-black text-white">
      <CompetitionsMenu leagues={leagues} />
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16 relative">
          <div className="flex items-center space-x-8">
            <a href="#" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="text-3xl font-black">
              <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.856 12.344L12 17.5 3.144 12.344m17.712-3.37L12 14.5 3.144 8.974 12 3.5l8.856 5.474zM3.144 12.344L12 17.5v5.5l-8.856-5.474v-5.5zM20.856 12.344L12 17.5v5.5l8.856-5.474v-5.5z" /></svg>
            </a>

            <nav className="hidden lg:flex items-center space-x-6">
              <a href="#matches" onClick={(e) => handleScroll(e, 'matches')} className="text-sm font-semibold uppercase tracking-wider hover:text-gray-300">{t('schedule')}</a>
              <a href="#rankings" onClick={(e) => handleScroll(e, 'rankings')} className="text-sm font-semibold uppercase tracking-wider hover:text-gray-300">{t('rankings')}</a>
              <a href="#news" onClick={(e) => handleScroll(e, 'news')} className="text-sm font-semibold uppercase tracking-wider hover:text-gray-300">{t('news')}</a>
            </nav>
          </div>

          <div className="flex items-center space-x-6">
            <button onClick={onLoginClick} className="text-sm font-semibold uppercase tracking-wider hover:text-gray-300">{t('signIn')}</button>
            <LanguageSwitcher />
          </div>
        </div>
      </div>
    </header>
  );
};


const HeroSection: React.FC<{ story: Story | null }> = ({ story }) => {
  const defaultStory = {
    imageUrl: "https://i.imgur.com/gKj3y4B.jpeg",
    category: "PLUSLIGA 2025/26",
    title: "SKRA HAND CHAMPS LUBLIN FIRST DEFEAT OF NEW PLUSLIGA SEASON",
    createdAt: "2025-08-21",
  };
  const displayStory = story || defaultStory;

  return (
    <div className="relative h-[65vh] min-h-[500px] bg-cover bg-center text-white" style={{ backgroundImage: `url('${displayStory.imageUrl}')` }}>
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent"></div>
      <div className="relative max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex flex-col justify-end pb-24">
        <div className="max-w-4xl">
          <span className="bg-blue-600 text-white font-bold text-xs px-3 py-1 rounded-full uppercase">{displayStory.category}</span>
          <h1 className="text-4xl md:text-6xl font-extrabold text-white mt-4 leading-tight">{displayStory.title}</h1>
        </div>
      </div>
    </div>
  );
};


const FeaturedStories: React.FC<{ stories: Story[]; onStoryClick: (story: Story) => void }> = ({ stories, onStoryClick }) => {
  const fallbackStories = [
    { id: 'fb1', title: "Guochuan, Moses and Flaymango undefeated after Superliga’s fourth leg", imageUrl: "https://i.imgur.com/L12a3uR.jpeg", category: "Superliga Feminina", createdAt: '' },
    { id: 'fb2', title: "Novara go down to Perugia and drop to fifth place", imageUrl: "https://i.imgur.com/YIu24wM.jpeg", category: "Lega Volley Femminile A1", createdAt: '' },
    { id: 'fb3', title: "NEC Red Rockets stay unbeaten in Japan", imageUrl: "https://i.imgur.com/pCFf38H.jpeg", category: "V.League Women", createdAt: '' },
    { id: 'fb4', title: "Osaka pacto BluBlaze on Superliga challenge bring it up unbeaten in Japan", imageUrl: "https://i.imgur.com/3T2u7b8.jpeg", category: "By Men", createdAt: '' },
    { id: 'fb5', title: "ZAKSA and Jastrzebski to clash after prevailing in Poland", imageUrl: "https://i.imgur.com/O6XhL2x.jpeg", category: "PlusLiga 2025/26", createdAt: '' },
    { id: 'fb6', title: "Minas challenge Sada Cruzeiro in Brazil", imageUrl: "https://i.imgur.com/lM5aYvF.jpeg", category: "Superliga Masculina", createdAt: '' },
  ];

  const storiesToDisplay = stories.length > 0
    ? [...stories].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 6)
    : fallbackStories;

  return (
    <div className="bg-black">
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12 -mt-16 relative z-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
          {storiesToDisplay.map((story, index) => (
            <div key={story.id || index} onClick={() => onStoryClick(story)} className="rounded-lg overflow-hidden relative group cursor-pointer aspect-[3/4] bg-zinc-900">
              <img src={story.imageUrl} alt={story.title} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent"></div>
              <div className="absolute bottom-0 left-0 p-4">
                <p className="text-blue-400 text-xs font-bold uppercase">{story.category}</p>
                <h3 className="text-white font-bold text-base mt-1 group-hover:underline">{story.title}</h3>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const PublicMatchRow: React.FC<{ match: Match }> = ({ match }) => {
  const { t, language } = useTranslation();
  const isWinner = (teamId: string) => match.isFinal && ((match.team1.id === teamId && match.team1Sets > match.team2Sets) || (match.team2.id === teamId && match.team2Sets > match.team1Sets));

  return (
    <div className="bg-zinc-900 rounded-lg p-4 grid grid-cols-12 gap-4 items-center border border-zinc-800 hover:border-zinc-700 transition-colors">
      <div className="col-span-12 md:col-span-8">
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-3">
            {match.team1.logoUrl && <img src={match.team1.logoUrl} className="w-8 h-8 object-contain" />}
            <span className={`font-bold ${isWinner(match.team1.id) ? 'text-white' : 'text-zinc-400'}`}>{match.team1.name}</span>
          </div>
          <span className="text-2xl font-bold text-white">{match.isFinal ? `${match.team1Sets} - ${match.team2Sets}` : t('vs').toUpperCase()}</span>
          <div className="flex items-center gap-3">
            <span className={`font-bold ${isWinner(match.team2.id) ? 'text-white' : 'text-zinc-400'}`}>{match.team2.name}</span>
            {match.team2.logoUrl && <img src={match.team2.logoUrl} className="w-8 h-8 object-contain" />}
          </div>
        </div>
      </div>
      <div className="col-span-8 md:col-span-2 flex items-center justify-center gap-1">
        {Array(5).fill(0).map((_, i) => <div key={i} className="w-5 h-5 bg-zinc-800 border border-zinc-700 rounded-sm"></div>)}
      </div>
      <div className="col-span-4 md:col-span-2">
        <button className="w-full bg-zinc-800 border border-zinc-700 rounded-md py-2 px-4 text-xs font-bold text-white hover:bg-zinc-700 transition-colors">{t('WATCH') || 'WATCH'}</button>
      </div>
    </div>
  );
};


const MatchesSection: React.FC<{ leagues: League[]; onShowFullSchedule: () => void; }> = ({ leagues, onShowFullSchedule }) => {
  const { t, language } = useTranslation();
  const [activeLeagueId, setActiveLeagueId] = useState<string>('all');
  const navigate = useNavigate();

  const allMatches = useMemo(() => leagues.flatMap(l => l.matches), [leagues]);

  const filteredMatches = useMemo(() => {
    const today = new Date('2025-11-10T00:00:00Z'); // Mocking date from screenshot
    let todaysMatches = allMatches.filter(m => {
      const matchDate = new Date(m.date);
      return matchDate.getUTCFullYear() === today.getUTCFullYear() &&
        matchDate.getUTCMonth() === today.getUTCMonth() &&
        matchDate.getUTCDate() === today.getUTCDate();
    });

    if (activeLeagueId !== 'all') {
      const selectedLeague = leagues.find(l => l.id === activeLeagueId);
      const leagueMatchIds = new Set(selectedLeague?.matches.map(m => m.id));
      todaysMatches = todaysMatches.filter(m => leagueMatchIds.has(m.id));
    }
    return todaysMatches;
  }, [allMatches, activeLeagueId, leagues]);

  return (
    <section id="matches" className="py-16 bg-black text-white">
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-4xl font-extrabold uppercase">{t('matches')}</h2>
          <div className="flex items-center gap-4">
            <button
              onClick={() => {
                if (filteredMatches.length === 0) return;

                const league = activeLeagueId !== 'all' ? leagues.find(l => l.id === activeLeagueId) : null;
                const firstDate = new Date(filteredMatches[0].date);
                const dateLabel = firstDate.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: '2-digit' });

                const mappedMatches = filteredMatches.map((m) => {
                  const dt = new Date(m.date);
                  const time = dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                  const setScores = Array(5).fill('').map((_, i) => {
                    const a = m.team1Scores?.[i];
                    const b = m.team2Scores?.[i];
                    return (typeof a === 'number' && typeof b === 'number') ? `${a}-${b}` : '';
                  });

                  // Detect group name (Group A/Group B...) from team membership.
                  // The Match model doesn't store groupId, so we infer it from League.groups (and playoff/relegation groups).
                  const poolName = (() => {
                    if (!league) return '';
                    const t1 = m.team1?.id;
                    const t2 = m.team2?.id;
                    if (!t1 || !t2) return '';
                    const candidates = [
                      ...(league.groups ?? []),
                      ...(league.playoffGroups ?? []),
                      ...(league.relegationGroups ?? []),
                    ];
                    const g = candidates.find(grp => (grp.teamIds ?? []).includes(t1) && (grp.teamIds ?? []).includes(t2));
                    return g?.name ?? '';
                  })();

                  const categoryLabel = (m.phase || '').trim();
                  return {
                    id: String(m.id),
                    homeTeam: m.team1?.name ?? '',
                    awayTeam: m.team2?.name ?? '',
                    homeLogo: m.team1?.logoUrl ?? null,
                    awayLogo: m.team2?.logoUrl ?? null,
                    time,
                    // In the PDF template, the right pill is usually a category (e.g., CADETS).
                    // We'll keep that here, and add poolName separately when groups exist.
                    groupName: categoryLabel || (m.round || '').trim(),
                    poolName,
                    location: m.location || '',
                    referees: ['', '', ''],
                    isFinished: Boolean(m.isFinal),
                    homeScore: String(m.team1Sets ?? 0),
                    awayScore: String(m.team2Sets ?? 0),
                    setScores,
                    dateLabel,
                  };
                });

                const job = {
                  lang: 'ar',
                  config: {
                    leagueLogo: league?.logoUrl ?? null,
                    federationLogo: league?.federationLogoUrl ?? null,
                    mainTitle: league?.name ?? 'VOLLEYBALL',
                    // Use the round name as a default "WEEK" label when available.
                    subTitle: (filteredMatches[0]?.round ? String(filteredMatches[0].round).toUpperCase() : (league ? 'WEEK' : 'ALL')),
                    date: dateLabel,
                    hashtag: '',
                    theme: (() => {
                      // Use the league colors chosen in the administration panel.
                      const primary = league?.themeColor ?? '#00FF66';
                      const secondary = league?.secondaryThemeColor ?? '#071B7A';
                      // Derive a dark background from the secondary color so the PDF always matches the league palette.
                      const background = darkenHex(secondary, 0.25);
                      const text = isColorLight(background) ? '#000000' : '#ffffff';
                      return { primary, secondary, background, text };
                    })()
                  },
                  matches: mappedMatches,
                };

                localStorage.setItem('matchday_job', JSON.stringify(job));
                navigate('/matchday');
              }}
              className="font-semibold border-b-2 border-lime-400 text-lime-400 hover:text-lime-300 hover:border-lime-300 transition-colors"
            >
              {t('print') || 'Export / Print'}
            </button>
            <button onClick={onShowFullSchedule} className="font-semibold border-b-2 border-white hover:text-gray-400 hover:border-gray-400 transition-colors">{t('fullSchedule')}</button>
          </div>
        </div>
        <div className="flex items-center gap-4 mb-6 border-b border-zinc-800 pb-2 overflow-x-auto">
          <button key="all" onClick={() => setActiveLeagueId('all')} className={`flex-shrink-0 px-3 py-1 text-sm font-semibold rounded-full ${activeLeagueId === 'all' ? 'bg-white text-black' : 'hover:bg-zinc-800'}`}>
            {t('all')}
          </button>
          {leagues.map(league => (
            <button key={league.id} onClick={() => setActiveLeagueId(league.id)} className={`flex-shrink-0 px-3 py-1 text-sm font-semibold rounded-full ${activeLeagueId === league.id ? 'bg-white text-black' : 'hover:bg-zinc-800'}`}>
              {league.name}
            </button>
          ))}
        </div>

        <h3 className="font-bold text-lg mb-4">10 Nov 2025</h3>

        {filteredMatches.length > 0 ? (
          <div className="space-y-4">
            {filteredMatches.map(match => <PublicMatchRow key={match.id} match={match} />)}
          </div>
        ) : (
          <div className="text-center py-12 text-gray-500 bg-zinc-900 rounded-lg">
            <p>No matches scheduled for this date.</p>
          </div>
        )}
      </div>
    </section>
  );
};

const VideoCarousel: React.FC<{ title: string; videos: { videoUrl?: string, imageUrl: string; title: string }[] }> = ({ title, videos }) => {
  return (
    <div className="py-12">
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-3xl font-extrabold uppercase">{title}</h2>
          <button className="font-semibold text-sm border-b-2 border-white hover:text-gray-400 hover:border-gray-400 transition-colors">See All</button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
          {videos.map((video, i) => (
            <a href={video.videoUrl || '#'} target="_blank" rel="noopener noreferrer" key={i} className="group cursor-pointer">
              <div className="aspect-video rounded-lg overflow-hidden relative">
                <img src={video.imageUrl} alt={video.title} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-black/30 group-hover:bg-black/50 transition-colors"></div>
                <div className="absolute top-2 right-2 bg-red-600 text-white font-bold text-xs px-2 py-1 rounded">VBTV</div>
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <svg className="w-12 h-12 text-white" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd"></path></svg>
                </div>
              </div>
              <h4 className="font-semibold mt-3 group-hover:text-gray-300 transition-colors">{video.title}</h4>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};

const LeagueRankingsSection: React.FC<{ leagues: League[] }> = ({ leagues }) => {
  const { t, language } = useTranslation();

  const calculateRankingsForLeague = (league: League) => {
    const calculate = (gender: Gender) => {
      const genderMatches = league.matches.filter(m => m.gender === gender && m.isFinal);
      if (genderMatches.length === 0) return [];

      const leagueTeams = Object.values(league.teams);
      const genderTeamIds = new Set(genderMatches.flatMap(m => [m.team1.id, m.team2.id]));
      const genderTeams = leagueTeams.filter(t => genderTeamIds.has(t.id));

      if (genderTeams.length === 0) return [];

      const stats = genderTeams.reduce<Record<string, { team: Team; points: number; wins: number; pointsRatio: number; }>>((acc, team) => {
        acc[team.id] = { team, points: 0, wins: 0, pointsRatio: 0 }; return acc;
      }, {});

      genderMatches.forEach(match => {
        const isTeam1Winner = match.team1Sets > match.team2Sets;
        const winnerId = isTeam1Winner ? match.team1.id : match.team2.id;
        const loserId = isTeam1Winner ? match.team2.id : match.team1.id;
        const winnerSets = isTeam1Winner ? match.team1Sets : match.team2Sets;
        const loserSets = isTeam1Winner ? match.team2Sets : match.team1Sets;

        if (stats[winnerId]) {
          stats[winnerId].wins++;
          if (league.sportType === SportType.Indoor) {
            if (winnerSets === 3 && loserSets < 2) stats[winnerId].points += 3;
            else if (winnerSets === 3 && loserSets === 2) stats[winnerId].points += 2;
          }
        }
        if (stats[loserId] && league.sportType === SportType.Indoor && winnerSets === 3 && loserSets === 2) {
          stats[loserId].points += 1;
        }
      });

      if (league.sportType === SportType.Beach) {
        return Object.values(stats).sort((a, b) => b.wins - a.wins);
      }
      return Object.values(stats).sort((a, b) => b.points - a.points);
    };

    return {
      men: calculate(Gender.Men),
      women: calculate(Gender.Women),
    };
  };

  const RankingTable: React.FC<{ data: { team: Team, points: number, wins: number }[]; isBeach: boolean }> = ({ data, isBeach }) => (
    <div className="space-y-1">
      {data.slice(0, 5).map((item, index) => (
        <div key={item.team.id} className="grid grid-cols-12 gap-4 items-center bg-zinc-800/50 p-3 rounded-md">
          <div className="col-span-1 font-bold">{index + 1}</div>
          <div className="col-span-8 flex items-center gap-3">
            {item.team.logoUrl && <img src={item.team.logoUrl} className="w-6 h-6 object-contain" />}
            <span className="font-semibold">{item.team.name}</span>
          </div>
          <div className="col-span-3 text-right font-bold">{isBeach ? item.wins : item.points}</div>
        </div>
      ))}
    </div>
  );

  return (
    <section id="rankings" className="py-16 bg-zinc-900 text-white">
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-4xl font-extrabold uppercase">{t('rankings')}</h2>
        </div>
        <div className="space-y-12">
          {leagues.map(league => {
            const leagueRankings = calculateRankingsForLeague(league);
            const showMen = leagueRankings.men.length > 0;
            const showWomen = leagueRankings.women.length > 0;
            const isBeach = league.sportType === SportType.Beach;

            if (!showMen && !showWomen) return null;

            return (
              <div key={league.id}>
                <div className="flex justify-between items-baseline border-b-2 border-zinc-700 pb-2 mb-6">
                  <h3 className="text-3xl font-bold">{league.name}</h3>
                  <span className="font-semibold text-gray-400 uppercase tracking-wider">{isBeach ? t('wins') : t('points')}</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {showMen && (
                    <div>
                      <h4 className="text-2xl font-bold mb-4">{t('men')}</h4>
                      <RankingTable data={leagueRankings.men} isBeach={isBeach} />
                    </div>
                  )}
                  {showWomen && (
                    <div>
                      <h4 className="text-2xl font-bold mb-4">{t('women')}</h4>
                      <RankingTable data={leagueRankings.women} isBeach={isBeach} />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

const LatestNewsSection: React.FC<{ stories: Story[], onStoryClick: (story: Story) => void }> = ({ stories, onStoryClick }) => {
  const { t, language } = useTranslation();
  const latest = [...stories].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 4);

  return (
    <section id="news" className="py-16 bg-black text-white">
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-4xl font-extrabold uppercase">{t('latestNews') || 'Latest News'}</h2>
          <button className="font-semibold border-b-2 border-white hover:text-gray-400 hover:border-gray-400 transition-colors">All News</button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {latest.map(story => (
            <div key={story.id} className="group cursor-pointer" onClick={() => onStoryClick(story)}>
              <div className="aspect-video rounded-lg overflow-hidden bg-zinc-800">
                <img src={story.imageUrl} alt={story.title} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
              </div>
              <p className="text-blue-400 text-xs font-bold uppercase mt-4">{story.category}</p>
              <h3 className="font-bold text-lg mt-1 group-hover:underline">{story.title}</h3>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const PromoBanners = () => {
  return (
    <div className="bg-black text-white space-y-2">
      <div className="bg-zinc-900">
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid md:grid-cols-2 gap-8 items-center">
          <div>
            <h2 className="text-4xl font-extrabold uppercase">Subscribe to our newsletter</h2>
            <form className="mt-6 flex">
              <input type="email" placeholder="Insert your email" className="bg-zinc-800 text-white px-4 py-3 rounded-l-md w-full focus:outline-none border border-zinc-700" />
              <button type="submit" className="bg-lime-400 text-black font-bold px-6 py-3 rounded-r-md">Submit Now</button>
            </form>
          </div>
          <div className="hidden md:block">
            <img src="https://i.imgur.com/GzB1b8i.png" alt="Volleyball players" className="w-full max-w-sm ml-auto" />
          </div>
        </div>
      </div>
      <div className="bg-lime-400 text-black py-10">
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-2 gap-8 items-center">
          <div className="text-center md:text-left">
            <h2 className="text-5xl font-extrabold">NEVER MISS A MOMENT OF THE BEST VOLLEYBALL</h2>
            <button className="mt-4 font-bold text-2xl group">SYNC CALENDAR NOW! <span className="inline-block transition-transform group-hover:translate-x-2">&#9654;</span></button>
          </div>
          <div className="flex justify-center">
            <img src="https://i.imgur.com/Q2L8xza.png" alt="App on phone" className="max-h-60" />
          </div>
        </div>
      </div>
      <div className="bg-zinc-900 py-10">
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl font-extrabold">WATCH THE ENTIRE LEAGUE SEASON LIVE ON VBTV</h2>
          <button className="mt-6 bg-lime-400 text-black font-bold text-xl px-10 py-4 rounded-full">SUBSCRIBE NOW!</button>
        </div>
      </div>
    </div>
  )
}

const PublicFooter = () => (
  <footer className="bg-black text-gray-400 py-16">
    <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="grid grid-cols-2 md:grid-cols-6 gap-8 text-sm">
        <div className="col-span-2 md:col-span-1">
          <svg className="w-12 h-12 text-white mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.856 12.344L12 17.5 3.144 12.344m17.712-3.37L12 14.5 3.144 8.974 12 3.5l8.856 5.474zM3.144 12.344L12 17.5v5.5l-8.856-5.474v-5.5zM20.856 12.344L12 17.5v5.5l8.856-5.474v-5.5z" /></svg>
        </div>
        <div>
          <h4 className="font-bold text-white mb-3">Home</h4>
          <ul><li className="mb-2"><a href="#" className="hover:text-white">About Us</a></li><li className="mb-2"><a href="#" className="hover:text-white">Contact Us</a></li></ul>
        </div>
        <div>
          <h4 className="font-bold text-white mb-3">Careers</h4>
          <ul><li className="mb-2"><a href="#" className="hover:text-white">Equal Jersey</a></li><li className="mb-2"><a href="#" className="hover:text-white">Host an Event</a></li></ul>
        </div>
        <div>
          <h4 className="font-bold text-white mb-3">VBTV</h4>
          <ul><li className="mb-2"><a href="#" className="hover:text-white">Events</a></li></ul>
        </div>
        <div>
          <h4 className="font-bold text-white mb-3">News</h4>
          <ul><li className="mb-2"><a href="#" className="hover:text-white">Blogs</a></li></ul>
        </div>
      </div>
      <div className="mt-12 text-center text-xs border-t border-gray-800 pt-8">
        <p>&copy; {new Date().getFullYear()} Volleyball World. All Rights Reserved.</p>
      </div>
    </div>
  </footer>
);


const PublicPortalPage: React.FC<{
  onLoginClick: () => void;
  leagues: League[];
  onStoryClick: (story: Story) => void;
}> = ({ onLoginClick, leagues, onStoryClick }) => {

  const heroStory = useMemo(() => {
    if (leagues.length === 0) return null;
    const leagueWithHero = leagues.find(l => l.heroStory);
    if (leagueWithHero) return leagueWithHero.heroStory;
    const leagueWithStories = leagues.find(l => l.stories && l.stories.length > 0);
    return leagueWithStories ? leagueWithStories.stories[0] : null;
  }, [leagues]);

  const allStories = useMemo(() => leagues.flatMap(l => l.stories || []), [leagues]);

  const videosByCategory = useMemo(() => {
    const allVideos = leagues.flatMap(l => l.videos || []);
    return {
      live: allVideos.filter(v => v.category === 'live'),
      menReplay: allVideos.filter(v => v.category === 'menReplay'),
      womenReplay: allVideos.filter(v => v.category === 'womenReplay'),
    }
  }, [leagues]);

  return (
    <div className="bg-black text-white font-sans">
      <PublicHeader onLoginClick={onLoginClick} leagues={leagues} />
      <main>
        <HeroSection story={heroStory} />
        <FeaturedStories stories={allStories} onStoryClick={onStoryClick} />
        <MatchesSection leagues={leagues} onShowFullSchedule={() => { /* scroll or modal */ }} />
        <VideoCarousel title="Live & Upcoming Indoor" videos={videosByCategory.live} />
        <VideoCarousel title="Men's World Champs 2025 - Full Match" videos={videosByCategory.menReplay} />
        <VideoCarousel title="Women's World Champs 2025 - Full Match" videos={videosByCategory.womenReplay} />
        <LeagueRankingsSection leagues={leagues} />
        <LatestNewsSection stories={allStories} onStoryClick={onStoryClick} />
        <PromoBanners />
      </main>
      <PublicFooter />
    </div>
  );
};


const App: React.FC = () => {
  const { currentUser, logout } = useAuth();
  const [showLoginModal, setShowLoginModal] = useState(false);
  const role = currentUser?.role;

  const [currentDate, setCurrentDate] = useState(new Date());
  const [showLocalTime, setShowLocalTime] = useState(false);

  const [leagues, setLeagues] = useState<League[]>([]);
  const [referees, setReferees] = useState<Referee[]>([]);
  const [selectedLeagueId, setSelectedLeagueId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'schedule' | 'standings' | 'teams' | 'statistics' | 'evolution' | 'weeklySchedule' | 'allResults' | 'bracket' | 'licenses'>('schedule');
  const [phaseFilter, setPhaseFilter] = useState<string>('all');
  const [genderFilter, setGenderFilter] = useState<Gender | 'all'>('all');
  const [roundFilter, setRoundFilter] = useState<string>('all');
  const [teamFilter, setTeamFilter] = useState<string>('all');
  const [venueFilter, setVenueFilter] = useState<string>('all');
  const [showArchived, setShowArchived] = useState(false);

  // Filter leagues into active and archived
  const activeLeagues = useMemo(() => leagues.filter(l => !l.isArchived), [leagues]);
  const archivedLeagues = useMemo(() => leagues.filter(l => l.isArchived), [leagues]);
  const filteredLeaguesByArchive = showArchived ? archivedLeagues : activeLeagues;

  // Start in management mode for authenticated users (admin-only style)
  const [isManagementModalOpen, setIsManagementModalOpen] = useState(true);
  const [selectedTeamForDetails, setSelectedTeamForDetails] = useState<Team | null>(null);
  const [storyToView, setStoryToView] = useState<Story | null>(null);
  const { t, language } = useTranslation();
  const [publicSelectedLeague, setPublicSelectedLeague] = useState<League | null>(null);


  useEffect(() => {
    // Hydrate state from localStorage or start fresh
    const loadData = async () => {
      const storedLeaguesJSON = localStorage.getItem('vnl_leagues');
      const storedRefereesJSON = localStorage.getItem('vnl_referees');
      let loadedLeagues: League[] = [];
      let loadedReferees: Referee[] = [];

      try {
        // 1. Load or migrate referees
        if (storedRefereesJSON) {
          const parsedReferees = JSON.parse(storedRefereesJSON);
          // Add migration for gender and email property
          loadedReferees = parsedReferees.map((ref: any) => ({
            ...ref,
            gender: ref.gender || Gender.Men, // Default to Men for old entries
            email: ref.email || ''
          }));
        } else if (storedLeaguesJSON) {
          // One-time migration from old data structure
          console.log("Migrating referees from league data to global store...");
          const oldLeaguesData = JSON.parse(storedLeaguesJSON);
          const allOldReferees = oldLeaguesData.flatMap((l: any) => l.referees || []);
          // FIX: Explicitly typed `r` as `any` to resolve "property 'id' does not exist on type 'unknown'" error.
          const uniqueReferees = Array.from(new Map(allOldReferees.map((r: any) => [r.id, r])).values()) as Referee[];
          loadedReferees = uniqueReferees.map((ref: any) => ({
            ...ref,
            gender: ref.gender || Gender.Men, // Default to Men for old entries
            email: ref.email || ''
          }));
          localStorage.setItem('vnl_referees', JSON.stringify(loadedReferees)); // Save migrated data
        } else {
          // Fresh install, use initial data
          loadedReferees = INITIAL_REFEREES;
          localStorage.setItem('vnl_referees', JSON.stringify(loadedReferees));
        }
      } catch (error) {
        console.error("Failed to load/parse referees from localStorage. Resetting referees.", error);
        localStorage.removeItem('vnl_referees');
        loadedReferees = INITIAL_REFEREES;
        localStorage.setItem('vnl_referees', JSON.stringify(loadedReferees));
      }
      setReferees(loadedReferees);

      const deHydrateAndStoreLeagues = (leaguesToStore: League[]) => {
        const storedData = leaguesToStore.map(league => {
          const { referees, ...leagueWithoutReferees } = league as any;
          // Strip runtime image URLs (can be large data URLs) before persisting.
          // Keep only IndexedDB image IDs.
          const teams: Record<string, Team> = {};
          for (const teamId in leagueWithoutReferees.teams || {}) {
            const t = leagueWithoutReferees.teams[teamId];
            teams[teamId] = {
              ...t,
              logoUrl: null,
            };
          }
          return {
            ...leagueWithoutReferees,
            // league-level images
            logoUrl: null,
            federationLogoUrl: null,
            programmingCommitteeStampUrl: null,
            refereesCommitteeStampUrl: null,
            teams,
            matches: league.matches.filter(match => match.team1 && match.team2).map(({ team1, team2, ...rest }) => ({
              ...rest,
              team1Id: team1.id,
              team2Id: team2.id,
            })),
          };
        });
        try {
          localStorage.setItem('vnl_leagues', JSON.stringify(storedData));
        } catch (e) {
          console.warn('Failed to persist leagues during hydration/migration (storage quota?).', e);
        }
      };

      const hydrateAndMigrateLeagueImages = async (league: League): Promise<{ league: League; migrated: boolean }> => {
        let migrated = false;

        const ensure = async (url: string | null, id?: string | null): Promise<{ url: string | null; id: string | null }> => {
          // 1) If we already have an ID, hydrate preview from IndexedDB.
          if (id) {
            try {
              const blob = await getImageBlob(id);
              if (blob) {
                const hydratedUrl = await blobToDataUrl(blob);
                return { url: hydratedUrl, id };
              }
            } catch {
              // fall through
            }
          }

          // 2) If we have a data URL stored in localStorage (old behavior), migrate it into IndexedDB.
          if (url && typeof url === 'string' && url.startsWith('data:')) {
            try {
              const blob = await dataUrlToBlob(url);
              const newImageId = await putImageBlob(blob);
              migrated = true;
              return { url, id: newImageId };
            } catch {
              // If migration fails, keep url as-is.
              return { url, id: id || null };
            }
          }

          // 3) No image.
          return { url: url || null, id: id || null };
        };

        // League-level images
        const leagueLogo = await ensure(league.logoUrl, league.logoImageId);
        const federationLogo = await ensure(league.federationLogoUrl, league.federationLogoImageId);
        const progStamp = await ensure(league.programmingCommitteeStampUrl, league.programmingCommitteeStampImageId);
        const refStamp = await ensure(league.refereesCommitteeStampUrl, league.refereesCommitteeStampImageId);

        // Team logos
        const teams: Record<string, Team> = { ...league.teams };
        for (const teamId in teams) {
          const t = teams[teamId];
          const ensured = await ensure(t.logoUrl, t.logoImageId);
          teams[teamId] = {
            ...t,
            logoUrl: ensured.url,
            logoImageId: ensured.id,
          };
        }

        // IMPORTANT: Matches embed Team objects (match.team1 / match.team2).
        // If we update team logos in `teams`, we must also refresh the embedded
        // team references inside matches, otherwise the UI (e.g., Weekly View)
        // may still show missing logos.
        const refreshedMatches = (league.matches || []).map((m: any) => {
          const t1 = teams[m.team1?.id] || m.team1;
          const t2 = teams[m.team2?.id] || m.team2;
          return {
            ...m,
            team1: t1,
            team2: t2,
          };
        });

        return {
          migrated,
          league: {
            ...league,
            logoUrl: leagueLogo.url,
            logoImageId: leagueLogo.id,
            federationLogoUrl: federationLogo.url,
            federationLogoImageId: federationLogo.id,
            programmingCommitteeStampUrl: progStamp.url,
            programmingCommitteeStampImageId: progStamp.id,
            refereesCommitteeStampUrl: refStamp.url,
            refereesCommitteeStampImageId: refStamp.id,
            teams,
            matches: refreshedMatches,
          },
        };
      };

      try {
        // 2. Load leagues
        if (storedLeaguesJSON) {
          const parsedLeagues = JSON.parse(storedLeaguesJSON);
          // Hydrate league objects
          loadedLeagues = parsedLeagues.map((leagueData: any) => {
            const { referees, ...league } = leagueData; // Strip out old referees property
            const hydratedTeams: Record<string, Team> = {};
            for (const teamId in league.teams) {
              const team = league.teams[teamId];
              hydratedTeams[teamId] = {
                ...team,
                players: team.players || {},
                homeVenue: team.homeVenue || '',
                email: team.email || ''
              };
            }

            const hydratedMatches = (league.matches || [])
              .map((match: any) => {
                const team1 = hydratedTeams[match.team1Id];
                const team2 = hydratedTeams[match.team2Id];
                if (!team1 || !team2) {
                  return null;
                }

                let assignedReferees: AssignedReferees = match.assignedReferees || { lines: [] };
                if (match.refereeIds && !match.assignedReferees) {
                  const oldIds = match.refereeIds as string[];
                  assignedReferees = {
                    main: oldIds[0],
                    assistant1: oldIds[1],
                    table: oldIds[2],
                    lines: oldIds.slice(3)
                  };
                }

                return {
                  ...match,
                  forfeitTeamId: match.forfeitTeamId || null,
                  team1,
                  team2,
                  assignedReferees,
                  postponed: match.postponed || false,
                  matchStats: match.matchStats || {},
                  photoUrl: match.photoUrl || null,
                };
              })
              .filter((match: any): match is Match => match !== null);

            const migratePairings = (pairings: any[]) => (pairings || []).map(p => ({ ...p, fromGroup1Id: p.fromGroup1Id || 'overall', fromGroup2Id: p.fromGroup2Id || 'overall' }));

            const sportType = league.sportType || SportType.Indoor;
            let category = league.category;
            if (!category) {
              if (sportType === SportType.Beach) {
                category = CompetitionCategory.BeachVolleyball;
              } else if (league.id === 'vnl-2025') {
                category = CompetitionCategory.NationalTeams;
              } else {
                category = CompetitionCategory.LeaguesAndCups;
              }
            }

            return {
              ...league,
              logoUrl: league.logoUrl || null,
              federationLogoUrl: league.federationLogoUrl || null,
              programmingCommitteeStampUrl: league.programmingCommitteeStampUrl || null,
              refereesCommitteeStampUrl: league.refereesCommitteeStampUrl || null,
              themeColor: league.themeColor || '#3d2c8d',
              secondaryThemeColor: league.secondaryThemeColor || '#0d1e8c',
              gender: league.gender || Gender.Men,
              sportType: sportType,
              category: category,
              matchFormat: league.matchFormat || 'bestOf5',
              tournamentType: league.tournamentType || 'groups',
              roundRobinType: league.roundRobinType || 'single',
              playoffTeamCount: league.playoffTeamCount ?? 8,
              relegationTeamCount: league.relegationTeamCount ?? 0,
              playoffPairings: migratePairings(league.playoffPairings),
              relegationPairings: migratePairings(league.relegationPairings),
              teams: hydratedTeams,
              matches: hydratedMatches,
              stories: league.stories || [],
              videos: league.videos || [],
              licenses: league.licenses || {},
              heroStory: league.heroStory || null,
              // Add defaults for new knockout properties
              playoffType: league.playoffType || 'direct',
              relegationType: league.relegationType || 'direct',
              playoffGroups: league.playoffGroups || [],
              relegationGroups: league.relegationGroups || [],
              subsequentPlayoffPairings: league.subsequentPlayoffPairings || [],
              subsequentRelegationPairings: league.subsequentRelegationPairings || [],
            };
          });

          // Hydrate images from IndexedDB (and migrate old base64 data URLs into IndexedDB).
          const processed = await Promise.all(loadedLeagues.map(l => hydrateAndMigrateLeagueImages(l)));
          const migratedAny = processed.some(p => p.migrated);
          loadedLeagues = processed.map(p => p.league);
          if (migratedAny) {
            try {
              deHydrateAndStoreLeagues(loadedLeagues);
            } catch (e) {
              console.warn('Failed to persist migrated leagues (non-fatal).', e);
            }
          }
        } else {
          console.log("No leagues found in storage, initializing with default data.");
          loadedLeagues = INITIAL_LEAGUES;
          deHydrateAndStoreLeagues(loadedLeagues);
        }
      } catch (error) {
        console.error("Failed to load/parse leagues from localStorage. Resetting leagues.", error);
        localStorage.removeItem('vnl_leagues');
        loadedLeagues = INITIAL_LEAGUES;
        deHydrateAndStoreLeagues(loadedLeagues);
      }

      setLeagues(loadedLeagues);
      if (loadedLeagues.length > 0 && !selectedLeagueId) {
        setSelectedLeagueId(loadedLeagues[0].id);
      }
    };
    void loadData();
  }, []);

  // Auto-select league for public view if only one exists
  useEffect(() => {
    if (!currentUser && leagues.length === 1 && !publicSelectedLeague) {
      setPublicSelectedLeague(leagues[0]);
    }
  }, [leagues, currentUser, publicSelectedLeague]);


  // Set default view for Referee Committee role
  useEffect(() => {
    if (role === UserRole.RefereeCommittee) {
      setViewMode('statistics');
    } else {
      setViewMode('schedule');
    }
  }, [role]);


  const safeLocalStorageSetItem = (key: string, value: string, friendlyName: string) => {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch (e) {
      console.error(`Failed to save ${friendlyName} to localStorage (likely storage quota exceeded).`, e);
      alert(
        `${t('storageSaveFailed')}\n\n` +
        `• ${t('storageTip1')}\n` +
        `• ${t('storageTip2')}\n` +
        `• ${t('storageTip3')}`
      );
      return false;
    }
  };

  const saveLeagues = (newLeagues: League[]) => {
    const leaguesToStore = newLeagues.map(league => {
      // Ensure referees are not part of the league object being saved
      const { referees, ...leagueWithoutReferees } = league as any;
      const teams: Record<string, Team> = {};
      for (const teamId in leagueWithoutReferees.teams || {}) {
        const t = leagueWithoutReferees.teams[teamId];
        teams[teamId] = { ...t, logoUrl: null };
      }
      return {
        ...leagueWithoutReferees,
        // Strip large runtime image URLs before persisting.
        logoUrl: null,
        federationLogoUrl: null,
        programmingCommitteeStampUrl: null,
        refereesCommitteeStampUrl: null,
        teams,
        matches: league.matches
          .filter(match => match.team1 && match.team2)
          .map(({ team1, team2, ...rest }) => ({
            ...rest,
            team1Id: team1.id,
            team2Id: team2.id,
          })),
      }
    });
    safeLocalStorageSetItem('vnl_leagues', JSON.stringify(leaguesToStore), 'leagues');
    setLeagues(newLeagues);
  };

  const saveReferees = (newReferees: Referee[]) => {
    setReferees(newReferees);
    safeLocalStorageSetItem('vnl_referees', JSON.stringify(newReferees), 'referees');
  };

  const handleDateChange = (newDate: Date) => {
    setCurrentDate(newDate);
  };

  const selectedLeague = useMemo(() => {
    return leagues.find(l => l.id === selectedLeagueId) || null;
  }, [leagues, selectedLeagueId]);

  // CLUB scoping: force league/team filters if configured on the user.
  useEffect(() => {
    if (!currentUser) return;
    if (currentUser.role === UserRole.Club) {
      if (currentUser.leagueId) {
        setSelectedLeagueId(currentUser.leagueId);
      }
      if (currentUser.teamId) {
        setTeamFilter(currentUser.teamId);
      }
    }
  }, [currentUser]);

  const uniquePhases = useMemo(() => {
    if (!selectedLeague) return [];
    const phases = new Set(selectedLeague.matches.map(m => m.phase).filter(Boolean));
    return ['all', ...Array.from(phases)];
  }, [selectedLeague]);

  const uniqueGenders = useMemo<('all' | Gender)[]>(() => {
    if (!selectedLeague) return ['all'] as ('all' | Gender)[];
    const genders = new Set(selectedLeague.matches.map(m => m.gender).filter(Boolean));
    return ['all', ...Array.from(genders)];
  }, [selectedLeague]);

  const uniqueRounds = useMemo(() => {
    if (!selectedLeague) return [];
    const rounds = new Set(selectedLeague.matches.map(m => m.round).filter(Boolean));
    return ['all', ...Array.from(rounds).sort()];
  }, [selectedLeague]);

  const uniqueVenues = useMemo(() => {
    if (!selectedLeague) return [];
    const venues = new Set(selectedLeague.matches.map(m => m.location).filter(Boolean));
    return ['all', ...Array.from(venues).sort()];
  }, [selectedLeague]);


  const filteredMatches = useMemo(() => {
    if (!selectedLeague) return [];

    const localCurrentDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate());

    let matches = selectedLeague.matches.filter(match => {
      const matchDate = new Date(match.date);
      const localMatchDate = new Date(matchDate.getFullYear(), matchDate.getMonth(), matchDate.getDate());
      return localMatchDate.getTime() === localCurrentDate.getTime();
    });

    if (phaseFilter !== 'all') {
      matches = matches.filter(match => match.phase === phaseFilter);
    }

    if (genderFilter !== 'all') {
      matches = matches.filter(match => match.gender === genderFilter);
    }

    if (roundFilter !== 'all') {
      matches = matches.filter(match => match.round === roundFilter);
    }

    if (teamFilter !== 'all') {
      matches = matches.filter(match => match.team1.id === teamFilter || match.team2.id === teamFilter);
    }

    if (venueFilter !== 'all') {
      matches = matches.filter(match => match.location === venueFilter);
    }

    return matches;
  }, [currentDate, selectedLeague, phaseFilter, genderFilter, roundFilter, teamFilter, venueFilter]);

  const filteredWeeklyMatches = useMemo(() => {
    if (!selectedLeague) return [];

    let matches = selectedLeague.matches;

    // If a specific round (week) is selected, it takes precedence over the date navigator.
    if (roundFilter !== 'all') {
      matches = matches.filter(match => match.round === roundFilter);
    } else {
      // Otherwise, filter by the week selected in the date navigator.
      const startOfWeek = new Date(currentDate.valueOf());
      startOfWeek.setUTCHours(0, 0, 0, 0);
      const day = startOfWeek.getUTCDay();
      const diff = startOfWeek.getUTCDate() - day + (day === 0 ? -6 : 1);
      startOfWeek.setUTCDate(diff);

      const endOfWeek = new Date(startOfWeek.valueOf());
      endOfWeek.setUTCDate(endOfWeek.getUTCDate() + 6);
      endOfWeek.setUTCHours(23, 59, 59, 999);

      matches = matches.filter(match => {
        const matchDate = new Date(match.date);
        return matchDate >= startOfWeek && matchDate <= endOfWeek;
      });
    }

    if (phaseFilter !== 'all') {
      matches = matches.filter(match => match.phase === phaseFilter);
    }

    if (genderFilter !== 'all') {
      matches = matches.filter(match => match.gender === genderFilter);
    }

    if (teamFilter !== 'all') {
      matches = matches.filter(match => match.team1.id === teamFilter || match.team2.id === teamFilter);
    }

    if (venueFilter !== 'all') {
      matches = matches.filter(match => match.location === venueFilter);
    }

    return matches.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [currentDate, selectedLeague, phaseFilter, genderFilter, roundFilter, teamFilter, venueFilter]);

  const allCompletedMatches = useMemo(() => {
    if (!selectedLeague) return [];

    let matches = selectedLeague.matches.filter(match => match.isFinal);

    if (phaseFilter !== 'all') {
      matches = matches.filter(match => match.phase === phaseFilter);
    }

    if (genderFilter !== 'all') {
      matches = matches.filter(match => match.gender === genderFilter);
    }

    if (roundFilter !== 'all') {
      matches = matches.filter(match => match.round === roundFilter);
    }

    if (teamFilter !== 'all') {
      matches = matches.filter(match => match.team1.id === teamFilter || match.team2.id === teamFilter);
    }

    if (venueFilter !== 'all') {
      matches = matches.filter(match => match.location === venueFilter);
    }

    return matches.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [selectedLeague, phaseFilter, genderFilter, roundFilter, teamFilter, venueFilter]);


  // --- Printing ---
  // Printing defaults to A4 Portrait.
  // Use A4 Landscape only when explicitly requested (e.g., standings table).

  const sanitizeFileName = (name: string) => {
    // Windows disallowed characters: < > : " / \ | ? *
    const cleaned = name.replace(/[<>:"/\\|?*]+/g, ' ').replace(/\s+/g, ' ').trim();
    return cleaned.length ? cleaned : 'export';
  };

  const downloadBlob = async (blob: Blob, fileName: string) => {
    const vbFile = (window as any)?.vbFile;
    if (vbFile?.saveBytes) {
      const bytes = new Uint8Array(await blob.arrayBuffer());
      await vbFile.saveBytes(fileName, bytes);
      return;
    }

    // Web fallback
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  const handleDownloadReceiptPdf = async (match: Match) => {
    if (!selectedLeague) return;
    const digits = prompt(t('enterAmountDigits'), '150');
    if (digits === null) return;
    const amount = parseFloat(digits);
    const words = prompt(t('enterAmountWordsOptional'), '') || undefined;

    const page = (
      <PrintableRefereeReceipts
        league={selectedLeague}
        match={match}
        amount={Number.isFinite(amount) ? amount : 0}
        amountWords={words}
      />
    );

    const fileName = fileNameReceipt(language as any, selectedLeague, match);
    await exportReactPagesToPdf([page], fileName, { orientation: 'landscape', backgroundColor: '#ffffff' });
  };

  const handleDownloadWeekReceiptsPdf = async (matches: Match[]) => {
    if (!selectedLeague || matches.length === 0) return;
    const digits = prompt(t('enterAmountDigits'), '150');
    if (digits === null) return;
    const amount = parseFloat(digits);
    const words = prompt(t('enterAmountWordsOptional'), '') || undefined;

    const pages = matches
      .slice()
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime() || ((a as any).matchNumber ?? 0) - ((b as any).matchNumber ?? 0))
      .map(m => (
        <PrintableRefereeReceipts
          league={selectedLeague}
          match={m}
          amount={Number.isFinite(amount) ? amount : 0}
          amountWords={words}
        />
      ));

    const fileName = fileNameWeekReceipts(language as any, selectedLeague, matches);

    // Use native browser print for reliable landscape and better quality
    // Since we are printing assignment sheets, usually we print one big document or page by page.
    // The current layout component handles multiple pages internally if needed, or we might need to adjust.
    // "pages" is an array of ReactElements. printToPdfViaBrowser takes a single element.
    // We wrap them in a fragment or div.
    exportReactPagesToPdf(
      <>
        {pages.map((page, idx) => (
          <div key={idx} style={{ pageBreakAfter: idx < pages.length - 1 ? 'always' : 'auto' }}>
            {page}
          </div>
        ))}
      </>,
      fileName,
      { orientation: 'landscape', backgroundColor: '#ffffff' }
    );
  };

  const handleDownloadWeekReceiptsZip = async (matches: Match[]) => {
    if (!selectedLeague || matches.length === 0) return;
    const digits = prompt(t('enterAmountDigits'), '150');
    if (digits === null) return;
    const amount = parseFloat(digits);
    const words = prompt(t('enterAmountWordsOptional'), '') || undefined;

    const sorted = matches
      .slice()
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime() || ((a as any).matchNumber ?? 0) - ((b as any).matchNumber ?? 0));

    const zip = new JSZip();

    for (const m of sorted) {
      const page = (
        <PrintableRefereeReceipts
          league={selectedLeague}
          match={m}
          amount={Number.isFinite(amount) ? amount : 0}
          amountWords={words}
        />
      );
      const blob = await exportReactPagesToPdfBlob([page], { orientation: 'landscape', backgroundColor: '#ffffff' });
      const perFile = fileNameReceipt(language as any, selectedLeague, m);
      zip.file(perFile, blob);
    }

    const zipBlob = await zip.generateAsync({ type: 'blob' });
    const zipName = fileNameWeekReceiptsZip(language as any, selectedLeague, matches);
    await downloadBlob(zipBlob, zipName);
  };

  const handleDownloadAppointmentsPdf = async (matches: Match[]) => {
    if (!selectedLeague || matches.length === 0) return;
    const page = (
      <LanguageProvider>
        <PrintableAppointments league={selectedLeague} matches={matches} referees={referees} />
      </LanguageProvider>
    );
    const fileName = fileNameWeeklyAppointments(language as any, selectedLeague, matches);
    await exportReactPagesToPdf([page], fileName, { orientation: 'portrait', backgroundColor: '#ffffff' });
  };

  const chunk = <T,>(arr: T[], size: number): T[][] => {
    const out: T[][] = [];
    for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
    return out;
  };

  const handleDownloadFullSchedulePdf = async (league: League) => {
    if (!league || !Array.isArray(league.matches) || league.matches.length === 0) return;

    const sorted = league.matches
      .slice()
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    const chunks = chunk(sorted, 6);
    const fileName = fileNameFullSchedule(language as any, league);

    const pages = chunks.map((matchesChunk, i) => (
      <ScheduleSixPerPagePrintPage
        key={`schedule-${i}`}
        league={league}
        matches={matchesChunk}
        pageIndex={i + 1}
        totalPages={chunks.length}
      />
    ));

    await exportReactPagesToPdf(pages, fileName, { orientation: 'portrait', backgroundColor: '#ffffff' });
  };

  const handleDownloadFullScheduleExcel = async (league: League) => {
    if (!league || !Array.isArray(league.matches) || league.matches.length === 0) return;
    const sorted = league.matches
      .slice()
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    const baseName = fileNameFullSchedule(language as any, league).replace(/\.pdf$/i, '');
    await exportScheduleToExcel(league, sorted, baseName);
  };

  const handleDownloadRefereeAssignmentsPdf = async (league: League, matches: Match[]) => {
    if (!league || !matches || matches.length === 0) return;

    const sorted = matches
      .slice()
      .sort((a, b) => {
        const numA = (a as any).matchNumber ?? 0;
        const numB = (b as any).matchNumber ?? 0;
        if (numA !== numB) return numA - numB;
        return new Date(a.date).getTime() - new Date(b.date).getTime();
      });

    const chunks = chunk(sorted, 6);
    const base = fileNameWeeklyAppointments(language as any, league, matches).replace(/\.pdf$/i, '');
    const fileName = `${base} - ${t('refereeAssignments') || 'Referee Assignments'}.pdf`;

    const pages = chunks.map((matchesChunk, i) => (
      <LanguageProvider key={`assign-${i}`}>
        <RefereeAssignmentsSixPerPagePrintPage
          league={league}
          matches={matchesChunk}
          referees={referees}
          pageIndex={i + 1}
          totalPages={chunks.length}
        />
      </LanguageProvider>
    ));

    await exportReactPagesToPdf(pages, fileName, { orientation: 'portrait', backgroundColor: '#ffffff' });
  };

  const handleDownloadRefereeAssignmentsExcel = async (league: League, matches: Match[]) => {
    if (!league || !matches || matches.length === 0) return;
    const sorted = matches
      .slice()
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    const base = fileNameWeeklyAppointments(language as any, league, matches).replace(/\.pdf$/i, '');
    const fileName = `${base} - ${t('refereeAssignments') || 'Referee Assignments'}`;
    await exportRefereeAssignmentsToExcel(league, sorted, referees, fileName);
  };

  const handlePrint = (
    title: string,
    content: React.ReactElement,
    useWrapper = true,
    withColor = true,
    themeColor: string | null = null,
    secondaryThemeColor: string | null = null,
    orientation: 'portrait' | 'landscape' = 'portrait',
    leagueNameOverride?: string
  ) => {
    // In the packaged Electron app, window.open-based printing is unreliable.
    // We use a dedicated Electron IPC printing flow instead (hidden window + webContents.print).
    // For the web version, we keep the old popup-based printing.
    // Electron desktop: prefer generating a PDF and saving with a suggested filename.
    // This is much more reliable than window.open(...) printing inside a packaged EXE.
    const vbFile = (window as any)?.vbFile;
    if (vbFile?.saveBytes) {
      const printableComponent = useWrapper ? (
        <PrintView
          leagueName={leagueNameOverride || selectedLeague?.name || ''}
          title={title}
          leagueLogoUrl={leagueNameOverride === t('allLeagues') ? null : (selectedLeague?.logoUrl || null)}
          federationLogoUrl={selectedLeague?.federationLogoUrl || null}
          programmingCommitteeStampUrl={selectedLeague?.programmingCommitteeStampUrl || null}
          refereesCommitteeStampUrl={selectedLeague?.refereesCommitteeStampUrl || null}
        >
          {content}
        </PrintView>
      ) : content;

      const leagueName = leagueNameOverride || selectedLeague?.name || 'League';
      const fileName = sanitizeFileName(`${title} - ${leagueName}`) + '.pdf';

      // Render to PDF using the existing PDF export service (html2canvas + jsPDF)
      void exportReactPagesToPdf([
        <LanguageProvider>
          <AuthProvider>
            {printableComponent}
          </AuthProvider>
        </LanguageProvider>
      ], fileName, { orientation, backgroundColor: '#ffffff' });
      return;
    }

    const printWindow = window.open('', '_blank', 'height=800,width=1200');
    if (!printWindow) {
      alert(t('allowPopups'));
      return;
    }

    const isRtl = language === 'ar';

    printWindow.document.write(`
      <html dir="${isRtl ? 'rtl' : 'ltr'}">
        <head>
          <title>Print - ${title}</title>
          <script src="https://cdn.tailwindcss.com"></script>
           <link rel="preconnect" href="https://fonts.googleapis.com">
           <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
           <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
          <style>
            body { font-family: 'Poppins', sans-serif; }
            @media print {
              body { 
                -webkit-print-color-adjust: ${withColor ? 'exact' : 'economy'}; 
                print-color-adjust: ${withColor ? 'exact' : 'economy'}; 
                font-size: 12pt;
                ${!withColor ? `color: #000 !important; background-color: #fff !important;` : ''}
              }
              @page { size: A4 ${orientation}; margin: 6mm; }
              html, body { margin: 0; padding: 0; height: 100%; }
              .printable-card { page-break-inside: avoid; }
              .break-inside-avoid { page-break-inside: avoid; }
              .printable-logo {
                width: 2rem !important;
                height: 2rem !important;
                display: inline-block !important;
                vertical-align: middle;
              }
               .printable-license-card {
                width: 3.375in !important;
                height: 2.125in !important;
                page-break-inside: avoid !important;
                box-shadow: none !important;
              }

              .receipt-print { font-size: 10.5pt; width: 100%; height: 100%; box-sizing: border-box; }
              .receipt-grid { height: 100% !important; gap: 4mm !important; align-items: stretch; }
              .receipt-col { height: 100% !important; }
              .receipt-card { height: 100% !important; padding: 6px !important; box-sizing: border-box; }
              .receipt-card table { font-size: 10pt; table-layout: fixed; width: 100%; }
              .receipt-card td { padding: 5px !important; line-height: 1.25 !important; vertical-align: middle; }
              .receipt-signature { margin-top: 10mm !important; }
              .receipt-print img { max-height: 48px !important; }
              
              /* Table-based Header/Footer consistency */
              thead { display: table-header-group !important; }
              tfoot { display: table-footer-group !important; }
              tr { page-break-inside: avoid !important; }
              
              /* Ensure footer doesn't overlap content */
              @page {
                margin: 10mm;
              }
            }

            /* RTL Support */
            html[dir="rtl"] .rtl-flex-flip { flex-direction: row-reverse; }
            html[dir="rtl"] .print-header-container { flex-direction: row-reverse; }
            html[dir="rtl"] .rtl-table-align { direction: rtl; text-align: right; }
            html[dir="rtl"] .rtl-table-align th, 
            html[dir="rtl"] .rtl-table-align td { text-align: right; }
            html[dir="rtl"] .rtl-table-align .text-right { text-align: left; }
            html[dir="rtl"] .rtl-table-align .text-left { text-align: right; }
            html[dir="rtl"] .rtl-table-align .text-center { text-align: center; }

            /* High Contrast Print Support */
            @media print {
              .print-high-contrast { color: #000 !important; }
              .print-high-contrast .text-gray-400 { color: #666 !important; }
              .print-high-contrast .text-gray-300 { color: #444 !important; }
              .print-high-contrast .text-gray-200 { color: #222 !important; }
              .print-high-contrast .bg-gray-50 { background-color: #f9fafb !important; border: 1px solid #e5e7eb !important; }
              
              /* Ensure SVG elements are visible on white background */
              .print-chart-container svg { color: #333 !important; }
              .print-chart-container .text-gray-400 { fill: #666 !important; color: #666 !important; }
              .print-chart-container .text-gray-300 { fill: #444 !important; color: #444 !important; }
            }
          </style>
          <style>
            :root {
              --theme-color: ${themeColor || '#3d2c8d'};
              --secondary-theme-color: ${secondaryThemeColor || '#0d1e8c'};
              --theme-text-color: ${isColorLight(themeColor) ? '#000000' : '#ffffff'};
              --secondary-theme-text-color: ${isColorLight(secondaryThemeColor) ? '#000000' : '#ffffff'};
            }
            .bg-theme { background-color: var(--theme-color) !important; }
            .text-theme { color: var(--theme-color) !important; }
            .border-theme { border-color: var(--theme-color) !important; }
            .text-on-theme { color: var(--theme-text-color) !important; }
            .bg-secondary-theme { background-color: var(--secondary-theme-color) !important; }
            .text-on-secondary-theme { color: var(--secondary-theme-text-color) !important; }
            .border-secondary-theme { border-color: var(--secondary-theme-color) !important; }
          </style>
        </head>
        <body class="bg-white text-black print-view">
          <div id="print-root"></div>
        </body>
      </html>
    `);

    const printRoot = printWindow.document.getElementById('print-root');
    if (printRoot) {
      const root = ReactDOM.createRoot(printRoot);
      const printableComponent = useWrapper ? (
        <PrintView
          leagueName={leagueNameOverride || selectedLeague?.name || ''}
          title={title}
          leagueLogoUrl={leagueNameOverride === t('allLeagues') ? null : (selectedLeague?.logoUrl || null)}
          federationLogoUrl={selectedLeague?.federationLogoUrl || null}
          programmingCommitteeStampUrl={selectedLeague?.programmingCommitteeStampUrl || null}
          refereesCommitteeStampUrl={selectedLeague?.refereesCommitteeStampUrl || null}
        >
          {content}
        </PrintView>
      ) : content;
      root.render(
        <LanguageProvider>
          <AuthProvider>
            {printableComponent}
          </AuthProvider>
        </LanguageProvider>
      );
    }

    printWindow.document.close();

    // Printing can be flaky if called too early (fonts/styles not ready) or
    // if the window is closed immediately after print().
    // Wait a bit longer, await font readiness when available, then close on afterprint.
    const doPrint = async () => {
      try {
        // @ts-ignore - fonts may not exist in all browsers
        if (printWindow.document?.fonts?.ready) {
          // @ts-ignore
          await printWindow.document.fonts.ready;
        }
      } catch {
        // ignore
      }

      try {
        printWindow.focus();
        // Close only after printing finishes
        printWindow.onafterprint = () => {
          try { printWindow.close(); } catch { /* ignore */ }
        };
        printWindow.print();
      } catch (e) {
        console.error('Printing failed:', e);
        alert(t('allowPopups') || 'Printing failed. Please allow popups and try again.');
        try { printWindow.close(); } catch { /* ignore */ }
      }
    };

    // Give React a moment to render into the new window
    setTimeout(() => { void doPrint(); }, 900);
  };

  // --- CRUD Operations ---

  const updateLeagueData = (leagueId: string, updatedData: Partial<League>) => {
    const newLeagues = leagues.map(l => l.id === leagueId ? { ...l, ...updatedData } : l);
    saveLeagues(newLeagues);
  };

  // Leagues
  const handleSaveLeague = (league: League) => {
    const newLeagues = [...leagues];
    const index = newLeagues.findIndex(l => l.id === league.id);
    if (index > -1) {
      newLeagues[index] = league;
    } else {
      newLeagues.push(league);
    }

    if (!selectedLeagueId || !leagues.some(l => l.id === league.id)) {
      setSelectedLeagueId(league.id);
    }
    saveLeagues(newLeagues);
  };

  const handleDeleteLeague = (leagueId: string) => {
    const newLeagues = leagues.filter(l => l.id !== leagueId);

    if (selectedLeagueId === leagueId) {
      setSelectedLeagueId(newLeagues.length > 0 ? newLeagues[0].id : null);
    }
    saveLeagues(newLeagues);
  };

  // Teams
  const handleSaveTeam = (team: Team) => {
    if (!selectedLeague) return;
    const existingTeam: Partial<Team> = selectedLeague.teams[team.id] || {};
    const isNewTeam = !existingTeam.id;
    const updatedTeam = { ...existingTeam, ...team, players: existingTeam.players || {}, homeVenue: team.homeVenue || '', email: team.email || '' };

    const newTeams = { ...selectedLeague.teams, [team.id]: updatedTeam };

    let updatedLeagueData: Partial<League> = { teams: newTeams };

    // If it's a new team and a single-table league, sync the main group
    if (isNewTeam && selectedLeague.tournamentType === 'league' && selectedLeague.groups.length > 0) {
      const newGroups: LeagueGroup[] = JSON.parse(JSON.stringify(selectedLeague.groups)); // Deep copy
      const allTeamIds = Object.keys(newTeams);
      newGroups[0] = { ...newGroups[0], teamIds: allTeamIds };
      updatedLeagueData.groups = newGroups;
    }

    updateLeagueData(selectedLeague.id, updatedLeagueData);
  };

  const handleDeleteTeam = (teamId: string) => {
    if (!selectedLeague) return;
    if (selectedLeague.matches.some(m => m.team1?.id === teamId || m.team2?.id === teamId)) {
      alert(t('cannotDeleteTeamInMatch'));
      return;
    }
    const newGroups = selectedLeague.groups.map(group => ({
      ...group,
      teamIds: group.teamIds.filter(id => id !== teamId)
    }));
    const newTeams = { ...selectedLeague.teams };
    delete newTeams[teamId];
    updateLeagueData(selectedLeague.id, { teams: newTeams, groups: newGroups });
  };

  // Helper for Beach Volleyball team naming
  const getBeachTeamName = (players: Record<string, Player>, teamId: string): string => {
    const playerList = Object.values(players);
    if (playerList.length === 2) {
      const lastName1 = playerList[0].name.split(' ').pop();
      const lastName2 = playerList[1].name.split(' ').pop();
      return `${lastName1}/${lastName2} (${teamId})`;
    } else if (playerList.length === 1) {
      const lastName1 = playerList[0].name.split(' ').pop();
      return `${lastName1} (${teamId})`;
    }
    return teamId;
  };

  // Players
  const handleSavePlayer = (teamId: string, player: Player) => {
    if (!selectedLeague) return;
    const team = selectedLeague.teams[teamId];
    if (!team) return;

    const newPlayers = { ...team.players, [player.id]: player };
    let newTeam: Team = { ...team, players: newPlayers };

    if (selectedLeague.sportType === SportType.Beach) {
      newTeam = { ...newTeam, name: getBeachTeamName(newPlayers, team.id) };
    }

    const newTeams = { ...selectedLeague.teams, [teamId]: newTeam };
    updateLeagueData(selectedLeague.id, { teams: newTeams });
  };

  const handleDeletePlayer = (teamId: string, playerId: string) => {
    if (!selectedLeague) return;
    const team = selectedLeague.teams[teamId];
    if (!team) return;

    const newPlayers = { ...team.players };
    delete newPlayers[playerId];
    let newTeam: Team = { ...team, players: newPlayers };

    if (selectedLeague.sportType === SportType.Beach) {
      newTeam = { ...newTeam, name: getBeachTeamName(newPlayers, team.id) };
    }

    const newTeams = { ...selectedLeague.teams, [teamId]: newTeam };
    updateLeagueData(selectedLeague.id, { teams: newTeams });
  };

  // Matches
  const handleSaveMatch = (match: Match) => {
    if (!selectedLeague) return;
    const normalizeMatchNumber = (val: any): number => {
      const n = typeof val === 'number'
        ? val
        : parseInt(String(val ?? '').replace(/[^0-9]/g, ''), 10);
      return Number.isFinite(n) ? n : 0;
    };

    let matchToSave: any = { ...match };
    // Ensure correct runtime type (form inputs/localStorage may provide strings).
    matchToSave.matchNumber = normalizeMatchNumber(matchToSave.matchNumber);

    if (match.id === 0) {
      const newMatchNumber = Math.max(0, ...selectedLeague.matches.map(m => m.matchNumber)) + 1;
      matchToSave = { ...matchToSave, id: Date.now(), matchNumber: newMatchNumber };
    }

    const newMatches = [...selectedLeague.matches];
    const index = newMatches.findIndex(m => m.id === matchToSave.id);

    if (index > -1) {
      newMatches[index] = matchToSave;
    } else {
      newMatches.push(matchToSave);
    }
    updateLeagueData(selectedLeague.id, { matches: newMatches });
  };

  const handleDeleteMatch = (matchId: number) => {
    if (!selectedLeague) return;
    const newMatches = selectedLeague.matches.filter(m => m.id !== matchId);
    updateLeagueData(selectedLeague.id, { matches: newMatches });
  };

  const handleClearSchedule = (leagueId: string) => {
    if (!window.confirm(t('confirmClearSchedule'))) return;
    updateLeagueData(leagueId, { matches: [] });
    alert(t('scheduleCleared'));
  };

  // Referees
  const handleSaveReferee = (referee: Referee) => {
    const newReferees = [...referees];
    const index = newReferees.findIndex(r => r.id === referee.id);
    if (index > -1) {
      newReferees[index] = referee;
    } else {
      newReferees.push(referee);
    }
    saveReferees(newReferees);
  };

  const handleDeleteReferee = (refereeId: string) => {
    const isAssigned = leagues.some(league =>
      league.matches.some(m => {
        const assigned = m.assignedReferees;
        return assigned.main === refereeId || assigned.assistant1 === refereeId || assigned.table === refereeId || (assigned.lines && assigned.lines.includes(refereeId));
      })
    );

    if (isAssigned) {
      throw new Error(t('cannotDeleteRefereeInMatch'));
    }
    const newReferees = referees.filter(r => r.id !== refereeId);
    saveReferees(newReferees);
  };

  // Content Management: Stories
  const handleSaveStory = (story: Story) => {
    if (!selectedLeague) return;
    const newStories = [...(selectedLeague.stories || [])];
    const index = newStories.findIndex(s => s.id === story.id);
    if (index > -1) {
      newStories[index] = story;
    } else {
      newStories.push(story);
    }
    updateLeagueData(selectedLeague.id, { stories: newStories });
  };

  const handleDeleteStory = (storyId: string) => {
    if (!selectedLeague) return;
    const newStories = (selectedLeague.stories || []).filter(s => s.id !== storyId);
    updateLeagueData(selectedLeague.id, { stories: newStories });
  };

  // Content Management: Videos
  const handleSaveVideo = (video: Video) => {
    if (!selectedLeague) return;
    const newVideos = [...(selectedLeague.videos || [])];
    const index = newVideos.findIndex(v => v.id === video.id);
    if (index > -1) {
      newVideos[index] = video;
    } else {
      newVideos.push(video);
    }
    updateLeagueData(selectedLeague.id, { videos: newVideos });
  };

  const handleDeleteVideo = (videoId: string) => {
    if (!selectedLeague) return;
    const newVideos = (selectedLeague.videos || []).filter(v => v.id !== videoId);
    updateLeagueData(selectedLeague.id, { videos: newVideos });
  };

  // Licenses
  const handleSaveLicense = (license: License) => {
    if (!selectedLeague) return;
    const newLicenses = { ...(selectedLeague.licenses || {}), [license.id]: license };
    updateLeagueData(selectedLeague.id, { licenses: newLicenses });
  };

  const handleDeleteLicense = (licenseId: string) => {
    if (!selectedLeague) return;
    const newLicenses = { ...(selectedLeague.licenses || {}) };
    delete newLicenses[licenseId];
    updateLeagueData(selectedLeague.id, { licenses: newLicenses });
  };


  const handleViewTeamStats = (teamId: string) => {
    if (!selectedLeague) return;
    const team = selectedLeague.teams[teamId];
    if (team) {
      setSelectedTeamForDetails(team);
    }
  };

  // --- RENDER LOGIC ---

  if (currentUser) {
    // --- LOGGED-IN VIEW ---
    if (!selectedLeague) {
      return (
        <div className="bg-gradient-to-br from-[#1a0c4b] to-[#0d1e8c] text-white min-h-screen">
          <Header
            onOpenManagement={() => setIsManagementModalOpen(true)}
            onSelectView={setViewMode}
            currentView={viewMode}
            onLogout={logout}
          />
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold flex items-center gap-2">
              {t('leagues')} ({filteredLeaguesByArchive.length})
              {showArchived && <span className="bg-amber-500/20 text-amber-500 text-xs px-2 py-0.5 rounded-full uppercase">{t('leagueArchived')}</span>}
            </h3>
            <button
              onClick={() => setShowArchived(!showArchived)}
              className="text-xs font-semibold underline hover:text-blue-400 transition-colors"
            >
              {showArchived ? t('active') : t('showArchivedLeagues')}
            </button>
          </div>
          <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
            {filteredLeaguesByArchive.map((league) => (
              <div
                key={league.id}
                className={`group p-4 rounded-xl border-2 transition-all cursor-pointer ${selectedLeagueId === league.id
                  ? 'bg-blue-600/20 border-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.2)]'
                  : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20'
                  }`}
                onClick={() => {
                  setSelectedLeagueId(league.id);
                  setIsManagementModalOpen(false);
                }}
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-black/40 rounded-lg flex items-center justify-center overflow-hidden flex-shrink-0 border border-white/10">
                    {league.logoUrl ? (
                      <img src={league.logoUrl} alt="" className="w-full h-full object-contain p-1" />
                    ) : (
                      <span className="text-white/40 font-bold text-lg">{league.name.charAt(0)}</span>
                    )}
                  </div>
                  <div className="flex-grow">
                    <h4 className="font-bold text-lg group-hover:text-blue-400 transition-colors">{league.name}</h4>
                    <div className="flex gap-3 mt-1">
                      <span className="text-xs text-white/50">{league.gender === Gender.Men ? t('men') : t('women')}</span>
                      <span className="text-xs text-white/30">•</span>
                      <span className="text-xs text-white/50 uppercase tracking-tighter">{league.sportType}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (league.isArchived) {
                          const newLeagues = leagues.map(l => l.id === league.id ? { ...l, isArchived: false } : l);
                          setLeagues(newLeagues);
                          saveLeagues(newLeagues);
                        } else if (confirm(t('archiveLeagueConfirm'))) {
                          const newLeagues = leagues.map(l => l.id === league.id ? { ...l, isArchived: true } : l);
                          setLeagues(newLeagues);
                          saveLeagues(newLeagues);
                          if (selectedLeagueId === league.id) {
                            const remaining = newLeagues.filter(l => !l.isArchived);
                            setSelectedLeagueId(remaining.length > 0 ? remaining[0].id : null);
                          }
                        }
                      }}
                      className={`p-2 rounded-lg transition-colors ${league.isArchived ? 'bg-green-500/20 text-green-400 hover:bg-green-500/40' : 'bg-amber-500/20 text-amber-400 hover:bg-amber-500/40'}`}
                      title={league.isArchived ? t('unarchiveLeague') : t('leagueArchive')}
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={league.isArchived ? "M4 4v16h16V4H4zm2 2h12v12H6V6z" : "M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"} />
                      </svg>
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm(t('confirmDeleteLeague'))) {
                          const newLeagues = leagues.filter((l) => l.id !== league.id);
                          setLeagues(newLeagues);
                          saveLeagues(newLeagues);
                          if (selectedLeagueId === league.id) {
                            setSelectedLeagueId(newLeagues.length > 0 ? newLeagues[0].id : null);
                          }
                        }
                      }}
                      className="p-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/40 transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {filteredLeaguesByArchive.length === 0 && (
              <div className="py-12 text-center text-white/20 border-2 border-dashed border-white/10 rounded-xl">
                <p>{showArchived ? "No archived leagues." : t('noLeagues')}</p>
              </div>
            )}
          </div>
        </div>
      );
    }

    return (
      <div className="bg-gradient-to-br from-[#1a0c4b] to-[#0d1e8c] text-white min-h-screen">
        <Header
          onOpenManagement={() => setIsManagementModalOpen(true)}
          onSelectView={setViewMode}
          currentView={viewMode}
          onLogout={logout}
        />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {viewMode !== 'licenses' && (
            <FilterBar
              currentDate={currentDate}
              onDateChange={handleDateChange}
              showLocalTime={showLocalTime}
              setShowLocalTime={setShowLocalTime}
              leagues={leagues}
              selectedLeagueId={selectedLeagueId}
              onLeagueChange={setSelectedLeagueId}
              lockedLeagueId={currentUser.role === UserRole.Club ? (currentUser.leagueId || null) : null}
              uniquePhases={uniquePhases}
              selectedPhase={phaseFilter}
              onPhaseChange={setPhaseFilter}
              uniqueGenders={uniqueGenders}
              selectedGender={genderFilter}
              onGenderChange={setGenderFilter}
              uniqueRounds={uniqueRounds}
              selectedRound={roundFilter}
              onRoundChange={setRoundFilter}
              teams={Object.values(selectedLeague.teams) as Team[]}
              selectedTeam={teamFilter}
              onTeamChange={setTeamFilter}
              lockedTeamId={currentUser.role === UserRole.Club ? (currentUser.teamId || null) : null}
              uniqueVenues={uniqueVenues}
              selectedVenue={venueFilter}
              onVenueChange={setVenueFilter}
              viewMode={viewMode}
              matchesToSync={viewMode === 'weeklySchedule' ? filteredWeeklyMatches : filteredMatches}
              leagueToSync={selectedLeague}
              onViewTeamStats={handleViewTeamStats}
            />
          )}
          {viewMode === 'schedule' && <MatchList matches={filteredMatches} league={selectedLeague} referees={referees} onPrint={handlePrint} onDownloadReceiptPdf={handleDownloadReceiptPdf} />}
          {viewMode === 'weeklySchedule' && <WeeklyScheduleView matches={filteredWeeklyMatches} league={selectedLeague} referees={referees} onPrint={handlePrint} onDownloadAppointmentsPdf={handleDownloadAppointmentsPdf} onDownloadWeekReceiptsPdf={handleDownloadWeekReceiptsPdf} onDownloadWeekReceiptsZip={handleDownloadWeekReceiptsZip} onDownloadRefereeAssignmentsPdf={(ms) => selectedLeague && handleDownloadRefereeAssignmentsPdf(selectedLeague, ms)} onDownloadRefereeAssignmentsExcel={(ms) => selectedLeague && handleDownloadRefereeAssignmentsExcel(selectedLeague, ms)} />}
          {viewMode === 'standings' && <StandingsTable league={selectedLeague} onPrint={handlePrint} />}
          {viewMode === 'teams' && <TeamsListView league={selectedLeague} onSelectTeam={setSelectedTeamForDetails} />}
          {viewMode === 'licenses' && <LicensesView league={selectedLeague} onSaveLicense={handleSaveLicense} onDeleteLicense={handleDeleteLicense} onPrint={handlePrint} />}
          {viewMode === 'statistics' && <StatisticsView league={selectedLeague} leagues={leagues} referees={referees} onPrint={handlePrint} />}
          {viewMode === 'evolution' && <EvolutionView league={selectedLeague} onPrint={handlePrint} />}
          {viewMode === 'allResults' && <AllResultsView matches={allCompletedMatches} league={selectedLeague} referees={referees} onPrint={handlePrint} />}
          {viewMode === 'bracket' && <BracketView league={selectedLeague} />}
        </main>

        {isManagementModalOpen && (
          <ManagementModal
            isOpen={isManagementModalOpen}
            onClose={() => setIsManagementModalOpen(false)}
            leagues={activeLeagues}
            selectedLeague={selectedLeague}
            selectedLeagueId={selectedLeagueId}
            onSelectLeague={setSelectedLeagueId}
            referees={referees}
            onSaveMatch={handleSaveMatch}
            onDeleteMatch={handleDeleteMatch}
            onSaveTeam={handleSaveTeam}
            onDeleteTeam={handleDeleteTeam}
            onSaveLeague={handleSaveLeague}
            onDeleteLeague={handleDeleteLeague}
            onSaveReferee={handleSaveReferee}
            onDeleteReferee={handleDeleteReferee}
            onSavePlayer={handleSavePlayer}
            onDeletePlayer={handleDeletePlayer}
            onSaveStory={handleSaveStory}
            onDeleteStory={handleDeleteStory}
            onSaveVideo={handleSaveVideo}
            onDeleteVideo={handleDeleteVideo}
            onUpdateLeague={updateLeagueData}
            onPrint={handlePrint}
            onClearSchedule={handleClearSchedule}
          />
        )}
        {selectedTeamForDetails && (
          <TeamDetailModal
            team={selectedTeamForDetails}
            league={selectedLeague}
            onClose={() => setSelectedTeamForDetails(null)}
            onPrint={handlePrint}
          />
        )}
      </div>
    );
  } else {
    // --- ADMIN-ONLY MODE: no public portal ---
    return (
      <div className="bg-gradient-to-br from-[#1a0c4b] to-[#0d1e8c] text-white min-h-screen">
        <LoginScreen hideClose onClose={() => { }} />
      </div>
    );
  }
};

export default App;