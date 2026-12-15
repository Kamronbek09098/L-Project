import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import { primaryButton } from "../components/Modal";
import { Empty, Failure, Loading } from "../components/State";
import { Bar, Card, CardTitle, PageHead } from "../components/Ui";
import { awardXp, type Question, readRecord, saveRecord } from "../me";
import { speak } from "./ReviewPage";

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

    useEffect(() => {
        setLoading(true);
        setError("");
        setIndex(0);
        setAnswers([]);
        setChosen(null);
        setResult(null);
        setLeft(SECONDS);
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
        setAnswers(list => [...list, option === current.answer]);
        setTimeout(() => {
            setChosen(null);
            setLeft(SECONDS);
            setIndex(i => i + 1);
        }, 900);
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

    useEffect(() => {
        if (!done) return;
        const xp = score * 2;
        setResult({ xp, record: saveRecord("detective", score) });
        awardXp(xp, "game", "detective").catch(() => undefined);
    }, [done]);

    return <div className="grid gap-5 xl:grid-cols-[1fr_290px]">
        <div className="flex min-w-0 flex-col gap-5">
            <PageHead title="So'z detektivi" text={`${COUNT} ta savol · har biriga ${SECONDS} soniya`}
                      right={current && <span className="font-extrabold">{index + 1} / {questions.length}</span>}/>
            {loading && <Loading/>}
            {error && <Failure text={error} retry={() => setRound(round + 1)}/>}
            {!loading && !error && questions.length === 0 && <Empty icon="magnifier" title="So'z topilmadi" text="Lug'atda tarjimali so'z yo'q"/>}

            {current && !done && <Card className="animate-pop flex flex-col items-center gap-6 py-8" key={index}>
                <div className="w-full max-w-md"><Bar value={(left / SECONDS) * 100} className={left <= 5 ? "bg-rose-500" : "bg-lime"}/></div>
                <p className="text-xs font-extrabold tracking-widest text-violet uppercase dark:text-[#C4BCFF]">Ma'nosini toping</p>
                <button type="button" onClick={() => speak(current.word)} className="cursor-pointer text-4xl font-extrabold break-all">"{current.word}"</button>
                <div className="grid w-full max-w-2xl gap-3 sm:grid-cols-2">
                    {current.options.map((option, i) => {
                        const look = chosen === null ? "border-line hover:border-lime"
                            : i === current.answer ? "border-emerald-500 bg-emerald-500/15"
                                : i === chosen ? "border-rose-500 bg-rose-500/15" : "border-line opacity-50";
                        return <button key={i} type="button" onClick={() => pick(i)} disabled={chosen !== null}
                                       className={`min-h-14 cursor-pointer rounded-2xl border-2 px-4 py-3 font-extrabold transition ${look}`}>{option}</button>;
                    })}
                </div>
            </Card>}

            {done && <Card className="animate-pop flex flex-col items-center gap-3 py-10 text-center">
                <Icon name="trophy" size={80}/>
                <h2 className="text-2xl font-extrabold">{score} / {questions.length}</h2>
                <p className="text-muted">{result && `+${result.xp} XP`}{result?.record && " · Yangi rekord!"}</p>
                <div className="flex gap-3">
                    <button type="button" onClick={() => setRound(round + 1)} className={primaryButton}>Yana o'ynash</button>
                    <Link to="/games" className="flex h-11 items-center rounded-2xl border border-line px-5 font-bold hover:bg-chip">O'yinlarga</Link>
                </div>
            </Card>}
        </div>
        <aside className="flex flex-col gap-5">
            <Card>
                <CardTitle>Javoblar</CardTitle>
                <div className="grid grid-cols-5 gap-2">
                    {Array.from({ length: questions.length || COUNT }, (_, i) => <span key={i}
                                                                                       className={`grid h-9 place-items-center rounded-lg text-sm font-extrabold ${i < answers.length ? answers[i] ? "bg-emerald-500/20 text-emerald-500" : "bg-rose-500/20 text-rose-500" : "bg-chip text-muted"}`}>
                        {i < answers.length ? answers[i] ? "✓" : "✗" : i === index ? "•" : ""}
                    </span>)}
                </div>
            </Card>
            <Card>
                <p className="flex justify-between text-sm">Rekord <b>{readRecord("detective")}/{COUNT}</b></p>
            </Card>
            <Link to="/games" className="text-sm font-extrabold text-accent">← O'yinlarga</Link>
        </aside>
    </div>;
}
