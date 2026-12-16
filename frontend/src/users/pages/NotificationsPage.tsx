import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import { ghostButton } from "../components/Modal";
import { Empty, Failure, Loading } from "../components/State";
import { Card, CardTitle, Notice, PageHead } from "../components/Ui";
import { ago, type Notifications } from "../me";

export default function NotificationsPage() {
    const [data, setData] = useState<Notifications | null>(null);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const load = () => api.get<Notifications>("/notifications").then(r => setData(r.data)).catch(e => setError(errorText(e)));
    useEffect(() => {
        load();
    }, []);

    const readAll = async () => {
        await api.patch("/notifications/read-all").catch(e => setNotice(errorText(e)));
        await load();
        window.dispatchEvent(new Event("tilyor:notifications"));
    };

    const setting = async (values: { reminder?: string; duelAlerts?: boolean }) => {
        setNotice("");
        setData(old => old && { ...old, settings: { ...old.settings, ...values } });
        try {
            await api.patch("/profile/me", values);
            load();
        } catch (e) {
            setNotice(errorText(e));
        }
    };

    if (error) return <Failure text={error} retry={load}/>;
    if (!data) return <Loading/>;

    return <div className="grid gap-5">
        <PageHead title="Bildirishnomalar" text={`${data.unread} ta o'qilmagan`}
                  right={<button type="button" onClick={readAll} disabled={data.items.every(x => x.read || x.id === null)} className={ghostButton}>Hammasini o'qildi deb belgilash</button>}/>
        <Notice text={notice}/>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
            <Card className="h-fit p-2">
                {data.items.length === 0 && <div className="p-3"><Empty icon="bell" title="Bildirishnoma yo'q" text="Yangi duel, liga natijasi va izohlar shu yerda chiqadi."/></div>}
                {data.items.map(item => {
                    const body = <>
                        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-chip"><Icon name={item.icon} size={30}/></span>
                        <span className="min-w-0 flex-1">
                            <span className="block font-extrabold">{item.title}</span>
                            <span className="block truncate text-sm text-muted">{item.text}</span>
                        </span>
                        <span className="shrink-0 text-xs text-muted">{ago(item.date)}</span>
                        {!item.read && <span className="size-2.5 shrink-0 rounded-full bg-lime" aria-label="o'qilmagan"/>}
                    </>;
                    const look = `flex items-center gap-4 rounded-2xl p-3 ${item.read ? "opacity-70" : ""}`;
                    return item.link
                        ? <Link key={item.key} to={item.link} className={`${look} hover:bg-chip`}>{body}</Link>
                        : <div key={item.key} className={look}>{body}</div>;
                })}
            </Card>

            <Card className="h-fit">
                <CardTitle>Sozlamalar</CardTitle>
                <div className="grid gap-4 text-sm">
                    <label className="flex items-center gap-3">
                        <span className="flex-1 font-semibold">Kunlik eslatma</span>
                        <input type="time" value={data.settings.reminder} onChange={e => e.target.value && setting({ reminder: e.target.value })}
                               className="h-9 rounded-xl border border-line bg-bg px-2 font-bold outline-none focus:border-lime"/>
                    </label>
                    <label className="flex cursor-pointer items-center gap-3">
                        <span className="flex-1 font-semibold">Duel chaqiruvlari</span>
                        <span className="text-muted">{data.settings.duelAlerts ? "yoqilgan" : "o'chirilgan"}</span>
                        <input type="checkbox" checked={data.settings.duelAlerts} onChange={e => setting({ duelAlerts: e.target.checked })} className="size-5 cursor-pointer accent-[#C6F135]"/>
                    </label>
                    <div className="flex items-center gap-3">
                        <span className="flex-1 font-semibold">Liga natijalari</span>
                        <span className="text-muted">yakshanba</span>
                    </div>
                    <Link to="/settings" className="font-bold text-lime">Batafsil →</Link>
                </div>
            </Card>
        </div>
    </div>;
}
