import WaitingRoom from "../components/WaitingRoom";
import GameRoom from "../components/GameRoom";
import GameEndOverlay from "../components/GameEndOverlay";
import {useGameSocket} from "../hooks/useGameSocket";
import {cardsDealtTo, DECK_SIZE, useDealing} from "../hooks/useDealing";
import {Player} from "../models/Player";
import {GameEndPayload, GameStatePayload} from "../models/Game";
import SoundControls from "../components/SoundControls";
import {setMusicWanted} from "../utilities/music";
import {sounds} from "../utilities/sound";
import {useEffect, useRef, useState} from "react";

const BIG_BOMB_TIER = 5;

interface GameRoomPageProps {
    playerName: string;
    clientId: string;
    onExit: (message: string | null) => void;
}

export default function GameRoomPage({ playerName, clientId, onExit }: GameRoomPageProps) {
    const [phase, setPhase] = useState<"waiting" | "game">("waiting");
    const [playerId, setPlayerId] = useState<string | null>(null);
    const [players, setPlayers] = useState<Player[]>([]);
    const [hand, setHand] = useState<string[]>([]);
    const [gameState, setGameState] = useState<GameStatePayload | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [roundWinner, setRoundWinner] = useState<string | null>(null);
    const [gameOver, setGameOver] = useState<GameEndPayload | null>(null);
    const [votes, setVotes] = useState<string[]>([]);
    const [bigBomb, setBigBomb] = useState(0); // counts up, to replay the animation

    const handleMessage = (type: string, payload: any) => {
        switch (type) {
            case "joined":
                setPlayerId(payload.playerId);
                break;
            case "join_rejected":
            case "room_closed":
                onExit(payload);
                break;
            case "player_list": // only sent before a game
                setPlayers(payload);
                setPhase("waiting");
                break;
            case "game_start":
                setPhase("game");
                setGameState(null);
                setHand([]);
                setGameOver(null);
                setVotes([]);
                setRoundWinner(null);
                break;
            case "game_state":
                setGameState(payload);
                break;
            case "deal_cards":
            case "hand_update":
                setHand(payload.cards);
                break;
            case "round_end":
                setRoundWinner(payload.winnerName);
                sounds.roundWin();
                break;
            case "game_end":
                setGameOver(payload);
                break;
            case "rematch_status":
                setVotes(payload);
                break;
            case "error":
                setErrorMessage(payload);
                break;
        }
    };

    const socket = useGameSocket(playerName, clientId, handleMessage,
        () => onExit("You joined from another tab, so this one left the table."));

    const dealt = useDealing(gameState, playerId);
    const dealing = dealt < DECK_SIZE;

    useEffect(() => {
        if (!errorMessage) return;
        const timer = setTimeout(() => setErrorMessage(null), 2500);
        return () => clearTimeout(timer);
    }, [errorMessage]);

    useEffect(() => {
        if (!roundWinner) return;
        const timer = setTimeout(() => setRoundWinner(null), 2500);
        return () => clearTimeout(timer);
    }, [roundWinner]);

    // Card and bomb sounds: a play is any change to a non-empty table
    const lastTable = useRef<string | null>(null);
    useEffect(() => {
        if (!gameState) {
            lastTable.current = null;
            return;
        }
        const { cards, bombTier } = gameState.tableState;
        const table = cards.join();
        const changed = lastTable.current !== null && lastTable.current !== table;
        lastTable.current = table;
        if (!changed || cards.length === 0) return;
        if (bombTier >= BIG_BOMB_TIER) {
            sounds.bigBomb();
            setBigBomb(n => n + 1);
        } else if (bombTier > 0) {
            sounds.smallBomb();
        } else {
            sounds.play();
        }
    }, [gameState]);

    useEffect(() => {
        setMusicWanted(true);
        return () => setMusicWanted(false);
    }, []);

    const isMyTurn = !!playerId && !dealing && !gameOver && gameState?.currentTurnPlayerId === playerId;
    useEffect(() => {
        if (!isMyTurn) return;
        const timer = setTimeout(sounds.yourTurn, 250); // let the previous play be heard first
        return () => clearTimeout(timer);
    }, [isMyTurn]);

    const myTeam = gameState?.playerStates.find(p => p.playerId === playerId)?.team;
    const didWin = !!gameOver && myTeam === gameOver.winningTeam;
    useEffect(() => {
        if (gameOver) (didWin ? sounds.gameWin : sounds.gameLose)();
    }, [gameOver, didWin]);

    const connectionBanner = !socket.connected && (
        <Toast color="bg-gray-900" top="top-1/3">Connection lost. Reconnecting…</Toast>
    );

    if (phase === "waiting") {
        return (
            <>
                {connectionBanner}
                <SoundControls />
                <WaitingRoom
                    players={players}
                    selfId={playerId}
                    onLeave={() => onExit(null)}
                    onAddBot={socket.addBot}
                    onRemoveBot={socket.removeBot}
                />
            </>
        );
    }

    if (!gameState || !playerId) return <div className="felt min-h-screen">{connectionBanner}</div>;

    const teamNames = (team: number) =>
        gameState.playerStates.filter(p => p.team === team).map(p => p.playerName).join(" & ");
    const teamLabels = { "0": teamNames(0), "1": teamNames(1) };

    // While dealing, show only the cards that have been handed out so far
    const seats = gameState.playerStates;
    const leaderSeat = Math.max(0, seats.findIndex(p => p.playerId === gameState.currentTurnPlayerId));
    const dealtTo = (seat: number) => cardsDealtTo((seat - leaderSeat + 4) % 4, dealt);
    const visibleState = !dealing ? gameState : {
        ...gameState,
        playerStates: seats.map((p, seat) => ({ ...p, cardCount: dealtTo(seat) })),
    };
    const selfSeat = seats.findIndex(p => p.playerId === playerId);
    const visibleHand = dealing ? hand.slice(0, dealtTo(selfSeat)) : hand;

    const absent = seats.filter(p => !p.connected && p.playerId !== playerId).map(p => p.playerName);

    return (
        <>
            {connectionBanner}
            {errorMessage && <Toast color="bg-red-600" top="top-6">{errorMessage}</Toast>}
            {!errorMessage && roundWinner && !gameOver && (
                <Toast color="bg-yellow-600" top="top-6">{roundWinner} won the round!</Toast>
            )}
            {socket.connected && absent.length > 0 && !gameOver && (
                <Toast color="bg-gray-900" top="top-1/3">
                    Waiting for {absent.join(" and ")} to come back. A bot takes over after 3 minutes.
                    <button className="block mx-auto mt-2 px-4 py-1 rounded bg-white text-gray-900" onClick={socket.letBotPlay}>
                        Let a bot play now
                    </button>
                </Toast>
            )}
            {gameOver && (
                <GameEndOverlay
                    didWin={didWin}
                    teamLabels={teamLabels}
                    winningTeam={gameOver.winningTeam}
                    teamScores={gameOver.teamScores}
                    winReason={gameOver.winReason}
                    players={seats}
                    selfId={playerId}
                    votes={votes}
                    onRematch={socket.rematch}
                />
            )}
            <SoundControls />
            <GameRoom
                gameState={visibleState}
                teamLabels={teamLabels}
                selfId={playerId}
                hand={visibleHand}
                cardsLeftToDeal={DECK_SIZE - dealt}
                bigBomb={bigBomb}
                onConfirmPlay={socket.playCards}
                onPass={socket.pass}
                isGameOver={!!gameOver}
            />
        </>
    );
}

function Toast({ color, top, children }: { color: string; top: string; children: React.ReactNode }) {
    return (
        <div role="status" className={`fixed ${top} left-1/2 -translate-x-1/2 ${color} text-white text-center
                         px-6 py-3 rounded-lg shadow-lg z-[210] font-bold`}>
            {children}
        </div>
    );
}
