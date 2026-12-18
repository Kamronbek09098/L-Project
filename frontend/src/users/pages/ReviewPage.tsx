import { type FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import { primaryButton } from "../components/Modal";
import { Empty, Failure, Loading } from "../components/State";
import { Bar, Card, CardTitle, Notice, PageHead } from "../components/Ui";
import { awardXp, type MeStats, type Question } from "../me";

type AnswerResult = { wordId: number; word: string; expected: string; entered: string; correct: boolean };

function normalizeAnswer(value: string) {
    return value.trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

export function speak(text: string) {
    if ("speechSynthesis" in window) {
        const voice = new SpeechSynthesisUtterance(text);
        voice.lang = "en-US";
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(voice);
    }
}

export default function ReviewPage() {
    const [questions, setQuestions] = useState<Question[]>([]);
    const [phase, setPhase] = useState<"study" | "quiz">("study");
    const [index, setIndex] = useState(0);
    const [answer, setAnswer] = useState("");
    const [checked, setChecked] = useState<boolean | null>(null);
    const [results, setResults] = useState<AnswerResult[]>([]);
    const [stats, setStats] = useState<MeStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [finishing, setFinishing] = useState(false);
    const [removingWordId, setRemovingWordId] = useState<number | null>(null);
    const [removedWordIds, setRemovedWordIds] = useState<Set<number>>(new Set());
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [round, setRound] = useState(0);
    const [earned, setEarned] = useState<number | null>(null);

    useEffect(() => {
        let active = true;
        setLoading(true);
        setError("");
        setPhase("study");
        setIndex(0);
        setAnswer("");
        setChecked(null);
        setResults([]);
        setRemovedWordIds(new Set());
        setEarned(null);
        api.get<MeStats>("/me/stats").then(r => active && setStats(r.data)).catch(() => undefined);
        api.get<Question[]>("/quiz/questions", { params: { source: "learning", count: 20 } })
            .then(r => active && setQuestions(r.data))
            .catch(e => active && setError(errorText(e)))
            .finally(() => active && setLoading(false));
        return () => {
            active = false;
        };
    }, [round]);

    const current = questions[index];
    const finished = phase === "quiz" && questions.length > 0 && index >= questions.length;
    const correctCount = results.filter(result => result.correct).length;
    const incorrectCount = results.length - correctCount;

    const checkAnswer = (event: FormEvent) => {
        event.preventDefault();
        if (!current || checked !== null || !answer.trim()) return;
        const expected = current.options[current.answer ?? 0];
        const correct = normalizeAnswer(answer) === normalizeAnswer(expected);
        setChecked(correct);
        setResults(prev => [...prev, { wordId: current.wordId, word: current.word, expected, entered: answer.trim(), correct }]);
    };

    const next = async () => {
        if (!current || checked === null || finishing) return;
        if (index + 1 < questions.length) {
            setIndex(index + 1);
            setAnswer("");
            setChecked(null);
            return;
        }

        setFinishing(true);
        setNotice("");
        setIndex(questions.length);
        const xp = Math.min(50, correctCount * 3);
        setEarned(xp);
        try {
            if (xp > 0) await awardXp(xp, "review", "review");
        } catch (e) {
            setNotice(errorText(e));
        } finally {
            setFinishing(false);
        }
    };

    const removeSuccessfulWord = async (wordId: number) => {
        setRemovingWordId(wordId);
        setNotice("");
        try {
            await api.delete(`/word-progress/delete/${wordId}`);
            setRemovedWordIds(prev => new Set(prev).add(wordId));
            try {
                const refreshed = await api.get<MeStats>("/me/stats");
                setStats(refreshed.data);
            } catch (e) {
                setNotice(`So'z takrorlashdan olib tashlandi, ammo statistika yangilanmadi: ${errorText(e)}`);
            }
        } catch (e) {
            setNotice(errorText(e));
        } finally {
            setRemovingWordId(null);
        }
    };

    const progress = questions.length
        ? phase === "study" ? 0 : (Math.min(index, questions.length) / questions.length) * 100
        : 0;
    const currentMeaning = current?.options[current.answer ?? 0] ?? "";
    const successful = results.filter(result => result.correct);

    return <div className="grid gap-5 xl:grid-cols-[1fr_290px]">
        <div className="flex min-w-0 flex-col gap-5">
            <PageHead title="Takrorlash"
                      text={questions.length ? phase === "study" ? "Avval so'z va ma'nolarni ko'rib chiqing." : `Takrorlash · ${questions.length} ta so'z` : "Faqat o'zingiz belgilagan so'zlar takrorlanadi"}
                      right={phase === "quiz" && questions.length > 0 && <span className="font-extrabold">{Math.min(index + 1, questions.length)} / {questions.length}</span>}/>
            <Bar value={progress}/>

            {loading && <Loading/>}
            {error && <Failure text={error} retry={() => setRound(round + 1)}/>}
            {!loading && !error && questions.length === 0 &&
                <>
                    <Empty icon="bookstack" title="Takrorlash uchun so'z yo'q" text={`Lug'atdagi so'z sahifasida “Yangi” yoki “O'rganyapman” holatini o'zingiz belgilang. Takrorlashga avtomatik so'z qo'shilmaydi.`}/>
                    <Link to="/words" className={`${primaryButton} mx-auto`}>Lug'atga o'tish</Link>
                </>}

            {!loading && !error && questions.length > 0 && phase === "study" && <Card className="flex flex-col gap-5">
                <div>
                    <h2 className="text-xl font-extrabold">So'z va ma'nolarni ko'rib chiqing</h2>
                    <p className="mt-1 text-sm text-muted">Keyin har bir so'zning ma'nosini eslab, o'zingiz yozasiz.</p>
                </div>
                <ul className="grid gap-2 sm:grid-cols-2">
                    {questions.map(question => <li key={question.wordId} className="flex items-start gap-3 rounded-xl bg-chip p-3">
                        <span className="min-w-0 flex-1">
                            <span className="block font-extrabold">{question.word}</span>
                            <span className="mt-1 block text-sm text-muted">{question.options[question.answer ?? 0]}</span>
                        </span>
                        <button type="button" onClick={() => speak(question.word)} aria-label={`${question.word} talaffuzini eshitish`}
                                className="rounded-lg p-2 text-muted hover:bg-card hover:text-ink">🔊</button>
                    </li>)}
                </ul>
                <button type="button" onClick={() => setPhase("quiz")} className={`${primaryButton} self-start`}>
                    Ma'nolarni ko'rdim — boshlash
                </button>
            </Card>}

            {!loading && current && phase === "quiz" && <>
                <section className="animate-pop grid overflow-hidden rounded-[22px] border border-line bg-card md:grid-cols-2" key={current.wordId}>
                    <div className="relative grid min-h-56 place-items-center bg-gradient-to-br from-[#3B2FD0] via-[#5B3FE8] to-[#9B4DFF] text-white md:min-h-90">
                        <span className="absolute top-4 left-4 rounded-full bg-navy/50 px-3 py-1 text-xs font-extrabold">Ma'nosini yozing</span>
                        <span className="text-[120px] leading-none font-extrabold opacity-90 drop-shadow-xl">{current.word.slice(0, 1).toUpperCase()}</span>
                    </div>
                    <form onSubmit={checkAnswer} className="flex flex-col justify-center gap-4 p-6 md:px-8">
                        <div>
                            <p className="break-words text-[44px] leading-tight font-bold">{current.word}</p>
                            <button type="button" onClick={() => speak(current.word)} className="mt-2 cursor-pointer text-sm font-bold text-muted hover:text-ink">🔊 Talaffuz</button>
                        </div>
                        <label className="grid gap-2 text-sm font-bold">
                            So'zning ma'nosi
                            <input autoComplete="off" autoFocus value={answer} disabled={checked !== null}
                                   onChange={event => setAnswer(event.target.value)}
                                   placeholder="Ma'nosini shu yerga yozing"
                                   className="h-12 rounded-xl border border-line bg-bg px-4 outline-none focus:border-lime disabled:opacity-70"/>
                        </label>
                        {checked !== null && <p className={`rounded-xl px-4 py-3 text-sm font-extrabold ${checked ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "bg-rose-500/10 text-rose-600 dark:text-rose-400"}`}>
                            {checked ? "To'g'ri javob!" : `To'g'ri ma'no: ${currentMeaning}`}
                        </p>}
                        {checked === null
                            ? <button type="submit" disabled={!answer.trim()} className={primaryButton}>Javobni tekshirish</button>
                            : <button type="button" onClick={() => void next()} disabled={finishing} className={primaryButton}>
                                {finishing ? "Saqlanmoqda..." : index + 1 < questions.length ? "Keyingi so'z" : "Hisobotni ko'rish"}
                            </button>}
                    </form>
                </section>
                <Notice text={notice}/>
            </>}

            {finished && <div className="grid gap-5">
                <Card className="animate-pop flex flex-col items-center gap-3 py-10 text-center">
                    <Icon name="trophy" size={80}/>
                    <h2 className="text-2xl font-extrabold">Takrorlash tugadi!</h2>
                    <p className="text-muted">{questions.length} ta so'z · {correctCount} ta to'g'ri · {incorrectCount} ta xato{earned ? ` · +${earned} XP` : ""}</p>
                    <div className="flex flex-wrap justify-center gap-3">
                        <button type="button" onClick={() => setRound(round + 1)} className={primaryButton}>Yana takrorlash</button>
                        <Link to="/games" className="flex h-11 items-center rounded-2xl border border-line px-5 font-bold hover:bg-chip">O'yinlarga</Link>
                    </div>
                </Card>
                <Card>
                    <CardTitle>Hisobot</CardTitle>
                    <ul className="grid gap-2 sm:grid-cols-2">
                        {results.map(result => <li key={result.wordId} className={`rounded-xl border p-3 ${result.correct ? "border-emerald-500/30 bg-emerald-500/5" : "border-rose-500/30 bg-rose-500/5"}`}>
                            <p className="font-extrabold">{result.word} · {result.correct ? "To'g'ri" : "Xato"}</p>
                            <p className="mt-1 text-sm text-muted">Siz yozdingiz: {result.entered}</p>
                            <p className="text-sm text-muted">To'g'ri ma'no: {result.expected}</p>
                        </li>)}
                    </ul>
                </Card>
                {successful.length > 0 && <Card>
                    <CardTitle>To'g'ri bajarilgan so'zlar</CardTitle>
                    <p className="text-sm text-muted">Xohlasangiz ularni takrorlash ro'yxatidan olib tashlashingiz mumkin. Bu ixtiyoriy.</p>
                    <ul className="grid gap-2 sm:grid-cols-2">
                        {successful.map(result => <li key={result.wordId} className="flex items-center gap-3 rounded-xl bg-chip p-3">
                            <span className="min-w-0 flex-1">
                                <span className="block font-extrabold">{result.word}</span>
                                <span className="block text-sm text-muted">{result.expected}</span>
                            </span>
                            {removedWordIds.has(result.wordId)
                                ? <span className="shrink-0 text-xs font-bold text-emerald-600 dark:text-emerald-400">Olib tashlandi</span>
                                : <button type="button" disabled={removingWordId !== null}
                                         onClick={() => void removeSuccessfulWord(result.wordId)}
                                         className="shrink-0 rounded-lg border border-line bg-card px-3 py-2 text-xs font-bold hover:bg-bg disabled:opacity-50">
                                    {removingWordId === result.wordId ? "Olib tashlanmoqda..." : "Takrorlashdan olib tashlash"}
                                </button>}
                        </li>)}
                    </ul>
                </Card>}
                <Notice text={notice}/>
            </div>}
        </div>

        <aside className="flex flex-col gap-5">
            <Card>
                <CardTitle>Bugungi navbat</CardTitle>
                <Queue icon="new" label="Yangi" value={stats?.words.new ?? 0} look="bg-sky-500/15 text-sky-500"/>
                <Queue icon="refresh" label="O'rganyapman" value={stats?.words.learning ?? 0} look="bg-orange-500/15 text-orange-500"/>
                <Queue icon="check" label="To'g'ri javoblar" value={correctCount} look="bg-emerald-500/15 text-emerald-500"/>
                <Queue icon="warning" label="Xato javoblar" value={incorrectCount} look="bg-rose-500/15 text-rose-500"/>
            </Card>
            <Card>
                <CardTitle>Shu safargi natija</CardTitle>
                <div className="flex h-28 items-end gap-2">
                    {[{ label: "To'g'ri", value: correctCount, look: "bg-lime" }, { label: "Xato", value: incorrectCount, look: "bg-rose-500" }].map(item => {
                        const value = results.length ? (item.value / results.length) * 100 : 0;
                        return <div key={item.label} className="flex flex-1 flex-col items-center gap-1">
                            <div className="flex h-24 w-full items-end overflow-hidden rounded-lg bg-chip">
                                <div className={`w-full rounded-lg ${item.look}`} style={{ height: `${value}%` }}/>
                            </div>
                            <span className="text-[10px] font-bold text-muted">{item.label}</span>
                        </div>;
                    })}
                </div>
                <p className="mt-3 text-xs text-muted">Avval ma'nolarni ko'rib chiqing, keyin javobni o'zingiz yozing.</p>
            </Card>
        </aside>
    </div>;
}

function Queue({ icon, label, value, look }: { icon: string; label: string; value: number; look: string }) {
    return <div className="flex items-center gap-3 py-1.5">
        <Icon name={icon} size={26}/>
        <span className="flex-1 text-sm font-bold">{label}</span>
        <span className={`grid min-w-8 place-items-center rounded-full px-2 py-1 text-sm font-extrabold ${look}`}>{value}</span>
    </div>;
}
