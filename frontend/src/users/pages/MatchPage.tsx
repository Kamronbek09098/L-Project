import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import { primaryButton } from "../components/Modal";
import { Empty, Failure, Loading } from "../components/State";
import { Card, CardTitle, PageHead } from "../components/Ui";
import { awardXp, type Question, readRecord, saveRecord, shuffle } from "../me";

type Tile = { key: string; wordId: number; text: string; side: "word" | "translation" };

const PAIRS = 6;

export default function MatchPage() {
    const [tiles, setTiles] = useState<Tile[]>([]);
    const [picked, setPicked] = useState<Tile | null>(null);
    const [solved, setSolved] = useState<number[]>([]);
    const [wrong, setWrong] = useState<string[]>([]);
    const [mistakes, setMistakes] = useState(0);
    const [started, setStarted] = useState(0);
    const [seconds, setSeconds] = useState(0);
    const [result, setResult] = useState<{ time: number; record: boolean; xp: number } | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [round, setRound] = useState(0);

    useEffect(() => {
        setLoading(true);
        setError("");
        setSolved([]);
        setPicked(null);
        setMistakes(0);
        setResult(null);
        api.get<Question[]>("/quiz/questions", { params: { source: "dictionary", count: PAIRS } })
            .then(r => {
                const unique = r.data.filter((q, i, all) => all.findIndex(x => x.options[x.answer ?? 0] === q.options[q.answer ?? 0]) === i);
                setTiles(shuffle(unique.flatMap(q => [
                    { key: `w${q.wordId}`, wordId: q.wordId, text: q.word, side: "word" as const },
                    { key: `t${q.wordId}`, wordId: q.wordId, text: q.options[q.answer ?? 0], side: "translation" as const },
                ])));
                setStarted(Date.now());
                setSeconds(0);
            })
            .catch(e => setError(errorText(e)))
            .finally(() => setLoading(false));
    }, [round]);

    const pairs = tiles.length / 2;
    const done = pairs > 0 && solved.length === pairs;

    useEffect(() => {
        if (done || !started || loading) return;
        const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 250);
        return () => clearInterval(timer);
    }, [done, started, loading]);

    useEffect(() => {
        if (!done) return;
        const time = Math.max(1, Math.round((Date.now() - started) / 1000));
        const xp = Math.max(4, 12 - mistakes * 2);
        setResult({ time, record: saveRecord("match", time, false), xp });
        awardXp(xp, "game", "match").catch(() => undefined);
    }, [done]);

    const click = (tile: Tile) => {
        if (solved.includes(tile.wordId) || wrong.length) return;
        if (!picked || picked.side === tile.side) {
            setPicked(picked?.key === tile.key ? null : tile);
            return;
        }
        if (picked.wordId === tile.wordId) {
            setSolved([...solved, tile.wordId]);
        } else {
            setMistakes(mistakes + 1);
            setWrong([picked.key, tile.key]);
            setTimeout(() => setWrong([]), 600);
        }
        setPicked(null);
    };

    return <div className="grid gap-5 xl:grid-cols-[1fr_290px]">
        <div className="flex min-w-0 flex-col gap-5">
            <PageHead title="Juftini top" text="So'z va uning tarjimasini juftlang"
                      right={<span className="flex h-11 items-center rounded-2xl border border-line bg-card px-4 font-extrabold">⏱ {seconds} s</span>}/>
            {loading && <Loading/>}
            {error && <Failure text={error} retry={() => setRound(round + 1)}/>}
            {!loading && !error && tiles.length === 0 && <Empty icon="puzzle" title="So'z topilmadi" text="Lug'atda tarjimali so'z yo'q"/>}

            {!loading && !error && tiles.length > 0 && !done && <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {tiles.map(tile => {
                    const ok = solved.includes(tile.wordId);
                    const bad = wrong.includes(tile.key);
                    const on = picked?.key === tile.key;
                    return <button key={tile.key} type="button" onClick={() => click(tile)} disabled={ok}
                                   className={`min-h-24 cursor-pointer rounded-[18px] border-2 p-3 text-center font-extrabold break-words transition ${ok ? "invisible" : bad ? "animate-pulse border-rose-500 bg-rose-500/10" : on ? "border-lime bg-lime/15" : "border-line bg-card hover:border-lime/60"} ${tile.side === "word" ? "text-lg" : "text-sm"}`}>
                        {tile.text}
                    </button>;
                })}
            </div>}

            {done && <Card className="animate-pop flex flex-col items-center gap-3 py-10 text-center">
                <Icon name="trophy" size={80}/>
                <h2 className="text-2xl font-extrabold">{result?.time ?? seconds} soniyada!</h2>
                <p className="text-muted">{mistakes} ta xato{result && ` · +${result.xp} XP`}{result?.record && " · Yangi rekord!"}</p>
                <div className="flex gap-3">
                    <button type="button" onClick={() => setRound(round + 1)} className={primaryButton}>Yana o'ynash</button>
                    <Link to="/games" className="flex h-11 items-center rounded-2xl border border-line px-5 font-bold hover:bg-chip">O'yinlarga</Link>
                </div>
            </Card>}
        </div>
        <aside className="flex flex-col gap-5">
            <Card>
                <CardTitle>Holat</CardTitle>
                <p className="flex justify-between py-1 text-sm">Topildi <b>{solved.length}/{pairs}</b></p>
                <p className="flex justify-between py-1 text-sm">Xatolar <b>{mistakes}</b></p>
                <p className="flex justify-between py-1 text-sm">Rekord <b>{readRecord("match") ? `${readRecord("match")} s` : "—"}</b></p>
            </Card>
            <Link to="/games" className="text-sm font-extrabold text-accent">← O'yinlarga</Link>
        </aside>
    </div>;
}
