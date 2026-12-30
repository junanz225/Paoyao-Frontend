import { useState, useEffect } from 'react';
import AnimatedCard from "./AnimatedCard";
import { compareCards } from "../utilities/cardSort";

interface PlayerHandProps {
  cards: string[];
  playerName: string;
  position: 'top' | 'bottom' | 'left' | 'right';
  dealing: boolean;
  maxLength: number; // room for the fanned cards along their direction, in px
  onConfirm?: (cards: string[]) => void;
  onPass?: () => void;
  canAct?: boolean;
  canPass?: boolean;
}

const CARD_WIDTH = 100;
const CARD_HEIGHT = 140;
const LIFT = 40; // how far a picked card rises

// While dealing, cards fly in from the deck in the middle of the table
const FROM_DECK = {
  top: { x: 0, y: 200 },
  bottom: { x: 0, y: -240 },
  left: { x: 400, y: 0 },
  right: { x: -400, y: 0 },
};

export default function PlayerHand({
  cards, playerName, position, dealing, maxLength, onConfirm, onPass, canAct = false, canPass = false,
}: PlayerHandProps) {
  const [selectedIndexes, setSelectedIndexes] = useState<number[]>([]);

  const isBottom = position === 'bottom';
  const isSide = position === 'left' || position === 'right';

  // Your own hand is always sorted, also while it is being dealt
  const drawn = withKeys(cards);
  const newestKey = dealing ? drawn[drawn.length - 1]?.key : undefined;
  const handCards = isBottom ? [...drawn].sort((a, b) => compareCards(a.card, b.card)) : drawn;

  useEffect(() => setSelectedIndexes([]), [cards]);

  const toggleCard = (idx: number) => {
    if (!isBottom || dealing) return;
    setSelectedIndexes(prev =>
      prev.includes(idx) ? prev.filter(i => i !== idx) : [...prev, idx]
    );
  };

  // The selection stays until the hand changes, so a rejected play can be corrected
  const handleConfirm = () => onConfirm?.(selectedIndexes.map(i => handCards[i].card));

  const handlePass = () => {
    setSelectedIndexes([]);
    onPass?.();
  };

  const layoutClasses = {
    left: 'flex flex-row-reverse items-center gap-2',
    right: 'flex flex-row items-center gap-2',
    top: 'flex flex-col-reverse items-center gap-2',
    bottom: 'flex flex-col items-center gap-2',
  }[position];

  const cardLength = isSide ? CARD_HEIGHT : CARD_WIDTH;
  const gaps = Math.max(0, handCards.length - 1);
  const step = gaps ? Math.min(isBottom ? 30 : 20, (maxLength - cardLength) / gaps) : 0;
  const length = handCards.length ? gaps * step + cardLength : 0;

  return (
    <div className={layoutClasses}>
      {isBottom ? (
        <div className="flex items-center gap-3 px-3 pt-2 min-w-[320px] justify-center">
          <div className="text-black text-2xl font-bold whitespace-nowrap">{playerName}</div>
          <button
            className="px-4 py-2 bg-yellow-600 text-white rounded-lg shadow disabled:opacity-40"
            onClick={handlePass}
            disabled={!canAct || !canPass}
          >
            Pass
          </button>
          <button
            className="px-4 py-2 bg-blue-600 text-white rounded-lg shadow disabled:opacity-40"
            onClick={handleConfirm}
            disabled={!canAct || selectedIndexes.length === 0}
          >
            Play
          </button>
        </div>
      ) : (
        <div className={`text-black text-2xl font-bold text-center ${isSide ? 'leading-tight whitespace-pre' : 'whitespace-nowrap'}`}>
          {isSide ? Array.from(playerName).join('\n') : playerName}
        </div>
      )}

      <div
        className="relative"
        style={{
          width: isSide ? CARD_WIDTH : length,
          height: isSide ? length : CARD_HEIGHT,
          marginTop: isBottom ? LIFT - 4 : 0,
        }}
      >
        {handCards.map(({ card, key }, idx) => (
          <div
            key={key}
            onClick={() => toggleCard(idx)}
            style={{
              position: 'absolute',
              left: isSide ? undefined : idx * step,
              top: isSide ? idx * step : selectedIndexes.includes(idx) || (isBottom && key === newestKey) ? -LIFT : 0,
              zIndex: idx,
              cursor: isBottom && !dealing ? 'pointer' : undefined,
              transition: 'top 0.2s ease, left 0.2s ease',
            }}
          >
            <AnimatedCard cardName={card} from={dealing ? FROM_DECK[position] : undefined} />
          </div>
        ))}
      </div>
    </div>
  );
}

// Two decks hold every card twice, so number the copies to tell them apart
function withKeys(cards: string[]) {
  const seen = new Map<string, number>();
  return cards.map(card => {
    const copy = seen.get(card) ?? 0;
    seen.set(card, copy + 1);
    return { card, key: `${card}-${copy}` };
  });
}
