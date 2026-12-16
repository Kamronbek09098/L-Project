import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import Icon from "../components/Icon";
import { useMe } from "../components/MeProvider";
import { Avatar, Card, CardTitle } from "../components/Ui";
import { DAILY_GOAL, type Duel, fullName, type LeagueInfo, leagueName, type MeStats, number, readDay } from "../me";

const PHRASES = [
    { en: "Break the ice", uz: "Notanish odamlar bilan suhbatni boshlash, \"muzni eritish\"." },
    { en: "Piece of cake", uz: "Juda oson ish, \"bir pul\"." },
    { en: "Hit the books", uz: "Jiddiy o'qishga kirishish." },
    { en: "Once in a blue moon", uz: "Juda kamdan-kam, \"yilda bir marta\"." },
    { en: "Under the weather", uz: "Biroz betob, holsiz." },
    { en: "Call it a day", uz: "Bugungi ishni tugatish." },
    { en: "Better late than never", uz: "Hech qachondan ko'ra kech bo'lsa ham yaxshi." },
];

const DAYS = ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"];

const PLAN = [
    { key: "review", title: "So'z takrori", text: "Takrorlash · 5 daq", icon: "bookstack", to: "/review" },
    { key: "match", title: "Juftini top", text: "O'yin · 3 daq", icon: "puzzle", to: "/games/match" },
    { key: "detective", title: "So'z detektivi", text: "O'yin · 3 daq", icon: "magnifier", to: "/games/detective" },
    { key: "duel", title: "Jonli duel", text: "Do'st bilan · 3 daq", icon: "gamepad", to: "/games/duel" },
    { key: "rain", title: "So'z yomg'iri", text: "1 raund · 2 daq", icon: "rain", to: "/games/rain" },
];

function greeting() {
    const hour = Number(new Date().toLocaleString("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Tashkent" }));
    if (hour < 5) return "Xayrli tun";
    if (hour < 12) return "Xayrli tong";
    if (hour < 18) return "Xayrli kun";
    return "Xayrli kech";
}

function speak(text: string) {
    if ("speechSynthesis" in window) {
        const voice = new SpeechSynthesisUtterance(text);
        voice.lang = "en-US";
        window.speechSynthesis.speak(voice);
    }
}

