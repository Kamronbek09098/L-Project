import { type ReactNode, useEffect, useMemo, useState } from "react";
import { type Exercise, shuffle } from "../me";
import { speak } from "../pages/ReviewPage";
import { primaryButton } from "./Modal";
import { Bar, Card } from "./Ui";

// Bo'sh joyni to'ldirish mashqlari: dars va bo'lim imtihonida ishlatiladi
export default function Practice({ exercises, finish }: { exercises: Exercise[]; finish: (correct: number, total: number) => Promise<ReactNode> }) {
    const items = useMemo(() => exercises.map(x => {
        const order = shuffle(x.options.map((_, i) => i));
        return { ...x, options: order.map(i => x.options[i]), answer: order.indexOf(x.answer) };
    }), [exercises]);
    const [index, setIndex] = useState(0);
    const [picked, setPicked] = useState<number | null>(null);
    const [checked, setChecked] = useState(false);
    const [correct, setCorrect] = useState(0);
    const [result, setResult] = useState<ReactNode>(null);
    const [busy, setBusy] = useState(false);

    const current = items[index];
    const total = items.length;

    const check = () => {
        if (picked === null || checked) return;
        setChecked(true);
        if (picked === current.answer) setCorrect(x => x + 1);
        speak(current.sentence.replace("___", current.options[current.answer]));
    };

    const next = async () => {
        if (index + 1 < total) {
            setIndex(index + 1);
            setPicked(null);
            setChecked(false);
            return;
        }
        setBusy(true);
        try {
            setResult(await finish(correct, total));
        } finally {
            setBusy(false);
        }
    };

    useEffect(() => {
        const key = (event: KeyboardEvent) => {
            if (result || !current) return;
            const n = Number(event.key);
            if (!checked && n >= 1 && n <= current.options.length) setPicked(n - 1);
            if (event.key === "Enter") checked ? next() : check();
        };
        window.addEventListener("keydown", key);
        return () => window.removeEventListener("keydown", key);
    });

    if (result) return <>{result}</>;
    if (!current) return null;

    const [before, after] = current.sentence.split("___");
    const right = checked && picked === current.answer;

    return <div className="mx-auto grid max-w-3xl gap-5">
        <Bar value={((index + (checked ? 1 : 0)) / total) * 100}/>
        <Card className="p-6 md:p-8">
            <p className="text-xs font-extrabold tracking-wider text-muted uppercase">{index + 1} / {total} · {current.prompt}</p>
            <p className="mt-2 text-muted">{current.uz}</p>
            <blockquote className="my-6 rounded-2xl bg-chip px-5 py-6 text-center text-2xl leading-snug font-bold md:text-[28px]">
                {before}
                <span className={`mx-1 inline-block min-w-20 border-b-2 px-1 ${checked ? (right ? "border-emerald-500 text-emerald-500" : "border-rose-500 text-rose-500") : "border-lime text-lime"}`}>
                    {picked !== null ? current.options[picked] : " "}
                </span>
                {after}
            </blockquote>
            <div className="grid gap-3 sm:grid-cols-2">
                {current.options.map((option, i) => {
                    const look = checked
                        ? i === current.answer ? "border-emerald-500 bg-emerald-500/10" : i === picked ? "border-rose-500 bg-rose-500/10" : "border-line opacity-60"
                        : i === picked ? "border-lime bg-lime/10" : "border-line hover:bg-chip";
                    return <button key={option} type="button" disabled={checked} onClick={() => setPicked(i)}
                                   className={`flex h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 text-left font-bold transition disabled:cursor-default ${look}`}>
                        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-chip text-sm text-muted">{i + 1}</span>{option}
                    </button>;
                })}
            </div>
        </Card>
        <div className={`flex flex-wrap items-center gap-4 rounded-[22px] border px-5 py-4 ${checked ? (right ? "border-emerald-500/40 bg-emerald-500/10" : "border-rose-500/40 bg-rose-500/10") : "border-transparent"}`}>
            <p className="min-w-0 flex-1 font-bold">
                {checked && (right ? "To'g'ri! Ajoyib." : `To'g'ri javob: ${current.options[current.answer]}`)}
            </p>
            {checked
                ? <button type="button" onClick={next} disabled={busy} className={`${primaryButton} min-w-44`}>{index + 1 < total ? "Davom etish" : "Yakunlash"}</button>
                : <button type="button" onClick={check} disabled={picked === null} className={`${primaryButton} min-w-44`}>Tekshirish</button>}
        </div>
    </div>;
}
