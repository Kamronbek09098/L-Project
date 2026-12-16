import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import { ghostButton, primaryButton } from "../components/Modal";
import { Failure, Loading } from "../components/State";
import { Avatar, Bar, Card, CardTitle } from "../components/Ui";
import { fullName, GOALS, leagueName, type Me, type MyProfile, number, type ProfileSummary, type Badge } from "../me";

const WORD_GOAL = 2000;

export function Stats({ summary, compact = false }: { summary: ProfileSummary; compact?: boolean }) {
    const items = [
        { value: summary.streak, label: "kun streak", icon: "flame" },
        { value: number(summary.totalXp), label: "XP", icon: "gem" },
        { value: number(summary.words), label: "so'z", icon: "book" },
        { value: summary.league ? leagueName(summary.league.title).replace(/ liga$/i, "") : "—", label: summary.rank ? `liga · ${summary.rank}-o'rin` : "liga", icon: "trophy" },
        { value: summary.duels.won, label: "duel g'alaba", icon: "gamepad" },
    ];
    return <div className={`grid grid-cols-2 gap-3 sm:grid-cols-3 ${compact ? "2xl:grid-cols-5" : "lg:grid-cols-5"}`}>
        {items.map(x => <Card key={x.label} className="flex items-center gap-3 p-4">
            <Icon name={x.icon} size={36}/>
            <div className="min-w-0">
                <p className="truncate text-[24px] leading-tight font-extrabold">{x.value}</p>
                <p className="truncate text-xs text-muted">{x.label}</p>
            </div>
        </Card>)}
    </div>;
}

export function Badges({ badges, all }: { badges: Badge[]; all: boolean }) {
    const list = all ? badges : badges.filter(x => x.done);
    if (!list.length) return <p className="text-sm text-muted">Hali nishon yo'q — birinchi darsni tugating!</p>;
    return <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        {list.map(b => <div key={b.id} className={`flex flex-col items-center gap-2 rounded-2xl bg-chip p-3 text-center ${b.done ? "" : "opacity-40 grayscale"}`} title={b.done ? "Olingan" : "Hali olinmagan"}>
            <Icon name={b.icon} size={44}/>
            <span className="text-xs font-bold">{b.title}</span>
        </div>)}
    </div>;
}

// So'nggi 20 hafta: har katak bir kun, rang XP ga qarab
function Heatmap({ activity }: { activity: MyProfile["activity"] }) {
    const map = new Map(activity.map(x => [x.date, x.xp]));
    const end = new Date();
    const days = [...Array(140)].map((_, i) => {
        const day = new Date(end);
        day.setDate(end.getDate() - (139 - i));
        const key = day.toLocaleDateString("sv-SE", { timeZone: "Asia/Tashkent" });
        return { key, xp: map.get(key) ?? 0 };
    });
    const look = (xp: number) => xp === 0 ? "bg-chip" : xp < 10 ? "bg-lime/30" : xp < 25 ? "bg-lime/55" : xp < 50 ? "bg-lime/80" : "bg-lime";
    return <div>
        <div className="grid grid-flow-col grid-rows-7 gap-1">
            {days.map(d => <span key={d.key} title={`${d.key}: ${d.xp} XP`} className={`aspect-square rounded-[4px] ${look(d.xp)}`}/>)}
        </div>
        <div className="mt-3 flex items-center justify-end gap-1.5 text-[11px] text-muted">
            Kam {["bg-chip", "bg-lime/30", "bg-lime/55", "bg-lime/80", "bg-lime"].map(x => <span key={x} className={`size-3 rounded-[3px] ${x}`}/>)} Ko'p
        </div>
    </div>;
}

export default function ProfilePage() {
    const [me, setMe] = useState<Me | null>(null);
    const [data, setData] = useState<MyProfile | null>(null);
    const [all, setAll] = useState(false);
    const [error, setError] = useState("");

    const load = () => {
        setError("");
        Promise.all([api.get<Me>("/me"), api.get<MyProfile>("/profile/me")])
            .then(([a, b]) => {
                setMe(a.data);
                setData(b.data);
            })
            .catch(e => setError(errorText(e)));
    };
    useEffect(load, []);

    if (error) return <Failure text={error} retry={load}/>;
    if (!me || !data) return <Loading/>;

    const { profile, summary } = data;
    const goal = GOALS.find(x => x.id === profile.goal);
    const done = summary.badges.filter(x => x.done).length;

    return <div className="grid gap-5">
        <Card className="relative overflow-hidden p-0!">
            <div className="h-28 bg-gradient-to-r from-[#4B3BE0] via-[#7C6CFF] to-[#0F5E73]"/>
            <div className="flex flex-wrap items-end gap-5 px-6 pb-6">
                <div className="-mt-12"><Avatar user={me.user} size={104} ring/></div>
                <div className="min-w-0 flex-1">
                    <h1 className="text-[30px] leading-tight font-extrabold">{fullName(me.user)}</h1>
                    <p className="text-sm text-muted">@{me.user.username} · O‘zbekcha → Ingliz tili {profile.level}{goal ? ` · ${goal.title}` : ""}</p>
                </div>
                <Link to="/settings" className={ghostButton}>Profilni tahrirlash</Link>
                <Link to={`/u/${me.user.username}`} className={primaryButton}>Boshqalar ko'radigan profil</Link>
            </div>
        </Card>

        <Stats summary={summary}/>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
            <Card>
                <CardTitle right={<span className="text-xs text-muted">kunlik XP</span>}>Faollik · so'nggi 20 hafta</CardTitle>
                <Heatmap activity={data.activity}/>
            </Card>
            <Card>
                <CardTitle right={<Link to="/goals" className="text-sm font-bold text-lime">O'zgartirish</Link>}>Tillarim</CardTitle>
                <div className="rounded-2xl bg-chip p-4">
                    <div className="flex items-center gap-3">
                        <Icon name="globe" size={28}/>
                        <span className="flex-1 font-extrabold">Ingliz tili</span>
                        <span className="font-extrabold text-lime">{profile.level}</span>
                    </div>
                    <div className="mt-3"><Bar value={(summary.words / WORD_GOAL) * 100}/></div>
                    <p className="mt-2 text-xs text-muted">Maqsad {goal?.title ?? "tanlanmagan"} · {number(summary.words)} / {number(WORD_GOAL)} so'z</p>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                    {profile.interests.map(x => <span key={x} className="rounded-full bg-chip px-3 py-1 text-xs font-bold text-muted">{x}</span>)}
                    {profile.interests.length === 0 && <Link to="/goals" className="text-sm font-bold text-lime">Qiziqishlarni tanlang →</Link>}
                </div>
            </Card>
        </div>

        <Card>
            <CardTitle right={<button type="button" onClick={() => setAll(!all)} className="cursor-pointer text-sm font-bold text-lime">{all ? "Faqat olinganlar" : "Hammasi →"}</button>}>
                Nishonlar · {done} / {summary.badges.length}
            </CardTitle>
            <Badges badges={summary.badges} all={all}/>
        </Card>
    </div>;
}
