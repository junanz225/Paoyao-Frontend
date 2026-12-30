import {BotLevel} from "./Player";

export type ClientMessage =
    | { type: "join"; payload: { name: string; clientId: string; fast: boolean } }
    | { type: "play_cards"; payload: { playedCards: string[] } }
    | { type: "pass"; payload: {} }
    | { type: "rematch"; payload: { accept: boolean } }
    | { type: "add_bot"; payload: { seat: number; level: BotLevel } }
    | { type: "remove_bot"; payload: { seat: number } }
    | { type: "bot_takeover"; payload: {} };
