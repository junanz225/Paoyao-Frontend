import { useState, useEffect, useRef } from 'react';
import AnimatedCard from "./AnimatedCard";
import { sortCards } from "../utilities/cardSort";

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
  const [handCards, setHandCards] = useState<string[]>(cards);
  const [hasSorted, setHasSorted] = useState(false);

  const isBottom = position === 'bottom';
  const isSide = position === 'left' || position === 'right';

  const prevCardsRef = useRef<string[]>(cards);
  const isFirstRender = useRef(true);

  const toggleCard = (idx: number) => {
    if (!isBottom || dealing) return;
    setSelectedIndexes(prev =>
      prev.includes(idx) ? prev.filter(i => i !== idx) : [...prev, idx]
    );
  };

  // The selection stays until the hand changes, so a rejected play can be corrected
  const handleConfirm = () => onConfirm?.(selectedIndexes.map(i => handCards[i]));

  const handlePass = () => {
    setSelectedIndexes([]);
    onPass?.();
  };

  const handleSort = () => {
    setHandCards(prev => sortCards(prev));
    setSelectedIndexes([]);
    setHasSorted(true);
  };

  const layoutClasses = {
    left: 'flex flex-row-reverse items-center gap-2',
    right: 'flex flex-row items-center gap-2',
    top: 'flex flex-col-reverse items-center gap-2',
    bottom: 'flex flex-col items-center gap-2',
  }[position];

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      setHandCards(cards);
      prevCardsRef.current = cards;
      return;
    }

    const prev = prevCardsRef.current;
    const isNewDeal = prev.length === 0 || cards.length > prev.length;

    if (isNewDeal) {
      // Genuinely a new hand — accept server order and reset sort state
      setHandCards(cards);
      setHasSorted(false);
    } else {
      // Cards were removed by a play — remove just those from our current
      // (possibly sorted) local order, don't touch anything else
      const removed = diffRemoved(prev, cards);
      setHandCards(current => removeCardsOnce(current, removed));
    }

    setSelectedIndexes([]);
    prevCardsRef.current = cards;
  }, [cards]);

  const cardLength = isSide ? CARD_HEIGHT : CARD_WIDTH;
  const gaps = Math.max(0, handCards.length - 1);
  const step = gaps ? Math.min(isBottom ? 30 : 20, (maxLength - cardLength) / gaps) : 0;
  const length = handCards.length ? gaps * step + cardLength : 0;

  return (
    <div className={layoutClasses}>
      {isBottom ? (
        <div className="flex items-center gap-3 px-3 pt-2 min-w-[430px] justify-center">
          <button
            className="px-4 py-2 bg-gray-600 text-white rounded-lg shadow disabled:opacity-40"
            onClick={handleSort}
            disabled={hasSorted || dealing || handCards.length === 0}
          >
            Sort Cards
          </button>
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
        {handCards.map((card, idx) => (
          <div
            key={idx}
            onClick={() => toggleCard(idx)}
            style={{
              position: 'absolute',
              left: isSide ? undefined : idx * step,
              top: isSide ? idx * step : selectedIndexes.includes(idx) ? -LIFT : 0,
              zIndex: idx,
              cursor: isBottom && !dealing ? 'pointer' : undefined,
              transition: 'top 0.2s ease',
            }}
          >
            <AnimatedCard cardName={card} from={dealing ? FROM_DECK[position] : undefined} />
          </div>
        ))}
      </div>
    </div>
  );
}

// Removes one occurrence of each card in `removed` from `hand`, preserving order
function removeCardsOnce(hand: string[], removed: string[]): string[] {
  const result = [...hand];
  for (const card of removed) {
    const idx = result.indexOf(card);
    if (idx !== -1) result.splice(idx, 1);
  }
  return result;
}

// Multiset diff: cards present in `prev` but not accounted for in `next`
function diffRemoved(prev: string[], next: string[]): string[] {
  const nextCounts = new Map<string, number>();
  for (const c of next) nextCounts.set(c, (nextCounts.get(c) || 0) + 1);

  const removed: string[] = [];
  for (const c of prev) {
    const count = nextCounts.get(c) || 0;
    if (count > 0) {
      nextCounts.set(c, count - 1);
    } else {
      removed.push(c);
    }
  }
  return removed;
}