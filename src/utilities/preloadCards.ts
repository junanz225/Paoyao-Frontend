const RANKS = ["4", "5", "6", "7", "8", "9", "10", "jack", "queen", "king", "ace", "2", "3"];
const SUITS = ["hearts", "spades", "clubs", "diamonds"];

// Kept in memory so the browser doesn't drop them before the deal
let images: HTMLImageElement[] = [];

/** Fetches every card face up front, so cards never appear blank while being dealt. */
export function preloadCards() {
    if (images.length > 0) return;
    const names = ["back", "red_joker", "black_joker", ...RANKS.flatMap(r => SUITS.map(s => `${r}_of_${s}`))];
    images = names.map(name => {
        const img = new Image();
        img.src = `${process.env.PUBLIC_URL}/cards/${name}.svg`;
        return img;
    });
}
