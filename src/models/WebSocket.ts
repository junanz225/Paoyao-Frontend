export type ClientMessage =
    | { type: "join"; payload: { name: string; clientId: string; fast: boolean } }
    | { type: "play_cards"; payload: { playedCards: string[] } }
    | { type: "pass"; payload: {} }
    | { type: "rematch"; payload: { accept: boolean } };
