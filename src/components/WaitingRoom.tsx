import { useState } from "react";
import { BOT_LEVELS, BotLevel, Player } from "../models/Player";
import Figure, { BotFigure, TEAM_COLORS } from "./Figure";

interface WaitingRoomProps {
    players: Player[];
    selfId: string | null;
    onLeave: () => void;
    onAddBot: (seat: number, level: BotLevel) => void;
    onRemoveBot: (seat: number) => void;
}

const SPOTS = [
    "left-1/2 bottom-0 -translate-x-1/2",
    "right-0 top-1/2 -translate-y-1/2",
    "left-1/2 top-0 -translate-x-1/2",
    "left-0 top-1/2 -translate-y-1/2",
];

export default function WaitingRoom({ players, selfId, onLeave, onAddBot, onRemoveBot }: WaitingRoomProps) {
    // You always sit at the bottom, like in the game; your partner is opposite
    const self = players.find(p => p.playerId === selfId)?.seat ?? 0;
    const [picking, setPicking] = useState<number | null>(null); // seat choosing a bot level
    const missing = 4 - players.length;

    return (
        <div className="felt min-h-screen flex flex-col items-center justify-center p-6 text-white">
            <h1 className="text-3xl font-bold mb-6">
                {missing > 0 ? `Waiting for ${missing} more player${missing > 1 ? "s" : ""}…` : "Starting…"}
            </h1>

            <div className="relative w-[520px] h-[520px] max-w-full">
                <div className="absolute inset-[125px] bg-amber-800 rounded-2xl shadow-2xl p-3">
                    <div className="w-full h-full table-top rounded-xl flex items-center justify-center text-5xl font-extrabold text-white/50"
                         style={{ backgroundColor: "var(--felt-light)" }}>
                        刨幺
                    </div>
                </div>
                {SPOTS.map((spot, i) => {
                    const seat = (self + i) % 4;
                    const player = players.find(p => p.seat === seat);
                    return (
                        <div key={spot} className={`absolute w-[120px] text-center ${spot}`}>
                            {player ? (
                                <>
                                    <div className="flex justify-center">
                                        {player.botLevel ? <BotFigure seat={seat} size={64} /> : <Figure seat={seat} size={84} />}
                                    </div>
                                    <div
                                        className="rounded-full px-2 py-0.5 font-bold truncate"
                                        style={{ background: TEAM_COLORS[seat % 2] }}
                                    >
                                        {player.playerName}
                                    </div>
                                    {player.botLevel && (
                                        <div className="text-xs mt-0.5 whitespace-nowrap">
                                            {BOT_LEVELS.find(b => b.level === player.botLevel)?.label} ·{" "}
                                            <button className="underline hover:text-red-200" onClick={() => onRemoveBot(seat)}>Remove</button>
                                        </div>
                                    )}
                                </>
                            ) : picking === seat ? (
                                <div className="flex flex-col gap-1">
                                    {BOT_LEVELS.map(({ level, label }) => (
                                        <button
                                            key={level}
                                            className="rounded-lg bg-white text-gray-900 font-semibold py-1 hover:bg-yellow-200"
                                            onClick={() => { setPicking(null); onAddBot(seat, level); }}
                                        >
                                            {label}
                                        </button>
                                    ))}
                                    <button className="text-sm underline" onClick={() => setPicking(null)}>Cancel</button>
                                </div>
                            ) : (
                                <button
                                    className="mx-auto w-[92px] h-[92px] rounded-full border-4 border-dashed flex flex-col items-center justify-center text-sm font-semibold bg-black/20 hover:bg-black/40"
                                    style={{ borderColor: TEAM_COLORS[seat % 2] }}
                                    onClick={() => setPicking(seat)}
                                >
                                    <span className="opacity-70">Empty</span>
                                    <span>+ Add bot</span>
                                </button>
                            )}
                        </div>
                    );
                })}
            </div>

            <p className="mt-6 text-white/90">Partners sit across from each other: blue against orange. The game starts when all four seats are taken.</p>
            <button onClick={onLeave} className="mt-4 underline text-white/90 hover:text-white">Leave</button>
        </div>
    );
}
