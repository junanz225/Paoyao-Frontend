import { FormEvent, useEffect, useState } from "react";
import { preloadCards } from "../utilities/preloadCards";

interface WelcomePageProps {
    initialName: string;
    notice: string | null;
    onJoin: (name: string) => void;
}

const FAN = ["4_of_spades", "4_of_hearts", "ace_of_spades", "4_of_diamonds", "4_of_clubs"];

export default function WelcomePage({ initialName, notice, onJoin }: WelcomePageProps) {
    const [name, setName] = useState(initialName);

    useEffect(preloadCards, []);

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (name.trim()) onJoin(name.trim());
    };

    return (
        <div className="felt min-h-screen flex flex-col items-center justify-center p-6 text-white">
            <div className="relative h-44 w-80 mb-6" aria-hidden="true">
                {FAN.map((card, i) => (
                    <img
                        key={card}
                        src={`${process.env.PUBLIC_URL}/cards/${card}.svg`}
                        alt=""
                        className="absolute left-1/2 top-4 w-24 bg-white rounded-md shadow-lg"
                        style={{
                            transformOrigin: "50% 130%",
                            transform: `translateX(-50%) rotate(${(i - 2) * 14}deg)`,
                        }}
                    />
                ))}
            </div>
            <h1 className="text-6xl font-extrabold tracking-wide mb-2">刨幺</h1>
            <p className="text-xl text-white/90 mb-8">Paoyao · four players, two teams</p>

            <form onSubmit={handleSubmit} className="bg-white text-gray-900 rounded-2xl shadow-2xl p-6 w-80">
                {notice && (
                    <div role="alert" className="bg-amber-100 text-amber-900 rounded-lg px-3 py-2 mb-4">
                        {notice}
                    </div>
                )}
                <label htmlFor="name" className="block font-semibold mb-2">Your name</label>
                <input
                    id="name"
                    autoFocus
                    autoComplete="off"
                    maxLength={12}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full border-2 border-gray-300 focus:border-[var(--felt-light)] outline-none rounded-lg px-3 py-2 text-lg"
                />
                <button
                    type="submit"
                    disabled={!name.trim()}
                    className="mt-4 w-full bg-[var(--felt-light)] hover:bg-[var(--felt-dark)] disabled:bg-gray-300 text-white font-bold rounded-lg py-3 text-lg"
                >
                    Join game
                </button>
            </form>
        </div>
    );
}
