export interface SportConfig {
  id: string;
  name: string;
  color: string;
  bgTint: string;
  defaultPlayers: number;
  tagline: string;
}

export const SPORTS_CATALOG: SportConfig[] = [
  { id: "padel", name: "Padel", color: "#58B9E8", bgTint: "#EBF6FC", defaultPlayers: 4, tagline: "Fast doubles rallies & court splits" },
  { id: "football", name: "Football", color: "#55CDA5", bgTint: "#EAF8F3", defaultPlayers: 10, tagline: "5v5 & 7v7 turf matches" },
  { id: "cricket", name: "Cricket", color: "#FFD34E", bgTint: "#FFF9E6", defaultPlayers: 16, tagline: "Night tape-ball & net sessions" },
  { id: "basketball", name: "Basketball", color: "#8759D9", bgTint: "#F2ECFB", defaultPlayers: 10, tagline: "Full-court runs & 3x3 pickup" },
  { id: "badminton", name: "Badminton", color: "#FF665A", bgTint: "#FFECEA", defaultPlayers: 4, tagline: "Indoor singles & doubles" },
  { id: "tennis", name: "Tennis", color: "#F477B9", bgTint: "#FDEEF6", defaultPlayers: 2, tagline: "Hard & clay court sparring" },
  { id: "volleyball", name: "Volleyball", color: "#FF8C42", bgTint: "#FFF1E6", defaultPlayers: 12, tagline: "6v6 recreational & club sets" },
  { id: "squash", name: "Squash", color: "#2BB3A3", bgTint: "#E8F7F5", defaultPlayers: 2, tagline: "High-tempo 45-min box matches" },
];

export const INITIAL_CITIES = [
  { id: "islamabad", name: "Islamabad", sectors: ["F-6", "F-7", "F-8", "F-10", "F-11", "E-7", "E-11", "G-8", "I-8"] },
  { id: "rawalpindi", name: "Rawalpindi", sectors: ["Bahria Town", "DHA Phase 1-2", "Satellite Town", "Chaklala Scheme III"] },
];