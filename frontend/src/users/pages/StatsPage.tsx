import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import { Failure, Loading } from "../components/State";
import { Bar, Card, CardTitle, PageHead } from "../components/Ui";
import { type ContentItem, type Course, type MeStats, type MyProfile, number, readDay, DAILY_GOAL } from "../me";

// Ko'nikmalar haqiqiy ma'lumotdan: kontent, gapirish natijalari, so'zlar va kurs darslari
function skills(stats: MeStats, course: Course | null, content: ContentItem[] | null) {
    const avg = (list: number[]) => list.length ? Math.round(list.reduce((s, x) => s + x, 0) / list.length) : null;
    const part = (types: string[]) => content ? avg(content.filter(x => types.includes(x.type)).map(x => x.progress)) : null;
    let speaking: number[] = [];
    try { speaking = Object.values(JSON.parse(localStorage.getItem("tilyor.speaking") || "{}") as Record<string, number[]>).flat(); } catch { /* bo'sh */ }
    const lessons = course?.units.flatMap(u => u.lessons) ?? [];
    return [
        { label: "Tinglash", value: part(["podcast", "video"]), hint: "podkast va videolar" },
        { label: "Gapirish", value: avg(speaking), hint: "talaffuz aniqligi" },
        { label: "O'qish", value: part(["article", "book"]), hint: "maqola va kitoblar" },
        { label: "Lug'at", value: stats.words.total ? Math.round((stats.words.mastered / stats.words.total) * 100) : null, hint: "o'rganilgan so'zlar" },
        { label: "Grammatika", value: lessons.length ? Math.round((lessons.filter(l => l.status === "done").length / lessons.length) * 100) : null, hint: "kurs darslari" },
    ];
}

const PERIODS = [{ days: 7, label: "7 kun" }, { days: 30, label: "30 kun" }, { days: 365, label: "Yil" }];
const CEFR = ["A1", "A2", "B1", "B2", "C1", "C2"];

