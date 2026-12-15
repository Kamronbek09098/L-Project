import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import { useMe } from "../components/MeProvider";
import { primaryButton } from "../components/Modal";
import { Empty, Failure, Loading } from "../components/State";
import { Card, CardTitle, Notice } from "../components/Ui";
import { money, type Plan } from "../me";

const FEATURES = [
    { name: "Takrorlash", free: "cheksiz", premium: "cheksiz" },
    { name: "O'yinlar va duellar", free: "bor", premium: "bor" },
    { name: "Liga va nishonlar", free: "bor", premium: "bor" },
    { name: "Premium nishoni", free: "—", premium: "✓" },
    { name: "Yangi imkoniyatlar birinchi bo'lib", free: "—", premium: "✓" },
];

const FAQ = [
    { q: "Qanday to'layman?", a: "Payme, Click yoki Uzum orqali to'lov so'rovi yuborasiz. To'lov tasdiqlangach Premium avtomatik faollashadi." },
    { q: "Muddat tugasa nima bo'ladi?", a: "Hisobingiz va barcha so'zlaringiz saqlanib qoladi, faqat Premium imkoniyatlari o'chadi." },
    { q: "Muddatni uzaytirsam?", a: "Yangi to'lov joriy muddatning oxiriga qo'shiladi — hech bir kun yo'qolmaydi." },
];

export default function PremiumPage() {
    const { me } = useMe();
    const navigate = useNavigate();
    const [plans, setPlans] = useState<Plan[] | null>(null);
    const [selected, setSelected] = useState<number | null>(null);
    const [error, setError] = useState("");
    const [open, setOpen] = useState<number | null>(null);

    useEffect(() => {
        api.get<Plan[]>("/premium/plans")
            .then(r => {
                setPlans(r.data);
                const best = [...r.data].sort((a, b) => a.price / a.months - b.price / b.months)[0];
                setSelected(best?.id ?? null);
            })
            .catch(e => setError(errorText(e)));
    }, []);

    if (error) return <Failure text={error}/>;
    if (!plans) return <Loading/>;

    const base = plans.length ? Math.max(...plans.map(p => p.price / p.months)) : 0;
    const bestId = [...plans].sort((a, b) => a.price / a.months - b.price / b.months)[0]?.id;
    const chosen = plans.find(p => p.id === selected);

    return <div className="grid gap-5 xl:grid-cols-[1fr_300px]">
        <div className="flex min-w-0 flex-col gap-5">
            <section className="relative overflow-hidden rounded-[22px] bg-gradient-to-r from-[#3B2FD0] via-[#5B3FE8] to-[#9B4DFF] p-6 text-white sm:p-8">
                <p className="text-xs font-extrabold tracking-widest uppercase">Tilyor Premium</p>
                <h1 className="mt-2 max-w-lg text-3xl leading-tight font-extrabold sm:text-4xl">O'rganishni yangi bosqichga olib chiqing</h1>
                <p className="mt-2 text-white/80">{me?.premium ? `Premium faol · ${me.premium.endDate} gacha` : "Istalgan vaqtda muddatni uzaytirish mumkin"}</p>
                <Icon name="crown" size={130} className="absolute top-1/2 right-6 hidden -translate-y-1/2 md:block"/>
                <Icon name="sparkles" size={48} className="absolute right-40 bottom-5 hidden md:block"/>
            </section>

            {me?.premium && <Notice tone="ok" text={`Sizda "${me.premium.plan}" rejasi faol — ${me.premium.endDate} gacha. Yangi to'lov muddatni uzaytiradi.`}/>}

            {plans.length === 0 ? <Empty icon="crown" title="Hozircha tariflar yo'q"/> : <div className="grid gap-3 md:grid-cols-3">
                {plans.map(p => {
                    const perMonth = Math.round(p.price / p.months);
                    const save = base ? Math.round((1 - perMonth / base) * 100) : 0;
                    return <button key={p.id} type="button" onClick={() => setSelected(p.id)} aria-pressed={selected === p.id}
                                   className={`relative cursor-pointer rounded-[22px] border-2 bg-card p-5 text-left transition ${selected === p.id ? "border-lime shadow-[0_0_0_4px_rgba(198,241,53,0.15)]" : "border-line hover:border-lime/50"}`}>
                        {p.id === bestId && save > 0 && <span className="absolute -top-3 right-4 rounded-full bg-lime px-3 py-0.5 text-xs font-extrabold text-navy">−{save}% · eng foydali</span>}
                        <p className="font-bold">{p.title} · {p.months} oy</p>
                        <p className="mt-2 text-3xl font-extrabold">{money(perMonth)}</p>
                        <p className="mt-1 text-xs text-muted">oyiga · jami {money(p.price)}</p>
                        {p.description && <p className="mt-2 text-xs text-muted">{p.description}</p>}
                    </button>;
                })}
            </div>}

            {chosen && <div className="flex flex-wrap items-center gap-4">
                <button type="button" onClick={() => navigate(`/premium/pay?plan=${chosen.id}`)} className={`${primaryButton} h-14 px-8 text-lg`}>
                    {me?.premium ? "Muddatni uzaytirish" : "Premium olish"}
                </button>
                <span className="text-sm text-muted">{money(chosen.price)} · Payme, Click, Uzum</span>
            </div>}

            <section className="overflow-hidden rounded-[22px] border border-line bg-card">
                <div className="grid grid-cols-[1.5fr_1fr_1fr] gap-2 border-b border-line px-5 py-3 text-xs font-extrabold text-muted">
                    <span>Imkoniyat</span><span className="text-center">Bepul</span><span className="text-center text-accent">Premium</span>
                </div>
                {FEATURES.map(f => <div key={f.name} className="grid grid-cols-[1.5fr_1fr_1fr] gap-2 border-b border-line px-5 py-3 text-sm last:border-0">
                    <span className="font-bold">{f.name}</span><span className="text-center text-muted">{f.free}</span><span className="text-center font-extrabold">{f.premium}</span>
                </div>)}
            </section>
        </div>

        <aside className="flex flex-col gap-5">
            <Card>
                <CardTitle>Ko'p so'raladigan savollar</CardTitle>
                <ul className="flex flex-col divide-y divide-line">
                    {FAQ.map((f, i) => <li key={f.q}>
                        <button type="button" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}
                                className="flex w-full cursor-pointer items-center gap-2 py-3 text-left text-sm font-extrabold">
                            <span className="flex-1">{f.q}</span><span className={`transition ${open === i ? "rotate-90" : ""}`}>›</span>
                        </button>
                        {open === i && <p className="pb-3 text-sm text-muted">{f.a}</p>}
                    </li>)}
                </ul>
            </Card>
            <Link to="/premium/pay" className="text-sm font-extrabold text-accent">To'lovlar tarixi →</Link>
        </aside>
    </div>;
}
