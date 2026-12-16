import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import Icon from "../components/Icon";
import { useMe } from "../components/MeProvider";
import { Avatar, Card, CardTitle, PageHead, Soon } from "../components/Ui";
import { type Duel, fullName, type LeagueInfo, leagueName, number, readRecord } from "../me";

const GAMES = [
    { to: "/games/match", title: "Juftini top", text: "So'z ⇄ tarjima", icon: "puzzle", look: "from-[#6D5BFF] to-[#3B2FD0]" },
    { to: "", title: "Gap tuzish", text: "Grammatika", icon: "pencil", look: "from-[#F97316] to-[#C2410C]" },
    { to: "", title: "Tingla va yoz", text: "Eshitib yozish", icon: "headphones", look: "from-[#14B8A6] to-[#0E7490]" },
    { to: "/games/detective", title: "So'z detektivi", text: "Ma'noni top", icon: "magnifier", look: "from-[#C026D3] to-[#E11D48]" },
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
    const match = readRecord("match");

    return <div className="grid gap-5 xl:grid-cols-[1fr_290px]">
        <div className="flex min-w-0 flex-col gap-5">
            <PageHead title="O'yinlar" text="Har bir o'yin so'zlaringizni mustahkamlaydi va XP beradi"/>

            <section className="relative overflow-hidden rounded-[22px] bg-gradient-to-r from-[#3B2FD0] via-[#5B3FE8] to-[#8B5CF6] p-6 text-white">
                <div className="relative z-10 max-w-md">
                    <span className="inline-flex items-center gap-1 rounded-full bg-navy/40 px-3 py-1 text-[11px] font-extrabold uppercase"><Icon name="rocket" size={14}/>Kun o'yini</span>
                    <h2 className="mt-3 text-3xl font-extrabold">So'z yomg'iri</h2>
                    <p className="mt-1 text-white/85">Tushayotgan so'zlarning tarjimasini yozib ulguring</p>
                    <Link to="/games/rain" className="mt-5 flex h-11 w-fit items-center gap-2 rounded-2xl bg-lime px-5 font-extrabold text-navy hover:brightness-105">▶ O'ynash</Link>
                </div>
                <Icon name="rain" size={150} className="absolute top-1/2 right-6 hidden -translate-y-1/2 sm:block"/>
                <Icon name="rocket" size={70} className="absolute right-44 bottom-5 hidden md:block"/>
            </section>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {GAMES.map(g => {
                    const body = <>
                        <Icon name={g.icon} size={56}/>
                        <span className="flex-1"/>
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-lg font-extrabold">{g.title}{!g.to && <Soon/>}</span>
                        <span className="text-xs text-white/80">{g.text}</span>
                    </>;
                    const look = `flex min-h-45 flex-col gap-1 rounded-[22px] bg-gradient-to-br p-4 text-white ${g.look}`;
                    return g.to
                        ? <Link key={g.title} to={g.to} className={`${look} transition hover:-translate-y-1`}>{body}</Link>
                        : <div key={g.title} className={`${look} opacity-50`} aria-disabled="true">{body}</div>;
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
                    <p className="text-sm text-muted">{invite ? `${fullName(invite.rival)} sizni kutyapti · ${invite.questionCount} savol` : "Do'stingizni chaqiring · 5–20 savol"}</p>
                </div>
                <Link to="/games/duel" className="flex h-11 items-center rounded-2xl bg-lime px-5 font-extrabold text-navy hover:brightness-105">{invite ? "Qabul qilish" : "Duel boshlash"}</Link>
            </Card>
        </div>

        <aside className="flex flex-col gap-5">
            <Card>
                <CardTitle>{league?.league ? leagueName(league.league.title) : "Liga"}</CardTitle>
                <ul className="flex flex-col gap-1">
                    {(league?.members ?? []).slice(0, 5).map(m => <li key={m.user.id} className={`flex items-center gap-3 rounded-xl px-2 py-2 ${m.isMe ? "bg-chip" : ""}`}>
                        <span className="w-5 text-sm font-bold text-muted">{m.rank}</span>
                        <Avatar user={m.user} size={30}/>
                        <span className="min-w-0 flex-1 truncate text-sm font-extrabold">{m.user.firstName}{m.isMe && " (siz)"}</span>
                        <span className="text-sm font-bold">{number(m.weeklyXp)}</span>
                    </li>)}
                </ul>
                <Link to="/league" className="mt-3 block text-sm font-extrabold text-accent">To'liq jadval →</Link>
            </Card>
            <Card>
                <CardTitle>Rekordlaringiz</CardTitle>
                <Record icon="rain" label="So'z yomg'iri" value={number(readRecord("rain"))}/>
                <Record icon="puzzle" label="Juftini top" value={match ? `${match} s` : "—"}/>
                <Record icon="magnifier" label="So'z detektivi" value={`${readRecord("detective")}/10`}/>
                <Record icon="gamepad" label="Duel g'alabalari" value={String(won)}/>
            </Card>
        </aside>
    </div>;
}

function Record({ icon, label, value }: { icon: string; label: string; value: string }) {
    return <div className="flex items-center gap-3 py-1.5">
        <Icon name={icon} size={26}/>
        <span className="flex-1 text-sm">{label}</span>
        <span className="font-extrabold">{value}</span>
    </div>;
}
