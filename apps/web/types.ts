// types.ts

export enum UserRole {
  Admin = 'ADMIN',
  RefereeCommittee = 'REFEREE_COMMITTEE',
  Club = 'CLUB',
  Journalist = 'JOURNALIST',
}

export interface User {
  id: string;
  email: string;
  // WARNING: Storing plaintext passwords is a security risk.
  // This is done for demonstration purposes in a client-side app.
  // In a real application, passwords should be hashed and salted on a server.
  // FIX: Corrected typo from `password; string;` to `password: string;`
  password: string;
  role: UserRole;

  // Optional scoping for role-based access (primarily for CLUB users)
  // If set, the UI can automatically restrict what the user can see/manage.
  leagueId?: string;
  teamId?: string;
}

// FIX: Removed circular and conflicting import of 'Gender' from the same file.
// Re-defining Gender here as it's used by League, and Match also uses it.
export enum Gender {
  Men = 'Men',
  Women = 'Women',
  Boys = 'Boys',
  Girls = 'Girls'
}

export enum PlayerPosition {
  Setter = 'Setter',
  Opposite = 'Opposite Hitter',
  OutsideHitter = 'Outside Hitter',
  MiddleBlocker = 'Middle Blocker',
  Libero = 'Libero',
  Universal = 'Universal'
}

export interface Player {
  id: string;
  name: string;
  photoUrl: string | null;
  position?: PlayerPosition;
  jerseyNumber: number | '';
}

export interface Team {
  id: string; // e.g., 'BRA'
  name: string;
  // Runtime preview URL (can be data URL or object URL). Not intended for long-term storage.
  logoUrl: string | null;
  // Persisted image reference stored in IndexedDB to avoid localStorage quota issues.
  logoImageId?: string | null;
  players: Record<string, Player>;
  homeVenue?: string;
  email?: string;
}

export interface Referee {
  id: string;
  name: string;
  photoUrl: string | null;
  level: string;
  gender: Gender.Men | Gender.Women;
  email?: string;

  // Optional federation details (imported from PDFs, grouped by city)
  city?: string;
  cin?: string;
  phone?: string;
}

export interface AssignedReferees {
  main?: string; // refereeId
  assistant1?: string; // refereeId
  table?: string; // refereeId
  lines: string[]; // array of refereeIds
}

export interface MatchStats {
  topScorerId?: string;
  bestBlockerId?: string;
  bestServerId?: string;
}

export interface Match {
  id: number;
  date: string; // ISO string
  gender: Gender;
  phase: string;
  round: string;
  matchNumber: number;
  location: string;
  team1: Team;
  team2: Team;
  team1Sets: number;
  team2Sets: number;
  team1Scores: number[];
  team2Scores: number[];
  isFinal: boolean;
  assignedReferees: AssignedReferees;
  matchDurationMinutes?: number;
  detailsNotes?: string;
  forfeitTeamId?: string | null;
  postponed?: boolean;
  matchStats?: MatchStats;
  photoUrl?: string | null;
  matchSheetPath?: string | null;
  pdfSlot?: 1 | 2; // PDF schedule column slot (Match 1 / Match 2)
}


export interface LeagueGroup {
  id: string;
  name: string;
  teamIds: string[];
}

export interface Pairing {
  id: string;
  roundName: string;
  rank1: number;
  fromGroup1Id?: string | 'overall';
  rank2: number;
  fromGroup2Id?: string | 'overall';
}

export interface Story {
  id: string;
  title: string;
  category: string;
  imageUrl: string; // Base64 Data URL
  createdAt: string; // ISO String
  content?: string;
}

export enum VideoCategory {
  Live = 'live',
  MenReplay = 'menReplay',
  WomenReplay = 'womenReplay',
}

export interface Video {
  id: string;
  title: string;
  imageUrl: string; // Thumbnail
  videoUrl: string; // Actual video link
  category: VideoCategory;
  createdAt: string; // ISO String
}

export enum LicenseStatus {
  Pending = 'Pending',
  Approved = 'Approved',
  Rejected = 'Rejected',
  Expired = 'Expired',
}

export interface License {
  id: string;
  playerId: string;
  teamId: string;
  leagueId: string;
  licenseNumber: string;
  status: LicenseStatus;

  fullName: string;
  dateOfBirth: string; // ISO String for date input
  nationality: string;

  ageCategory: string; // e.g., 'U19', 'Senior'

  photoUrl: string | null;
  medicalCertificateUrl: string | null; // Will store base64 data URL
  identityDocumentUrl: string | null; // Will store base64 data URL

  issueDate: string; // ISO String for date input
  expiryDate: string; // ISO String for date input
}

export enum SportType {
  Indoor = 'indoor',
  Beach = 'beach',
}

export enum CompetitionCategory {
  NationalTeams = 'national',
  LeaguesAndCups = 'leagues',
  BeachVolleyball = 'beach',
  Youth = 'youth',
}

export interface League {
  id: string;
  name: string;
  // Runtime preview URLs.
  logoUrl: string | null;
  federationLogoUrl: string | null;
  programmingCommitteeStampUrl: string | null;
  refereesCommitteeStampUrl: string | null;

  // Persisted image references stored in IndexedDB.
  logoImageId?: string | null;
  federationLogoImageId?: string | null;
  programmingCommitteeStampImageId?: string | null;
  refereesCommitteeStampImageId?: string | null;
  themeColor: string;
  secondaryThemeColor: string;
  gender: Gender;
  sportType: SportType;
  category: CompetitionCategory;
  matchFormat: 'bestOf5' | 'bestOf3';
  groups: LeagueGroup[];
  teams: Record<string, Team>;
  matches: Match[];
  stories: Story[];
  videos: Video[];
  heroStory: Story | null;
  licenses?: Record<string, License>;
  tournamentType: 'league' | 'groups';
  roundRobinType: 'single' | 'double';

  // Advanced Tournament Structure
  playoffTeamCount: number;
  relegationTeamCount: number;

  playoffType: 'direct' | 'groups';
  relegationType: 'direct' | 'groups';

  playoffGroups: LeagueGroup[];
  relegationGroups: LeagueGroup[];

  playoffPairings: Pairing[];
  relegationPairings: Pairing[];

  subsequentPlayoffPairings: Pairing[];
  subsequentRelegationPairings: Pairing[];
  isArchived?: boolean;
}

export interface Standing {
  team: Team;
  matchesPlayed: number;
  wins: number;
  losses: number;
  points: number; // Tournament points (3, 2, 1)

  // Advanced stats
  wins30: number;
  wins31: number;
  wins32: number;
  losses23: number;
  losses13: number;
  losses03: number;

  setsWon: number;
  setsLost: number;
  pointsWon: number; // Total points scored
  pointsLost: number; // Total points conceded

  forfeits: number; // Number of forfeited matches
}