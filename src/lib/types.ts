export type Category =
  | "Hackathon"
  | "Ideathon"
  | "Datathon"
  | "Techfest"
  | "Competition"
  | "Pitch";

export type Mode = "Online" | "Offline" | "Hybrid";

export const CATEGORIES: Category[] = [
  "Hackathon",
  "Ideathon",
  "Datathon",
  "Techfest",
  "Competition",
  "Pitch",
];

export const MODES: Mode[] = ["Online", "Offline", "Hybrid"];

export type OppStatus = "none" | "saved" | "applied" | "hidden";

export interface Opportunity {
  id: string;
  title: string;
  org: string;
  category: Category;
  mode: Mode;
  /** ISO date (YYYY-MM-DD) or null when the organiser has not published one. */
  deadline: string | null;
  startsAt: string | null;
  endsAt: string | null;
  description: string;
  tags: string[];
  url: string;
  location?: string;
  prize?: string;
  source: string;
  /** Custom cover image URL; falls back to generated gradient art. */
  cover?: string;
  hue?: number;
  featured?: boolean;
  custom?: boolean;
}

export interface CustomSource {
  id: string;
  name: string;
  url: string;
  kind: "json" | "rss";
  enabled: boolean;
  lastSync?: string;
  count?: number;
}

export interface Appearance {
  theme: ThemeId;
  accent: string;
  font: "mono" | "inter" | "serif";
  fontScale: number;
  density: "compact" | "cozy" | "roomy";
  radius: number;
  glow: number;
  glass: number;
  wallpaper: string;
  wallpaperDim: number;
  sidebar: boolean;
  pixel: boolean;
}

export type ThemeId =
  | "midnight"
  | "monochrome"
  | "anime"
  | "cyberpunk"
  | "solar"
  | "paper";

export interface MusicSettings {
  provider: "spotify" | "spicetify" | "local";
  clientId: string;
  redirectUri: string;
  bridgeUrl: string;
  bridgeToken: string;
  scopes: string;
  pollSeconds: number;
  showInSidebar: boolean;
  vinyl: boolean;
}

export interface DiscoverySettings {
  online: boolean;
  offline: boolean;
  hybrid: boolean;
  categories: Category[];
  minMatch: number;
  hideExpired: boolean;
  sources: CustomSource[];
  sort: SortKey;
}

export type SortKey = "match" | "deadline" | "newest" | "alpha";

export interface Profile {
  name: string;
  handle: string;
  headline: string;
  location: string;
  avatar: string;
}

export interface StudySettings {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  dailyGoalMinutes: number;
}

/** One calendar day of study activity. */
export interface StudyDay {
  seconds: number;
  sessions: number;
}

export interface Settings {
  profile: Profile;
  interests: string[];
  appearance: Appearance;
  music: MusicSettings;
  discovery: DiscoverySettings;
  study: StudySettings;
  caffeine: boolean;
}

export interface PlayerState {
  connected: boolean;
  provider: "spotify" | "spicetify" | "local";
  isPlaying: boolean;
  title: string;
  artist: string;
  album: string;
  artwork: string;
  progressMs: number;
  durationMs: number;
  device?: string;
  error?: string;
}

export const INTEREST_LIBRARY = [
  "AI / ML",
  "Web Dev",
  "Cybersecurity",
  "Blockchain",
  "Robotics",
  "Design",
  "Product",
  "Open Source",
  "Fintech",
  "HealthTech",
  "Climate",
  "Space",
  "AR / VR",
  "Game Dev",
  "Data Science",
  "Hardware",
];

export const TAG_ICONS: Record<string, string> = {
  All: "grid",
};
