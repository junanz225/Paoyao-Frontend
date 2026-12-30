let ctx: AudioContext | null = null;
const listeners: (() => void)[] = [];

export const audioContext = () => ctx;
export const onAudioUnlocked = (f: () => void) => { listeners.push(f); };

// Browsers only allow audio after the user interacts with the page.
const unlock = () => {
    try {
        ctx = ctx ?? new AudioContext();
        if (ctx.state === "suspended") ctx.resume().then(() => listeners.forEach(f => f()));
        else listeners.forEach(f => f());
    } catch {}
};
window.addEventListener("pointerdown", unlock);
window.addEventListener("keydown", unlock);
