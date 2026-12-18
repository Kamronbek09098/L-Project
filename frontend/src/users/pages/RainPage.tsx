import { type FormEvent, useEffect, useRef, useState } from "react";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import { primaryButton } from "../components/Modal";
import { Failure, Loading } from "../components/State";
import { awardXp, number, type Question, readRecord, saveRecord } from "../me";
import GameReport, { type GameAttempt, GameHead, Pill } from "../components/GameReport";

// y — yo'lning qancha qismini bosib o'tgani (0 — tepada, 1 — pastga tushdi)
// tried — tanlangan noto'g'ri variantlar (so'z yo'qolmaydi, tushishda davom etadi)
type Drop = { id: number; q: Question; x: number; y: number; speed: number; bonus: boolean; tried: number[] };

const DURATION = 60;
const LIVES = 3;
// Tushish tezligi: har 50 ms da yo'lning speed*4/TRACK qismi (so'z ~8–15 soniyada tushadi)
const TRACK = 350;
const TOP = 64;
const BOTTOM = 96;

export function normalize(text: string) {
    return text.toLowerCase().replace(/[ʻʼ‘’`']/g, "'").replace(/[^\p{L}\p{N}' ]/gu, " ").replace(/\s+/g, " ").trim();
}

export function matches(input: string, answer: string) {
    const value = normalize(input);
    if (!value) return false;
    const variants = [answer, ...answer.split(/[,;/]/)].map(normalize).filter(Boolean);
    return variants.includes(value);
}

const loadQuestions = () => api.get<Question[]>("/quiz/questions", { params: { source: "dictionary", count: 30 } }).then(r => r.data);

export default function RainPage() {
    const [questions, setQuestions] = useState<Question[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [state, setState] = useState<"ready" | "play" | "paused" | "over">("ready");
    const [drops, setDrops] = useState<Drop[]>([]);
    const [time, setTime] = useState(DURATION);
    const [score, setScore] = useState(0);
    const [correct, setCorrect] = useState(0);
    const [combo, setCombo] = useState(0);
    const [lives, setLives] = useState(LIVES);
    const [text, setText] = useState("");
    const [picked, setPicked] = useState<number | null>(null);
    const [flash, setFlash] = useState<"ok" | "bad" | null>(null);
    const [result, setResult] = useState<{ xp: number; record: boolean } | null>(null);
    const [attempts, setAttempts] = useState<GameAttempt[]>([]);
    const [reload, setReload] = useState(0);
    const [starting, setStarting] = useState(false);
    const [height, setHeight] = useState(520);
    const next = useRef(0);
    const pool = useRef(0);
    const input = useRef<HTMLInputElement>(null);
    const field = useRef<HTMLElement>(null);
    const live = useRef<Drop[]>([]);
    const record = readRecord("rain");

    const put = (list: Drop[]) => {
        live.current = list;
        setDrops(list);
    };

    useEffect(() => {
        setLoading(true);
        setError("");
        loadQuestions()
            .then(setQuestions)
            .catch(e => setError(errorText(e)))
            .finally(() => setLoading(false));
    }, [reload]);

    // Maydon balandligi ekranga moslashadi, tushish tezligi esa o'zgarmaydi
    useEffect(() => {
        const node = field.current;
        if (!node) return;
        const observer = new ResizeObserver(() => setHeight(node.clientHeight));
        observer.observe(node);
        return () => observer.disconnect();
    }, [loading, error, state === "over"]);

    const start = () => {
        put([]);
        setTime(DURATION);
        setScore(0);
        setCorrect(0);
        setCombo(0);
        setLives(LIVES);
        setText("");
        setPicked(null);
        setResult(null);
        setAttempts([]);
        pool.current = 0;
        setState("play");
        setTimeout(() => input.current?.focus(), 50);
    };

    // Qayta o'ynashda yangi so'zlar olinadi
    const replay = () => {
        setStarting(true);
        loadQuestions()
            .then(setQuestions)
            .catch(() => undefined)
            .finally(() => {
                setStarting(false);
                start();
            });
    };

    const pause = () => {
        setPicked(null);
        setState("paused");
    };

    const resume = () => {
        setState("play");
        setTimeout(() => input.current?.focus(), 50);
    };

    // Taymer va so'z tushirish
    useEffect(() => {
        if (state !== "play") return;
        const spawn = () => {
            if (questions.length === 0 || live.current.length >= 6) return;
            // Ekranda turgan so'z qayta tushmaydi
            let q = questions[pool.current % questions.length];
            for (let i = 0; i < questions.length && live.current.some(d => d.q.wordId === q.wordId); i++) {
                pool.current++;
                q = questions[pool.current % questions.length];
            }
            if (live.current.some(d => d.q.wordId === q.wordId)) return;
            pool.current++;
            put([...live.current, { id: next.current++, q, x: 4 + Math.random() * 62, y: 0, speed: 0.3 + Math.random() * 0.25, bonus: Math.random() < 0.2, tried: [] }]);
        };
        if (live.current.length === 0) spawn();
        const clock = setInterval(() => setTime(t => t - 1), 1000);
        const spawner = setInterval(spawn, 1700);
        const tick = setInterval(() => {
            const moved = live.current.map(d => ({ ...d, y: d.y + (d.speed * 4) / TRACK }));
            const fallen = moved.filter(d => d.y >= 1);
            put(moved.filter(d => d.y < 1));
            if (fallen.length > 0) {
                setLives(l => l - fallen.length);
                setCombo(0);
                setAttempts(list => [...list, ...fallen.map(d => ({
                    word: d.q.word,
                    correct: d.q.options[d.q.answer ?? 0],
                    answer: d.tried.length ? d.q.options[d.tried[0]] : "Javob berilmadi",
                }))]);
                setPicked(p => fallen.some(d => d.id === p) ? null : p);
            }
        }, 50);
        return () => {
            clearInterval(clock);
            clearInterval(spawner);
            clearInterval(tick);
        };
    }, [state, questions]);

    // Boshqa oynaga o'tilsa o'yin to'xtaydi
    useEffect(() => {
        const onHide = () => {
            if (document.hidden && state === "play") pause();
        };
        document.addEventListener("visibilitychange", onHide);
        return () => document.removeEventListener("visibilitychange", onHide);
    }, [state]);

    // Esc — pauza / davom, variantlar ochiq bo'lsa avval ularni yopadi; Enter — boshlash
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                if (picked !== null) {
                    setPicked(null);
                    input.current?.focus();
                } else if (state === "play") pause();
                else if (state === "paused") resume();
            } else if (e.key === "Enter" && state === "ready" && questions.length > 0 && !(e.target instanceof HTMLButtonElement)) {
                e.preventDefault();
                start();
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [state, picked, questions]);

    useEffect(() => {
        if (state === "play" && (time <= 0 || lives <= 0)) {
            setState("over");
        }
    }, [time, lives, state]);

    useEffect(() => {
        if (state !== "over") return;
        const xp = Math.min(50, correct * 2);
        setResult({ xp, record: saveRecord("rain", score) });
        awardXp(xp, "word-rain", "rain").catch(() => undefined);
    }, [state]);

    const blink = (kind: "ok" | "bad") => {
        setFlash(kind);
        setTimeout(() => setFlash(null), 250);
    };

    const hit = (drop: Drop, typed: boolean) => {
        // Avval xato qilingan so'z topilsa ham ball beriladi, lekin u xato sifatida qoladi
        const clean = drop.tried.length === 0;
        const gain = (drop.bonus ? 20 : 10) * (typed ? 1 : 0.5) * (clean ? 1 : 0.5) * (1 + Math.min(combo, 4) * 0.25);
        setScore(s => s + Math.round(gain));
        if (clean) {
            setCorrect(c => c + 1);
            setCombo(c => c + 1);
        }
        put(live.current.filter(d => d.id !== drop.id));
        const answer = drop.q.options[drop.q.answer ?? 0];
        setAttempts(list => [...list, { word: drop.q.word, correct: answer, answer: clean ? answer : drop.q.options[drop.tried[0]] }]);
        blink("ok");
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (state !== "play" || !text.trim()) return;
        const drop = live.current.find(d => matches(text, d.q.options[d.q.answer ?? 0]));
        if (drop) {
            hit(drop, true);
            setText("");
        } else {
            // Noto'g'ri yozuv seriyani uzadi; matn tuzatish uchun qoladi
            setCombo(0);
            blink("bad");
            input.current?.select();
        }
    };

    const choose = (drop: Drop, index: number) => {
        const current = live.current.find(d => d.id === drop.id);
        if (!current || current.tried.includes(index)) return;
        if (index === current.q.answer) {
            hit(current, false);
            setPicked(null);
            input.current?.focus();
            return;
        }
        // Noto'g'ri variant: so'z yo'qolmaydi, tushishda davom etadi; variant qizil bo'lib qoladi
        put(live.current.map(d => d.id === current.id ? { ...d, tried: [...d.tried, index] } : d));
        setCombo(0);
        blink("bad");
    };

    const active = drops.find(d => d.id === picked);
    const track = Math.max(120, height - TOP - BOTTOM);
    const clock = `${Math.floor(Math.max(0, time) / 60)}:${String(Math.max(0, time) % 60).padStart(2, "0")}`;
    const playing = state === "play" || state === "paused";

    return <div className="flex flex-col gap-5">
        <GameHead title="So'z yomg'iri" text={<>Tushayotgan so'zning tarjimasini yozing · {DURATION} soniya · {LIVES} hayot{record > 0 && <> · Rekord: <b className="text-ink">{number(record)}</b></>}</>}>
            {state !== "over" && <>
                <Pill warn={playing && time <= 10} label="Qolgan vaqt">⏱ {clock}</Pill>
                <Pill lime label="Ball"><Icon name="star3" size={20}/>{number(score)}</Pill>
                {playing && <button type="button" onClick={state === "play" ? pause : resume} aria-label={state === "play" ? "Pauza" : "Davom etish"}
                                    className="grid size-11 cursor-pointer place-items-center rounded-2xl border border-line bg-card font-extrabold transition hover:bg-chip">
                    {state === "play" ? "❚❚" : "▶"}
                </button>}
            </>}
        </GameHead>

        {loading && <Loading/>}
        {error && <Failure text={error} retry={() => setReload(reload + 1)}/>}

        {state === "over" && <GameReport title={`${number(score)} ball`} source="O'yinlar · So'z yomg'iri"
                                         score={correct} total={attempts.length} xp={result?.xp} record={result?.record}
                                         attempts={attempts} replay={replay}/>}

        {!loading && !error && state !== "over" && <section ref={field}
                                                           className={`relative h-[clamp(360px,calc(100dvh-330px),720px)] lg:h-[clamp(400px,calc(100dvh-250px),720px)] overflow-hidden rounded-[22px] border-2 bg-navy transition-colors ${flash === "ok" ? "border-lime" : flash === "bad" ? "border-rose-500" : "border-line"}`}>
            <img src="/img/city.jpg" alt="" className="absolute inset-0 size-full object-cover opacity-60"/>
            <div className="absolute inset-0 bg-gradient-to-b from-navy/30 to-navy/70"/>

            {/* Holat: hayotlar, seriya, to'g'ri javoblar */}
            <div className="absolute inset-x-4 top-4 z-10 flex items-center gap-2 text-white">
                <span className="flex h-9 items-center gap-1 rounded-full bg-navy/60 px-3 backdrop-blur" aria-label={`${lives} ta hayot`}>
                    {Array.from({ length: LIVES }, (_, i) => <span key={i} className={`text-lg transition ${i < lives ? "" : "opacity-25 grayscale"}`}>❤️</span>)}
                </span>
                <span className="flex-1"/>
                {combo > 1 && <span className="animate-pop flex h-9 items-center gap-1 rounded-full bg-orange-500/90 px-3 text-sm font-extrabold" key={combo}>
                    <Icon name="flame" size={18}/>×{combo}
                </span>}
                <span className="flex h-9 items-center gap-1.5 rounded-full bg-navy/60 px-3 text-sm font-extrabold backdrop-blur" aria-label="To'g'ri javoblar">
                    <span className="text-lime">✓</span>{correct}
                </span>
            </div>

            {drops.map(d => <button key={d.id} type="button" onClick={() => setPicked(picked === d.id ? null : d.id)} disabled={state !== "play"}
                                    style={{ left: `${d.x}%`, top: TOP + d.y * track }}
                                    className={`absolute cursor-pointer rounded-xl border px-4 py-2 text-lg font-extrabold whitespace-nowrap backdrop-blur transition-colors ${d.bonus ? "border-lime/60 bg-lime/80 text-navy" : "border-white/30 bg-white/15 text-white hover:bg-white/25"} ${picked === d.id ? "ring-4 ring-violet" : d.tried.length ? "ring-2 ring-rose-500" : ""}`}>
                {d.q.word}
                {d.bonus && <span className="ml-1.5 text-xs">×2</span>}
            </button>)}

            {state === "play" && active && <div className="animate-pop absolute inset-x-4 top-16 z-20 mx-auto grid max-w-xl grid-cols-2 gap-2 rounded-2xl bg-card/95 p-3 text-ink shadow-2xl">
                <p className="col-span-2 flex items-center gap-2 text-sm font-extrabold">
                    <span className="flex-1">"{active.q.word}" tarjimasi</span>
                    {active.tried.length > 0
                        ? <span className="text-xs font-bold text-rose-500">Noto'g'ri — yana urinib ko'ring</span>
                        : <span className="text-xs font-bold text-muted">yarim ball · Esc — yopish</span>}
                </p>
                {active.q.options.map((o, i) => {
                    const wrong = active.tried.includes(i);
                    return <button key={i} type="button" onClick={() => choose(active, i)} disabled={wrong} aria-label={wrong ? `${o} — noto'g'ri` : o}
                                   className={`min-h-11 rounded-xl border px-3 py-2 text-sm font-bold transition ${wrong ? "cursor-not-allowed border-rose-500/50 bg-rose-500/10 text-rose-500 line-through" : "cursor-pointer border-line hover:border-lime hover:bg-lime/10"}`}>{o}</button>;
                })}
            </div>}

            {(state === "ready" || state === "paused") && <div className="absolute inset-0 z-30 grid place-items-center bg-navy/65 p-6 text-center text-white backdrop-blur-sm">
                {state === "paused"
                    ? <div className="animate-pop flex flex-col items-center gap-3">
                        <span className="text-5xl">❚❚</span>
                        <h2 className="text-2xl font-extrabold">Pauza</h2>
                        <p className="text-white/80">Vaqt to'xtatildi · {clock} qoldi</p>
                        <div className="mt-1 flex flex-wrap justify-center gap-3">
                            <button type="button" onClick={resume} className={primaryButton}>▶ Davom etish</button>
                            <button type="button" onClick={start} className="flex h-11 cursor-pointer items-center rounded-2xl border border-white/30 px-5 font-bold hover:bg-white/10">Qaytadan</button>
                        </div>
                    </div>
                    : <div className="animate-pop flex max-w-md flex-col items-center gap-3">
                        <Icon name="rain" size={84}/>
                        <h2 className="text-2xl font-extrabold">Tayyormisiz?</h2>
                        {questions.length === 0
                            ? <p className="text-white/80">Lug'atda tarjimali so'z yo'q</p>
                            : <ul className="flex flex-col gap-1.5 text-left text-sm text-white/85">
                                <li>⌨️ Tarjimasini yozib <b>Enter</b> bosing — to'liq ball</li>
                                <li>👆 So'zni bossangiz variantlar chiqadi — yarim ball</li>
                                <li>💚 Yashil so'zlar ikki barobar ball beradi</li>
                                <li>❤️ So'z pastga tushib ketsa hayot kamayadi · <b>Esc</b> — pauza</li>
                            </ul>}
                        {questions.length > 0 && <button type="button" onClick={start} disabled={starting} className={`${primaryButton} mt-1`}>▶ Boshlash</button>}
                    </div>}
            </div>}

            <form onSubmit={submit} className="absolute inset-x-4 bottom-4 z-10 mx-auto flex h-14 max-w-md items-center gap-2 rounded-2xl bg-white p-2 pl-4 text-navy shadow-2xl">
                <input ref={input} value={text} onChange={e => setText(e.target.value)} disabled={state !== "play"} aria-label="Tarjima"
                       autoComplete="off" autoCapitalize="off" spellCheck={false}
                       placeholder="Tarjimasini yozing…" className="h-full min-w-0 flex-1 bg-transparent text-lg font-bold outline-none placeholder:text-slate-400"/>
                <button type="submit" disabled={state !== "play" || !text.trim()} className="h-full cursor-pointer rounded-xl bg-lime px-4 font-extrabold disabled:cursor-default disabled:opacity-50">Enter</button>
            </form>
        </section>}
    </div>;
}
