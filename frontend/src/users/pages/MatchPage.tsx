import { useEffect, useState } from "react";
import { api, errorText } from "../api";
import { Empty, Failure, Loading } from "../components/State";
import { speak } from "./ReviewPage";
import { awardXp, type Question, readRecord, saveRecord, shuffle } from "../me";
import GameReport, { type GameAttempt, GameHead, Pill } from "../components/GameReport";

type Tile = { key: string; wordId: number; text: string; side: "word" | "translation" };
type Miss = { wordId: number; answer: string };

const PAIRS = 8;

export default function MatchPage() {
    const [words, setWords] = useState<Tile[]>([]);
    const [translations, setTranslations] = useState<Tile[]>([]);
    const [picked, setPicked] = useState<Tile | null>(null);
    const [solved, setSolved] = useState<number[]>([]);
    const [wrong, setWrong] = useState<string[]>([]);
    const [misses, setMisses] = useState<Miss[]>([]);
    const [started, setStarted] = useState(0);
    const [seconds, setSeconds] = useState(0);
    const [result, setResult] = useState<{ time: number; record: boolean; xp: number } | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [round, setRound] = useState(0);
    const record = readRecord("match");

    useEffect(() => {
        setLoading(true);
        setError("");
        setSolved([]);
        setPicked(null);
        setMisses([]);
        setResult(null);
        api.get<Question[]>("/quiz/questions", { params: { source: "dictionary", count: PAIRS } })
            .then(r => {
                // Bir xil tarjimali so'zlar adashtirmasligi uchun faqat bittasi qoladi
                const unique = r.data.filter((q, i, all) => all.findIndex(x => x.options[x.answer ?? 0] === q.options[q.answer ?? 0]) === i);
                setWords(shuffle(unique.map(q => ({ key: `w${q.wordId}`, wordId: q.wordId, text: q.word, side: "word" as const }))));
                setTranslations(shuffle(unique.map(q => ({ key: `t${q.wordId}`, wordId: q.wordId, text: q.options[q.answer ?? 0], side: "translation" as const }))));
                setStarted(0);
                setSeconds(0);
            })
            .catch(e => setError(errorText(e)))
            .finally(() => setLoading(false));
    }, [round]);

    const pairs = words.length;
    const done = pairs > 0 && solved.length === pairs;
    // Xato qilingan so'zlar (bir so'zda bir necha xato bo'lsa ham bitta hisoblanadi)
    const missed = new Set(misses.map(x => x.wordId));
    const score = pairs - missed.size;

    // Vaqt birinchi bosishdan boshlanadi
    useEffect(() => {
        if (done || !started) return;
        const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 250);
        return () => clearInterval(timer);
    }, [done, started]);

    useEffect(() => {
        if (!done) return;
        const time = Math.max(1, Math.round((Date.now() - started) / 1000));
        const xp = Math.max(4, 16 - missed.size * 2);
        setSeconds(time);
        setResult({ time, record: saveRecord("match", time, false), xp });
        awardXp(xp, "game", "match").catch(() => undefined);
    }, [done]);

    const attempts: GameAttempt[] = words.map(word => {
        const correct = translations.find(t => t.wordId === word.wordId)?.text ?? "";
        const miss = misses.find(x => x.wordId === word.wordId);
        return { word: word.text, correct, answer: miss ? miss.answer : correct };
    });

    const click = (tile: Tile) => {
        if (solved.includes(tile.wordId) || wrong.length) return;
        if (!started) setStarted(Date.now());
        if (tile.side === "word") speak(tile.text);
        if (!picked || picked.side === tile.side) {
            setPicked(picked?.key === tile.key ? null : tile);
            return;
        }
        if (picked.wordId === tile.wordId) {
            setSolved([...solved, tile.wordId]);
        } else {
            const word = picked.side === "word" ? picked : tile;
            const translation = picked.side === "word" ? tile : picked;
            setMisses(list => [...list, { wordId: word.wordId, answer: translation.text }]);
            setWrong([picked.key, tile.key]);
            setTimeout(() => setWrong([]), 600);
        }
        setPicked(null);
    };

    const button = (tile: Tile) => {
        const ok = solved.includes(tile.wordId);
        const bad = wrong.includes(tile.key);
        const on = picked?.key === tile.key;
        const look = ok ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
            : bad ? "animate-pulse border-rose-500 bg-rose-500/10"
                : on ? "border-lime bg-lime/20 shadow-[0_0_0_4px_rgba(198,241,53,0.25)]"
                    : "border-line bg-card hover:border-lime/60 hover:-translate-y-0.5";
        return <button key={tile.key} type="button" onClick={() => click(tile)} disabled={ok} aria-pressed={on}
                       className={`flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 px-3 py-2 text-center font-extrabold break-words transition disabled:cursor-default ${tile.side === "word" ? "text-lg" : "text-[15px]"} ${look}`}>
            {ok && <span aria-hidden="true">✓</span>}{tile.text}
        </button>;
    };

    return <div className="flex flex-col gap-5">
        <GameHead title="Juftini top" text={<>Chapdagi so'zni o'ngdagi tarjimasi bilan juftlang{record > 0 && <> · Rekord: <b className="text-ink">{record} s</b></>}</>}>
            {pairs > 0 && !done && <>
                <Pill label="Vaqt">⏱ {seconds} s</Pill>
                <Pill lime label="Topildi">{solved.length}/{pairs}</Pill>
                <Pill warn={missed.size > 0} label="Xatolar">✗ {misses.length}</Pill>
            </>}
        </GameHead>

        {loading && <Loading/>}
        {error && <Failure text={error} retry={() => setRound(round + 1)}/>}
        {!loading && !error && pairs === 0 && <Empty icon="puzzle" title="So'z topilmadi" text="Lug'atda tarjimali so'z yo'q"/>}

        {!loading && !error && pairs > 0 && !done && <section className="rounded-[22px] border border-line bg-card p-4 sm:p-5">
            <div className="mb-3 grid grid-cols-2 gap-3 text-xs font-extrabold tracking-wider text-muted uppercase sm:gap-5">
                <span>Inglizcha</span>
                <span>Tarjima</span>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-5">
                <div className="flex flex-col gap-2.5">{words.map(button)}</div>
                <div className="flex flex-col gap-2.5">{translations.map(button)}</div>
            </div>
            <p className="mt-4 text-center text-xs text-muted">{started ? "So'zni bosing, keyin uning tarjimasini tanlang" : "Vaqt birinchi bosishingizdan boshlanadi"}</p>
        </section>}

        {done && <GameReport title={`${result?.time ?? seconds} soniyada topildi`} source="O'yinlar · Juftini top"
                             score={score} total={pairs} xp={result?.xp} record={result?.record}
                             attempts={attempts} replay={() => setRound(round + 1)}/>}
    </div>;
}
