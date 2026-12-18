import { useEffect, useState } from "react";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import { Empty, Failure, Loading } from "../components/State";
import { Bar } from "../components/Ui";
import { awardXp, type Question, readRecord, saveRecord } from "../me";
import { speak } from "./ReviewPage";
import GameReport, { type GameAttempt, GameHead, Pill } from "../components/GameReport";

const COUNT = 10;
const SECONDS = 15;

export default function DetectivePage() {
    const [questions, setQuestions] = useState<Question[]>([]);
    const [index, setIndex] = useState(0);
    const [chosen, setChosen] = useState<number | null>(null);
    const [answers, setAnswers] = useState<boolean[]>([]);
    const [left, setLeft] = useState(SECONDS);
    const [result, setResult] = useState<{ xp: number; record: boolean } | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [round, setRound] = useState(0);
    const [attempts, setAttempts] = useState<GameAttempt[]>([]);
    const record = readRecord("detective");

    useEffect(() => {
        setLoading(true);
        setError("");
        setIndex(0);
        setAnswers([]);
        setChosen(null);
        setResult(null);
        setLeft(SECONDS);
        setAttempts([]);
        api.get<Question[]>("/quiz/questions", { params: { source: "dictionary", count: COUNT } })
            .then(r => setQuestions(r.data))
            .catch(e => setError(errorText(e)))
            .finally(() => setLoading(false));
    }, [round]);

    const current = questions[index];
    const done = questions.length > 0 && index >= questions.length;
    const score = answers.filter(Boolean).length;

    const pick = (option: number) => {
        if (!current || chosen !== null) return;
        setChosen(option);
        const ok = option === current.answer;
        setAnswers(list => [...list, ok]);
        setAttempts(list => [...list, { word: current.word, correct: current.options[current.answer ?? 0], answer: option >= 0 ? current.options[option] : "Javob berilmadi" }]);
        setTimeout(() => {
            setChosen(null);
            setLeft(SECONDS);
            setIndex(i => i + 1);
        }, ok ? 700 : 1300);
    };

    useEffect(() => {
        if (!current || chosen !== null || loading) return;
        if (left <= 0) {
            pick(-1);
            return;
        }
        const timer = setTimeout(() => setLeft(left - 1), 1000);
        return () => clearTimeout(timer);
    }, [left, current, chosen, loading]);

    // Klaviatura: 1–4 — javob, Probel — so'zni eshitish
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (!current || chosen !== null || e.target instanceof HTMLInputElement) return;
            const n = Number(e.key);
            if (n >= 1 && n <= current.options.length) pick(n - 1);
            else if (e.key === " ") {
                e.preventDefault();
                speak(current.word);
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [current, chosen]);

    useEffect(() => {
        if (!done) return;
        const xp = score * 2;
        setResult({ xp, record: saveRecord("detective", score) });
        awardXp(xp, "game", "detective").catch(() => undefined);
    }, [done]);

    return <div className="flex flex-col gap-5">
        <GameHead title="So'z detektivi" text={<>{COUNT} ta savol · har biriga {SECONDS} soniya{record > 0 && <> · Rekord: <b className="text-ink">{record}/{COUNT}</b></>}</>}>
            {current && !done && <>
                <Pill label="Savol">{index + 1} / {questions.length}</Pill>
                <Pill lime label="To'g'ri">✓ {score}</Pill>
            </>}
        </GameHead>

        {loading && <Loading/>}
        {error && <Failure text={error} retry={() => setRound(round + 1)}/>}
        {!loading && !error && questions.length === 0 && <Empty icon="magnifier" title="So'z topilmadi" text="Lug'atda tarjimali so'z yo'q"/>}

        {current && !done && <section className="flex flex-col items-center gap-6 rounded-[22px] border border-line bg-card p-5 sm:p-8">
            {/* Savollar yo'li */}
            <div className="flex w-full max-w-2xl gap-1.5" aria-label={`${answers.length} ta javob berildi`}>
                {questions.map((_, i) => <span key={i} className={`h-2 flex-1 rounded-full transition-colors ${i < answers.length ? answers[i] ? "bg-emerald-500" : "bg-rose-500" : i === index ? "bg-lime" : "bg-chip"}`}/>)}
            </div>

            <div className="animate-pop flex flex-col items-center gap-3" key={index}>
                <p className="text-xs font-extrabold tracking-widest text-violet uppercase dark:text-[#C4BCFF]">Ma'nosini toping</p>
                <div className="flex items-center gap-3">
                    <h2 className="text-center text-4xl font-extrabold break-all sm:text-5xl">{current.word}</h2>
                    <button type="button" onClick={() => speak(current.word)} aria-label="Eshitish"
                            className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-chip transition hover:bg-lime/30">
                        <Icon name="headphones" size={24}/>
                    </button>
                </div>
            </div>

            <div className="flex w-full max-w-md items-center gap-3">
                <Bar value={(left / SECONDS) * 100} className={left <= 5 ? "bg-rose-500" : "bg-lime"}/>
                <span className={`w-10 text-right text-sm font-extrabold tabular-nums ${left <= 5 ? "text-rose-500" : "text-muted"}`}>{left}s</span>
            </div>

            <div className="grid w-full max-w-2xl gap-3 sm:grid-cols-2">
                {current.options.map((option, i) => {
                    const look = chosen === null ? "border-line hover:border-lime hover:bg-lime/10"
                        : i === current.answer ? "border-emerald-500 bg-emerald-500/15"
                            : i === chosen ? "border-rose-500 bg-rose-500/15" : "border-line opacity-50";
                    return <button key={i} type="button" onClick={() => pick(i)} disabled={chosen !== null}
                                   className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left font-extrabold transition disabled:cursor-default ${look}`}>
                        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-chip text-xs text-muted">{i + 1}</span>
                        <span className="flex-1">{option}</span>
                    </button>;
                })}
            </div>
            {chosen === -1 && <p className="text-sm font-bold text-rose-500">Vaqt tugadi</p>}
            <p className="hidden text-xs text-muted sm:block">Klaviatura: 1–4 — javob · Probel — so'zni eshitish</p>
        </section>}

        {done && <GameReport title="So'z detektivi natijasi" source="O'yinlar · So'z detektivi"
                             score={score} total={questions.length} xp={result?.xp} record={result?.record}
                             attempts={attempts} replay={() => setRound(round + 1)}/>}
    </div>;
}