export default function TodayPage() {
    const { me } = useMe();
    const [stats, setStats] = useState<MeStats | null>(null);
    const [league, setLeague] = useState<LeagueInfo | null>(null);
    const [duels, setDuels] = useState<Duel[]>([]);
    const [day, setDay] = useState(readDay);

    useEffect(() => {
        api.get<MeStats>("/me/stats").then(r => setStats(r.data)).catch(() => undefined);
        api.get<LeagueInfo>("/league/me").then(r => setLeague(r.data)).catch(() => undefined);
        api.get<Duel[]>("/duels/get-all").then(r => setDuels(r.data.slice(0, 3))).catch(() => undefined);
        const update = () => setDay(readDay());
        window.addEventListener("tilyor:me", update);
        return () => window.removeEventListener("tilyor:me", update);
    }, []);

    const phrase = PHRASES[Math.floor(Date.now() / 86400000) % PHRASES.length];
    const goal = Math.min(100, Math.round((day.xp / DAILY_GOAL) * 100));
    const left = Math.max(0, DAILY_GOAL - day.xp);
    const streak = me?.streak ?? 0;
    const weekday = (new Date().getDay() + 6) % 7;
    const doneCount = PLAN.filter(p => day.done.includes(p.key)).length;
    const toLearn = (stats?.words.new ?? 0) + (stats?.words.learning ?? 0);
    const mastered = stats ? Math.round((stats.words.mastered / Math.max(1, stats.words.total)) * 100) : 0;
    const top = league?.members.slice(0, 5) ?? [];
    const mine = league?.members.find(m => m.isMe);

    return <div className="grid gap-5 xl:grid-cols-[1fr_290px]">
        <div className="flex min-w-0 flex-col gap-5">
            <div>
                <h1 className="flex items-center gap-2 text-[28px] font-extrabold">{greeting()}, {me?.user.firstName ?? "…"}! <Icon name="wave" size={34}/></h1>
                <p className="mt-1 text-sm text-muted">Bugungi maqsad: {DAILY_GOAL} XP · {me?.league ? leagueName(me.league.title) : "Liga"}{me?.rank ? `, ${me.rank}-o'rin` : ""}</p>
            </div>

            <div className="grid gap-5 md:grid-cols-[1fr_1.15fr]">
                <section className="relative min-h-60 overflow-hidden rounded-[22px] border border-line bg-navy text-white">
                    <img src="/img/cafe.png" alt="" className="absolute inset-0 size-full object-cover opacity-70"/>
                    <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/40 to-navy/10"/>
                    <div className="relative flex h-full flex-col p-5">
                        <span className="w-fit rounded-full bg-white/15 px-3 py-1 text-[11px] font-extrabold tracking-wide uppercase backdrop-blur">Davom eting · Takrorlash</span>
                        <h2 className="mt-3 text-[28px] leading-tight font-bold">{toLearn > 0 ? `${toLearn} ta so'z sizni kutyapti` : "Yangi so'zlarni o'rganing"}</h2>
                        <p className="mt-1 text-sm text-white/80">{stats ? `${stats.words.mastered} ta o'rganilgan · ${mastered}%` : "Yuklanmoqda…"}</p>
                        <div className="mt-3 h-1.5 w-2/3 overflow-hidden rounded-full bg-white/25"><div className="h-full rounded-full bg-lime" style={{ width: `${mastered}%` }}/></div>
                        <span className="flex-1"/>
                        <Link to={toLearn > 0 ? "/review" : "/words"}
                              className="mt-5 flex h-11 w-fit items-center gap-2 rounded-2xl bg-lime px-5 font-extrabold text-navy hover:brightness-105">
                            ▶ {toLearn > 0 ? "Davom etish" : "Lug'atni ochish"}
                        </Link>
                    </div>
                </section>

                <section className="flex flex-col items-center gap-5 rounded-[22px] bg-lime p-5 text-navy sm:flex-row">
                    <div className="relative grid size-36 shrink-0 place-items-center">
                        <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden="true">
                            <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(10,13,31,0.12)" strokeWidth="9"/>
                            <circle cx="50" cy="50" r="42" fill="none" stroke="#0A0D1F" strokeWidth="9" strokeLinecap="round"
                                    strokeDasharray={`${goal * 2.639} 264`}/>
                        </svg>
                        <div className="flex flex-col items-center">
                            <Icon name="flame" size={30}/>
                            <span className="text-2xl font-extrabold">{Math.min(day.xp, DAILY_GOAL)}/{DAILY_GOAL}</span>
                            <span className="text-xs font-bold">XP</span>
                        </div>
                    </div>
                    <div className="min-w-0">
                        <h2 className="text-2xl font-extrabold">Kunlik maqsad {goal}%</h2>
                        <p className="mt-1 font-bold">{left > 0 ? `Yana ${left} XP — va ${streak + (me?.activeToday ? 0 : 1)} kunlik streak!` : "Bugungi maqsad bajarildi!"}</p>
                        <div className="mt-3 flex gap-1.5">
                            {DAYS.map((d, i) => {
                                const last = me?.activeToday ? weekday : weekday - 1;
                                const done = i <= last && last - i < streak;
                                return <span key={d} className={`grid size-8 place-items-center rounded-lg text-[11px] font-extrabold ${done ? "bg-navy text-lime" : "bg-navy/10"}`}>{d}</span>;
                            })}
                        </div>
                    </div>
                </section>
            </div>

            <Card>
                <CardTitle right={<span className="text-sm font-bold text-muted">{doneCount}/{PLAN.length} bajarildi</span>}>Bugungi reja</CardTitle>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                    {PLAN.map(p => {
                        const done = day.done.includes(p.key);
                        return <Link key={p.key} to={p.to}
                                     className={`flex flex-col gap-1 rounded-[18px] border p-3.5 transition hover:-translate-y-0.5 ${done ? "border-lime bg-lime/10" : "border-line hover:border-lime/60"}`}>
                            <Icon name={p.icon} size={34}/>
                            <span className="mt-2 text-sm font-extrabold">{p.title}</span>
                            <span className="text-xs text-muted">{p.text}</span>
                            <span className={`mt-1 text-xs font-extrabold ${done ? "text-emerald-500" : "text-accent"}`}>{done ? "✓ Bajarildi" : "Boshlash →"}</span>
                        </Link>;
                    })}
                </div>
            </Card>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Stat icon="flame" value={`${streak} kun`} label="streak"/>
                <Stat icon="star3" value={number(me?.totalXp ?? 0)} label="XP"/>
                <Stat icon="bookstack" value={number(stats?.words.total ?? 0)} label="so'z"/>
                <Stat icon="cup" value={me?.rank ? `${me.rank}-o'rin` : "—"} label={me?.league ? leagueName(me.league.title) : "Liga"}/>
            </div>
        </div>

        <aside className="flex flex-col gap-5">
            <Card>
                <p className="flex items-center gap-2 font-extrabold"><Icon name="bulb" size={26}/>Kun iborasi</p>
                <p className="mt-3 text-xl font-extrabold">"{phrase.en}"</p>
                <p className="mt-1 text-sm text-muted">{phrase.uz}</p>
                <button type="button" onClick={() => speak(phrase.en)}
                        className="mt-3 flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-line px-4 text-sm font-bold hover:bg-chip">
                    🔊 Tinglash
                </button>
            </Card>

            <Card>
                <CardTitle>{league?.league ? leagueName(league.league.title) : "Liga"}</CardTitle>
                <ul className="flex flex-col gap-1">
                    {top.map(m => <LeagueLine key={m.user.id} rank={m.rank} me={m.isMe} name={m.isMe ? `${m.user.firstName} (siz)` : m.user.firstName} xp={m.weeklyXp} user={m.user}/>)}
                    {mine && mine.rank > 5 && <LeagueLine rank={mine.rank} me name={`${mine.user.firstName} (siz)`} xp={mine.weeklyXp} user={mine.user}/>}
                    {top.length === 0 && <li className="text-sm text-muted">Hali hech kim yo'q</li>}
                </ul>
                <Link to="/league" className="mt-3 block text-sm font-extrabold text-accent">Liga jadvali →</Link>
            </Card>

            <Card>
                <CardTitle>Duellar</CardTitle>
                {duels.length === 0 && <p className="text-sm text-muted">Hali duel yo'q. Do'stingizni chaqiring!</p>}
                <ul className="flex flex-col gap-3">
                    {duels.map(d => <li key={d.id} className="flex items-center gap-3">
                        <Avatar user={d.rival} size={36}/>
                        <span className="min-w-0 flex-1 text-sm">
                            <b>{fullName(d.rival)}</b>
                            <span className="block text-muted">{duelText(d, me?.user.id)}</span>
                        </span>
                    </li>)}
                </ul>
                <Link to="/games/duel" className="mt-3 block text-sm font-extrabold text-accent">Duelga o'tish →</Link>
            </Card>
        </aside>
    </div>;
}

export function duelText(d: Duel, myId?: number) {
    if (d.status === "pending") return d.me === "opponent" ? "Sizni duelga chaqirdi" : "Javobini kutyapsiz";
    if (d.status === "declined") return "Duel rad etildi";
    if (d.status === "active") return d.myScore === null ? "Navbat sizda" : "Raqib o'ynashini kutyapsiz";
    if (d.winnerId === null) return `Durang · ${d.myScore}:${d.rivalScore}`;
    return `${d.winnerId === myId ? "G'alaba" : "Mag'lubiyat"} · ${d.myScore}:${d.rivalScore}`;
}

function Stat({ icon, value, label }: { icon: string; value: string; label: string }) {
    return <div className="flex items-center gap-3 rounded-[20px] border border-line bg-card p-4">
        <Icon name={icon} size={40}/>
        <div className="min-w-0">
            <p className="truncate text-xl font-extrabold">{value}</p>
            <p className="truncate text-xs text-muted">{label}</p>
        </div>
    </div>;
}

function LeagueLine({ rank, name, xp, me, user }: { rank: number; name: string; xp: number; me: boolean; user: LeagueInfo["members"][number]["user"] }) {
    return <li className={`flex items-center gap-3 rounded-xl px-2 py-2 ${me ? "bg-chip" : ""}`}>
        <span className="w-5 text-sm font-bold text-muted">{rank}</span>
        <Avatar user={user} size={32}/>
        <span className="min-w-0 flex-1 truncate text-sm font-extrabold">{name}</span>
        <span className="text-sm font-bold">{number(xp)}</span>
    </li>;
}
