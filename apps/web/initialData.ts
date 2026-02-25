import { Team, Match, Gender, League, Referee, Story, Video, VideoCategory, SportType, CompetitionCategory } from './types';
import { MOROCCO_REFEREES_2025_2026 } from './data/referees_morocco_2025_2026';

const INITIAL_TEAMS_DATA: Omit<Team, 'logoUrl' | 'players' | 'homeVenue' | 'email'>[] = [
  { id: 'BRA', name: 'Brazil' },
  { id: 'SLO', name: 'Slovenia' },
  { id: 'POL', name: 'Poland' },
  { id: 'ITA', name: 'Italy' },
  { id: 'JPN', name: 'Japan' },
  { id: 'USA', name: 'USA' },
  { id: 'CAN', name: 'Canada' },
  { id: 'FRA', name: 'France' },
  { id: 'ARG', name: 'Argentina' },
  { id: 'SRB', name: 'Serbia' },
  { id: 'CHN', name: 'China' },
  { id: 'TUR', name: 'Turkey' },
];

const INITIAL_TEAMS: Record<string, Team> = INITIAL_TEAMS_DATA.reduce((acc, team) => {
  acc[team.id] = { ...team, logoUrl: null, players: {}, homeVenue: '', email: '' };
  return acc;
}, {} as Record<string, Team>);


// NOTE: Full referee list imported from the provided PDF and grouped by city.
export const INITIAL_REFEREES: Referee[] = MOROCCO_REFEREES_2025_2026;

// Define a type for dehydrated match data to correctly type `INITIAL_MATCHES`.
// This type omits the full `team1` and `team2` objects and instead includes `team1Id` and `team2Id`.
type DehydratedMatch = Omit<Match, 'team1' | 'team2'> & {
  team1Id: string;
  team2Id: string;
};

const INITIAL_MATCHES: DehydratedMatch[] = [
  {
    id: 1,
    date: '2025-08-03T14:00:00Z',
    gender: Gender.Men,
    phase: 'Final Round',
    round: '3rd Place',
    matchNumber: 115,
    location: 'Ningbo Beilun, China',
    team1Id: 'BRA',
    team2Id: 'SLO',
    team1Sets: 3,
    team2Sets: 1,
    team1Scores: [23, 25, 25, 25],
    team2Scores: [25, 20, 23, 19],
    isFinal: true,
    postponed: false,
    photoUrl: null,
    // FIX: Replaced deprecated `refereeIds` with `assignedReferees` to conform to the Match type.
    assignedReferees: { main: 'ref-1', assistant1: 'ref-2', lines: [] },
  },
  {
    id: 2,
    date: '2025-08-03T18:00:00Z',
    gender: Gender.Men,
    phase: 'Final Round',
    round: 'Final',
    matchNumber: 116,
    location: 'Ningbo Beilun, China',
    team1Id: 'POL',
    team2Id: 'ITA',
    team1Sets: 3,
    team2Sets: 0,
    team1Scores: [25, 25, 25],
    team2Scores: [22, 19, 14],
    isFinal: true,
    postponed: false,
    photoUrl: null,
    // FIX: Replaced deprecated `refereeIds` with `assignedReferees` to conform to the Match type.
    assignedReferees: { main: 'ref-1', assistant1: 'ref-2', lines: [] },
  },
  {
    id: 3,
    date: '2025-08-03T10:00:00Z',
    gender: Gender.Women,
    phase: 'Final Round',
    round: 'Final',
    matchNumber: 110,
    location: 'Bangkok, Thailand',
    team1Id: 'JPN',
    team2Id: 'USA',
    team1Sets: 2,
    team2Sets: 3,
    team1Scores: [25, 22, 19, 25, 12],
    team2Scores: [20, 25, 25, 21, 15],
    isFinal: true,
    postponed: false,
    photoUrl: null,
    // FIX: Replaced deprecated `refereeIds` with `assignedReferees` to conform to the Match type.
    assignedReferees: { lines: [] },
  },
    {
    id: 4,
    date: '2025-08-04T18:00:00Z',
    gender: Gender.Men,
    phase: 'Preliminary Phase',
    round: 'Week 1',
    matchNumber: 1,
    location: 'Ottawa, Canada',
    team1Id: 'USA',
    team2Id: 'ITA',
    team1Sets: 3,
    team2Sets: 2,
    team1Scores: [25, 19, 22, 25, 15],
    team2Scores: [21, 25, 25, 21, 10],
    isFinal: true,
    postponed: false,
    photoUrl: null,
    // FIX: Replaced deprecated `refereeIds` with `assignedReferees` to conform to the Match type.
    assignedReferees: { lines: [] },
  },
   {
    id: 5,
    date: '2025-11-10T12:00:00Z',
    gender: Gender.Men,
    phase: 'Superliga 2025/26',
    round: 'Main Draw',
    matchNumber: 201,
    location: 'Adelaide, Australia',
    team1Id: 'POL',
    team2Id: 'BRA',
    team1Sets: 0,
    team2Sets: 0,
    team1Scores: [],
    team2Scores: [],
    isFinal: false,
    postponed: false,
    photoUrl: null,
    assignedReferees: { lines: [] },
  },
   {
    id: 6,
    date: '2025-11-10T15:30:00Z',
    gender: Gender.Women,
    phase: 'Lega Volley Femminile A1',
    round: 'Main Draw',
    matchNumber: 202,
    location: 'Adelaide, Australia',
    team1Id: 'TUR',
    team2Id: 'ITA',
    team1Sets: 3,
    team2Sets: 1,
    team1Scores: [25,21,20,25],
    team2Scores: [20,25,18,22],
    isFinal: true,
    postponed: false,
    photoUrl: null,
    assignedReferees: { lines: [] },
  },
];

