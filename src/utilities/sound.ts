import { audioContext } from "./audioContext";
import { duckMusic } from "./music";

// All effects are synthesized, so there are no audio files to load or license.
const MUTE_KEY = "paoyao-muted";
let muted = false;
try { muted = localStorage.getItem(MUTE_KEY) === "1"; } catch {}

export const isMuted = () => muted;
export function setMuted(value: boolean) {
    muted = value;
    try { localStorage.setItem(MUTE_KEY, value ? "1" : "0"); } catch {}
}

function ready(): AudioContext | null {
    const ctx = audioContext();
    return !muted && ctx && ctx.state === "running" ? ctx : null;
}

function tone(freq: number, at: number, length: number, volume: number, type: OscillatorType = "triangle", endFreq = freq) {
    const c = ready();
    if (!c) return;
    const t = c.currentTime + at;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(endFreq, t + length);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(c.destination);
    osc.start(t);
    osc.stop(t + length + 0.05);
}

function noise(at: number, length: number, volume: number, filter: BiquadFilterType, from: number, to: number) {
    const c = ready();
    if (!c) return;
    const t = c.currentTime + at;
    const buffer = c.createBuffer(1, Math.ceil(c.sampleRate * length), c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buffer;
    const f = c.createBiquadFilter();
    f.type = filter;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + length);
    const gain = c.createGain();
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    src.connect(f).connect(gain).connect(c.destination);
    src.start(t);
}

const tune = (notes: number[], step: number, volume: number) =>
    notes.forEach((n, i) => tone(n, i * step, step * 2.2, volume));

let lastDeal = 0;

export const sounds = {
    /** A soft wooden tap: clear for your own card, barely there for the others. */
    deal: (mine: boolean) => {
        if (performance.now() - lastDeal < 60) return; // fast test deals
        lastDeal = performance.now();
        const pitch = mine ? 520 : 390;
        const volume = mine ? 0.16 : 0.035;
        tone(pitch, 0, 0.11, volume, "sine", pitch * 0.94);
        tone(pitch * 2.42, 0, 0.04, volume * 0.25, "sine");
    },
    play: () => { noise(0, 0.09, 0.35, "bandpass", 1800, 500); tone(180, 0, 0.09, 0.2, "sine", 90); },
    yourTurn: () => tune([660, 880], 0.09, 0.08),
    smallBomb: () => { noise(0, 0.4, 0.5, "lowpass", 1500, 80); tone(130, 0, 0.35, 0.5, "sine", 45); },
    bigBomb: () => {
        duckMusic(1.8);
        noise(0, 1.3, 0.9, "lowpass", 3500, 50);
        tone(110, 0, 1.1, 0.8, "sine", 28);
        noise(0.12, 0.9, 0.4, "lowpass", 900, 60);
    },
    roundWin: () => tune([523, 659, 784], 0.1, 0.18),
    gameWin: () => { duckMusic(1.6); tune([523, 659, 784, 1047, 784, 1047, 1319], 0.14, 0.22); },
    gameLose: () => { duckMusic(1.4); tune([440, 392, 349, 262], 0.22, 0.16); },
};
