import Figure, { TEAM_COLORS } from "./Figure";

interface WaitingRoomProps {
    players: { playerId: string; playerName: string }[];
    selfId: string | null;
    onLeave: () => void;
}

const SPOTS = [
    "left-1/2 bottom-0 -translate-x-1/2",
    "right-0 top-1/2 -translate-y-1/2",
    "left-1/2 top-0 -translate-x-1/2",
    "left-0 top-1/2 -translate-y-1/2",
];

export default function WaitingRoom({ players, selfId, onLeave }: WaitingRoomProps) {
    // You always sit at the bottom, like in the game; your partner is opposite
    const self = Math.max(0, players.findIndex(p => p.playerId === selfId));
    const missing = 4 - players.length;

    return (
        <div className="felt min-h-screen flex flex-col items-center justify-center p-6 text-white">
            <h1 className="text-3xl font-bold mb-6">
                {missing > 0 ? `Waiting for ${missing} more player${missing > 1 ? "s" : ""}…` : "Starting…"}
            </h1>

            <div className="relative w-[520px] h-[520px] max-w-full">
                <div className="absolute inset-[125px] bg-amber-800 rounded-2xl shadow-2xl p-3">
                    <div className="w-full h-full bg-green-700 rounded-xl flex items-center justify-center text-5xl font-extrabold text-green-200/60">
                        刨幺
                    </div>
                </div>
                {SPOTS.map((spot, i) => {
                    const seat = (self + i) % 4;
                    const player = players[seat];
                    return (
                        <div key={spot} className={`absolute w-[120px] text-center ${spot}`}>
                            {player ? (
                                <>
                                    <div className="flex justify-center"><Figure seat={seat} size={84} /></div>
                                    <div
                                        className="rounded-full px-2 py-0.5 font-bold truncate"
                                        style={{ background: TEAM_COLORS[seat % 2] }}
                                    >
                                        {player.playerName}
                                    </div>
                                </>
                            ) : (
                                <div
                                    className="mx-auto w-[84px] h-[84px] rounded-full border-4 border-dashed flex items-center justify-center text-sm font-semibold bg-black/20"
                                    style={{ borderColor: TEAM_COLORS[seat % 2] }}
                                >
                                    Empty
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            <p className="mt-6 text-green-100">Partners sit across from each other: blue against orange.</p>
            <button onClick={onLeave} className="mt-4 underline text-green-100 hover:text-white">Leave</button>
        </div>
    );
}
