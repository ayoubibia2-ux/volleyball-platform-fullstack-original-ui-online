
export interface Referee {
  id: string;
  name: string;
  role: 'Main' | 'Assistant 1' | 'Assistant 2';
}

export interface SavedTeam {
  id: string;
  name: string;
  logo: string | null;
  venue?: string; // Default home venue
}

export interface SavedReferee {
  id: string;
  name: string;
}

export interface ThemeConfig {
  primary: string; // The main accent color (default gold)
  secondary: string; // The secondary accent (default dark gray)
  background: string; // The main background
  text: string; // Main text color
}

export interface Match {
  id: string;
  homeTeam: string;
  awayTeam: string;
  homeLogo: string | null;
  awayLogo: string | null;
  time: string; // e.g., "13:00"
  groupName: string; // e.g., "GROUP A"
  // Optional pool/group label (e.g., "GROUP A") when tournaments are split into groups.
  // We keep it separate from groupName because groupName is used as the right-side category pill in the PDF template.
  poolName?: string;
  location: string;
  referees: string[]; // Array of 3 names (1st, 2nd, Scorer)
  dateLabel?: string; // Optional date header appearing above the match
  
  // Results
  isFinished: boolean;
  homeScore: string; // Sets won (e.g. "3")
  awayScore: string; // Sets won (e.g. "1")
  setScores: string[]; // ["25-20", "25-18", "21-25", "25-22", ""]
}

export interface GlobalConfig {
  leagueLogo: string | null;
  federationLogo: string | null;
  mainTitle: string; 
  subTitle: string; 
  date: string; 
  hashtag: string;
  theme: ThemeConfig;
}
