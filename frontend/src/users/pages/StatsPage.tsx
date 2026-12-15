import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import { Failure, Loading } from "../components/State";
import { Bar, Card, CardTitle, PageHead } from "../components/Ui";
import { type MeStats, number, readDay, DAILY_GOAL } from "../me";

export default function StatsPage() {
    const [stats, setStats] = useState<MeStats | null>(null);
    const [error, setError] = useState("");
    const [reload, setReload] = useState(0);

    useEffect(() => {
        setError("");
        api.get<MeStats>("/me/stats").then(r => setStats(r.data)).catch(e => setError(errorText(e)));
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
    </div>;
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
