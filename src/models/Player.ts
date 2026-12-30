export type BotLevel = "BEGINNER" | "REGULAR" | "EXPERT";

export const BOT_LEVELS: { level: BotLevel; label: string }[] = [
  { level: "BEGINNER", label: "Beginner" },
  { level: "REGULAR", label: "Regular" },
  { level: "EXPERT", label: "Expert" },
];

export interface Player {
  playerId: string;
  playerName: string;
  seat: number;
  botLevel: BotLevel | null; // null for a human
}
