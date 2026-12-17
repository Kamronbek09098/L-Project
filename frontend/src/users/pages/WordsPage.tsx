import { type ReactNode, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, errorText } from "../api";
import EssentialWords from "../components/EssentialWords";
import { LEVEL_COLORS } from "../components/levels";
import Icon from "../components/Icon";
import { Empty, Failure, Loading } from "../components/State";
import type { Dictionary, Language, Page, PartOfSpeech, WordItem } from "../types";

const LIMIT = 24;
const LEVELS = ["A1", "A2", "B1", "B2", "C1"];
const LETTERS = "abcdefghijklmnopqrstuvwxyz".split("");
const SORTS = [["az", "A → Z"], ["za", "Z → A"], ["new", "Avval yangilari"], ["old", "Avval eskilari"], ["short", "Qisqa so'zlar"], ["long", "Uzun so'zlar"]];
// Filtr maydonlari (URL dagi nomi): sahifa almashganda saqlanadi
const FILTERS = ["source", "target", "pos", "level", "letter", "inBook", "searchIn", "sort", "examples"];

export default function WordsPage() {
    const [params, setParams] = useSearchParams();
    const search = params.get("search") ?? "";
    const dictionaryId = Number(params.get("dictionaryId")) || null;
    const page = Number(params.get("page")) || 1;
    const book = params.get("book") === "essential2" ? 2 : params.get("book") === "essential" ? 1 : 0;
    const essential = book > 0;
    const filter = Object.fromEntries(FILTERS.map(key => [key, params.get(key) ?? ""]));
    const active = FILTERS.filter(key => filter[key] && !(key === "sort" && filter[key] === "az") && !(key === "searchIn" && filter[key] === "word")).length;

    const [text, setText] = useState(search);
    const [dictionaries, setDictionaries] = useState<Dictionary[]>([]);
    const [partsOfSpeech, setPartsOfSpeech] = useState<Map<number, PartOfSpeech>>(new Map());
    const [languages, setLanguages] = useState<Language[]>([]);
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
        api.get<Language[]>("/dictionaries/languages").then(r => setLanguages(r.data)).catch(() => setLanguages([]));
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
            params: {
                search: search || undefined, dictionaryId: dictionaryId ?? undefined, page, limit: LIMIT,
                sourceLanguageId: filter.source || undefined, targetLanguageId: filter.target || undefined, partOfSpeechId: filter.pos || undefined,
                level: filter.level || undefined, letter: filter.letter || undefined, book: filter.inBook || undefined,
                searchIn: filter.searchIn || undefined, sort: filter.sort || undefined, hasExamples: filter.examples || undefined,
            },
        })
            .then(r => active && setResult(r.data))
            .catch(e => active && setError(errorText(e)))
            .finally(() => active && setLoading(false));
        return () => {
            active = false;
        };
    }, [search, dictionaryId, page, reload, essential, ...FILTERS.map(key => filter[key])]);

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
                <input value={text} onChange={e => setText(e.target.value)} placeholder={essential ? `Essential ${book} ichidan: inglizcha yoki o'zbekcha` : filter.searchIn === "translation" ? "Tarjima bo'yicha qidirish, masalan: kitob" : "So'z qidirish…"} aria-label="So'z qidirish"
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

        {!essential && <section aria-label="Filtr" className="flex flex-col gap-5 rounded-3xl border border-line bg-card p-5">
            <header className="flex items-center gap-3">
                <h2 className="flex-1 text-lg font-extrabold">Filtr {active > 0 && <span className="ml-1 rounded-full bg-lime px-2 py-0.5 text-xs text-navy">{active}</span>}</h2>
                {active > 0 && <button type="button" onClick={() => update({ ...Object.fromEntries(FILTERS.map(key => [key, null])), page: 1 })}
                                       className="cursor-pointer text-sm font-bold text-muted hover:text-ink">Tozalash ×</button>}
            </header>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Select label="Asl til" value={filter.source} onChange={v => update({ source: v, page: 1 })}
                        options={[["", "Barcha tillar"], ...usedLanguages(languages, dictionaries, "sourceLanguageId")]}/>
                <Select label="Tarjima tili" value={filter.target} onChange={v => update({ target: v, page: 1 })}
                        options={[["", "Barcha tillar"], ...usedLanguages(languages, dictionaries, "targetLanguageId")]}/>
                <Select label="Qidiruv" value={filter.searchIn || "word"} onChange={v => update({ searchIn: v === "word" ? null : v, page: 1 })}
                        options={[["word", "So'z boshidan"], ["translation", "Tarjima ichidan"]]}/>
                <Select label="Tartib" value={filter.sort || "az"} onChange={v => update({ sort: v === "az" ? null : v, page: 1 })} options={SORTS}/>
            </div>

            <FilterRow title="Daraja">
                <Chip active={!filter.level} onClick={() => update({ level: null, page: 1 })}>Hammasi</Chip>
                {LEVELS.map(level => <Chip key={level} active={filter.level === level} onClick={() => update({ level, page: 1 })}>{level}</Chip>)}
            </FilterRow>

            <FilterRow title="So'z turkumi">
                <Chip active={!filter.pos} onClick={() => update({ pos: null, page: 1 })}>Hammasi</Chip>
                {[...partsOfSpeech.values()].sort((a, b) => a.position - b.position).map(p =>
                    <Chip key={p.id} active={filter.pos === String(p.id)} onClick={() => update({ pos: p.id, page: 1 })}>{p.title}</Chip>)}
            </FilterRow>

            <FilterRow title="Kitob">
                <Chip active={!filter.inBook} onClick={() => update({ inBook: null, page: 1 })}>Hammasi</Chip>
                <Chip active={filter.inBook === "1"} onClick={() => update({ inBook: 1, page: 1 })}>Essential 1</Chip>
                <Chip active={filter.inBook === "2"} onClick={() => update({ inBook: 2, page: 1 })}>Essential 2</Chip>
                <label className="ml-auto flex h-10 cursor-pointer items-center gap-2 rounded-full border border-line px-4 text-sm font-bold hover:bg-chip">
                    <input type="checkbox" checked={filter.examples === "true"} onChange={e => update({ examples: e.target.checked ? "true" : null, page: 1 })}
                           className="size-4 accent-lime"/>
                    Faqat misoli borlar
                </label>
            </FilterRow>

            <FilterRow title="Harf">
                <div className="flex flex-wrap gap-1.5">
                    <LetterButton active={!filter.letter} onClick={() => update({ letter: null, page: 1 })}>Barchasi</LetterButton>
                    {LETTERS.map(letter => <LetterButton key={letter} active={filter.letter === letter} onClick={() => update({ letter, page: 1 })}>{letter.toUpperCase()}</LetterButton>)}
                </div>
            </FilterRow>
        </section>}

        {!essential && <>
        {loading && !result && <Loading/>}
        {error && <Failure text={error} retry={() => setReload(reload + 1)}/>}

        {!error && result && result.data.length === 0 && !loading &&
            <Empty icon="search" title="Hech narsa topilmadi" text={search ? `"${search}" bo'yicha so'z topilmadi` : active ? "Tanlangan filtrlarga mos so'z yo'q" : "Lug'atda hali so'z yo'q"}/>}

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
                                <span className="block truncate text-sm font-semibold text-lime-700 dark:text-lime">{word.translation ?? "—"}</span>
                                <span className="block truncate text-xs text-muted">
                                    {pos ? pos.title : "—"}
                                    {dictionaryId === null && dictionaryTitle(word.dictionaryId) && <> · {dictionaryTitle(word.dictionaryId)}</>}
                                </span>
                            </span>
                            {word.level && <span className={`rounded-lg px-2 py-1 text-xs font-extrabold ${LEVEL_COLORS[word.level] ?? "bg-chip text-muted"}`}>{word.level}</span>}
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

function usedLanguages(languages: Language[], dictionaries: Dictionary[], key: "sourceLanguageId" | "targetLanguageId") {
    const ids = new Set(dictionaries.map(d => d[key]));
    return languages.filter(l => ids.has(l.id)).map(l => [String(l.id), l.nativeTitle]);
}

function Select({ label, value, options, onChange }: { label: string; value: string; options: string[][]; onChange: (value: string) => void }) {
    return <label className="flex flex-col gap-1">
        <span className="text-xs font-bold tracking-wide text-muted uppercase">{label}</span>
        <select value={value} onChange={e => onChange(e.target.value)}
                className="h-11 cursor-pointer rounded-xl border border-line bg-card px-3 font-semibold outline-none focus:border-lime">
            {options.map(([key, title]) => <option key={key} value={key}>{title}</option>)}
        </select>
    </label>;
}

function FilterRow({ title, children }: { title: string; children: ReactNode }) {
    return <div className="flex flex-col gap-2">
        <span className="text-xs font-bold tracking-wide text-muted uppercase">{title}</span>
        <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>;
}

function LetterButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
    return <button type="button" onClick={onClick} aria-pressed={active}
                   className={`h-9 min-w-9 cursor-pointer rounded-lg px-2 text-sm font-extrabold transition ${active ? "bg-lime text-navy" : "bg-chip hover:bg-line"}`}>
        {children}
    </button>;
}

function PageButton({ disabled, onClick, children }: { disabled: boolean; onClick: () => void; children: ReactNode }) {
    return <button type="button" disabled={disabled} onClick={onClick}
                   className="h-10 cursor-pointer rounded-xl border border-line bg-card px-4 text-sm font-bold hover:bg-chip disabled:cursor-not-allowed disabled:opacity-40">
        {children}
    </button>;
}
