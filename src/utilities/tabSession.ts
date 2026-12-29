// Remembers who this tab is, so refreshing the page puts you back in your seat.
const KEY = "paoyao-tab";

interface TabSession { name: string; clientId: string }

export function saveTabSession(name: string): TabSession {
    const session = { name, clientId: `${Date.now()}-${Math.random().toString(36).slice(2)}` };
    try { sessionStorage.setItem(KEY, JSON.stringify(session)); } catch {}
    return session;
}

export function clearTabSession() {
    try { sessionStorage.removeItem(KEY); } catch {}
}

/** Only after a real refresh: a duplicated tab copies sessionStorage and must not steal the seat. */
export function restoreTabSession(): TabSession | null {
    try {
        const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
        if (nav?.type !== "reload") return null;
        const saved = sessionStorage.getItem(KEY);
        return saved ? JSON.parse(saved) : null;
    } catch {
        return null;
    }
}
