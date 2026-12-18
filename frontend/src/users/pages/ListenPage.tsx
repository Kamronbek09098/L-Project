import { type FormEvent, useEffect, useRef, useState } from "react";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import { primaryButton } from "../components/Modal";
import { Empty, Failure, Loading } from "../components/State";
import { awardXp, type Question, readRecord, saveRecord } from "../me";
import { normalize } from "./RainPage";
import GameReport, { type GameAttempt, GameHead, Pill } from "../components/GameReport";

const COUNT = 10;
const supported = typeof window !== "undefined" && "speechSynthesis" in window;

function say(text: string, slow = false) {
    if (!supported) return;
    const voice = new SpeechSynthesisUtterance(text);
    voice.lang = "en-US";
    voice.rate = slow ? 0.55 : 0.9;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(voice);
}

export default function ListenPage() {
    const [questions, setQuestions] = useState<Question[]>([]);
    const [index, setIndex] = useState(0);
    const [text, setText] = useState("");
    const [checked, setChecked] = useState<boolean | null>(null);
    const [hint, setHint] = useState(false);
    const [attempts, setAttempts] = useState<GameAttempt[]>([]);
    const [started, setStarted] = useState(false);
    const [result, setResult] = useState<{ xp: number; record: boolean } | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [round, setRound] = useState(0);
    const input = useRef<HTMLInputElement>(null);
    const nextButton = useRef<HTMLButtonElement>(null);
    const record = readRecord("listen");

    useEffect(() => {
        setLoading(true);
        setError("");
        setIndex(0);
        setText("");
        setChecked(null);
        setHint(false);
        setAttempts([]);
        setResult(null);
        api.get<Question[]>("/quiz/questions", { params: { source: "dictionary", count: COUNT } })
            .then(r => setQuestions(r.data))
            .catch(e => setError(errorText(e)))
            .finally(() => setLoading(false));
    }, [round]);

    const current = questions[index];
    const done = questions.length > 0 && index >= questions.length;
    const score = attempts.filter(x => x.answer === x.correct).length;

    // Har bir yangi so'z avtomatik o'qiladi
    useEffect(() => {
        if (!started || !current) return;
        say(current.word);
        input.current?.focus();
    }, [started, index, current]);

    useEffect(() => {
        if (checked !== null) nextButton.current?.focus();
    }, [checked]);

    useEffect(() => {
        if (!done) return;
        const xp = score * 2;
        setResult({ xp, record: saveRecord("listen", score) });
        awardXp(xp, "game", "listen").catch(() => undefined);
    }, [done]);

    const check = (event: FormEvent) => {
        event.preventDefault();
        if (!current || checked !== null || !text.trim()) return;
        const ok = normalize(text) === normalize(current.word);
        setChecked(ok);
        setAttempts(list => [...list, { word: current.options[current.answer ?? 0], correct: current.word, answer: ok ? current.word : text.trim() }]);
        if (!ok) say(current.word);
    };

    const skip = () => {
        if (!current || checked !== null) return;
        setChecked(false);
        setAttempts(list => [...list, { word: current.options[current.answer ?? 0], correct: current.word, answer: "Javob berilmadi" }]);
        say(current.word);
    };

    const next = () => {
        setText("");
        setChecked(null);
        setHint(false);
        setIndex(i => i + 1);
    };

    const replay = () => {
        setStarted(true);
        setRound(round + 1);
    };

    return <div className="flex flex-col gap-5">
        <GameHead title="Tingla va yoz" text={<>So'zni eshiting va inglizcha yozing · {COUNT} ta so'z{record > 0 && <> · Rekord: <b className="text-ink">{record}/{COUNT}</b></>}</>}>
            {started && current && !done && <>
                <Pill label="So'z">{index + 1} / {questions.length}</Pill>
                <Pill lime label="To'g'ri">✓ {score}</Pill>
            </>}
        </GameHead>

        {loading && <Loading/>}
        {error && <Failure text={error} retry={() => setRound(round + 1)}/>}
        {!loading && !error && questions.length === 0 && <Empty icon="headphones" title="So'z topilmadi" text="Lug'atda tarjimali so'z yo'q"/>}
        {!supported && <Empty icon="headphones" title="Ovoz qo'llab-quvvatlanmaydi" text="Brauzeringiz so'zlarni o'qib bera olmaydi. Chrome yoki Edge'da oching."/>}

        {supported && !loading && !error && current && !done && <section className="flex flex-col items-center gap-6 rounded-[22px] border border-line bg-card p-5 sm:p-8">
            <div className="flex w-full max-w-2xl gap-1.5">
                {questions.map((_, i) => {
                    const a = attempts[i];
                    return <span key={i} className={`h-2 flex-1 rounded-full transition-colors ${a ? a.answer === a.correct ? "bg-emerald-500" : "bg-rose-500" : i === index && started ? "bg-lime" : "bg-chip"}`}/>;
                })}
            </div>

            {!started
                ? <div className="animate-pop flex max-w-md flex-col items-center gap-3 py-6 text-center">
                    <Icon name="headphones" size={84}/>
                    <h2 className="text-2xl font-extrabold">Quloqlaringiz tayyormi?</h2>
                    <p className="text-muted">So'z ovozda o'qiladi — uni inglizcha to'g'ri yozing. Kerak bo'lsa sekin tinglang yoki tarjimasini ko'ring.</p>
                    <button type="button" onClick={() => setStarted(true)} className={`${primaryButton} mt-1`}>▶ Boshlash</button>
                </div>
                : <>
                    <div className="flex flex-wrap justify-center gap-3" key={index}>
                        <button type="button" onClick={() => say(current.word)} aria-label="Tinglash"
                                className="animate-pop grid size-24 cursor-pointer place-items-center rounded-full bg-lime text-navy shadow-[0_10px_40px_rgba(198,241,53,0.35)] transition hover:scale-105">
                            <Icon name="headphones" size={48}/>
                        </button>
                    </div>
                    <div className="flex flex-wrap justify-center gap-2">
                        <button type="button" onClick={() => say(current.word)} className="h-9 cursor-pointer rounded-full border border-line px-4 text-sm font-bold hover:bg-chip">🔊 Qayta</button>
                        <button type="button" onClick={() => say(current.word, true)} className="h-9 cursor-pointer rounded-full border border-line px-4 text-sm font-bold hover:bg-chip">🐢 Sekin</button>
                        <button type="button" onClick={() => setHint(true)} disabled={hint || checked !== null}
                                className="h-9 cursor-pointer rounded-full border border-line px-4 text-sm font-bold hover:bg-chip disabled:cursor-default disabled:opacity-50">💡 Tarjimasi</button>
                    </div>
                    {(hint || checked !== null) && <p className="animate-pop text-center text-muted">Tarjimasi: <b className="text-ink">{current.options[current.answer ?? 0]}</b></p>}

                    <form onSubmit={check} className="flex w-full max-w-md flex-col gap-3">
                        <input ref={input} value={text} onChange={e => setText(e.target.value)} disabled={checked !== null} aria-label="Eshitgan so'zingiz"
                               autoComplete="off" autoCapitalize="off" spellCheck={false} placeholder="Eshitgan so'zni yozing…"
                               className={`h-14 rounded-2xl border-2 bg-card px-4 text-center text-xl font-extrabold outline-none transition ${checked === true ? "border-emerald-500 bg-emerald-500/10" : checked === false ? "border-rose-500 bg-rose-500/10" : "border-line focus:border-lime"}`}/>
                        {checked === null
                            ? <div className="flex gap-3">
                                <button type="button" onClick={skip} className="h-11 flex-1 cursor-pointer rounded-2xl border border-line font-bold hover:bg-chip">Bilmayman</button>
                                <button type="submit" disabled={!text.trim()} className={`${primaryButton} flex-1 disabled:cursor-default`}>Tekshirish</button>
                            </div>
                            : <>
                                <p className={`text-center font-extrabold ${checked ? "text-emerald-500" : "text-rose-500"}`}>
                                    {checked ? "To'g'ri!" : <>To'g'risi: <span className="text-ink">{current.word}</span></>}
                                </p>
                                <button ref={nextButton} type="button" onClick={next} className={primaryButton}>{index + 1 < questions.length ? "Keyingisi →" : "Natijani ko'rish"}</button>
                            </>}
                    </form>
                </>}
        </section>}

        {done && <GameReport title="Tingla va yoz natijasi" source="O'yinlar · Tingla va yoz"
                             score={score} total={questions.length} xp={result?.xp} record={result?.record}
                             attempts={attempts} replay={replay}/>}
    </div>;
}
