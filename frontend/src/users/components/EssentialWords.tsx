import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, errorText } from "../api";
import { LEVEL_COLORS } from "./levels";
import { ListPicker } from "./AddToList";
import Modal, { ghostButton, primaryButton } from "./Modal";
import { Empty, Failure, Loading } from "./State";

type EssentialWord = { id: number | null; value: string; pos: string; level: string | null; translation: string; example: string; usage: string };
type EssentialUnit = { unit: number; words: EssentialWord[] };
type Essential = { title: string; dictionaryId: number; units: EssentialUnit[] };

// Lug'at sahifasidagi "Essential 1/2" filtri: 30 bo'lim, tarjima va misollar
export default function EssentialWords({ book, search }: { book: number; search: string }) {
    const [data, setData] = useState<Essential | null>(null);
    const [error, setError] = useState("");
    const [reload, setReload] = useState(0);
    const [pick, setPick] = useState<{ title: string; ids: number[] } | null>(null);
    const [params, setParams] = useSearchParams();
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
        api.get<Essential>("/essential", { params: { book } })
            .then(r => active && setData(r.data))
            .catch(e => active && setError(errorText(e)));
        return () => {
            active = false;
        };
    }, [reload, book]);

    if (error) return <Failure text={error} retry={() => setReload(reload + 1)}/>;
    if (!data) return <Loading/>;

    const unit = data.units[current - 1];
    const query = search.trim().toLowerCase();
    const found = query
        ? data.units.flatMap(u => u.words.filter(w => w.value.toLowerCase().includes(query) || w.translation.toLowerCase().includes(query)).map(w => ({ ...w, unit: u.unit })))
        : [];

    const choose = (title: string, words: EssentialWord[]) => setPick({ title, ids: words.flatMap(w => w.id === null ? [] : [w.id]) });
    const chooseWord = (w: EssentialWord) => choose(`“${w.value}” so'zini qo'shish`, [w]);
    const modal = pick && <Modal title={pick.title} icon="books" onClose={() => setPick(null)}>
        <ListPicker wordIds={pick.ids} dictionaryId={data.dictionaryId}/>
    </Modal>;

    if (query) {
        if (found.length === 0) return <Empty icon="search" title="Hech narsa topilmadi" text={`Essential ${book} da "${search}" so'zi yo'q`}/>;
        return <section className="overflow-hidden rounded-3xl border border-line bg-card">
            {modal}
            <h2 className="p-5 text-lg font-extrabold">Essential {book} dan topildi · {found.length}</h2>
            <ul className="flex flex-col divide-y divide-line border-t border-line">
                {found.map(w => <li key={`${w.unit}-${w.value}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3">
                    <span className="w-full sm:w-56"><WordTitle word={w}/></span>
                    <span className="min-w-0 flex-1 font-semibold text-lime-700 dark:text-lime">{w.translation}</span>
                    <button type="button" onClick={() => setUnit(w.unit)} className="cursor-pointer text-sm font-bold text-accent hover:underline">Unit {w.unit} →</button>
                    <AddButton word={w} onClick={() => chooseWord(w)}/>
                </li>)}
            </ul>
        </section>;
    }

    return <>
        {modal}
        <nav aria-label="Bo'limlar" className="grid grid-cols-5 gap-2 sm:grid-cols-6 lg:grid-cols-10">
            {data.units.map(u => <button key={u.unit} type="button" onClick={() => setUnit(u.unit)} aria-pressed={u.unit === current}
                                         className={`h-12 cursor-pointer rounded-2xl text-sm font-extrabold transition ${u.unit === current ? "bg-lime text-navy" : "border border-line bg-card hover:bg-chip"}`}>
                {u.unit}
            </button>)}
        </nav>

        <section className="flex flex-col overflow-hidden rounded-3xl border border-line bg-card">
            <header className="flex flex-wrap items-center gap-4 p-5">
                <div className="min-w-0 flex-1">
                    <h2 className="text-2xl font-extrabold">Unit {unit.unit}</h2>
                    <p className="text-sm text-muted">{unit.words.length} so'z · bitta so'zni yoki butun unitni ro'yxatingizga qo'shing</p>
                </div>
                <button type="button" onClick={() => choose(`Unit ${unit.unit}: ${unit.words.length} ta so'zni qo'shish`, unit.words)} className={primaryButton}>
                    + Butun unitni ro'yxatga qo'shish
                </button>
            </header>

            <ol className="flex flex-col divide-y divide-line border-t border-line">
                {unit.words.map((w, i) => <li key={w.value} className="grid gap-2 px-5 py-4 sm:grid-cols-[2.5rem_minmax(0,14rem)_1fr_auto] sm:gap-4">
                    <span className="hidden text-sm font-bold text-muted sm:block">{i + 1}</span>
                    <div className="flex flex-col">
                        <WordTitle word={w}/>
                        <span className="font-semibold text-lime-700 dark:text-lime">{w.translation}</span>
                    </div>
                    <div className="text-sm">
                        <p>{w.example}</p>
                        <p className="text-muted">{w.usage}</p>
                    </div>
                    <AddButton word={w} onClick={() => chooseWord(w)}/>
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

function AddButton({ word, onClick }: { word: EssentialWord; onClick: () => void }) {
    if (word.id === null) return null;
    return <button type="button" onClick={onClick} aria-label={`${word.value}: ro'yxatga qo'shish`}
                   className="flex h-10 cursor-pointer items-center gap-1.5 self-start justify-self-start rounded-xl border border-line px-3 text-sm font-bold whitespace-nowrap transition hover:border-lime hover:bg-chip">
        <span className="text-lg leading-none">+</span> Ro'yxatga
    </button>;
}

function WordTitle({ word }: { word: EssentialWord }) {
    const title = <><b className="text-lg">{word.value}</b> <span className="text-xs font-bold text-muted">{word.pos}</span>
        {word.level && <span className={`ml-1 rounded-md px-1.5 py-0.5 text-[11px] font-extrabold ${LEVEL_COLORS[word.level] ?? ""}`}>{word.level}</span>}</>;
    return word.id ? <Link to={`/words/${word.id}`} className="hover:underline">{title}</Link> : <span>{title}</span>;
}
