import { type FormEvent, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import { primaryButton } from "../components/Modal";
import { Failure, Loading } from "../components/State";
import { Card, CardTitle, PageHead } from "../components/Ui";
import { awardXp, number, type Question, readRecord, saveRecord } from "../me";
import GameReport, { type GameAttempt } from "../components/GameReport";

type Drop = { id: number; q: Question; x: number; y: number; speed: number; bonus: boolean };

const DURATION = 60;
const LIVES = 3;
const HEIGHT = 420;

export function normalize(text: string) {
    return text.toLowerCase().replace(/[ʻʼ‘’`']/g, "'").replace(/[^\p{L}\p{N}' ]/gu, " ").replace(/\s+/g, " ").trim();
}

export function matches(input: string, answer: string) {
    const value = normalize(input);
    if (!value) return false;
    const variants = [answer, ...answer.split(/[,;/]/)].map(normalize).filter(Boolean);
    return variants.includes(value);
}

export default function RainPage() {
    const [questions, setQuestions] = useState<Question[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [state, setState] = useState<"ready" | "play" | "over">("ready");
    const [drops, setDrops] = useState<Drop[]>([]);
    const [time, setTime] = useState(DURATION);
    const [score, setScore] = useState(0);
    const [correct, setCorrect] = useState(0);
    const [missed, setMissed] = useState(0);
    const [combo, setCombo] = useState(0);
    const [lives, setLives] = useState(LIVES);
    const [text, setText] = useState("");
    const [picked, setPicked] = useState<number | null>(null);
    const [flash, setFlash] = useState<"ok" | "bad" | null>(null);
    const [result, setResult] = useState<{ xp: number; record: boolean } | null>(null);
    const [reload, setReload] = useState(0);
    const next = useRef(0);
    const pool = useRef(0);
    const input = useRef<HTMLInputElement>(null);
    const live = useRef<Drop[]>([]);
    const [attempts, setAttempts] = useState<GameAttempt[]>([]);

    const put = (list: Drop[]) => {
        live.current = list;
        setDrops(list);
    };

    useEffect(() => {
        setLoading(true);
        setError("");
        api.get<Question[]>("/quiz/questions", { params: { source: "dictionary", count: 30 } })
            .then(r => setQuestions(r.data))
            .catch(e => setError(errorText(e)))
            .finally(() => setLoading(false));
    }, [reload]);

    const start = () => {
        put([]);
        setTime(DURATION);
        setScore(0);
        setCorrect(0);
        setMissed(0);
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

    // Taymer va so'z tushirish
    useEffect(() => {
        if (state !== "play") return;
        const clock = setInterval(() => setTime(t => t - 1), 1000);
        const spawn = setInterval(() => {
            if (questions.length === 0 || live.current.length >= 6) return;
            const q = questions[pool.current % questions.length];
            pool.current++;
            put([...live.current, { id: next.current++, q, x: 5 + Math.random() * 65, y: 0, speed: 0.3 + Math.random() * 0.25, bonus: Math.random() < 0.2 }]);
        }, 1700);
        const tick = setInterval(() => {
            const moved = live.current.map(d => ({ ...d, y: d.y + d.speed * 4 }));
            const fallen = moved.filter(d => d.y >= HEIGHT - 70);
            put(moved.filter(d => d.y < HEIGHT - 70));
            if (fallen.length > 0) {
                setMissed(m => m + fallen.length);
                setLives(l => l - fallen.length);
                setCombo(0);
                setAttempts(list => [...list, ...fallen.map(d => ({
                    word: d.q.word,
                    correct: d.q.options[d.q.answer ?? 0],
                    answer: "Javob berilmadi",
                }))]);
                setPicked(p => fallen.some(d => d.id === p) ? null : p);
            }
        }, 50);
        return () => {
            clearInterval(clock);
            clearInterval(spawn);
            clearInterval(tick);
        };
    }, [state, questions]);

    useEffect(() => {
        if (state === "play" && (time <= 0 || lives <= 0)) {
            setState("over");
        }
    }, [time, lives, state]);

    useEffect(() => {
        if (state !== "over") return;
        const xp = Math.min(50, correct * 2);
        const record = saveRecord("rain", score);
        setResult({ xp, record });
        awardXp(xp, "word-rain", "rain").catch(() => undefined);
    }, [state]);

    const hit = (drop: Drop, typed: boolean) => {
        const gain = (drop.bonus ? 20 : 10) * (typed ? 1 : 0.5) * (1 + Math.min(combo, 4) * 0.25);
        setScore(s => s + Math.round(gain));
        setCorrect(c => c + 1);
        setCombo(c => c + 1);
        put(live.current.filter(d => d.id !== drop.id));
        setAttempts(list => [...list, {
            word: drop.q.word,
            correct: drop.q.options[drop.q.answer ?? 0],
            answer: drop.q.options[drop.q.answer ?? 0],
        }]);
        setFlash("ok");
        setTimeout(() => setFlash(null), 250);
    };

    const fail = () => {
        setCombo(0);
        setFlash("bad");
        setTimeout(() => setFlash(null), 250);
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (state !== "play" || !text.trim()) return;
        const drop = live.current.find(d => matches(text, d.q.options[d.q.answer ?? 0]));
        if (drop) hit(drop, true);
        else {
            const first = live.current[0];
            if (first) setAttempts(list => [...list, {
                word: first.q.word,
                correct: first.q.options[first.q.answer ?? 0],
                answer: text.trim(),
            }]);
            fail();
        }
        setText("");
    };

    const choose = (drop: Drop, index: number) => {
        if (index === drop.q.answer) hit(drop, false);
        else {
            setAttempts(list => [...list, {
                word: drop.q.word,
                correct: drop.q.options[drop.q.answer ?? 0],
                answer: drop.q.options[index],
            }]);
            fail();
        }
        setPicked(null);
        input.current?.focus();
    };

    const active = drops.find(d => d.id === picked);

    return <div className="grid gap-5 xl:grid-cols-[1fr_290px]">
        <div className="flex min-w-0 flex-col gap-5">
            <PageHead title="So'z yomg'iri" text="Lug'atdagi so'zlar · 60 soniya · 3 ta hayot"
                      right={<div className="flex gap-2">
                          <span className="flex h-11 items-center rounded-2xl border border-line bg-card px-4 font-extrabold">{Math.floor(Math.max(0, time) / 60)}:{String(Math.max(0, time) % 60).padStart(2, "0")} qoldi</span>
                          <span className="flex h-11 items-center gap-1.5 rounded-2xl bg-lime px-4 font-extrabold text-navy"><Icon name="star3" size={20}/>{number(score)}</span>
                      </div>}/>

            {loading && <Loading/>}
            {error && <Failure text={error} retry={() => setReload(reload + 1)}/>}

            {!loading && !error && <section style={{ height: HEIGHT }}
                                            className={`relative overflow-hidden rounded-[22px] border-2 bg-navy transition ${flash === "ok" ? "border-lime" : flash === "bad" ? "border-rose-500" : "border-line"}`}>
                <img src="/img/city.jpg" alt="" className="absolute inset-0 size-full object-cover opacity-60"/>
                <div className="absolute inset-0 bg-gradient-to-b from-navy/30 to-navy/70"/>

                {drops.map(d => <button key={d.id} type="button" onClick={() => setPicked(d.id)} style={{ left: `${d.x}%`, top: d.y }}
                                        className={`absolute cursor-pointer rounded-xl border px-4 py-2 text-lg font-extrabold backdrop-blur transition-colors ${d.bonus ? "border-lime/60 bg-lime/70 text-navy" : "border-white/30 bg-white/15 text-white"} ${picked === d.id ? "ring-4 ring-violet" : ""}`}>
                    {d.q.word}
                </button>)}

                {state === "play" && active && <div className="animate-pop absolute inset-x-4 top-4 z-10 grid grid-cols-2 gap-2 rounded-2xl bg-card/95 p-3 text-ink shadow-2xl">
                    <p className="col-span-2 text-sm font-extrabold">"{active.q.word}" tarjimasi (yarim ball):</p>
                    {active.q.options.map((o, i) => <button key={i} type="button" onClick={() => choose(active, i)}
                                                            className="min-h-10 cursor-pointer rounded-xl border border-line px-3 py-2 text-sm font-bold hover:border-lime">{o}</button>)}
                </div>}

                {state !== "play" && <div className="absolute inset-0 z-10 grid place-items-center bg-navy/60 p-6 text-center text-white backdrop-blur-sm">
                    {state === "over"
                        ? <div className="max-h-[380px] w-full max-w-2xl overflow-y-auto rounded-[22px]">
                            <GameReport title={`${number(score)} ball`} source="O'yinlar · So'z yomg'iri"
                                        score={correct} total={attempts.length || correct} xp={result?.xp} record={result?.record}
                                        attempts={attempts} replay={start}/>
                        </div>
                        : <div className="animate-pop flex flex-col items-center gap-3">
                            <Icon name="rain" size={84}/>
                            <h2 className="text-2xl font-extrabold">Tayyormisiz?</h2>
                            <p className="max-w-sm text-white/80">{questions.length === 0 ? "Lug'atda tarjimali so'z yo'q" : "Tushayotgan so'zning tarjimasini yozing va Enter bosing. So'zni bossangiz — variantlar chiqadi."}</p>
                            {questions.length > 0 && <button type="button" onClick={start} className={primaryButton}>▶ Boshlash</button>}
                        </div>}
                </div>}

                <form onSubmit={submit} className="absolute inset-x-4 bottom-4 z-10 mx-auto flex h-14 max-w-md items-center gap-2 rounded-2xl bg-white p-2 pl-4 text-navy shadow-2xl">
                    <input ref={input} value={text} onChange={e => setText(e.target.value)} disabled={state !== "play"} aria-label="Tarjima"
                           placeholder="Tarjimasini yozing…" className="h-full min-w-0 flex-1 bg-transparent text-lg font-bold outline-none placeholder:text-slate-400"/>
                    <button type="submit" disabled={state !== "play"} className="h-full cursor-pointer rounded-xl bg-lime px-4 font-extrabold disabled:opacity-50">Enter</button>
                </form>
            </section>}
        </div>

        <aside className="flex flex-col gap-5">
            <Card>
                <CardTitle>Raund</CardTitle>
                <Line icon="check" label="To'g'ri" value={String(correct)}/>
                <Line icon="warning" label="O'tkazib yuborildi" value={String(missed)}/>
                <Line icon="flame" label="Seriya" value={`×${combo}`}/>
                <Line icon="trophy" label="Rekord" value={number(readRecord("rain"))}/>
            </Card>
            <Card>
                <CardTitle>Hayotlar</CardTitle>
                <p className="text-3xl tracking-widest" aria-label={`${lives} ta hayot`}>
                    {Array.from({ length: LIVES }, (_, i) => <span key={i} className={i < lives ? "" : "opacity-20 grayscale"}>❤️</span>)}
                </p>
            </Card>
            <Card className="text-sm text-muted">
                So'zni bosing yoki tarjimasini yozib Enter bosing. Lime rangdagi so'zlar ikki barobar ball beradi.
                <Link to="/games" className="mt-3 block font-extrabold text-accent">← O'yinlarga</Link>
            </Card>
        </aside>
    </div>;
}

function Line({ icon, label, value }: { icon: string; label: string; value: string }) {
    return <div className="flex items-center gap-3 py-1.5">
        <Icon name={icon} size={24}/>
        <span className="flex-1 text-sm">{label}</span>
        <span className="font-extrabold">{value}</span>
    </div>;
}
