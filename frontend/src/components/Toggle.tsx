import { useState } from "react";

export default function Toggle() {
    const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));

    const change = () => {
        const next = !dark;
        document.documentElement.classList.toggle("dark", next);
        localStorage.setItem("tilyor.theme", next ? "dark" : "light");
        setDark(next);
    };

    return <button type="button" onClick={change} aria-label={dark ? "Yorug' rejim" : "Qorong'i rejim"}
                   className="relative h-9 w-16 shrink-0 cursor-pointer rounded-full border border-line bg-chip transition">
        <span className={`absolute top-1 grid size-7 place-items-center rounded-full bg-lime text-sm text-navy transition-all ${dark ? "left-8" : "left-1"}`}>
            {dark ? "☾" : "☀"}
        </span>
    </button>;
}
