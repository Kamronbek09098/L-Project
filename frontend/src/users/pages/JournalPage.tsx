import { Fragment, useEffect, useState } from "react";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import { primaryButton } from "../components/Modal";
import { Failure, Loading } from "../components/State";
import { Card, CardTitle, Notice, PageHead } from "../components/Ui";
import { aiErrorText, type Journal, type JournalEntry, type JournalFix, number } from "../me";

const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
const dayLabel = (date: string) => `${Number(date.slice(8, 10))}-${MONTHS[Number(date.slice(5, 7)) - 1]}`;

// Matndagi bo'laklarni ajratib ko'rsatadi
function Marked({ text, marks, look }: { text: string; marks: string[]; look: string }) {
    const list = marks.filter(Boolean).sort((a, b) => b.length - a.length);
    if (!list.length) return <>{text}</>;
    const pattern = new RegExp(`(${list.map(x => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "g");
    return <>{text.split(pattern).map((part, i) => list.includes(part) ? <mark key={i} className={`rounded px-0.5 ${look}`}>{part}</mark> : <Fragment key={i}>{part}</Fragment>)}</>;
}

function Check({ entry }: { entry: JournalEntry }) {
    const fixes: JournalFix[] = entry.fixes;
    return <div className="grid gap-5">
        <div className="grid gap-4 md:grid-cols-2">
            <Card>
                <p className="text-xs font-extrabold tracking-wider text-muted uppercase">{dayLabel(entry.date)} · Sizning matningiz</p>
                <p className="mt-3 text-[17px] leading-relaxed"><Marked text={entry.text} marks={fixes.map(x => x.wrong)} look="bg-rose-500/20 text-rose-400 line-through"/></p>
                <p className="mt-4 text-xs text-muted">{entry.words} so'z · {fixes.length} ta tuzatish</p>
            </Card>
            <Card className="border-lime/40">
                <p className="text-xs font-extrabold tracking-wider text-lime uppercase">AI Yor taklifi</p>
                <p className="mt-3 text-[17px] leading-relaxed"><Marked text={entry.corrected} marks={fixes.map(x => x.correct)} look="bg-emerald-500/20 text-emerald-400"/></p>
            </Card>
        </div>
        {fixes.length > 0 ? <div className="grid gap-3 md:grid-cols-3">
            {fixes.map((x, i) => <Card key={i}>
                <p className="font-extrabold"><span className="text-rose-400">{x.wrong}</span> → <span className="text-emerald-400">{x.correct}</span></p>
                <p className="mt-2 text-sm text-muted">{x.note}</p>
            </Card>)}
        </div> : <Notice tone="ok" text="Ajoyib! Matningizda xato topilmadi."/>}
    </div>;
}

export default function JournalPage() {
    const [journal, setJournal] = useState<Journal | null>(null);
    const [topic, setTopic] = useState("");
    const [text, setText] = useState("");
    const [shown, setShown] = useState<JournalEntry | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const load = () => api.get<Journal>("/journal").then(r => {
        setJournal(r.data);
        setTopic(old => old || r.data.topics[0]);
        setShown(old => old ?? r.data.items[0] ?? null);
    }).catch(e => setError(errorText(e)));

    useEffect(() => {
        load();
    }, []);

    const check = async () => {
        if (busy || text.trim().length < 10) {
            setNotice("Kamida bir-ikki gap yozing");
            return;
        }
        setBusy(true);
        setNotice("");
        try {
            const { data } = await api.post<JournalEntry>("/journal", { topic, text });
            setShown(data);
            setText("");
            window.dispatchEvent(new Event("tilyor:me"));
            load();
        } catch (e) {
            setNotice(aiErrorText(e, errorText(e)));
        } finally {
            setBusy(false);
        }
    };

    if (error) return <Failure text={error} retry={load}/>;
    if (!journal) return <Loading/>;

    const count = text.trim() ? text.trim().split(/\s+/).length : 0;

    return <div className="grid gap-5">
        <PageHead title="Kundalik" text="Har kuni 3–5 gap yozing — AI Yor xatolarni tushuntiradi"
                  right={<button type="button" onClick={check} disabled={busy} className={primaryButton}>{busy ? "Tekshirilmoqda…" : "Tekshirish"}</button>}/>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
            <div className="grid h-fit gap-5">
                <Card>
                    <div className="flex flex-wrap gap-2">
                        {journal.topics.map(x => <button key={x} type="button" onClick={() => setTopic(x)}
                                                         className={`h-9 cursor-pointer rounded-full px-4 text-sm font-bold ${topic === x ? "bg-lime text-navy" : "bg-chip text-muted hover:brightness-110"}`}>{x}</button>)}
                    </div>
                    <textarea value={text} onChange={e => setText(e.target.value.slice(0, 2000))}
                              placeholder="Today I went to… (inglizcha yozing)"
                              className="mt-4 min-h-36 w-full resize-y rounded-2xl border border-line bg-bg p-4 text-[17px] outline-none focus:border-lime"/>
                    <p className="mt-2 text-xs text-muted">{count} so'z</p>
                    <div className="mt-2"><Notice text={notice}/></div>
                </Card>

                {shown && <Check entry={shown}/>}
            </div>

            <div className="grid h-fit gap-5">
                <Card>
                    <CardTitle>Yozish streaki</CardTitle>
                    <div className="flex items-center gap-3">
                        <Icon name="flame" size={44}/>
                        <p className="text-[32px] font-extrabold">{journal.streak} <span className="text-base font-bold text-muted">kun</span></p>
                    </div>
                    <div className="mt-4 flex justify-between">
                        {journal.week.map(d => <span key={d.date} title={d.date}
                                                     className={`grid size-8 place-items-center rounded-full text-xs font-extrabold ${d.done ? "bg-lime text-navy" : "bg-chip text-muted"}`}>{Number(d.date.slice(8, 10))}</span>)}
                    </div>
                    <div className="mt-5 rounded-2xl bg-chip p-4">
                        <p className="text-[28px] font-extrabold">{number(journal.totalWords)}</p>
                        <p className="text-sm text-muted">jami yozilgan so'z</p>
                    </div>
                </Card>
                <Card>
                    <CardTitle>Oldingi yozuvlar</CardTitle>
                    {journal.items.length === 0 && <p className="text-sm text-muted">Birinchi yozuvingizni hozir yozing.</p>}
                    <div className="grid gap-1">
                        {journal.items.map(x => <button key={x.id} type="button" onClick={() => setShown(x)}
                                                        className={`cursor-pointer rounded-xl px-3 py-2 text-left ${shown?.id === x.id ? "bg-chip" : "hover:bg-chip/60"}`}>
                            <p className="text-xs font-bold text-muted">{dayLabel(x.date)} · {x.topic}</p>
                            <p className="truncate text-sm font-semibold">{x.text}</p>
                        </button>)}
                    </div>
                </Card>
            </div>
        </div>
    </div>;
}