// Update `hydrateMatches` to use the strictly-typed `DehydratedMatch` and correctly transform it into a `Match` object.
const hydrateMatches = (matches: DehydratedMatch[], teams: Record<string, Team>): Match[] => {
    return matches.map(({ team1Id, team2Id, ...rest }) => ({
        ...rest,
        team1: teams[team1Id],
        team2: teams[team2Id]
    }));
};

const INITIAL_STORIES: Story[] = [
    { id: 'story1', title: "Guochuan, Moses and Flaymango undefeated after Superliga’s fourth leg", imageUrl: "https://i.imgur.com/L12a3uR.jpeg", category: "Superliga Feminina", createdAt: '2025-11-09T10:00:00Z', content: 'Detailed content about the Superliga Feminina match...' },
    { id: 'story2', title: "Novara go down to Perugia and drop to fifth place", imageUrl: "https://i.imgur.com/YIu24wM.jpeg", category: "Lega Volley Femminile A1", createdAt: '2025-11-08T10:00:00Z', content: 'Detailed content about the Lega Volley match...' },
    { id: 'story3', title: "NEC Red Rockets stay unbeaten in Japan", imageUrl: "https://i.imgur.com/pCFf38H.jpeg", category: "V.League Women", createdAt: '2025-11-07T10:00:00Z', content: 'Detailed content about the V.League Women match...' },
    { id: 'story4', title: "Osaka pacto BluBlaze on Superliga challenge bring it up unbeaten in Japan", imageUrl: "https://i.imgur.com/3T2u7b8.jpeg", category: "By Men", createdAt: '2025-11-06T10:00:00Z', content: 'Detailed content about the By Men match...' },
    { id: 'story5', title: "ZAKSA and Jastrzebski to clash after prevailing in Poland", imageUrl: "https://i.imgur.com/O6XhL2x.jpeg", category: "PlusLiga 2025/26", createdAt: '2025-11-05T10:00:00Z', content: 'Detailed content about the PlusLiga match...' },
    { id: 'story6', title: "Minas challenge Sada Cruzeiro in Brazil", imageUrl: "https://i.imgur.com/lM5aYvF.jpeg", category: "Superliga Masculina", createdAt: '2025-11-04T10:00:00Z', content: 'Detailed content about the Superliga Masculina match...' },
];

