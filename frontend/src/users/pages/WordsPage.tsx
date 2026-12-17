import { type ReactNode, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, errorText } from "../api";
import EssentialWords from "../components/EssentialWords";
import Icon from "../components/Icon";
import { Empty, Failure, Loading } from "../components/State";
import type { Dictionary, Page, PartOfSpeech, WordItem } from "../types";

const LIMIT = 24;

export default function WordsPage() {
    const [params, setParams] = useSearchParams();
    const search = params.get("search") ?? "";
    const dictionaryId = Number(params.get("dictionaryId")) || null;
    const page = Number(params.get("page")) || 1;
    const book = params.get("book") === "essential2" ? 2 : params.get("book") === "essential" ? 1 : 0;
    const essential = book > 0;

    const [text, setText] = useState(search);
    const [dictionaries, setDictionaries] = useState<Dictionary[]>([]);
    const [partsOfSpeech, setPartsOfSpeech] = useState<Map<number, PartOfSpeech>>(new Map());
    const [result, setResult] = useState<Page<WordItem> | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [reload, setReload] = useState(0);

    const update = (changes: Record<string, string | number | null>) => {
        const next = new URLSearchParams(params);
        for (const [key, value] of Object.entries(changes)) {
            if (value === null || value === "" || (key === "page" && value === 1)) {
                next.delete(key);
            } else {
                next.set(key, String(value));
            }
        }
        setParams(next);
    };

    useEffect(() => {
        api.get<Dictionary[]>("/dictionaries/get-all").then(r => setDictionaries(r.data)).catch(() => setDictionaries([]));
        api.get<PartOfSpeech[]>("/parts-of-speech/get-all")
            .then(r => setPartsOfSpeech(new Map(r.data.map(x => [x.id, x]))))
            .catch(() => setPartsOfSpeech(new Map()));
    }, []);

    useEffect(() => {
        setText(search);
    }, [search]);

    useEffect(() => {
        const timer = setTimeout(() => {
            if (text.trim() !== search) {
                update({ search: text.trim(), page: 1 });
            }
        }, 350);
        return () => clearTimeout(timer);
    }, [text]);

    useEffect(() => {
        if (essential) return;
        let active = true;
        setLoading(true);
        setError("");
        api.get<Page<WordItem>>("/words/get-all", {
            params: { search: search || undefined, dictionaryId: dictionaryId ?? undefined, page, limit: LIMIT },
        })
            .then(r => active && setResult(r.data))
            .catch(e => active && setError(errorText(e)))
            .finally(() => active && setLoading(false));
        return () => {
            active = false;
        };
    }, [search, dictionaryId, page, reload, essential]);

    const dictionaryTitle = (id: number) => dictionaries.find(d => d.id === id)?.title;

    return <div className="flex flex-col gap-6">
        <section className="relative overflow-hidden rounded-[28px] bg-navy p-6 text-white sm:p-8">
            <div className="absolute -top-24 -right-10 size-72 rounded-full bg-lime/20 blur-3xl"/>
            <div className="relative flex items-center gap-5">
                <div className="flex-1">
                    <p className="text-sm font-bold tracking-wider text-lime uppercase">Lug'at</p>
                    <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">{essential ? `4000 Essential English Words ${book}` : "Barcha so'zlar"}</h1>
                    <p className="mt-2 text-white/70">
                        {essential
                            ? <><b className="text-white">30</b> unit · <b className="text-white">600</b> so'z · o'zbekcha tarjima va misollar bilan</>
                            : result ? <>Jami <b className="text-white">{result.totalCount.toLocaleString("uz")}</b> ta so'z</> : "So'zlar yuklanmoqda"}
                    </p>
                </div>
                <Icon name="books" size={96} className="hidden sm:block"/>
            </div>
            <label className="relative mt-6 flex h-14 items-center gap-3 rounded-2xl bg-white px-4 text-navy shadow-xl">
                <Icon name="search" size={28}/>
                <input value={text} onChange={e => setText(e.target.value)} placeholder={essential ? `Essential ${book} ichidan: inglizcha yoki o'zbekcha` : "So'z qidirish…"} aria-label="So'z qidirish"
                       className="h-full min-w-0 flex-1 bg-transparent text-lg font-semibold outline-none placeholder:text-slate-400"/>
                {text && <button type="button" onClick={() => setText("")} aria-label="Tozalash"
                                 className="grid size-8 cursor-pointer place-items-center rounded-full bg-slate-100 font-bold">×</button>}
            </label>
        </section>

        <nav aria-label="Filtr" className="flex flex-wrap gap-2">
            <Chip active={!essential && dictionaryId === null} onClick={() => update({ book: null, unit: null, dictionaryId: null, page: 1 })}>Barcha so'zlar</Chip>
            {dictionaries.length > 1 && dictionaries.map(d => <Chip key={d.id} active={!essential && dictionaryId === d.id} onClick={() => update({ book: null, unit: null, dictionaryId: d.id, page: 1 })}>
                {d.title} <span className="opacity-60">{d.wordCount}</span>
            </Chip>)}
            <Chip active={book === 1} onClick={() => update({ book: "essential", unit: null, dictionaryId: null, search: null, page: 1 })}>
                Essential 1 <span className="opacity-60">600</span>
            </Chip>
            <Chip active={book === 2} onClick={() => update({ book: "essential2", unit: null, dictionaryId: null, search: null, page: 1 })}>
                Essential 2 <span className="opacity-60">600</span>
            </Chip>
        </nav>

        {essential && <EssentialWords key={book} book={book} search={search}/>}

        {!essential && <>
        {loading && !result && <Loading/>}
        {error && <Failure text={error} retry={() => setReload(reload + 1)}/>}

        {!error && result && result.data.length === 0 && !loading &&
            <Empty icon="search" title="Hech narsa topilmadi" text={search ? `"${search}" bilan boshlanadigan so'z yo'q` : "Lug'atda hali so'z yo'q"}/>}

        {!error && result && result.data.length > 0 && <>
            <ul className={`grid gap-3 sm:grid-cols-2 lg:grid-cols-3 ${loading ? "opacity-50" : ""}`}>
                {result.data.map(word => {
                    const pos = partsOfSpeech.get(word.partOfSpeechId);
                    return <li key={word.id}>
                        <Link to={`/words/${word.id}`}
                              className="group flex items-center gap-3 rounded-2xl border border-line bg-card p-4 transition hover:-translate-y-0.5 hover:border-lime hover:shadow-[0_10px_30px_rgba(198,241,53,0.15)]">
                            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-chip text-xl font-extrabold uppercase group-hover:bg-lime group-hover:text-navy">
                                {word.value.slice(0, 1)}
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-lg font-extrabold">{word.value}</span>
                                <span className="block truncate text-sm text-muted">
                                    {pos ? pos.title : "—"}
                                    {dictionaryId === null && dictionaryTitle(word.dictionaryId) && <> · {dictionaryTitle(word.dictionaryId)}</>}
                                </span>
                            </span>
                            {pos?.shortTitle && <span className="rounded-lg bg-chip px-2 py-1 text-xs font-bold text-muted">{pos.shortTitle}</span>}
                            <span className="text-xl text-muted group-hover:text-ink">›</span>
                        </Link>
                    </li>;
                })}
            </ul>

            {result.totalPages > 1 && <nav aria-label="Sahifalar" className="flex items-center justify-center gap-2">
                <PageButton disabled={result.previousPage === null} onClick={() => update({ page: result.previousPage })}>‹ Oldingi</PageButton>
                <span className="px-3 text-sm font-bold text-muted">{result.currentPage} / {result.totalPages}</span>
                <PageButton disabled={result.nextPage === null} onClick={() => update({ page: result.nextPage })}>Keyingi ›</PageButton>
            </nav>}
        </>}
        </>}
    </div>;
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
    return <button type="button" onClick={onClick} aria-pressed={active}
                   className={`h-10 cursor-pointer rounded-full px-4 text-sm font-bold transition ${active ? "bg-lime text-navy" : "border border-line bg-card hover:bg-chip"}`}>
        {children}
    </button>;
}

function PageButton({ disabled, onClick, children }: { disabled: boolean; onClick: () => void; children: ReactNode }) {
    return <button type="button" disabled={disabled} onClick={onClick}
                   className="h-10 cursor-pointer rounded-xl border border-line bg-card px-4 text-sm font-bold hover:bg-chip disabled:cursor-not-allowed disabled:opacity-40">
        {children}
    </button>;
}
