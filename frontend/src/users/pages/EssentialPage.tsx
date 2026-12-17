import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import { ghostButton, primaryButton } from "../components/Modal";
import { Failure, Loading } from "../components/State";

type EssentialWord = { id: number | null; value: string; pos: string; translation: string; example: string; usage: string };
type EssentialUnit = { unit: number; listId: number | null; words: EssentialWord[] };
type Essential = { title: string; dictionaryId: number; units: EssentialUnit[] };

export default function EssentialPage() {
    const [data, setData] = useState<Essential | null>(null);
    const [error, setError] = useState("");
    const [reload, setReload] = useState(0);
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState("");
    const [query, setQuery] = useState("");
    const [params, setParams] = useSearchParams();
    const navigate = useNavigate();
    const current = Math.min(Math.max(Number(params.get("unit")) || 1, 1), 30);

    useEffect(() => {
        let active = true;
        setError("");
        api.get<Essential>("/essential")
            .then(r => active && setData(r.data))
            .catch(e => active && setError(errorText(e)));
        return () => {
            active = false;
        };
    }, [reload]);

    if (error) return <Failure text={error} retry={() => setReload(reload + 1)}/>;
    if (!data) return <Loading/>;

    const unit = data.units[current - 1];
    const added = data.units.filter(u => u.listId !== null).length;
    const search = query.trim().toLowerCase();
    const found = search
        ? data.units.flatMap(u => u.words.filter(w => w.value.toLowerCase().includes(search) || w.translation.toLowerCase().includes(search)).map(w => ({ ...w, unit: u.unit })))
        : [];

    const add = async () => {
        setBusy(true);
        setNotice("");
        try {
            const { data: result } = await api.post<{ listId: number; added: number }>(`/essential/${current}/add`);
            navigate(`/lists/${result.listId}`);
        } catch (e) {
            setNotice(errorText(e));
            setBusy(false);
        }
    };

    return <div className="flex flex-col gap-6">
        <section className="relative overflow-hidden rounded-[28px] bg-navy p-6 text-white sm:p-8">
            <div className="absolute -top-24 -right-10 size-72 rounded-full bg-lime/20 blur-3xl"/>
            <div className="absolute -bottom-32 left-1/4 size-72 rounded-full bg-indigo-600/30 blur-3xl"/>
            <div className="relative flex flex-wrap items-center gap-5">
                <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold tracking-wider text-lime uppercase">Kitob bo'yicha</p>
                    <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">{data.title}</h1>
                    <p className="mt-2 text-white/70">
                        <b className="text-white">30</b> bo'lim · <b className="text-white">600</b> so'z · o'zbekcha tarjima va misollar bilan
                        {added > 0 && <> · <b className="text-lime">{added}</b> bo'lim ro'yxatlaringizda</>}
                    </p>
                </div>
                <Icon name="books" size={96} className="hidden sm:block"/>
            </div>
            <input value={query} onChange={e => setQuery(e.target.value)} placeholder="600 so'z ichidan qidirish: inglizcha yoki o'zbekcha"
                   className="relative mt-6 h-12 w-full max-w-md rounded-2xl border border-white/15 bg-white/10 px-4 text-white placeholder:text-white/50 outline-none focus:border-lime"/>
        </section>

        {search && <section className="rounded-3xl border border-line bg-card p-5">
            <h2 className="text-lg font-extrabold">Qidiruv natijasi · {found.length}</h2>
            {found.length === 0 && <p className="mt-2 text-sm text-muted">Hech narsa topilmadi.</p>}
            <ul className="mt-3 flex flex-col divide-y divide-line">
                {found.slice(0, 50).map(w => <li key={`${w.unit}-${w.value}`} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2">
                    <WordTitle word={w}/>
                    <span className="flex-1 text-muted">{w.translation}</span>
                    <button type="button" onClick={() => { setParams({ unit: String(w.unit) }); setQuery(""); }}
                            className="cursor-pointer text-sm font-bold text-accent hover:underline">Unit {w.unit} →</button>
                </li>)}
            </ul>
        </section>}

        <nav aria-label="Bo'limlar" className="grid grid-cols-5 gap-2 sm:grid-cols-6 lg:grid-cols-10">
            {data.units.map(u => <button key={u.unit} type="button" onClick={() => setParams({ unit: String(u.unit) })} aria-pressed={u.unit === current}
                                         className={`relative h-12 cursor-pointer rounded-2xl text-sm font-extrabold transition ${u.unit === current ? "bg-lime text-navy" : "border border-line bg-card hover:bg-chip"}`}>
                {u.unit}
                {u.listId !== null && <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-emerald-500" title="Ro'yxatlaringizda bor"/>}
            </button>)}
        </nav>

        <section className="flex flex-col overflow-hidden rounded-3xl border border-line bg-card">
            <header className="flex flex-wrap items-center gap-4 p-5">
                <div className="min-w-0 flex-1">
                    <h2 className="text-2xl font-extrabold">Unit {unit.unit}</h2>
                    <p className="text-sm text-muted">{unit.words.length} so'z · {unit.words.slice(0, 4).map(w => w.value).join(", ")}…</p>
                </div>
                {unit.listId !== null
                    ? <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={add} disabled={busy} className={ghostButton}>Yangilash</button>
                        <Link to={`/lists/${unit.listId}`} className={primaryButton}>Ro'yxatni ochish</Link>
                    </div>
                    : <button type="button" onClick={add} disabled={busy} className={primaryButton}>
                        {busy ? "Qo'shilmoqda..." : "+ Ro'yxatlarimga qo'shish"}
                    </button>}
            </header>
            {notice && <p role="alert" className="mx-5 mb-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm font-semibold">{notice}</p>}

            <ol className="flex flex-col divide-y divide-line border-t border-line">
                {unit.words.map((w, i) => <li key={w.value} className="grid gap-1 px-5 py-4 sm:grid-cols-[2.5rem_minmax(0,14rem)_1fr] sm:gap-4">
                    <span className="hidden text-sm font-bold text-muted sm:block">{i + 1}</span>
                    <div className="flex flex-col">
                        <WordTitle word={w}/>
                        <span className="font-semibold text-lime-700 dark:text-lime">{w.translation}</span>
                    </div>
                    <div className="text-sm">
                        <p>{w.example}</p>
                        <p className="text-muted">{w.usage}</p>
                    </div>
                </li>)}
            </ol>

            <footer className="flex items-center justify-between gap-3 border-t border-line p-4">
                <button type="button" disabled={current === 1} onClick={() => setParams({ unit: String(current - 1) })} className={ghostButton}>← Oldingi</button>
                <span className="text-sm font-bold text-muted">{current} / 30</span>
                <button type="button" disabled={current === 30} onClick={() => setParams({ unit: String(current + 1) })} className={ghostButton}>Keyingi →</button>
            </footer>
        </section>
    </div>;
}

function WordTitle({ word }: { word: EssentialWord }) {
    const title = <><b className="text-lg">{word.value}</b> <span className="text-xs font-bold text-muted">{word.pos}</span></>;
    return word.id ? <Link to={`/words/${word.id}`} className="hover:underline">{title}</Link> : <span>{title}</span>;
}