export default function StatsPage() {
    const [stats, setStats] = useState<MeStats | null>(null);
    const [mine, setMine] = useState<MyProfile | null>(null);
    const [period, setPeriod] = useState(30);
    const [course, setCourse] = useState<Course | null>(null);
    const [content, setContent] = useState<ContentItem[] | null>(null);
    const [error, setError] = useState("");
    const [reload, setReload] = useState(0);

    useEffect(() => {
        setError("");
        api.get<MeStats>("/me/stats").then(r => setStats(r.data)).catch(e => setError(errorText(e)));
        api.get<MyProfile>("/profile/me").then(r => setMine(r.data)).catch(() => {});
        api.get<Course>("/course").then(r => setCourse(r.data)).catch(() => {});
        api.get<ContentItem[]>("/content").then(r => setContent(r.data)).catch(() => {});
    }, [reload]);

    if (error) return <Failure text={error} retry={() => setReload(reload + 1)}/>;
    if (!stats) return <Loading/>;

    const { words } = stats;
    const pct = (value: number) => Math.round((value / Math.max(1, words.total)) * 100);
    const winRate = Math.round((stats.duels.won / Math.max(1, stats.duels.total)) * 100);
    const max = Math.max(1, ...stats.dictionaries.map(d => d.new + d.learning + d.mastered));
    const day = readDay();

    return <div className="flex flex-col gap-5">
        <PageHead title="Statistika" text="Barcha vaqt davomida"
                  right={<Link to="/progress" className="flex h-11 items-center rounded-2xl border border-line bg-card px-4 text-sm font-extrabold hover:bg-chip">So'zlar holati →</Link>}/>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Big icon="flame" value={`${stats.streak} kun`} label="streak"/>
            <Big icon="bookstack" value={number(words.total)} label="kuzatilayotgan so'z"/>
            <Big icon="check" value={`${pct(words.mastered)}%`} label="o'rganilgan"/>
            <Big icon="star3" value={number(stats.totalXp)} label={`XP · bu hafta ${number(stats.weeklyXp)}`}/>
        </div>

        <Card>
            <div className="mb-4 flex flex-wrap items-center gap-3">
                <CardTitle>Kunlik faollik (XP)</CardTitle>
                <div className="ml-auto flex w-fit gap-1 rounded-2xl bg-chip p-1">
                    {PERIODS.map(p => <button key={p.days} onClick={() => setPeriod(p.days)}
                                              className={`rounded-xl px-3 py-1.5 text-sm font-bold ${period === p.days ? "bg-lime text-navy" : "text-muted hover:text-ink"}`}>{p.label}</button>)}
                </div>
            </div>
            <Activity activity={mine?.activity ?? []} days={period}/>
        </Card>

        <Card>
            <CardTitle>Lug'atlar bo'yicha so'zlar</CardTitle>
            {stats.dictionaries.length === 0 && <p className="text-sm text-muted">Hali so'z qo'shilmagan. <Link to="/words" className="font-bold text-accent">Lug'atni oching →</Link></p>}
            {stats.dictionaries.length > 0 && <div className="flex h-52 items-end gap-3 overflow-x-auto pb-1">
                {stats.dictionaries.map(d => {
                    const total = d.new + d.learning + d.mastered;
                    return <div key={d.id} className="flex min-w-16 flex-1 flex-col items-center gap-2">
                        <span className="text-xs font-extrabold">{total}</span>
                        <div className="flex w-full flex-col-reverse overflow-hidden rounded-xl bg-chip" style={{ height: `${Math.max(8, (total / max) * 150)}px` }}>
                            <div className="bg-lime" style={{ height: `${(d.mastered / Math.max(1, total)) * 100}%` }}/>
                            <div className="bg-sky-400" style={{ height: `${(d.learning / Math.max(1, total)) * 100}%` }}/>
                            <div className="bg-violet" style={{ height: `${(d.new / Math.max(1, total)) * 100}%` }}/>
                        </div>
                        <span className="w-full truncate text-center text-xs text-muted" title={d.title}>{d.title}</span>
                    </div>;
                })}
            </div>}
            <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted">
                <span className="flex items-center gap-1.5"><i className="size-2.5 rounded-full bg-violet"/>Yangi</span>
                <span className="flex items-center gap-1.5"><i className="size-2.5 rounded-full bg-sky-400"/>O'rganyapman</span>
                <span className="flex items-center gap-1.5"><i className="size-2.5 rounded-full bg-lime"/>O'rgandim</span>
            </div>
        </Card>

        <div className="grid gap-5 lg:grid-cols-2">
            <Card>
                <CardTitle>So'zlar holati</CardTitle>
                <Skill label="Yangi" value={pct(words.new)} count={words.new} look="bg-violet"/>
                <Skill label="O'rganyapman" value={pct(words.learning)} count={words.learning} look="bg-sky-400"/>
                <Skill label="O'rgandim" value={pct(words.mastered)} count={words.mastered} look="bg-lime"/>
                <Skill label={`Bugungi maqsad (${DAILY_GOAL} XP)`} value={Math.round((day.xp / DAILY_GOAL) * 100)} count={day.xp} look="bg-amber-400"/>
            </Card>
            <Card>
                <CardTitle>Faollik</CardTitle>
                <div className="grid grid-cols-2 gap-3">
                    <Small icon="gamepad" value={`${stats.duels.won} / ${stats.duels.total}`} label={`duel g'alabasi · ${winRate}%`}/>
                    <Small icon="bookstack" value={String(stats.lists)} label={`ro'yxat · ${stats.categories} kategoriya`}/>
                    <Small icon="openbook" value={number(stats.listWords)} label="ro'yxatlardagi so'z"/>
                    <Small icon="cup" value={number(stats.weeklyXp)} label="bu haftalik XP"/>
                </div>
            </Card>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
        <Card>
            <CardTitle>Ko'nikmalar</CardTitle>
            {skills(stats, course, content).map(s => <div key={s.label} className="mb-3 last:mb-0">
                <p className="mb-1.5 flex justify-between text-sm font-bold">
                    <span>{s.label} <span className="font-normal text-muted">· {s.hint}</span></span>
                    <span>{s.value === null ? "—" : `${s.value}%`}</span>
                </p>
                <Bar value={s.value ?? 0} className="bg-lime"/>
            </div>)}
        </Card>

        {mine && <Card>
            <CardTitle>CEFR yo'li</CardTitle>
            <div className="mt-2 flex items-center">
                {CEFR.map((level, i) => {
                    const at = Math.max(0, CEFR.indexOf(mine.profile.level));
                    return <div key={level} className="flex flex-1 items-center last:flex-none">
                        <span className={`grid size-10 place-items-center rounded-full text-xs font-extrabold ${i < at ? "bg-lime text-navy" : i === at ? "bg-violet text-white ring-4 ring-violet/30" : "bg-chip text-muted"}`}>{level}</span>
                        {i < CEFR.length - 1 && <i className={`mx-1 h-1 flex-1 rounded-full ${i < at ? "bg-lime" : "bg-chip"}`}/>}
                    </div>;
                })}
            </div>
            <p className="mt-3 text-sm text-muted">Hozirgi daraja: <b className="text-ink">{mine.profile.level}</b>
                {CEFR.indexOf(mine.profile.level) < CEFR.length - 1 && <> · keyingisi {CEFR[CEFR.indexOf(mine.profile.level) + 1]}</>}</p>
        </Card>}
        </div>
    </div>;
}

function Activity({ activity, days }: { activity: MyProfile["activity"]; days: number }) {
    const map = new Map(activity.map(x => [x.date, x.xp]));
    const list: { date: string; xp: number }[] = [];
    for (let i = days - 1; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = d.toISOString().slice(0, 10);
        list.push({ date: key, xp: map.get(key) ?? 0 });
    }
    const max = Math.max(1, ...list.map(x => x.xp));
    const total = list.reduce((s, x) => s + x.xp, 0);
    return <>
        <div className="flex h-40 items-end gap-[2px]">
            {list.map(x => <div key={x.date} title={`${x.date} · ${x.xp} XP`}
                                className={`flex-1 rounded-t-md ${x.xp ? "bg-violet" : "bg-chip"}`}
                                style={{ height: `${Math.max(4, (x.xp / max) * 100)}%` }}/>)}
        </div>
        <p className="mt-3 text-xs text-muted">Jami {number(total)} XP · faol kunlar: {list.filter(x => x.xp).length} / {days}</p>
    </>;
}

function Big({ icon, value, label }: { icon: string; value: string; label: string }) {
    return <div className="flex items-center gap-3 rounded-[20px] border border-line bg-card p-4">
        <Icon name={icon} size={44}/>
        <div className="min-w-0"><p className="truncate text-2xl font-extrabold">{value}</p><p className="truncate text-xs text-muted">{label}</p></div>
    </div>;
}

function Small({ icon, value, label }: { icon: string; value: string; label: string }) {
    return <div className="flex items-center gap-3 rounded-2xl bg-chip p-3">
        <Icon name={icon} size={32}/>
        <div className="min-w-0"><p className="font-extrabold">{value}</p><p className="truncate text-xs text-muted">{label}</p></div>
    </div>;
}

function Skill({ label, value, count, look }: { label: string; value: number; count: number; look: string }) {
    return <div className="mb-3">
        <p className="mb-1.5 flex justify-between text-sm font-bold"><span>{label}</span><span>{count} · {Math.min(100, value)}%</span></p>
        <Bar value={value} className={look}/>
    </div>;
}
