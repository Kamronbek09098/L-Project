import { useEffect, useRef, useState } from "react";
import { today } from "../me";

type Recognition = { lang: string; interimResults: boolean; maxAlternatives: number; start: () => void; stop: () => void; onresult: ((e: any) => void) | null; onerror: ((e: any) => void) | null; onend: (() => void) | null };
type Result = { score: number; heard: string };

const clean = (text: string) => text.toLowerCase().replace(/[^a-z' ]/g, " ").replace(/\s+/g, " ").trim();

// Ikki so'z orasidagi o'xshashlik, 0–100
function similarity(a: string, b: string) {
    if (!a || !b) return 0;
    const row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
        let prev = row[0];
        row[0] = i;
        for (let j = 1; j <= b.length; j++) {
            const keep = row[j];
            row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
            prev = keep;
        }
    }
    return Math.round((1 - row[b.length] / Math.max(a.length, b.length)) * 100);
}

function save(score: number) {
    try {
        const week = JSON.parse(localStorage.getItem("tilyor.speaking") || "{}") as Record<string, number[]>;
        const day = today();
        localStorage.setItem("tilyor.speaking", JSON.stringify({ ...week, [day]: [...(week[day] ?? []), score] }));
    } catch { /* saqlanmasa ham tekshiruv ishlayveradi */ }
}

// So'zni mikrofonga aytib, talaffuzni tekshirish
export default function SayCheck({ word }: { word: string }) {
    const [listening, setListening] = useState(false);
    const [result, setResult] = useState<Result | null>(null);
    const [notice, setNotice] = useState("");
    const active = useRef<Recognition | null>(null);

    useEffect(() => () => active.current?.stop(), []);

    const record = () => {
        if (listening) {
            active.current?.stop();
            return;
        }
        const Ctor = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (!Ctor) {
            setNotice("Brauzeringiz nutqni tanimaydi. Chrome yoki Edge'da oching.");
            return;
        }
        const rec: Recognition = new Ctor();
        rec.lang = "en-US";
        rec.interimResults = false;
        rec.maxAlternatives = 5;
        setNotice("");
        setResult(null);
        rec.onresult = event => {
            const target = clean(word);
            const options = Array.from(event.results[0] as ArrayLike<{ transcript: string }>).map(x => clean(x.transcript));
            const best = options
                .map(heard => ({ heard, score: ` ${heard} `.includes(` ${target} `) ? 100 : similarity(heard, target) }))
                .sort((a, b) => b.score - a.score)[0];
            if (!best) return;
            setResult(best);
            save(best.score);
        };
        rec.onerror = event => setNotice(event.error === "not-allowed" ? "Mikrofonga ruxsat bering." : "Ovoz eshitilmadi, yana urinib ko'ring.");
        rec.onend = () => setListening(false);
        active.current = rec;
        setListening(true);
        rec.start();
    };

    const look = !result ? "" : result.score >= 85 ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
        : result.score >= 60 ? "bg-amber-500/15 text-amber-700 dark:text-amber-300" : "bg-rose-500/15 text-rose-600 dark:text-rose-300";
    const verdict = !result ? "" : result.score >= 85 ? "To'g'ri talaffuz!" : result.score >= 60 ? "Yaqin, yana bir bor ayting" : "Boshqacha eshitildi";

    return <div className="flex flex-col gap-2">
        <button type="button" onClick={record}
                className={`flex h-10 w-fit cursor-pointer items-center gap-2 rounded-xl border px-3 text-sm font-bold transition ${listening ? "animate-pulse border-rose-500 bg-rose-500/10 text-rose-600" : "border-line hover:border-lime hover:bg-chip"}`}>
            🎤 {listening ? "Tinglayapman… (to'xtatish)" : result ? "Yana aytib ko'rish" : "Aytib ko'rish"}
        </button>
        {result && <p className={`animate-pop rounded-xl px-3 py-2 text-sm font-bold ${look}`}>
            {verdict} · {result.score}%
            <span className="block font-semibold opacity-80">Eshitildi: “{result.heard || "—"}”</span>
        </p>}
        {notice && <p className="text-sm font-semibold text-rose-500">{notice}</p>}
    </div>;
}
