import { useState } from "react";

export default function Toggle() {
    const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));

    const change = () => {
        const next = !dark;
        document.documentElement.classList.toggle("dark", next);
        localStorage.setItem("tilyor.theme", next ? "dark" : "light");
        setDark(next);
    };

    return <button type="button" onClick={change} aria-label={dark ? "Yorug' rejim" : "Qorong'i rejim"} title={dark ? "Yorug' rejim" : "Qorong'i rejim"}
                   className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-2xl border border-line bg-card transition hover:bg-chip">
        {dark
            ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <circle cx="12" cy="12" r="4"/>
                <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>
            </svg>
            : <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>
            </svg>}
    </button>;
}
