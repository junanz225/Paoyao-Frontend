import { useState } from "react";
import PlayerHand from "./PlayerHand";
import { GameStatePayload, PlayerStateDTO } from "../models/Game";
import { arrangeTable } from "../utilities/table";
import { useWindowSize } from "../hooks/useWindowSize";
import { isMuted, setMuted } from "../utilities/sound";
import AnimatedCard from "./AnimatedCard";

interface GameRoomProps {
  gameState: GameStatePayload;
  teamLabels: Record<string, string>;
  selfId: string;
  hand: string[];
  cardsLeftToDeal: number;
  bigBomb: number;
  onConfirmPlay: (cards: string[]) => void;
  onPass: () => void;
  isGameOver: boolean;
}

// Space around the table for the hands, in px
const TABLE_INSET = { top: 200, bottom: 262, side: 190 };
const CARD_WIDTH = 100;

export default function GameRoom({
  gameState, teamLabels, selfId, hand, cardsLeftToDeal, bigBomb, onConfirmPlay, onPass, isGameOver,
}: GameRoomProps) {
  const { width, height } = useWindowSize();
  const [muted, setMutedState] = useState(isMuted);

  const { tableState, teamScores } = gameState;
  const positions = arrangeTable(gameState.playerStates, selfId) as
      Partial<Record<"top" | "bottom" | "left" | "right", PlayerStateDTO>>;
  const dealing = cardsLeftToDeal > 0;

  if (!positions.bottom || !positions.top || !positions.left || !positions.right) return null;

  const isTurn = (p: PlayerStateDTO) => !dealing && gameState.currentTurnPlayerId === p.playerId;
  const cardBacks = (p: PlayerStateDTO) => Array(p.cardCount).fill("BACK");
  const lastPlayer = gameState.playerStates.find(p => p.playerId === tableState.lastPlayedPlayerId);

  // Long plays overlap so they always fit on the table
  const tableWidth = width - 2 * TABLE_INSET.side - 40;
  const count = tableState.cards.length;
  const step = count > 1 ? Math.min(CARD_WIDTH + 8, (tableWidth - CARD_WIDTH) / (count - 1)) : 0;

  const others = [
    { p: positions.top, position: "top", place: "top-4 left-1/2 -translate-x-1/2" },
    { p: positions.left, position: "left", place: "left-4 top-[calc(50%+48px)] -translate-y-1/2" },
    { p: positions.right, position: "right", place: "right-4 top-[calc(50%+48px)] -translate-y-1/2" },
  ] as const;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-green-300">
      {/* Remounting on each big bomb restarts the shake */}
      <div key={bigBomb} className={`absolute inset-0 ${bigBomb ? "bomb-shake" : ""}`}>
        {/* Table (center) */}
        <div
          className="absolute bg-green-600 shadow-inner rounded-xl flex items-center justify-center text-white"
          style={{
            top: TABLE_INSET.top, bottom: TABLE_INSET.bottom,
            left: TABLE_INSET.side, right: TABLE_INSET.side,
          }}
        >
          {dealing ? (
            <div className="text-center">
              <div className="mx-auto w-[100px]"><AnimatedCard cardName="BACK" /></div>
              <div className="mt-2 text-lg font-bold">Dealing… {cardsLeftToDeal}</div>
            </div>
          ) : count === 0 ? (
            <div className="text-xl opacity-80">
              {isTurn(positions.bottom) ? "You lead. Play anything!" : "No cards on table"}
            </div>
          ) : (
            <div data-testid="table-cards" className="relative" style={{ width: step * (count - 1) + CARD_WIDTH, height: 140 }}>
              {tableState.cards.map((card, idx) => (
                <div key={`${idx}-${card}`} className="absolute top-0" style={{ left: idx * step }}>
                  <AnimatedCard cardName={card} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      {bigBomb > 0 && (
        <div key={`boom-${bigBomb}`} className="bomb-flash fixed inset-0 z-[150] pointer-events-none flex items-center justify-center">
          <span className="text-9xl font-black text-red-600">BOOM!</span>
        </div>
      )}

      {/* Team scores: top left */}
      <div className="absolute top-4 left-4 bg-black/60 text-white px-4 py-2 rounded-lg z-50 font-bold">
        <div className="text-blue-200">{teamLabels["0"]}: {teamScores["0"] ?? 0}</div>
        <div className="text-orange-200">{teamLabels["1"]}: {teamScores["1"] ?? 0}</div>
      </div>

      {/* Table info: top right */}
      <div className="absolute top-4 right-4 bg-black/60 text-white px-4 py-2 rounded-lg z-50 font-bold">
        <div>Last played by: {count === 0 ? "—" : lastPlayer?.playerName}</div>
        <div>Points on table: {gameState.tablePoints}</div>
      </div>

      <button
        className="absolute bottom-4 right-4 z-50 w-11 h-11 rounded-full bg-black/60 text-xl"
        aria-label={muted ? "Turn sound on" : "Turn sound off"}
        onClick={() => { setMuted(!muted); setMutedState(!muted); }}
      >
        {muted ? "🔇" : "🔊"}
      </button>

      {others.map(({ p, position, place }) => (
        <div
          key={position}
          className={`absolute ${place} rounded-xl transition-all ${isTurn(p) ? "ring-4 ring-yellow-400" : ""}`}
        >
          <PlayerHand
            cards={cardBacks(p)}
            playerName={p.playerName}
            position={position}
            dealing={dealing}
            // Side hands squeeze to stay clear of the score boxes and the screen edge
            maxLength={position === "top" ? width - 640 : height - 230}
          />
        </div>
      ))}

      {/* Bottom (self) */}
      <div data-testid="self" className={`absolute bottom-4 left-1/2 -translate-x-1/2 rounded-xl transition-all ${
        isTurn(positions.bottom) ? "ring-4 ring-yellow-400" : ""}`}
      >
        <PlayerHand
          cards={hand}
          playerName={positions.bottom.playerName}
          position="bottom"
          dealing={dealing}
          maxLength={width - 300} // stay clear of the side hands
          onConfirm={onConfirmPlay}
          onPass={onPass}
          canAct={isTurn(positions.bottom) && !isGameOver}
          canPass={count > 0}
        />
      </div>
    </div>
  );
}
