import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import Icon from "../components/Icon";
import { useMe } from "../components/MeProvider";
import { Avatar, Card, CardTitle, PageHead } from "../components/Ui";
import { type Duel, fullName, type LeagueInfo, leagueName, number, readRecord } from "../me";

const GAMES = [
    { to: "/games/match", title: "Juftini top", text: "So'zni tarjimasi bilan juftlang", meta: "8 juft · vaqtga", icon: "puzzle", look: "from-[#6D5BFF] to-[#3B2FD0]", record: () => readRecord("match") ? `${readRecord("match")} s` : "" },
    { to: "/games/detective", title: "So'z detektivi", text: "To'g'ri ma'noni toping", meta: "10 savol · 15 s", icon: "magnifier", look: "from-[#C026D3] to-[#E11D48]", record: () => readRecord("detective") ? `${readRecord("detective")}/10` : "" },
    { to: "/games/listen", title: "Tingla va yoz", text: "Eshitib, to'g'ri yozing", meta: "10 so'z · talaffuz", icon: "headphones", look: "from-[#14B8A6] to-[#0E7490]", record: () => readRecord("listen") ? `${readRecord("listen")}/10` : "" },
];

export default function GamesPage() {
    const { me } = useMe();
    const [league, setLeague] = useState<LeagueInfo | null>(null);
    const [duels, setDuels] = useState<Duel[]>([]);

    useEffect(() => {
        api.get<LeagueInfo>("/league/me").then(r => setLeague(r.data)).catch(() => undefined);
        api.get<Duel[]>("/duels/get-all").then(r => setDuels(r.data)).catch(() => undefined);
    }, []);

    const invite = duels.find(d => d.status === "pending" && d.me === "opponent") ?? duels.find(d => d.status === "active" && d.myScore === null);
    const finished = duels.filter(d => d.status === "finished");
    const won = finished.filter(d => d.winnerId === me?.user.id).length;
    const lost = finished.filter(d => d.winnerId !== null && d.winnerId !== me?.user.id).length;
    const waiting = duels.filter(d => d.status === "pending" || d.status === "active").length;
    const rain = readRecord("rain");
    const members = league?.members ?? [];
    const mine = members.find(m => m.isMe);
    // Top 5 va o'zingiz (agar 5 likda bo'lmasangiz)
    const shown = [...members.slice(0, 5), ...(mine && mine.rank > 5 ? [mine] : [])];

    return <div className="flex min-w-0 flex-col gap-5">
            <PageHead title="O'yinlar" text="Har bir o'yin so'zlaringizni mustahkamlaydi va XP beradi"/>

            <Link to="/games/rain" className="group relative overflow-hidden rounded-[22px] bg-gradient-to-r from-[#3B2FD0] via-[#5B3FE8] to-[#8B5CF6] p-6 text-white transition hover:shadow-[0_20px_50px_rgba(91,63,232,0.35)]">
                <div className="relative z-10 max-w-md">
                    <span className="inline-flex items-center gap-1 rounded-full bg-navy/40 px-3 py-1 text-[11px] font-extrabold uppercase"><Icon name="rocket" size={14}/>Kun o'yini</span>
                    <h2 className="mt-3 text-3xl font-extrabold">So'z yomg'iri</h2>
                    <p className="mt-1 text-white/85">Tushayotgan so'zlarning tarjimasini yozib ulguring</p>
                    <div className="mt-5 flex flex-wrap items-center gap-3">
                        <span className="flex h-11 items-center gap-2 rounded-2xl bg-lime px-5 font-extrabold text-navy transition group-hover:brightness-105">▶ O'ynash</span>
                        <span className="text-sm font-bold text-white/80">60 soniya · 3 hayot{rain > 0 && ` · Rekord: ${number(rain)}`}</span>
                    </div>
                </div>
                <Icon name="rain" size={150} className="absolute top-1/2 right-6 hidden -translate-y-1/2 transition group-hover:scale-105 sm:block"/>
                <Icon name="rocket" size={70} className="absolute right-44 bottom-5 hidden md:block"/>
            </Link>

            <div className="grid gap-3 sm:grid-cols-3">
                {GAMES.map(g => {
                    const record = g.record();
                    return <Link key={g.to} to={g.to}
                                 className={`group flex min-h-40 flex-col sm:min-h-48 gap-1 rounded-[22px] bg-gradient-to-br p-4 text-white transition hover:-translate-y-1 hover:shadow-xl ${g.look}`}>
                        <div className="flex items-start justify-between gap-2">
                            <Icon name={g.icon} size={56} className="transition group-hover:scale-110"/>
                            {record && <span className="flex items-center gap-1 rounded-full bg-navy/30 px-2.5 py-1 text-xs font-extrabold"><Icon name="trophy" size={14}/>{record}</span>}
                        </div>
                        <span className="flex-1"/>
                        <span className="text-lg font-extrabold">{g.title}</span>
                        <span className="text-sm text-white/85">{g.text}</span>
                        <span className="mt-1 flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-white/65">{g.meta}</span>
                            <span className="grid size-9 place-items-center rounded-full bg-white/20 text-sm transition group-hover:bg-lime group-hover:text-navy" aria-hidden="true">▶</span>
                        </span>
                    </Link>;
                })}
            </div>

            <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]">
                {/* Jonli duel */}
                <section className="relative flex flex-col overflow-hidden rounded-[22px] border border-white/10 bg-gradient-to-br from-[#1E1B4B] via-navy to-navy p-6 text-white">
                    <div className="absolute -top-20 -right-16 size-56 rounded-full bg-lime/20 blur-3xl"/>
                    <div className="absolute -bottom-24 -left-16 size-56 rounded-full bg-violet/30 blur-3xl"/>
                    <div className="relative flex items-center gap-3">
                        <Icon name="gamepad" size={28}/>
                        <h2 className="flex-1 text-xl font-extrabold">Jonli duel</h2>
                        {waiting > 0 && <span className="rounded-full bg-lime/20 px-3 py-1 text-xs font-extrabold text-lime">{waiting} ta faol duel</span>}
                    </div>
                    <div className="relative my-5 flex items-center justify-center gap-4">
                        <div className="flex flex-col items-center gap-1.5">
                            {me && <Avatar user={me.user} size={64} ring/>}
                            <span className="max-w-24 truncate text-xs font-bold text-white/70">Siz</span>
                        </div>
                        <span className="rounded-full bg-lime px-3 py-1 text-sm font-extrabold text-navy">VS</span>
                        <div className="flex flex-col items-center gap-1.5">
                            {invite ? <Avatar user={invite.rival} size={64}/> : <span className="grid size-16 place-items-center rounded-full border-2 border-dashed border-white/30 text-2xl font-extrabold text-white/60">?</span>}
                            <span className="max-w-24 truncate text-xs font-bold text-white/70">{invite ? fullName(invite.rival) : "Raqib"}</span>
                        </div>
                    </div>
                    <p className="relative text-center text-sm text-white/75">
                        {invite ? `${fullName(invite.rival)} sizni kutyapti · ${invite.questionCount} savol` : "Do'stingizni chaqiring — ikkalangizga bir xil savollar beriladi"}
                    </p>
                    <Link to="/games/duel" className="relative mx-auto mt-4 flex h-11 items-center rounded-2xl bg-lime px-6 font-extrabold text-navy transition hover:brightness-105">
                        {invite ? "Qabul qilish" : "Duel boshlash"}
                    </Link>
                    {/* Duellar natijasi: karta bo'yi qolgan joyni to'ldiradi */}
                    <div className="relative mt-auto grid grid-cols-3 gap-2 pt-5">
                        {[["O'ynalgan", finished.length, "text-white"], ["G'alaba", won, "text-lime"], ["Mag'lubiyat", lost, "text-rose-300"]].map(([label, value, tone]) =>
                            <div key={label} className="rounded-2xl bg-white/[0.06] px-3 py-2.5 text-center ring-1 ring-white/10">
                                <p className={`text-xl font-extrabold tabular-nums ${tone}`}>{value}</p>
                                <p className="text-[11px] font-bold text-white/60">{label}</p>
                            </div>)}
                    </div>
                </section>

                {/* Haftalik liga */}
                <Card className="flex flex-col">
                    <CardTitle right={mine && <span className="rounded-full bg-lime/20 px-2.5 py-1 text-xs font-extrabold text-lime-700 dark:text-lime">{mine.rank}-o'rin</span>}>
                        {league?.league ? leagueName(league.league.title) : "Haftalik liga"}
                    </CardTitle>
                    {/* Kamida 4 o'rin ko'rsatiladi: bo'shlari raqiblar uchun joy */}
                    <ul className="flex flex-1 flex-col gap-1">
                        {shown.map(m => <li key={m.user.id} className={`flex h-11 items-center gap-3 rounded-xl px-2.5 ${m.isMe ? "bg-lime/15 ring-1 ring-lime/40" : ""}`}>
                            <span className={`grid size-6 place-items-center rounded-full text-xs font-extrabold ${m.rank === 1 ? "bg-amber-400 text-navy" : m.rank === 2 ? "bg-slate-300 text-navy" : m.rank === 3 ? "bg-orange-300 text-navy" : "text-muted"}`}>{m.rank}</span>
                            <Avatar user={m.user} size={30}/>
                            <span className="min-w-0 flex-1 truncate text-sm font-extrabold">{m.user.firstName}{m.isMe && " (siz)"}</span>
                            <span className="text-sm font-bold tabular-nums">{number(m.weeklyXp)} XP</span>
                        </li>)}
                        {Array.from({ length: Math.max(0, 4 - shown.length) }, (_, i) => <li key={`empty-${i}`}
                                                                                          className="flex h-11 items-center gap-3 rounded-xl border border-dashed border-line px-2.5 text-sm text-muted">
                            <span className="grid size-6 place-items-center text-xs font-extrabold">{shown.length + i + 1}</span>
                            <span className="size-[30px] rounded-full bg-chip"/>
                            <span className="flex-1">Bo'sh o'rin</span>
                        </li>)}
                    </ul>
                    {/* Haftalik natijangiz */}
                    <div className="mt-4 flex items-center gap-3 rounded-2xl bg-chip px-4 py-3">
                        <Icon name="trophy" size={30}/>
                        <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-muted">Bu hafta</p>
                            <p className="text-lg leading-tight font-extrabold tabular-nums">{number(mine?.weeklyXp ?? 0)} XP</p>
                        </div>
                        {(league?.promoteCount ?? 0) > 0 && <p className="max-w-36 text-right text-xs text-muted">Top {league?.promoteCount} keyingi ligaga chiqadi</p>}
                    </div>
                    <Link to="/league" className="mt-3 block text-sm font-extrabold text-accent">To'liq jadval →</Link>
                </Card>
            </div>
        </div>;
}
