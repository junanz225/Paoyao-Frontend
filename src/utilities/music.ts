import { audioContext, onAudioUnlocked } from "./audioContext";

// Original tracks, rendered by music-src/render.py. The files carry PAD seconds of
// overlap at both ends, so looping inside the overlap is seamless.
export const TRACKS = [
    { id: "teahouse", label: "Relaxed", length: (24 * 4 * 60) / 88 },
    { id: "lucky-hand", label: "Lively", length: (32 * 4 * 60) / 112 },
];
const PAD = 0.5;
const VOLUME = 0.2;
const TRACK_KEY = "paoyao-music-choice"; // a track id, or "off"

let choice = "off"; // players opt in
try { choice = localStorage.getItem(TRACK_KEY) ?? choice; } catch {}

let wanted = false; // are we at a table?
let playing: { id: string; source: AudioBufferSourceNode; gain: GainNode; startedAt: number } | null = null;
const positions: Record<string, number> = {}; // where each track resumes
const buffers: Record<string, Promise<AudioBuffer>> = {};

function load(c: AudioContext, id: string) {
    buffers[id] = buffers[id] ?? fetch(`${process.env.PUBLIC_URL}/music/${id}.mp3`)
        .then(r => { if (!r.ok) throw new Error(`music ${r.status}`); return r.arrayBuffer(); })
        .then(data => c.decodeAudioData(data))
        .catch(e => { delete buffers[id]; throw e; });
    return buffers[id];
}

/** Makes what is playing match what should be playing. */
async function sync() {
    const c = audioContext();
    if (!c || c.state !== "running") return;
    // Silent in background tabs, so several open tabs don't play over each other
    const target = () => (wanted && !document.hidden ? TRACKS.find(t => t.id === choice) : undefined);

    if (playing && playing.id !== target()?.id) {
        const { id, source, gain, startedAt } = playing;
        const length = TRACKS.find(t => t.id === id)!.length;
        positions[id] = ((positions[id] ?? 0) + c.currentTime - startedAt) % length;
        gain.gain.cancelScheduledValues(c.currentTime);
        gain.gain.setTargetAtTime(0, c.currentTime, 0.12);
        source.stop(c.currentTime + 0.6);
        playing = null;
    }

    const track = target();
    if (!track || playing) return;
    let buffer: AudioBuffer;
    try {
        buffer = await load(c, track.id);
    } catch {
        return; // no music is fine; the next sync retries
    }
    if (playing || target()?.id !== track.id) return; // changed while loading

    const source = c.createBufferSource();
    const gain = c.createGain();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = PAD / 2;
    source.loopEnd = PAD / 2 + track.length;
    gain.gain.setValueAtTime(0, c.currentTime);
    gain.gain.setTargetAtTime(VOLUME, c.currentTime, 0.5);
    source.connect(gain).connect(c.destination);
    source.start(0, PAD / 2 + (positions[track.id] ?? 0));
    playing = { id: track.id, source, gain, startedAt: c.currentTime };
}

onAudioUnlocked(sync);
document.addEventListener("visibilitychange", sync);

export function setMusicWanted(value: boolean) {
    wanted = value;
    sync();
}

/** Off -> Relaxed -> Lively -> off. Returns the new label, or null when off. */
export function nextTrack(): string | null {
    const next = TRACKS[TRACKS.findIndex(t => t.id === choice) + 1];
    choice = choice === "off" ? TRACKS[0].id : next?.id ?? "off";
    try { localStorage.setItem(TRACK_KEY, choice); } catch {}
    sync();
    return musicLabel();
}

export const musicLabel = () => TRACKS.find(t => t.id === choice)?.label ?? null;

/** Lowers the music for a moment so a big effect stands out. */
export function duckMusic(seconds: number) {
    const c = audioContext();
    if (!c || !playing) return;
    const g = playing.gain.gain;
    g.cancelScheduledValues(c.currentTime);
    g.setTargetAtTime(VOLUME * 0.25, c.currentTime, 0.05);
    g.setTargetAtTime(VOLUME, c.currentTime + seconds, 0.4);
}
