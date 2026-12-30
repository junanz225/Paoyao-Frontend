import { useEffect, useRef, useState } from "react";
import { ClientMessage } from "../models/WebSocket";
import { BotLevel } from "../models/Player";
import { joinMessage, playCardsMessage, passMessage, rematchMessage } from "../utilities/protocol";

const WS_URL = process.env.REACT_APP_WS_URL as string;
const RETRY_MS = 1500;
const SILENCE_LIMIT_MS = 45_000; // the server pings every 15s
const REPLACED = 4000;

// ?fast=1 in the address deals quickly, for testing
const FAST_DEAL = new URLSearchParams(window.location.search).has("fast");

/** Connects, joins, and keeps reconnecting until the component unmounts. */
export function useGameSocket(
    name: string,
    clientId: string,
    onMessage: (type: string, payload: any) => void,
    onReplaced: () => void,
) {
    const wsRef = useRef<WebSocket | null>(null);
    const [connected, setConnected] = useState(true); // optimistic: no banner on first load
    const callbacks = useRef({ onMessage, onReplaced });
    callbacks.current = { onMessage, onReplaced };

    useEffect(() => {
        let stopped = false;
        let retry: ReturnType<typeof setTimeout>;
        let lastMessageAt = Date.now();

        const connect = () => {
            if (stopped) return;
            const ws = new WebSocket(WS_URL);
            wsRef.current = ws;
            lastMessageAt = Date.now();

            ws.onopen = () => {
                if (wsRef.current !== ws || stopped) return;
                ws.send(JSON.stringify(joinMessage(name, clientId, FAST_DEAL)));
            };
            ws.onmessage = (msg) => {
                if (wsRef.current !== ws || stopped) return;
                lastMessageAt = Date.now();
                setConnected(true);
                const data = JSON.parse(msg.data);
                if (data.type !== "ping") callbacks.current.onMessage(data.type, data.payload);
            };
            ws.onclose = (event) => {
                if (wsRef.current !== ws || stopped) return;
                if (event.code === REPLACED) {
                    stopped = true;
                    callbacks.current.onReplaced();
                    return;
                }
                setConnected(false);
                retry = setTimeout(connect, RETRY_MS);
            };
        };

        // A dead network doesn't always close the socket, so also watch for silence
        const reconnectNow = () => {
            const old = wsRef.current;
            wsRef.current = null;
            old?.close();
            clearTimeout(retry);
            setConnected(false);
            connect();
        };
        const watchdog = setInterval(() => {
            if (Date.now() - lastMessageAt > SILENCE_LIMIT_MS) reconnectNow();
        }, 5000);

        // Deferred so React StrictMode's mount/unmount/mount in dev joins only once
        retry = setTimeout(connect, 0);

        return () => {
            stopped = true;
            clearTimeout(retry);
            clearInterval(watchdog);
            wsRef.current?.close();
        };
    }, [name, clientId]);

    const send = (message: ClientMessage) => {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify(message));
        }
    };

    return {
        connected,
        playCards: (cards: string[]) => send(playCardsMessage(cards)),
        pass: () => send(passMessage()),
        rematch: (accept: boolean) => send(rematchMessage(accept)),
        addBot: (seat: number, level: BotLevel) => send({ type: "add_bot", payload: { seat, level } }),
        removeBot: (seat: number) => send({ type: "remove_bot", payload: { seat } }),
        letBotPlay: () => send({ type: "bot_takeover", payload: {} }),
    };
}
