import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import { ghostButton, primaryButton } from "../components/Modal";
import { Failure, Loading } from "../components/State";
import { Card, Notice } from "../components/Ui";
import { GOALS, type MyProfile } from "../me";

const INTERESTS = ["Futbol", "Sayohat", "IT va AI", "Kino", "Musiqa", "O'yinlar", "Biznes", "Oshxona", "Kitoblar", "Podkast", "Fan", "San'at"];
const MINUTES = [{ value: 5, label: "Yengil" }, { value: 10, label: "Oddiy" }, { value: 20, label: "Jiddiy" }, { value: 30, label: "Intensiv" }];
const LEVELS = ["A1", "A2", "B1", "B2", "C1"];

export default function GoalsPage() {
    const navigate = useNavigate();
    const [goal, setGoal] = useState<string | null>(null);
    const [interests, setInterests] = useState<string[]>([]);
    const [minutes, setMinutes] = useState(10);
    const [level, setLevel] = useState("A2");
    const [loaded, setLoaded] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    useEffect(() => {
        api.get<MyProfile>("/profile/me").then(({ data }) => {
            setGoal(data.profile.goal);
            setInterests(data.profile.interests);
            setMinutes(data.profile.dailyMinutes);
            setLevel(data.profile.level);
            setLoaded(true);
        }).catch(e => setError(errorText(e)));
    }, []);

    const toggle = (x: string) => setInterests(list => list.includes(x) ? list.filter(y => y !== x) : [...list, x]);

    const save = async () => {
        if (!goal) return setNotice("Maqsadingizni tanlang");
        if (interests.length < 3) return setNotice("Kamida 3 ta qiziqish tanlang");
        setBusy(true);
        setNotice("");
        try {
            await api.patch("/profile/me", { goal, interests, dailyMinutes: minutes, level });
            navigate("/");
        } catch (e) {
            setNotice(errorText(e));
        } finally {
            setBusy(false);
        }
    };

    if (error) return <Failure text={error}/>;
    if (!loaded) return <Loading/>;

    return <div className="mx-auto grid max-w-5xl gap-6">
        <div className="text-center">
            <h1 className="text-[40px] leading-tight font-extrabold">Tilyor'ni o'zingizga moslang</h1>
            <p className="mt-2 text-muted">Kunlik reja, lenta va AI suhbat mavzulari shunga qarab tuziladi</p>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
            <Card>
                <p className="mb-4 text-lg font-extrabold">1. Maqsadingiz</p>
                <div className="grid gap-3 sm:grid-cols-2">
                    {GOALS.map(x => <button key={x.id} type="button" onClick={() => setGoal(x.id)}
                                            className={`flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-3 text-left transition ${goal === x.id ? "border-lime bg-lime/10" : "border-line hover:bg-chip"}`}>
                        <Icon name={x.icon} size={36}/>
                        <span className="min-w-0">
                            <span className="block font-extrabold">{x.title}</span>
                            <span className="block truncate text-xs text-muted">{x.text}</span>
                        </span>
                    </button>)}
                </div>
                <p className="mt-6 mb-3 text-lg font-extrabold">2. Darajangiz</p>
                <div className="flex flex-wrap gap-2">
                    {LEVELS.map(x => <button key={x} type="button" onClick={() => setLevel(x)}
                                             className={`h-11 w-16 cursor-pointer rounded-2xl text-sm font-extrabold ${level === x ? "bg-lime text-navy" : "bg-chip text-muted"}`}>{x}</button>)}
                </div>
            </Card>

            <Card>
                <div className="mb-4 flex items-center gap-3">
                    <p className="flex-1 text-lg font-extrabold">3. Qiziqishlaringiz</p>
                    <span className={`text-sm font-bold ${interests.length >= 3 ? "text-lime" : "text-muted"}`}>{interests.length} ta tanlandi · kamida 3</span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {INTERESTS.map(x => <button key={x} type="button" onClick={() => toggle(x)}
                                                className={`h-12 cursor-pointer rounded-2xl text-sm font-bold transition ${interests.includes(x) ? "bg-lime text-navy" : "bg-chip text-muted hover:brightness-110"}`}>{x}</button>)}
                </div>
                <p className="mt-6 mb-3 text-lg font-extrabold">4. Kuniga qancha vaqt?</p>
                <div className="grid grid-cols-4 gap-2">
                    {MINUTES.map(x => <button key={x.value} type="button" onClick={() => setMinutes(x.value)}
                                              className={`cursor-pointer rounded-2xl border-2 py-3 text-center ${minutes === x.value ? "border-lime bg-lime/10" : "border-line hover:bg-chip"}`}>
                        <span className="block text-lg font-extrabold">{x.value} daq</span>
                        <span className="block text-xs text-muted">{x.label}</span>
                    </button>)}
                </div>
            </Card>
        </div>

        <Notice text={notice}/>
        <div className="flex justify-center gap-3">
            <button type="button" onClick={() => navigate(-1)} className={ghostButton}>Orqaga</button>
            <button type="button" onClick={save} disabled={busy} className={`${primaryButton} min-w-48`}>Rejamni tuzish →</button>
        </div>
    </div>;
}
