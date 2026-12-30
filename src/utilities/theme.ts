// Table looks. Each player picks their own; it's only saved in their browser.
const KEY = "paoyao-table";

interface TableColor { id: string; label: string; room: string; table: string; feltLight: string; feltDark: string }

export const COLORS: TableColor[] = [
    { id: "green", label: "Green", room: "#86efac", table: "#16a34a", feltLight: "#15803d", feltDark: "#14532d" },
    { id: "pink", label: "Pink", room: "#fbcfe8", table: "#ec4899", feltLight: "#db2777", feltDark: "#831843" },
    { id: "ocean", label: "Ocean", room: "#a5f3fc", table: "#0891b2", feltLight: "#0e7490", feltDark: "#164e63" },
    { id: "purple", label: "Purple", room: "#ddd6fe", table: "#8b5cf6", feltLight: "#7c3aed", feltDark: "#4c1d95" },
    { id: "gray", label: "Gray", room: "#d6d3d1", table: "#78716c", feltLight: "#57534e", feltDark: "#292524" },
];

export const PATTERNS = [
    { id: "plain", label: "Plain", image: "none", size: "auto" },
    {
        id: "stripes", label: "Stripes", size: "auto",
        image: "repeating-linear-gradient(45deg, rgb(255 255 255 / .13) 0 18px, transparent 18px 36px)",
    },
    {
        id: "dots", label: "Dots", size: "32px 32px",
        image: "radial-gradient(rgb(255 255 255 / .22) 5px, transparent 5.5px)",
    },
];

export interface TableLook { color: string; pattern: string }

export function loadLook(): TableLook {
    try {
        const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}");
        return { color: saved.color ?? COLORS[0].id, pattern: saved.pattern ?? PATTERNS[0].id };
    } catch {
        return { color: COLORS[0].id, pattern: PATTERNS[0].id };
    }
}

/** Sets the CSS variables that index.css uses for the room, the table and the join page. */
export function applyLook(look: TableLook) {
    const color = COLORS.find(c => c.id === look.color) ?? COLORS[0];
    const pattern = PATTERNS.find(p => p.id === look.pattern) ?? PATTERNS[0];
    const style = document.documentElement.style;
    style.setProperty("--room", color.room);
    style.setProperty("--table", color.table);
    style.setProperty("--felt-light", color.feltLight);
    style.setProperty("--felt-dark", color.feltDark);
    style.setProperty("--table-pattern", pattern.image);
    style.setProperty("--table-pattern-size", pattern.size);
}

export function saveLook(look: TableLook) {
    applyLook(look);
    try { localStorage.setItem(KEY, JSON.stringify(look)); } catch {}
}
