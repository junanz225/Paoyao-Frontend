import { useLayoutEffect, useState } from "react";
import { GameStatePayload } from "../models/Game";
import { sounds } from "../utilities/sound";

export const DECK_SIZE = 108;

/**
 * The server sends whole hands at once; the one-by-one deal is played locally from a clock,
 * so it stays in step across players and survives a refresh or a throttled background tab.
 * Returns how many cards have been dealt so far (108 = done).
 */
export function useDealing(gameState: GameStatePayload | null, playerId: string | null): number {
    const [dealt, setDealt] = useState(DECK_SIZE);

    // Layout effect, so the full hands never flash up before the deal starts
    useLayoutEffect(() => {
        if (!gameState || gameState.dealRemainingMs <= 0) {
            setDealt(DECK_SIZE);
            return;
        }
        const perCard = gameState.dealMsPerCard;
        const endsAt = Date.now() + gameState.dealRemainingMs;
        const seats = gameState.playerStates;
        const seatOf = (id: string | null) => seats.findIndex(p => p.playerId === id);
        const myOffset = (seatOf(playerId) - seatOf(gameState.currentTurnPlayerId) + 4) % 4;
        let last = -1;
        const tick = () => {
            const left = Math.ceil(Math.max(0, endsAt - Date.now()) / perCard);
            const count = DECK_SIZE - Math.min(DECK_SIZE, left);
            if (count !== last) {
                if (last >= 0) sounds.deal((count - 1) % 4 === myOffset);
                last = count;
                setDealt(count);
            }
            if (count >= DECK_SIZE) clearInterval(timer);
        };
        const timer = setInterval(tick, Math.min(40, perCard));
        tick();
        return () => clearInterval(timer);
    }, [gameState, playerId]);

    return dealt;
}

/** Cards the player `offset` seats after the leader holds once `dealt` cards are out. */
export const cardsDealtTo = (offset: number, dealt: number) =>
    Math.max(0, Math.ceil((dealt - offset) / 4));
