import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import { ghostButton } from "../components/Modal";
import { Failure, Loading } from "../components/State";
import { Card, CardTitle, Notice, PageHead, Soon } from "../components/Ui";
import { ago, describeDevice, type Device, type DeviceKind } from "../me";

const PATHS: Record<DeviceKind, string> = {
    desktop: "M3 5h18v11H3zM8 20h8M12 16v4",
    mobile: "M7 2h10v20H7zM11 18h2",
    tablet: "M5 3h14v18H5zM11 18h2",
    unknown: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18",
};

const time = (value: string) => new Date(value).toLocaleString("uz-UZ", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

// Sozlamalar → Qurilmalar va xavfsizlik
export default function DevicesPage() {
    const [items, setItems] = useState<Device[] | null>(null);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState<{ text: string; tone: "ok" | "error" } | null>(null);
    const [busy, setBusy] = useState<number | "others" | null>(null);
    const [confirm, setConfirm] = useState(false);

    const load = () => api.get<Device[]>("/devices").then(r => setItems(r.data)).catch(e => setError(errorText(e)));
    useEffect(() => {
        load();
    }, []);

    const message = (e: unknown) => (e as { response?: { data?: { message?: string } } })?.response?.data?.message === "A new device cannot sign out older devices for 24 hours"
        ? "Bu qurilma yaqinda ulangan. Xavfsizlik uchun u o'zidan oldingi qurilmalarni 24 soat chiqara olmaydi."
        : errorText(e);

    const revoke = async (id: number) => {
        setBusy(id);
        setNotice(null);
        try {
            await api.post(`/devices/${id}/revoke`);
            setNotice({ text: "Qurilma akkauntdan chiqarildi", tone: "ok" });
            await load();
        } catch (e) {
            setNotice({ text: message(e), tone: "error" });
        } finally {
            setBusy(null);
        }
    };

    const revokeOthers = async () => {
        setBusy("others");
        setNotice(null);
        try {
            const { data } = await api.post<{ revoked: number }>("/devices/revoke-others");
            setNotice({ text: `Boshqa qurilmalardan chiqildi (${data.revoked} ta)`, tone: "ok" });
            await load();
        } catch (e) {
            setNotice({ text: message(e), tone: "error" });
        } finally {
            setBusy(null);
            setConfirm(false);
        }
    };

    if (error) return <Failure text={error} retry={load}/>;
    if (!items) return <Loading/>;

    const others = items.filter(x => !x.isCurrent);
    const blocked = others.some(x => !x.canRevoke);

    return <div className="mx-auto flex max-w-3xl flex-col gap-5">
        <Link to="/settings" className="text-sm font-bold text-muted hover:text-ink">← Sozlamalar</Link>
        <PageHead title="Qurilmalar va xavfsizlik" text="Akkauntingizga ulangan qurilmalar. Tanimagan qurilmani darhol chiqaring va parolni almashtiring."/>

        <Card className="flex items-center gap-4">
            <Icon name="lock" size={52}/>
            <div className="min-w-0 flex-1">
                <p className="text-lg font-extrabold">{others.length === 0 ? "Akkaunt himoyalangan" : `${items.length} ta qurilmada kirilgan`}</p>
                <p className="text-sm text-muted">Parolni almashtirsangiz, shu qurilmadan boshqa hamma qurilmalar avtomatik chiqariladi.</p>
            </div>
        </Card>

        <Card>
            <CardTitle right={others.length > 0 && <button type="button" onClick={() => setConfirm(true)} disabled={blocked || busy !== null} className={`${ghostButton} h-9 text-sm`}>Boshqalaridan chiqish</button>}>
                Faol seanslar · {items.length}
            </CardTitle>

            {blocked && <div className="mb-4"><Notice tone="info" text="Bu qurilma yaqinda ulangan. Xavfsizlik uchun u o'zidan oldin ulangan qurilmalarni 24 soat o'tmaguncha chiqara olmaydi."/></div>}
            {notice && <div className="mb-4"><Notice text={notice.text} tone={notice.tone}/></div>}

            {confirm && <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4">
                <p className="min-w-0 flex-1 text-sm font-semibold">Joriy qurilmadan tashqari {others.length} ta qurilma chiqariladi. Ular qayta kirishi kerak bo'ladi.</p>
                <button type="button" onClick={() => setConfirm(false)} className={`${ghostButton} h-9 text-sm`}>Bekor qilish</button>
                <button type="button" onClick={revokeOthers} disabled={busy !== null} className="h-9 cursor-pointer rounded-2xl bg-rose-500 px-4 text-sm font-extrabold text-white disabled:opacity-60">Chiqarish</button>
            </div>}

            {items.length === 0 && <p className="text-sm text-muted">Faol qurilma topilmadi. Qayta kirsangiz, qurilma shu yerda ko'rinadi.</p>}

            <ul className="grid gap-2">
                {items.map(x => {
                    const device = describeDevice(x.userAgent);
                    return <li key={x.id} className={`flex flex-wrap items-center gap-4 rounded-2xl p-3 ${x.isCurrent ? "bg-lime/10 ring-1 ring-lime/40" : "bg-chip"}`}>
                        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-card text-ink">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PATHS[device.kind]}/></svg>
                        </span>
                        <div className="min-w-0 flex-1">
                            <p className="flex flex-wrap items-center gap-2 font-extrabold">
                                {x.userAgent ? `${device.browser} · ${device.os}` : "Noma'lum qurilma"}
                                {x.isCurrent && <span className="rounded-full bg-lime px-2 py-0.5 text-[11px] font-extrabold text-navy">Shu qurilma</span>}
                            </p>
                            <p className="text-xs text-muted">{x.ipAddress ? `IP: ${x.ipAddress} · ` : ""}{x.isCurrent ? "hozir faol" : `oxirgi faollik: ${ago(x.lastSeenAt)}`}</p>
                            <p className="text-xs text-muted">Kirilgan: {time(x.createdAt)}</p>
                        </div>
                        {!x.isCurrent && x.canRevoke && <button type="button" onClick={() => revoke(x.id)} disabled={busy !== null}
                                                                 className="cursor-pointer text-sm font-bold text-rose-500 disabled:opacity-50">{busy === x.id ? "Chiqarilmoqda…" : "Chiqish"}</button>}
                        {!x.isCurrent && !x.canRevoke && x.revokeLockedUntil && <span className="text-xs text-muted" title="Yangi qurilma o'zidan oldingi qurilmalarni 24 soat chiqara olmaydi">🔒 {time(x.revokeLockedUntil)} dan keyin</span>}
                    </li>;
                })}
            </ul>
        </Card>

        <Card className="grid gap-4">
            <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                    <p className="font-extrabold">Ikki bosqichli tasdiqlash</p>
                    <p className="text-sm text-muted">Yangi qurilmada SMS-kod so'raladi</p>
                </div>
                <Soon/>
            </div>
            <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                    <p className="font-extrabold">Kirish haqida xabar</p>
                    <p className="text-sm text-muted">Notanish kirishda darhol ogohlantirish</p>
                </div>
                <Soon/>
            </div>
        </Card>
    </div>;
}
