import {ClientMessage} from "../models/WebSocket";

export function joinMessage(name: string, clientId: string, fast: boolean): ClientMessage {
    return { type: "join", payload: { name, clientId, fast } };
}

export function playCardsMessage(playedCards: string[]): ClientMessage {
    return { type: "play_cards", payload: { playedCards } };
}

export function passMessage(): ClientMessage {
    return { type: "pass", payload: {} };
}

export function rematchMessage(accept: boolean): ClientMessage {
    return { type: "rematch", payload: { accept } };
}
