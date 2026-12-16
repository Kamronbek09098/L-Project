import { useEffect, useState } from "react";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import { useMe } from "../components/MeProvider";
import { Empty, Failure, Loading } from "../components/State";
import { Avatar, Card, CardTitle, PageHead } from "../components/Ui";
import { fullName, type LeagueInfo, leagueName, type MeStats, number } from "../me";

function daysToSunday() {
    const day = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Tashkent" })).getDay();
    return day === 0 ? 0 : 7 - day;
}

export default function LeaguePage() {
    const { me } = useMe();
    const [info, setInfo] = useState<LeagueInfo | null>(null);
    const [stats, setStats] = useState<MeStats | null>(null);
    const [error, setError] = useState("");
    const [reload, setReload] = useState(0);

    useEffect(() => {
        setError("");
        api.get<LeagueInfo>("/league/me").then(r => setInfo(r.data)).catch(e => setError(errorText(e)));
        api.get<MeStats>("/me/stats").then(r => setStats(r.data)).catch(() => undefined);
    }, [reload]);

    if (error) return <Failure text={error} retry={() => setReload(reload + 1)}/>;
    if (!info) return <Loading/>;
    if (!info.league) return <Empty icon="trophy" title="Ligalar hali yaratilmagan" text="Administrator ligalarni qo'shgach, reytingda qatnashasiz."/>;

    const members = info.members;
    const next = info.leagues.find(l => l.level > info.league!.level);
    const mine = members.find(m => m.isMe);
    const promoteLine = info.promoteCount > 0 && next ? info.promoteCount : 0;
    const demoteFrom = info.demoteCount > 0 && info.leagues.some(l => l.level < info.league!.level) ? members.length - info.demoteCount : Infinity;
    const needed = promoteLine && mine && mine.rank > promoteLine ? members[promoteLine - 1].weeklyXp - mine.weeklyXp + 1 : 0;
    const days = daysToSunday();

    const badges = [
        { icon: "flame", label: "Streak 7", on: (me?.streak ?? 0) >= 7 },
        { icon: "medal", label: "Birinchi", on: mine?.rank === 1 },
        { icon: "gamepad", label: "Duelchi", on: (stats?.duels.won ?? 0) >= 1 },
        { icon: "bookstack", label: "100 so'z", on: (stats?.words.total ?? 0) >= 100 },
        { icon: "check", label: "50 o'rganildi", on: (stats?.words.mastered ?? 0) >= 50 },
        { icon: "crown", label: "Premium", on: Boolean(me?.premium) },
        { icon: "star3", label: "1000 XP", on: (me?.totalXp ?? 0) >= 1000 },
        { icon: "target", label: "Streak 30", on: (me?.streak ?? 0) >= 30 },
        { icon: "trophy", label: "Chempion", on: (stats?.duels.won ?? 0) >= 10 },
    ];

    return <div className="grid gap-5 xl:grid-cols-[1fr_300px]">
        <div className="flex min-w-0 flex-col gap-5">
            <PageHead title={leagueName(info.league.title)}
                      text={`Haftaning oxirigacha ${days === 0 ? "bugun oxirgi kun" : `${days} kun`}${promoteLine ? ` · top ${promoteLine} ${leagueName(next!.title)}ga chiqadi` : ""}`}/>
            <section className="overflow-hidden rounded-[22px] border border-line bg-card">
                {members.length === 0 && <p className="p-5 text-sm text-muted">Hali hech kim yo'q</p>}
                {members.map((m, i) => <div key={m.user.id}>
                    <div className={`flex items-center gap-3 px-4 py-3 sm:px-5 ${m.isMe ? "bg-chip" : ""} ${i > 0 ? "border-t border-line" : ""}`}>
                        <span className={`w-6 text-sm font-extrabold ${m.rank <= 3 ? "text-amber-400" : "text-muted"}`}>{m.rank}</span>
                        <Avatar user={m.user} size={36}/>
                        <span className="min-w-0 flex-1 truncate font-extrabold">{fullName(m.user)}{m.isMe && " (siz)"}</span>
                        <span className="hidden text-xs text-muted sm:inline">streak {m.streak} kun</span>
                        <span className="w-24 text-right font-extrabold">{number(m.weeklyXp)} XP</span>
                    </div>
                    {promoteLine > 0 && m.rank === promoteLine && i < members.length - 1 &&
                        <p className="border-t-2 border-emerald-500 bg-emerald-500/10 px-5 py-1.5 text-xs font-extrabold text-emerald-500">▲ Yuqoridagi {promoteLine} kishi {leagueName(next!.title)}ga ko'tariladi</p>}
                    {m.rank === demoteFrom && i < members.length - 1 &&
                        <p className="border-t-2 border-rose-500 bg-rose-500/10 px-5 py-1.5 text-xs font-extrabold text-rose-500">▼ Pastdagi {info.demoteCount} kishi quyi ligaga tushadi</p>}
                </div>)}
            </section>
        </div>

        <aside className="flex flex-col gap-5">
            <Card>
                <CardTitle>Nishonlar · {badges.filter(b => b.on).length} / {badges.length}</CardTitle>
                <div className="grid grid-cols-3 gap-2">
                    {badges.map(b => <div key={b.label} title={b.label}
                                          className={`flex flex-col items-center gap-1 rounded-2xl bg-chip px-1 py-3 text-center ${b.on ? "" : "opacity-35 grayscale"}`}>
                        <Icon name={b.icon} size={34}/>
                        <span className="text-[11px] font-bold">{b.label}</span>
                    </div>)}
                </div>
            </Card>
            <Card className="flex items-center gap-3">
                <Icon name="gem" size={44}/>
                <div>
                    <p className="font-extrabold">{next ? leagueName(next.title) : "Eng yuqori liga!"}</p>
                    <p className="text-xs text-muted">
                        {!next ? "Siz eng yuqori ligadasiz" : needed > 0 ? `Keyingi darajaga ${needed} XP yetishmayapti` : mine ? "Siz ko'tarilish zonasidasiz!" : "XP to'plang"}
                    </p>
                </div>
            </Card>
            <Card>
                <CardTitle>Ligalar</CardTitle>
                <ol className="flex flex-col gap-1.5">
                    {[...info.leagues].reverse().map(l => <li key={l.id} className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm ${l.id === info.league!.id ? "bg-lime font-extrabold text-navy" : "bg-chip"}`}>
                        {l.title}<span className="text-xs opacity-70">{l.level}-daraja</span>
                    </li>)}
                </ol>
            </Card>
        </aside>
    </div>;
}
