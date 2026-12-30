import { useState } from "react";
import { COLORS, loadLook, PATTERNS, saveLook, TableLook } from "../utilities/theme";

export default function TableStylePicker({ buttonClass }: { buttonClass: string }) {
    const [open, setOpen] = useState(false);
    const [look, setLook] = useState(loadLook);

    const choose = (change: Partial<TableLook>) => {
        const next = { ...look, ...change };
        setLook(next);
        saveLook(next);
    };

    return (
        <>
            {open && (
                <div className="absolute bottom-full right-0 mb-2 w-60 rounded-xl bg-white text-gray-900 shadow-2xl p-4">
                    <div className="flex justify-between items-center mb-3">
                        <span className="font-bold">Your table</span>
                        <button className="text-sm underline" onClick={() => setOpen(false)}>Done</button>
                    </div>
                    <div className="flex justify-between mb-3">
                        {COLORS.map(c => (
                            <button
                                key={c.id}
                                aria-label={c.label}
                                aria-pressed={look.color === c.id}
                                title={c.label}
                                onClick={() => choose({ color: c.id })}
                                className={`w-9 h-9 rounded-full ${look.color === c.id ? "ring-4 ring-gray-900" : ""}`}
                                style={{ background: c.table }}
                            />
                        ))}
                    </div>
                    <div className="flex gap-2">
                        {PATTERNS.map(p => (
                            <button
                                key={p.id}
                                aria-pressed={look.pattern === p.id}
                                onClick={() => choose({ pattern: p.id })}
                                className={`flex-1 rounded-lg py-1 text-sm font-semibold ${
                                    look.pattern === p.id ? "bg-gray-900 text-white" : "bg-gray-200 hover:bg-gray-300"}`}
                            >
                                {p.label}
                            </button>
                        ))}
                    </div>
                </div>
            )}
            <button className={buttonClass} onClick={() => setOpen(!open)} aria-label="Table color" aria-expanded={open}>🎨</button>
        </>
    );
}
