import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api, errorText } from "../api";
import { ghostButton, primaryButton } from "./Modal";
import { Empty, Failure, Loading } from "./State";

type EssentialWord = { id: number | null; value: string; pos: string; translation: string; example: string; usage: string };
type EssentialUnit = { unit: number; listId: number | null; words: EssentialWord[] };
type Essential = { title: string; dictionaryId: number; units: EssentialUnit[] };

// Lug'at sahifasidagi "Essential 1" filtri: 30 bo'lim, tarjima va misollar
export default function EssentialWords({ search }: { search: string }) {
    const [data, setData] = useState<Essential | null>(null);
    const [error, setError] = useState("");
    const [reload, setReload] = useState(0);
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState("");
    const [params, setParams] = useSearchParams();
    const navigate = useNavigate();
    const current = Math.min(Math.max(Number(params.get("unit")) || 1, 1), 30);

    const setUnit = (unit: number) => {
        const next = new URLSearchParams(params);
        next.set("unit", String(unit));
        next.delete("search");
        setParams(next);
    };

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
    const query = search.trim().toLowerCase();
    const found = query
        ? data.units.flatMap(u => u.words.filter(w => w.value.toLowerCase().includes(query) || w.translation.toLowerCase().includes(query)).map(w => ({ ...w, unit: u.unit })))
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

    if (query) {
        if (found.length === 0) return <Empty icon="search" title="Hech narsa topilmadi" text={`Essential 1 da "${search}" so'zi yo'q`}/>;
        return <section className="overflow-hidden rounded-3xl border border-line bg-card">
            <h2 className="p-5 text-lg font-extrabold">Essential 1 dan topildi · {found.length}</h2>
            <ul className="flex flex-col divide-y divide-line border-t border-line">
                {found.map(w => <li key={`${w.unit}-${w.value}`} className="grid gap-1 px-5 py-3 sm:grid-cols-[minmax(0,14rem)_1fr_auto] sm:items-center sm:gap-4">
                    <WordTitle word={w}/>
                    <span className="font-semibold text-lime-700 dark:text-lime">{w.translation}</span>
                    <button type="button" onClick={() => setUnit(w.unit)}
                            className="cursor-pointer justify-self-start text-sm font-bold text-accent hover:underline">Unit {w.unit} →</button>
                </li>)}
            </ul>
        </section>;
    }

    return <>
        <nav aria-label="Bo'limlar" className="grid grid-cols-5 gap-2 sm:grid-cols-6 lg:grid-cols-10">
            {data.units.map(u => <button key={u.unit} type="button" onClick={() => setUnit(u.unit)} aria-pressed={u.unit === current}
                                         className={`relative h-12 cursor-pointer rounded-2xl text-sm font-extrabold transition ${u.unit === current ? "bg-lime text-navy" : "border border-line bg-card hover:bg-chip"}`}>
                {u.unit}
                {u.listId !== null && <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-emerald-500" title="Ro'yxatlaringizda bor"/>}
            </button>)}
        </nav>

        <section className="flex flex-col overflow-hidden rounded-3xl border border-line bg-card">
            <header className="flex flex-wrap items-center gap-4 p-5">
                <div className="min-w-0 flex-1">
                    <h2 className="text-2xl font-extrabold">Unit {unit.unit}</h2>
                    <p className="text-sm text-muted">
                        {unit.words.length} so'z{added > 0 && <> · {added} ta unit ro'yxatlaringizda</>}
                    </p>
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
                <button type="button" disabled={current === 1} onClick={() => setUnit(current - 1)} className={ghostButton}>← Oldingi</button>
                <span className="text-sm font-bold text-muted">{current} / 30</span>
                <button type="button" disabled={current === 30} onClick={() => setUnit(current + 1)} className={ghostButton}>Keyingi →</button>
            </footer>
        </section>
    </>;
}

function WordTitle({ word }: { word: EssentialWord }) {
    const title = <><b className="text-lg">{word.value}</b> <span className="text-xs font-bold text-muted">{word.pos}</span></>;
    return word.id ? <Link to={`/words/${word.id}`} className="hover:underline">{title}</Link> : <span>{title}</span>;
}
