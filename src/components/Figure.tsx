// Simple cartoon player, one look per seat.
const LOOKS = [
    { skin: "#f6cfa6", hair: "#3b2a20", style: "short" },
    { skin: "#eebb8a", hair: "#1f1b24", style: "bob" },
    { skin: "#fbdcb8", hair: "#a0522d", style: "cap" },
    { skin: "#e3a978", hair: "#4a3222", style: "bun" },
];

export const TEAM_COLORS = ["#2563eb", "#ea580c"];

export function BotFigure({ seat, size = 96 }: { seat: number; size?: number }) {
    const color = TEAM_COLORS[seat % 2];
    return (
        <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
            <line x1="50" y1="18" x2="50" y2="8" stroke="#94a3b8" strokeWidth="4" />
            <circle cx="50" cy="7" r="5" fill="#fde047" />
            <path d="M16 100 C16 78 32 72 50 72 C68 72 84 78 84 100 Z" fill={color} />
            <rect x="43" y="62" width="14" height="12" fill="#94a3b8" />
            <rect x="24" y="18" width="52" height="46" rx="12" fill="#cbd5e1" />
            <rect x="31" y="28" width="38" height="22" rx="8" fill="#1e293b" />
            <circle cx="42" cy="39" r="4.5" fill="#67e8f9" />
            <circle cx="58" cy="39" r="4.5" fill="#67e8f9" />
            <path d="M42 56 h16" stroke="#64748b" strokeWidth="3" strokeLinecap="round" />
        </svg>
    );
}

export default function Figure({ seat, size = 96 }: { seat: number; size?: number }) {
    const look = LOOKS[seat % 4];
    const shirt = TEAM_COLORS[seat % 2];
    return (
        <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
            {look.style === "bun" && <circle cx="50" cy="13" r="10" fill={look.hair} />}
            {look.style === "bob" && <rect x="24" y="24" width="52" height="42" rx="18" fill={look.hair} />}
            <path d="M14 100 C14 74 32 68 50 68 C68 68 86 74 86 100 Z" fill={shirt} />
            <rect x="43" y="58" width="14" height="14" rx="6" fill={look.skin} />
            <circle cx="50" cy="42" r="22" fill={look.skin} />
            {look.style === "cap" ? (
                <>
                    <path d="M27 36 C27 14 73 14 73 36 Z" fill={shirt} />
                    <rect x="48" y="32" width="34" height="6" rx="3" fill={shirt} />
                </>
            ) : (
                <path d="M27 40 C25 12 75 12 73 40 C66 28 40 34 27 40 Z" fill={look.hair} />
            )}
            <circle cx="42" cy="44" r="2.6" fill="#2b2b2b" />
            <circle cx="58" cy="44" r="2.6" fill="#2b2b2b" />
            <path d="M42 52 Q50 59 58 52" stroke="#2b2b2b" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </svg>
    );
}
