import { BotLevel } from "./Player";

export interface PlayerStateDTO {
    playerId: string;
    playerName: string;
    cardCount: number;
    team: number;
    connected: boolean;
    botLevel: BotLevel | null; // null for a human
    standIn: boolean;          // the bot is holding this seat for a human who left
}

export interface GameStatePayload {
    playerStates: PlayerStateDTO[];
    currentTurnPlayerId: string | null;
    tableState: TableStateDTO;
    tablePoints: number;
    teamScores: Record<string, number>;
    dealMsPerCard: number;
    dealRemainingMs: number;
}

export interface TableStateDTO {
    lastPlayedPlayerId: string | null;
    cards: string[];
    bombTier: number;
}

export interface GameEndPayload {
    winningTeam: number;
    teamScores: Record<string, number>;
    winReason: string;
}