const INITIAL_VIDEOS: Video[] = [
    { id: 'v1', title: 'Mol H./Berntsen (NOR) v Ryan/Schubert (AUS) | Pool Play | BWCH Adelaide 2025', imageUrl: 'https://i.imgur.com/jM8aP53.jpeg', videoUrl: '#', category: VideoCategory.Live, createdAt: '2025-11-10T10:00:00Z' },
    { id: 'v2', title: 'Bulgaria v Italy | Gold Match | Men\'s World Championship Philippines 2025 - Replay', imageUrl: 'https://i.imgur.com/KqZ6g3f.jpeg', videoUrl: '#', category: VideoCategory.MenReplay, createdAt: '2025-11-09T10:00:00Z' },
    { id: 'v3', title: 'Turkiye v Italy | Gold Match | Women\'s World Championship Thailand 2025 - Replay', imageUrl: 'https://i.imgur.com/2s3xS1g.jpeg', videoUrl: '#', category: VideoCategory.WomenReplay, createdAt: '2025-11-08T10:00:00Z' },
    { id: 'v4', title: 'Pool Phase Day 4 | Court 3 | BWCH Adelaide 2025', imageUrl: 'https://i.imgur.com/jM8aP53.jpeg', videoUrl: '#', category: VideoCategory.Live, createdAt: '2025-11-10T11:00:00Z' },
    { id: 'v5', title: 'Czechia v Poland | Bronze Match | Men\'s World Championship Philippines 2025 - Replay', imageUrl: 'https://i.imgur.com/KqZ6g3f.jpeg', videoUrl: '#', category: VideoCategory.MenReplay, createdAt: '2025-11-07T10:00:00Z' },
    { id: 'v6', title: 'Japan v Brazil | Bronze Match | Women\'s World Championship Thailand 2025 - Replay', imageUrl: 'https://i.imgur.com/2s3xS1g.jpeg', videoUrl: '#', category: VideoCategory.WomenReplay, createdAt: '2025-11-06T10:00:00Z' },
    { id: 'v7', title: 'Pool Phase Day 4 | Court 2 | BWCH Adelaide 2025', imageUrl: 'https://i.imgur.com/jM8aP53.jpeg', videoUrl: '#', category: VideoCategory.Live, createdAt: '2025-11-10T12:00:00Z' },
    { id: 'v8', title: 'Pool Phase Day 4 | Center Court | BWCH Adelaide 2025', imageUrl: 'https://i.imgur.com/jM8aP53.jpeg', videoUrl: '#', category: VideoCategory.Live, createdAt: '2025-11-10T13:00:00Z' },

];

export const INITIAL_LEAGUES: League[] = [
  { 
    id: 'vnl-2025', 
    name: 'VNL 2025',
    logoUrl: 'https://i.imgur.com/2Q4O2wV.png',
    federationLogoUrl: 'https://i.imgur.com/C301i2C.png',
    programmingCommitteeStampUrl: null,
    refereesCommitteeStampUrl: null,
    // FIX: Add missing themeColor property to conform to the League type.
    themeColor: '#3d2c8d',
    secondaryThemeColor: '#0d1e8c',
    gender: Gender.Men,
    sportType: SportType.Indoor,
    category: CompetitionCategory.NationalTeams,
    matchFormat: 'bestOf5',
    tournamentType: 'groups',
    roundRobinType: 'single',
    playoffTeamCount: 8,
    relegationTeamCount: 0,
    playoffPairings: [],
    relegationPairings: [],
    // FIX: Add missing properties to conform to the League type.
    playoffType: 'direct',
    relegationType: 'direct',
    playoffGroups: [],
    relegationGroups: [],
    subsequentPlayoffPairings: [],
    subsequentRelegationPairings: [],
    groups: [
      {
        id: 'vnl-2025-group-a',
        name: 'Main Group',
        teamIds: Object.keys(INITIAL_TEAMS),
      }
    ],
    teams: INITIAL_TEAMS,
    stories: INITIAL_STORIES,
    videos: INITIAL_VIDEOS,
    licenses: {},
    heroStory: {
        id: 'hero1',
        imageUrl: "https://i.imgur.com/gKj3y4B.jpeg",
        category: "PLUSLIGA 2025/26",
        title: "SKRA HAND CHAMPS LUBLIN FIRST DEFEAT OF NEW PLUSLIGA SEASON",
        createdAt: "2025-11-10T10:00:00Z",
        content: "This is the main story that appears in the hero section. It provides an overview of the most important news of the week."
    },
    matches: hydrateMatches(INITIAL_MATCHES, INITIAL_TEAMS),
  },
];