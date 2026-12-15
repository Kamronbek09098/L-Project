import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import { useMe } from "../components/MeProvider";
import { primaryButton } from "../components/Modal";
import { Failure, Loading } from "../components/State";
import { Card, CardTitle, Notice, PageHead } from "../components/Ui";
import { money, type PaymentProvider, type PaymentRow, type Plan, type Subscription } from "../me";

const PROVIDERS: { key: PaymentProvider; label: string }[] = [
    { key: "payme", label: "Payme" },
    { key: "click", label: "Click" },
    { key: "uzum", label: "Uzum" },
];

const STATUS: Record<PaymentRow["status"], { label: string; look: string }> = {
    pending: { label: "Kutilmoqda", look: "bg-amber-400/15 text-amber-500" },
    paid: { label: "To'langan", look: "bg-emerald-500/15 text-emerald-500" },
    failed: { label: "Xato", look: "bg-rose-500/15 text-rose-500" },
    refunded: { label: "Qaytarilgan", look: "bg-chip text-muted" },
};

export default function PaymentPage() {
    const { refresh } = useMe();
    const [params] = useSearchParams();
    const [plans, setPlans] = useState<Plan[] | null>(null);
    const [planId, setPlanId] = useState(Number(params.get("plan")) || 0);
    const [provider, setProvider] = useState<PaymentProvider>("payme");
    const [mine, setMine] = useState<{ subscription: Subscription | null; payments: PaymentRow[] } | null>(null);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [ok, setOk] = useState("");
    const [saving, setSaving] = useState(false);
    const [reload, setReload] = useState(0);

    useEffect(() => {
        api.get<Plan[]>("/premium/plans")
            .then(r => {
                setPlans(r.data);
                setPlanId(id => r.data.some(p => p.id === id) ? id : r.data[0]?.id ?? 0);
            })
            .catch(e => setError(errorText(e)));
    }, []);

    useEffect(() => {
        api.get<{ subscription: Subscription | null; payments: PaymentRow[] }>("/premium/me").then(r => setMine(r.data)).catch(() => undefined);
    }, [reload]);

    if (error) return <Failure text={error}/>;
    if (!plans) return <Loading/>;

    const plan = plans.find(p => p.id === planId);
    const pending = mine?.payments.find(p => p.status === "pending");

    const pay = async () => {
        if (!plan) return;
        setSaving(true);
        setNotice("");
        setOk("");
        try {
            await api.post("/premium/checkout", { planId: plan.id, provider });
            setOk("To'lov so'rovi yaratildi. To'lov tasdiqlangach Premium avtomatik faollashadi.");
            setReload(reload + 1);
            refresh();
        } catch (e) {
            setNotice(errorText(e));
        } finally {
            setSaving(false);
        }
    };

    const autoRenew = async (value: boolean) => {
        try {
            await api.post("/premium/auto-renew", { autoRenew: value });
            setReload(reload + 1);
        } catch (e) {
            setNotice(errorText(e));
        }
    };

    return <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <div className="flex min-w-0 flex-col gap-5">
            <PageHead title="To'lov" text={plan ? `Premium · ${plan.title} · ${plan.months} oy` : "Tarifni tanlang"}
                      right={<Link to="/premium" className="text-sm font-extrabold text-accent">← Tariflar</Link>}/>

            <Card>
                <CardTitle>Tarif</CardTitle>
                <div className="grid gap-2 sm:grid-cols-3">
                    {plans.map(p => <button key={p.id} type="button" onClick={() => setPlanId(p.id)} aria-pressed={p.id === planId}
                                            className={`h-14 cursor-pointer rounded-2xl border-2 font-extrabold transition ${p.id === planId ? "border-lime bg-lime/10" : "border-line hover:border-lime/50"}`}>
                        {p.title} · {p.months} oy
                    </button>)}
                </div>
            </Card>

            <Card>
                <CardTitle>To'lov usuli</CardTitle>
                <div className="grid grid-cols-3 gap-2">
                    {PROVIDERS.map(p => <button key={p.key} type="button" onClick={() => setProvider(p.key)} aria-pressed={p.key === provider}
                                                className={`h-14 cursor-pointer rounded-2xl border-2 font-extrabold transition ${p.key === provider ? "border-lime bg-lime/10" : "border-line hover:border-lime/50"}`}>
                        {p.label}
                    </button>)}
                </div>
                <p className="mt-4 flex items-center gap-2 text-xs text-muted"><Icon name="lock" size={20}/>Karta ma'lumotlari Tilyor'da saqlanmaydi — to'lov tanlangan tizim orqali amalga oshiriladi.</p>
            </Card>

            <Card>
                <CardTitle>To'lovlar tarixi</CardTitle>
                {!mine && <Loading/>}
                {mine && mine.payments.length === 0 && <p className="text-sm text-muted">Hali to'lov yo'q</p>}
                <ul className="flex flex-col divide-y divide-line">
                    {mine?.payments.map(p => <li key={p.id} className="flex items-center gap-3 py-3 text-sm">
                        <span className="min-w-0 flex-1">
                            <b>{p.plan}</b> · {PROVIDERS.find(x => x.key === p.provider)?.label}
                            <span className="block text-xs text-muted">{new Date(p.createdAt).toLocaleString("uz-UZ")}</span>
                        </span>
                        <b>{money(p.amount)}</b>
                        <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${STATUS[p.status].look}`}>{STATUS[p.status].label}</span>
                    </li>)}
                </ul>
            </Card>
        </div>

        <aside className="flex flex-col gap-5">
            <Card>
                <div className="flex items-center gap-3">
                    <Icon name="crown" size={44}/>
                    <div><p className="font-extrabold">Tilyor Premium</p><p className="text-xs text-muted">{plan ? `${plan.months} oy · 1 kishi` : "—"}</p></div>
                </div>
                <div className="mt-4 flex flex-col divide-y divide-line text-sm">
                    <p className="flex justify-between py-2.5"><span className="text-muted">Narx</span><b>{plan ? money(plan.price) : "—"}</b></p>
                    <p className="flex justify-between py-2.5"><span className="text-muted">Oyiga</span><b>{plan ? money(Math.round(plan.price / plan.months)) : "—"}</b></p>
                    <p className="flex items-end justify-between py-3"><span className="font-extrabold">Jami</span><b className="text-3xl">{plan ? money(plan.price) : "—"}</b></p>
                </div>
                <div className="mt-2 flex flex-col gap-3">
                    {pending && <Notice tone="info" text={`Sizda kutilayotgan to'lov bor (${money(pending.amount)}). Tasdiqlangach Premium faollashadi.`}/>}
                    <Notice text={notice}/>
                    <Notice text={ok} tone="ok"/>
                    <button type="button" onClick={pay} disabled={saving || !plan || Boolean(pending)} className={`${primaryButton} h-12`}>
                        {saving ? "Yuborilmoqda…" : "Tasdiqlash"}
                    </button>
                </div>
            </Card>
            {mine?.subscription && <Card>
                <CardTitle>Joriy obuna</CardTitle>
                <p className="text-sm"><b>{mine.subscription.plan.title}</b> · {mine.subscription.endDate} gacha</p>
                <label className="mt-3 flex cursor-pointer items-center justify-between text-sm font-bold">
                    Avtomatik uzaytirish
                    <input type="checkbox" checked={mine.subscription.autoRenew} onChange={e => autoRenew(e.target.checked)} className="size-5 accent-lime"/>
                </label>
            </Card>}
        </aside>
    </div>;
}
