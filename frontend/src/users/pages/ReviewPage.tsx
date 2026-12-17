import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import { primaryButton } from "../components/Modal";
import SayCheck from "../components/SayCheck";
import { Empty, Failure, Loading } from "../components/State";
import { Bar, Card, CardTitle, Notice, PageHead } from "../components/Ui";
import { awardXp, type MeStats, type Question } from "../me";
import type { LearningStatus } from "../types";

type Grade = "again" | "hard" | "good" | "easy";

const GRADES: { key: Grade; label: string; hint: string; status: LearningStatus; look: string }[] = [
    { key: "again", label: "Unutdim", hint: "yana ko'raman", status: "learning", look: "border-rose-500/60 hover:bg-rose-500/10" },
    { key: "hard", label: "Qiyin", hint: "o'rganyapman", status: "learning", look: "border-orange-500/60 hover:bg-orange-500/10" },
    { key: "good", label: "Yaxshi", hint: "o'rganyapman", status: "learning", look: "border-emerald-500/60 hover:bg-emerald-500/10" },
    { key: "easy", label: "Oson", hint: "o'rgandim", status: "mastered", look: "border-sky-500/60 hover:bg-sky-500/10" },
];

const XP: Record<Grade, number> = { again: 1, hard: 1, good: 2, easy: 3 };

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
    const [fresh, setFresh] = useState(false);
    const [index, setIndex] = useState(0);
    const [shown, setShown] = useState(false);
    const [grades, setGrades] = useState<Grade[]>([]);
    const [stats, setStats] = useState<MeStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [round, setRound] = useState(0);
    const [earned, setEarned] = useState<number | null>(null);

    useEffect(() => {
        let active = true;
        setLoading(true);
        setError("");
        setIndex(0);
        setGrades([]);
        setShown(false);
        setEarned(null);
        api.get<MeStats>("/me/stats").then(r => active && setStats(r.data)).catch(() => undefined);
        api.get<Question[]>("/quiz/questions", { params: { source: "learning", count: 20 } })
            .then(async r => {
                if (r.data.length > 0) {
                    return { list: r.data, fresh: false };
                }
                const next = await api.get<Question[]>("/quiz/questions", { params: { source: "dictionary", count: 10 } });
                return { list: next.data, fresh: true };
            })
            .then(result => {
                if (active) {
                    setQuestions(result.list);
                    setFresh(result.fresh);
                }
            })
            .catch(e => active && setError(errorText(e)))
            .finally(() => active && setLoading(false));
        return () => {
            active = false;
        };
    }, [round]);

    const current = questions[index];
    const finished = questions.length > 0 && index >= questions.length;

    const grade = async (choice: (typeof GRADES)[number]) => {
        if (!current || busy) return;
        setBusy(true);
        setNotice("");
        try {
            await api.put("/word-progress/set", { wordId: current.wordId, status: choice.status });
            const next = [...grades, choice.key];
            setGrades(next);
            setShown(false);
            setIndex(index + 1);
            if (index + 1 >= questions.length) {
                const xp = Math.min(50, next.reduce((sum, g) => sum + XP[g], 0));
                setEarned(xp);
                await awardXp(xp, "review", "review");
            }
        } catch (e) {
            setNotice(errorText(e));
        } finally {
            setBusy(false);
        }
    };

    useEffect(() => {
        const keys = (event: KeyboardEvent) => {
            if (!current || finished || (event.target as HTMLElement).tagName === "INPUT") return;
            if (!shown && (event.key === " " || event.key === "Enter")) {
                event.preventDefault();
                setShown(true);
            } else if (shown && ["1", "2", "3", "4"].includes(event.key)) {
                void grade(GRADES[Number(event.key) - 1]);
            }
        };
        window.addEventListener("keydown", keys);
        return () => window.removeEventListener("keydown", keys);
    });

    const count = (g: Grade) => grades.filter(x => x === g).length;
    const progress = questions.length ? (Math.min(index, questions.length) / questions.length) * 100 : 0;

    return <div className="grid gap-5 xl:grid-cols-[1fr_290px]">
        <div className="flex min-w-0 flex-col gap-5">
            <PageHead title="Takrorlash"
                      text={fresh ? "O'rganilayotgan so'z yo'q — lug'atdan yangi so'zlar" : `O'rganilayotgan so'zlar · bugun ${questions.length} ta`}
                      right={questions.length > 0 && <span className="font-extrabold">{Math.min(index + 1, questions.length)} / {questions.length}</span>}/>
            <Bar value={progress}/>

            {loading && <Loading/>}
            {error && <Failure text={error} retry={() => setRound(round + 1)}/>}
            {!loading && !error && questions.length === 0 &&
                <Empty icon="bookstack" title="Takrorlash uchun so'z yo'q" text={`Lug'atdan so'zlarni "O'rganyapman" holatiga qo'shing yoki so'z ro'yxati tuzing.`}/>}

            {!loading && current && <>
                <section className="animate-pop grid overflow-hidden rounded-[22px] border border-line bg-card md:grid-cols-2" key={current.wordId}>
                    <div className="relative grid min-h-56 place-items-center md:min-h-90 bg-gradient-to-br from-[#3B2FD0] via-[#5B3FE8] to-[#9B4DFF] text-white">
                        <span className="absolute top-4 left-4 rounded-full bg-navy/50 px-3 py-1 text-xs font-extrabold">{fresh ? "Yangi" : "Takrorlash"}</span>
                        <span className="text-[120px] leading-none font-extrabold opacity-90 drop-shadow-xl">{current.word.slice(0, 1).toUpperCase()}</span>
                    </div>
                    <div className="flex flex-col justify-center gap-4 p-6 md:px-8">
                        <div>
                            <p className="text-[44px] leading-tight font-bold break-words">{current.word}</p>
                            <button type="button" onClick={() => speak(current.word)} className="mt-2 cursor-pointer text-sm font-bold text-muted hover:text-ink">🔊 Talaffuz</button>
                        </div>
                        <SayCheck word={current.word}/>
                        {shown
                            ? <p className="animate-pop rounded-2xl bg-chip px-4 py-3 text-xl font-extrabold">{current.options[current.answer ?? 0]}</p>
                            : <button type="button" onClick={() => setShown(true)} className={primaryButton}>Javobni ko'rish</button>}
                    </div>
                </section>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {GRADES.map((g, i) => <button key={g.key} type="button" disabled={!shown || busy} onClick={() => grade(g)}
                                                  className={`flex cursor-pointer flex-col items-center gap-1 rounded-[18px] border-2 bg-card py-6 transition disabled:cursor-not-allowed disabled:opacity-40 ${g.look}`}>
                        <span className="font-extrabold">{g.label}</span>
                        <span className="text-xs text-muted">{i + 1} · {g.hint}</span>
                    </button>)}
                </div>
                <Notice text={notice}/>
            </>}

            {finished && <Card className="animate-pop flex flex-col items-center gap-3 py-10 text-center">
                <Icon name="trophy" size={80}/>
                <h2 className="text-2xl font-extrabold">Takrorlash tugadi!</h2>
                <p className="text-muted">{questions.length} ta so'z · {count("easy")} ta o'rganildi{earned !== null && ` · +${earned} XP`}</p>
                <div className="flex flex-wrap justify-center gap-3">
                    <button type="button" onClick={() => setRound(round + 1)} className={primaryButton}>Yana takrorlash</button>
                    <Link to="/games" className="flex h-11 items-center rounded-2xl border border-line px-5 font-bold hover:bg-chip">O'yinlarga</Link>
                </div>
            </Card>}
        </div>

        <aside className="flex flex-col gap-5">
            <Card>
                <CardTitle>Bugungi navbat</CardTitle>
                <Queue icon="new" label="Yangi" value={stats?.words.new ?? 0} look="bg-sky-500/15 text-sky-500"/>
                <Queue icon="refresh" label="O'rganyapman" value={stats?.words.learning ?? 0} look="bg-orange-500/15 text-orange-500"/>
                <Queue icon="warning" label="Qiyin (shu safar)" value={count("again") + count("hard")} look="bg-rose-500/15 text-rose-500"/>
            </Card>
            <Card>
                <CardTitle>Shu safargi natija</CardTitle>
                <div className="flex h-28 items-end gap-2">
                    {GRADES.map(g => {
                        const value = grades.length ? (count(g.key) / grades.length) * 100 : 0;
                        return <div key={g.key} className="flex flex-1 flex-col items-center gap-1">
                            <div className="flex h-24 w-full items-end overflow-hidden rounded-lg bg-chip">
                                <div className={`w-full rounded-lg ${g.key === "easy" ? "bg-lime" : "bg-violet"}`} style={{ height: `${value}%` }}/>
                            </div>
                            <span className="text-[10px] font-bold text-muted">{g.label}</span>
                        </div>;
                    })}
                </div>
                <p className="mt-3 text-xs text-muted">Bo'sh joy — javobni ko'rish, 1–4 — baho</p>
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
