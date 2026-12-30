import TableStylePicker from "./TableStylePicker";
import { useEffect, useState } from "react";
import { musicLabel, nextTrack } from "../utilities/music";
import { isMuted, setMuted } from "../utilities/sound";

const BUTTON = "w-11 h-11 rounded-full bg-black/60 hover:bg-black/80 text-xl relative";

export default function Controls() {
    const [music, setMusic] = useState(musicLabel);
    const [muted, setMutedState] = useState(isMuted);
    const [hint, setHint] = useState<string | null>(null);

    useEffect(() => {
        if (!hint) return;
        const timer = setTimeout(() => setHint(null), 1500);
        return () => clearTimeout(timer);
    }, [hint]);

    const changeMusic = () => {
        const label = nextTrack();
        setMusic(label);
        setHint(`Music: ${label ?? "Off"}`);
    };
    const changeEffects = () => {
        setMuted(!muted);
        setMutedState(!muted);
        setHint(`Sound effects: ${muted ? "On" : "Off"}`);
    };

    return (
        <div className="fixed bottom-4 right-4 z-[205] flex gap-2">
            {hint && (
                <div role="status" className="absolute bottom-full right-0 mb-2 whitespace-nowrap rounded-lg bg-black/80 text-white px-3 py-1 font-semibold">
                    {hint}
                </div>
            )}
            <TableStylePicker buttonClass={BUTTON} />
            <button className={BUTTON} onClick={changeMusic} aria-label={`Music: ${music ?? "Off"}. Change`}>
                🎵{!music && <Slash />}
            </button>
            <button className={BUTTON} onClick={changeEffects} aria-label={`Turn sound effects ${muted ? "on" : "off"}`}>
                {muted ? "🔇" : "🔊"}
            </button>
        </div>
    );
}

const Slash = () => (
    <span className="absolute left-2 right-2 top-1/2 h-[3px] -translate-y-1/2 -rotate-45 rounded bg-red-500" />
);
