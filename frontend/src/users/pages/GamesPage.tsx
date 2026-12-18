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
    const won = duels.filter(d => d.status === "finished" && d.winnerId === me?.user.id).length;
    const rain = readRecord("rain");
    const members = league?.members ?? [];
    const mine = members.find(m => m.isMe);
    // Top 5 va o'zingiz (agar 5 likda bo'lmasangiz)
    const shown = [...members.slice(0, 5), ...(mine && mine.rank > 5 ? [mine] : [])];

    return <div className="grid gap-5 xl:grid-cols-[1fr_290px]">
        <div className="flex min-w-0 flex-col gap-5">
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
                                 className={`group flex min-h-48 flex-col gap-1 rounded-[22px] bg-gradient-to-br p-4 text-white transition hover:-translate-y-1 hover:shadow-xl ${g.look}`}>
                        <div className="flex items-start justify-between gap-2">
                            <Icon name={g.icon} size={56} className="transition group-hover:scale-110"/>
                            {record && <span className="flex items-center gap-1 rounded-full bg-navy/30 px-2.5 py-1 text-xs font-extrabold"><Icon name="trophy" size={14}/>{record}</span>}
                        </div>
                        <span className="flex-1"/>
                        <span className="text-lg font-extrabold">{g.title}</span>
                        <span className="text-sm text-white/85">{g.text}</span>
                        <span className="mt-1 text-xs font-bold text-white/65">{g.meta}</span>
                    </Link>;
                })}
            </div>

            <Card className="flex flex-wrap items-center gap-4">
                <div className="flex items-center">
                    {me && <Avatar user={me.user} size={52} ring/>}
                    <Icon name="gamepad" size={36} className="-mx-1 z-10"/>
                    {invite ? <Avatar user={invite.rival} size={52}/> : <span className="grid size-13 place-items-center rounded-full bg-chip text-2xl">?</span>}
                </div>
                <div className="min-w-0 flex-1">
                    <p className="text-lg font-extrabold">Jonli duel</p>
                    <p className="text-sm text-muted">
                        {invite ? `${fullName(invite.rival)} sizni kutyapti · ${invite.questionCount} savol` : "Do'stingizni chaqiring · 5–20 savol"}
                        {won > 0 && ` · ${won} ta g'alaba`}
                    </p>
                </div>
                <Link to="/games/duel" className="flex h-11 items-center rounded-2xl bg-lime px-5 font-extrabold text-navy hover:brightness-105">{invite ? "Qabul qilish" : "Duel boshlash"}</Link>
            </Card>
        </div>

        <aside className="flex flex-col gap-5">
            <Card>
                <CardTitle>{league?.league ? leagueName(league.league.title) : "Liga"}</CardTitle>
                {shown.length === 0 && <p className="text-sm text-muted">O'ynang va XP yig'ing — haftalik reytingda ko'rinasiz.</p>}
                <ul className="flex flex-col gap-1">
                    {shown.map(m => <li key={m.user.id} className={`flex items-center gap-3 rounded-xl px-2 py-2 ${m.isMe ? "bg-chip" : ""}`}>
                        <span className="w-5 text-sm font-bold text-muted">{m.rank}</span>
                        <Avatar user={m.user} size={30}/>
                        <span className="min-w-0 flex-1 truncate text-sm font-extrabold">{m.user.firstName}{m.isMe && " (siz)"}</span>
                        <span className="text-sm font-bold">{number(m.weeklyXp)} XP</span>
                    </li>)}
                </ul>
                <Link to="/league" className="mt-3 block text-sm font-extrabold text-accent">To'liq jadval →</Link>
            </Card>
        </aside>
    </div>;
}
