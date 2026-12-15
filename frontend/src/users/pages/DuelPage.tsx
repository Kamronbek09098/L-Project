import { type FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import { useMe } from "../components/MeProvider";
import { Field, ghostButton, inputClass, primaryButton } from "../components/Modal";
import { Failure, Loading } from "../components/State";
import { Avatar, Card, CardTitle, Notice, PageHead } from "../components/Ui";
import { type Duel, fullName, type PublicUser, type Question, readDay } from "../me";
import type { Dictionary } from "../types";
import { duelText } from "./TodayPage";

const SECONDS = 15;

type Play = { duel: Duel; questions: Question[]; index: number; answers: number[]; left: number };
type Done = { duel: Duel; score: number; total: number; correct: number[]; answers: number[]; questions: Question[] };

export default function DuelPage() {
    const { me, refresh } = useMe();
    const [duels, setDuels] = useState<Duel[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [busy, setBusy] = useState<number | null>(null);
    const [reload, setReload] = useState(0);
    const [play, setPlay] = useState<Play | null>(null);
    const [done, setDone] = useState<Done | null>(null);

    useEffect(() => {
        setError("");
        api.get<Duel[]>("/duels/get-all")
            .then(r => setDuels(r.data))
            .catch(e => setError(errorText(e)))
            .finally(() => setLoading(false));
    }, [reload]);

    const respond = async (duel: Duel, accept: boolean) => {
        setBusy(duel.id);
        setNotice("");
        try {
            await api.post(`/duels/respond/${duel.id}`, { accept });
            setReload(reload + 1);
        } catch (e) {
            setNotice(errorText(e));
        } finally {
            setBusy(null);
        }
    };

    const start = async (duel: Duel) => {
        setBusy(duel.id);
        setNotice("");
        try {
            const { data } = await api.get<Question[]>(`/duels/questions/${duel.id}`);
            setDone(null);
            setPlay({ duel, questions: data, index: 0, answers: [], left: SECONDS });
        } catch (e) {
            setNotice(errorText(e));
        } finally {
            setBusy(null);
        }
    };

    const answer = (option: number) => {
        if (!play) return;
        const answers = [...play.answers, option];
        if (answers.length < play.questions.length) {
            setPlay({ ...play, answers, index: play.index + 1, left: SECONDS });
            return;
        }
        setPlay({ ...play, answers });
        api.post<{ score: number; total: number; correct: number[]; duel: Duel }>(`/duels/submit/${play.duel.id}`, { answers })
            .then(({ data }) => {
                setDone({ duel: data.duel, score: data.score, total: data.total, correct: data.correct, answers, questions: play.questions });
                setPlay(null);
                const day = readDay();
                if (!day.done.includes("duel")) {
                    day.done.push("duel");
                    localStorage.setItem("tilyor.day", JSON.stringify(day));
                }
                refresh();
                setReload(r => r + 1);
            })
            .catch(e => {
                setNotice(errorText(e));
                setPlay(null);
            });
    };

    useEffect(() => {
        if (!play || play.answers.length >= play.questions.length) return;
        if (play.left <= 0) {
            answer(-1);
            return;
        }
        const timer = setTimeout(() => setPlay(p => p && { ...p, left: p.left - 1 }), 1000);
        return () => clearTimeout(timer);
    }, [play]);

    if (play && me) {
        const q = play.questions[play.index];
        return <div className="grid gap-5 xl:grid-cols-[1fr_290px]">
            <div className="flex min-w-0 flex-col gap-5">
                <Banner me={me.user} rival={play.duel.rival} left={`${play.index + 1} / ${play.questions.length} · 0:${String(play.left).padStart(2, "0")}`}
                        myScore={null} rivalScore={null}/>
                {q && play.answers.length < play.questions.length
                    ? <Card className="animate-pop flex flex-col items-center gap-6 py-8" key={play.index}>
                        <p className="text-xs font-extrabold tracking-widest text-violet uppercase dark:text-[#C4BCFF]">Tarjimasini toping</p>
                        <p className="text-4xl font-extrabold break-all">"{q.word}"</p>
                        <div className="grid w-full max-w-2xl gap-3 sm:grid-cols-2">
                            {q.options.map((o, i) => <button key={i} type="button" onClick={() => answer(i)}
                                                             className="min-h-14 cursor-pointer rounded-2xl border-2 border-line px-4 py-3 font-extrabold transition hover:border-lime">{o}</button>)}
                        </div>
                    </Card>
                    : <Loading text="Natija hisoblanmoqda…"/>}
            </div>
            <aside className="flex flex-col gap-5">
                <Card>
                    <CardTitle>Raundlar</CardTitle>
                    <div className="grid grid-cols-5 gap-2">
                        {play.questions.map((_, i) => <span key={i} className={`grid h-9 place-items-center rounded-lg text-sm font-extrabold ${i < play.answers.length ? "bg-violet/25" : i === play.index ? "bg-lime/30" : "bg-chip"}`}>
                            {i < play.answers.length ? (play.answers[i] < 0 ? "–" : "•") : i + 1}
                        </span>)}
                    </div>
                    <p className="mt-3 text-xs text-muted">To'g'ri javoblar o'yin tugagach ko'rsatiladi</p>
                </Card>
                <Card className="flex items-center gap-3">
                    <Icon name="trophy" size={40}/>
                    <div><p className="font-extrabold">G'alaba: +40 XP</p><p className="text-xs text-muted">o'yin 10 XP + g'alaba 30 XP</p></div>
                </Card>
            </aside>
        </div>;
    }

    const incoming = duels.filter(d => d.status === "pending" && d.me === "opponent");
    const turn = duels.filter(d => d.status === "active" && d.myScore === null);
    const rest = duels.filter(d => !incoming.includes(d) && !turn.includes(d));

    return <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <div className="flex min-w-0 flex-col gap-5">
            <PageHead title="Jonli duel" text="Do'stingizni chaqiring — ikkalangizga bir xil savollar beriladi"
                      right={<Link to="/games" className="text-sm font-extrabold text-accent">← O'yinlarga</Link>}/>
            <Notice text={notice}/>

            {done && me && <div className="flex flex-col gap-4">
                <Banner me={me.user} rival={done.duel.rival} left={done.duel.status === "finished" ? duelText(done.duel, me.user.id) : "Raqib o'ynashi kutilmoqda"}
                        myScore={done.score} rivalScore={done.duel.rivalScore}/>
                <Card>
                    <CardTitle right={<span className="font-extrabold">{done.score} / {done.total}</span>}>Sizning javoblaringiz</CardTitle>
                    <ul className="flex flex-col gap-2">
                        {done.questions.map((q, i) => {
                            const ok = done.answers[i] === done.correct[i];
                            return <li key={i} className="flex flex-wrap items-center gap-2 text-sm">
                                <span className={`grid size-6 place-items-center rounded-full text-xs font-extrabold ${ok ? "bg-emerald-500/20 text-emerald-500" : "bg-rose-500/20 text-rose-500"}`}>{ok ? "✓" : "✗"}</span>
                                <b>{q.word}</b> — {q.options[done.correct[i]]}
                                {!ok && done.answers[i] >= 0 && <span className="text-muted line-through">{q.options[done.answers[i]]}</span>}
                            </li>;
                        })}
                    </ul>
                </Card>
            </div>}

            {loading && <Loading/>}
            {error && <Failure text={error} retry={() => setReload(reload + 1)}/>}

            {[...incoming, ...turn].map(d => <Card key={d.id} className="flex flex-wrap items-center gap-4 border-lime/60">
                <Avatar user={d.rival} size={48}/>
                <div className="min-w-0 flex-1">
                    <p className="font-extrabold">{fullName(d.rival)}</p>
                    <p className="text-sm text-muted">{duelText(d, me?.user.id)} · {d.questionCount} savol{d.dictionary && ` · ${d.dictionary.title}`}</p>
                </div>
                {d.status === "pending"
                    ? <div className="flex gap-2">
                        <button type="button" disabled={busy === d.id} onClick={() => respond(d, false)} className={ghostButton}>Rad etish</button>
                        <button type="button" disabled={busy === d.id} onClick={() => respond(d, true)} className={primaryButton}>Qabul qilish</button>
                    </div>
                    : <button type="button" disabled={busy === d.id} onClick={() => start(d)} className={primaryButton}>▶ O'ynash</button>}
            </Card>)}

            {!loading && <Card>
                <CardTitle>Duellar tarixi</CardTitle>
                {rest.length === 0 && <p className="text-sm text-muted">Hali duel yo'q</p>}
                <ul className="flex flex-col divide-y divide-line">
                    {rest.map(d => {
                        const win = d.status === "finished" && d.winnerId === me?.user.id;
                        const lose = d.status === "finished" && d.winnerId !== null && !win;
                        return <li key={d.id} className="flex items-center gap-3 py-3">
                            <Avatar user={d.rival} size={38}/>
                            <span className="min-w-0 flex-1">
                                <span className="block truncate font-extrabold">{fullName(d.rival)}</span>
                                <span className="block text-sm text-muted">{duelText(d, me?.user.id)}</span>
                            </span>
                            <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${win ? "bg-emerald-500/15 text-emerald-500" : lose ? "bg-rose-500/15 text-rose-500" : "bg-chip text-muted"}`}>
                                {d.status === "finished" ? `${d.myScore} : ${d.rivalScore}` : d.status === "declined" ? "rad etildi" : "kutilmoqda"}
                            </span>
                        </li>;
                    })}
                </ul>
            </Card>}
        </div>

        <aside className="flex flex-col gap-5">
            <Challenge onCreated={() => setReload(reload + 1)}/>
        </aside>
    </div>;
}

function Banner({ me, rival, left, myScore, rivalScore }: { me: PublicUser; rival: PublicUser; left: string; myScore: number | null; rivalScore: number | null }) {
    return <section className="flex items-center gap-3 rounded-[22px] bg-gradient-to-r from-[#3B2FD0] via-[#7C3AED] to-[#E11D48] p-4 text-white sm:p-5">
        <Avatar user={me} size={52} ring/>
        <div className="min-w-0 flex-1">
            <p className="truncate font-extrabold">{me.firstName} (siz)</p>
            {myScore !== null && <p className="text-2xl font-extrabold text-lime">{myScore}</p>}
        </div>
        <div className="flex flex-col items-center text-center">
            <Icon name="gamepad" size={40}/>
            <span className="text-xs font-bold">{left}</span>
        </div>
        <div className="min-w-0 flex-1 text-right">
            <p className="truncate font-extrabold">{fullName(rival)}</p>
            {rivalScore !== null && <p className="text-2xl font-extrabold text-rose-200">{rivalScore}</p>}
        </div>
        <Avatar user={rival} size={52}/>
    </section>;
}

function Challenge({ onCreated }: { onCreated: () => void }) {
    const [text, setText] = useState("");
    const [found, setFound] = useState<PublicUser[]>([]);
    const [rival, setRival] = useState<PublicUser | null>(null);
    const [dictionaries, setDictionaries] = useState<Dictionary[]>([]);
    const [dictionaryId, setDictionaryId] = useState("");
    const [count, setCount] = useState(10);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [ok, setOk] = useState("");

    useEffect(() => {
        api.get<Dictionary[]>("/dictionaries/get-all").then(r => setDictionaries(r.data)).catch(() => undefined);
    }, []);

    useEffect(() => {
        if (rival || text.trim().length < 2) {
            setFound([]);
            return;
        }
        const timer = setTimeout(() => {
            api.get<PublicUser[]>("/users/search", { params: { q: text.trim() } }).then(r => setFound(r.data)).catch(() => setFound([]));
        }, 300);
        return () => clearTimeout(timer);
    }, [text, rival]);

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        const login = rival?.username ?? text.trim();
        if (!login) {
            setError("Raqib loginini kiriting");
            return;
        }
        setSaving(true);
        setError("");
        setOk("");
        try {
            await api.post("/duels/create", { opponent: login, dictionaryId: dictionaryId ? Number(dictionaryId) : undefined, questionCount: count });
            setOk("Chaqiruv yuborildi! Raqib qabul qilgach o'ynay olasiz.");
            setRival(null);
            setText("");
            onCreated();
        } catch (e) {
            setError(errorText(e));
        } finally {
            setSaving(false);
        }
    };

    return <Card>
        <CardTitle>Duelga chaqirish</CardTitle>
        <form onSubmit={submit} className="flex flex-col gap-4">
            <Field label="Raqib">
                {rival
                    ? <span className="flex h-12 items-center gap-3 rounded-2xl border border-lime bg-bg px-3">
                        <Avatar user={rival} size={30}/><span className="min-w-0 flex-1 truncate font-bold">{fullName(rival)} <span className="text-muted">@{rival.username}</span></span>
                        <button type="button" onClick={() => setRival(null)} aria-label="Bekor qilish" className="cursor-pointer px-2 font-bold">×</button>
                    </span>
                    : <input value={text} onChange={e => setText(e.target.value)} placeholder="Login yoki ism…" className={inputClass}/>}
            </Field>
            {found.length > 0 && <ul className="-mt-2 flex flex-col rounded-2xl border border-line p-1">
                {found.map(u => <li key={u.id}>
                    <button type="button" onClick={() => setRival(u)} className="flex w-full cursor-pointer items-center gap-3 rounded-xl p-2 text-left hover:bg-chip">
                        <Avatar user={u} size={30}/><span className="min-w-0 flex-1 truncate text-sm font-bold">{fullName(u)} <span className="text-muted">@{u.username}</span></span>
                    </button>
                </li>)}
            </ul>}
            <Field label="Lug'at">
                <select value={dictionaryId} onChange={e => setDictionaryId(e.target.value)} className={inputClass}>
                    <option value="">Barcha lug'atlar</option>
                    {dictionaries.map(d => <option key={d.id} value={d.id}>{d.title}</option>)}
                </select>
            </Field>
            <Field label={`Savollar soni: ${count}`}>
                <input type="range" min={5} max={20} value={count} onChange={e => setCount(Number(e.target.value))} className="accent-lime"/>
            </Field>
            <Notice text={error}/>
            <Notice text={ok} tone="ok"/>
            <button type="submit" disabled={saving} className={primaryButton}>{saving ? "Yuborilmoqda…" : "Chaqirish"}</button>
        </form>
    </Card>;
}
