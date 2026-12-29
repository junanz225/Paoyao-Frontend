import { PlayerStateDTO } from "../models/Game";

interface GameEndOverlayProps {
    didWin: boolean;
    teamLabels: Record<string, string>;   // e.g. { "0": "A & C", "1": "B & D" }
    winningTeam: number;
    teamScores: Record<string, number>;
    winReason: string;
    players: PlayerStateDTO[];
    selfId: string;
    votes: string[];                      // ids of players who want another game
    onRematch: (accept: boolean) => void;
}

const REASON_LABELS: Record<string, string> = {
    FIRST_EMPTIER_90: "went out first and reached 90 points",
    SCORE_140: "reached 140 points",
    DOUBLE_OUT: "both went out",
};

export default function GameEndOverlay({
    didWin, teamLabels, winningTeam, teamScores, winReason, players, selfId, votes, onRematch,
}: GameEndOverlayProps) {
    const hasVoted = votes.includes(selfId);

    return (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-[200]">
            <div className="bg-white rounded-2xl px-10 py-8 text-center shadow-2xl max-w-xl">
                <div className="text-4xl font-extrabold mb-2">
                    {didWin ? "🎉 You win!" : "😞 You lose"}
                </div>
                <div className="text-lg text-gray-600 mb-4">
                    {teamLabels[String(winningTeam)]} {REASON_LABELS[winReason] ?? winReason}
                </div>
                <div className="text-xl font-semibold mb-6">
                    {teamLabels["0"]}: {teamScores["0"]} · {teamLabels["1"]}: {teamScores["1"]}
                </div>

                <div className="text-xl font-bold mb-3">Another game?</div>
                <div className="flex justify-center gap-4 mb-4 text-gray-700">
                    {players.map(p => (
                        <span key={p.playerId} className={votes.includes(p.playerId) ? "text-green-700 font-bold" : ""}>
                            {votes.includes(p.playerId) ? "✓" : "…"} {p.playerName}
                        </span>
                    ))}
                </div>
                <div className="flex justify-center gap-3">
                    <button
                        onClick={() => onRematch(true)}
                        disabled={hasVoted}
                        className="px-6 py-3 rounded-lg font-bold text-white bg-green-700 hover:bg-green-800 disabled:bg-gray-400"
                    >
                        {hasVoted ? "Waiting for the others" : "Play again"}
                    </button>
                    <button
                        onClick={() => onRematch(false)}
                        className="px-6 py-3 rounded-lg font-bold text-gray-800 bg-gray-200 hover:bg-gray-300"
                    >
                        Leave
                    </button>
                </div>
            </div>
        </div>
    );
}
