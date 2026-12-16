import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import { ghostButton, primaryButton } from "../components/Modal";
import { Failure, Loading } from "../components/State";
import { Avatar, Card, CardTitle, Soon } from "../components/Ui";
import { ago, fullName, GOALS, leagueName, type PublicProfile } from "../me";
import { Badges, Stats } from "./ProfilePage";

export default function PublicProfilePage() {
    const { username } = useParams();
    const [data, setData] = useState<PublicProfile | null>(null);
    const [error, setError] = useState("");

    useEffect(() => {
        setData(null);
        setError("");
        api.get<PublicProfile>(`/profile/${encodeURIComponent(username ?? "")}`).then(r => setData(r.data))
            .catch(e => setError(errorText(e) === "User does not exist" ? "Bunday foydalanuvchi topilmadi" : errorText(e)));
    }, [username]);

    if (error) return <Failure text={error}/>;
    if (!data) return <Loading/>;

    const { user, profile, summary } = data;
    const goal = GOALS.find(x => x.id === profile.goal);

    return <div className="grid gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
        <Card className="h-fit text-center">
            <div className="flex justify-center"><Avatar user={user} size={112} ring/></div>
            <h1 className="mt-4 text-[26px] leading-tight font-extrabold">{fullName(user)}</h1>
            <p className="mt-1 text-sm text-muted">@{user.username} · Ingliz tili {profile.level}</p>
            {summary.league && <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-chip px-3 py-1 text-sm font-bold"><Icon name="trophy" size={18}/>{leagueName(summary.league.title)}</p>}
            {goal && <p className="mt-3 text-sm text-muted">Maqsad: {goal.title}</p>}
            <div className="mt-5 grid gap-2">
                <span className={`${primaryButton} cursor-not-allowed opacity-70`} title="Tez orada">+ Do'st qo'shish <Soon compact/></span>
                <Link to="/games/duel" className={ghostButton}>Duel</Link>
            </div>
            <p className="mt-4 text-xs text-muted">Shikoyat qilish <Soon compact/></p>
        </Card>

        <div className="grid h-fit gap-5">
            <Stats summary={summary} compact/>
            <Card>
                <CardTitle>Nishonlar · {summary.badges.filter(x => x.done).length}</CardTitle>
                <Badges badges={summary.badges} all={false}/>
            </Card>
            <Card>
                <CardTitle>So'nggi faollik</CardTitle>
                {data.activity.length === 0 && <p className="text-sm text-muted">Hali faollik yo'q.</p>}
                <div className="grid gap-2">
                    {data.activity.map((x, i) => <div key={i} className="flex items-center gap-3 rounded-2xl bg-chip px-4 py-3">
                        <Icon name={x.icon} size={28}/>
                        <span className="min-w-0 flex-1 font-semibold">{x.text}</span>
                        <span className="text-xs text-muted">{ago(x.date)}</span>
                    </div>)}
                </div>
            </Card>
        </div>
    </div>;
}
