import { type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, errorText } from "../api";
import EssentialWords from "../components/EssentialWords";
import { LEVEL_COLORS } from "../components/levels";
import Icon from "../components/Icon";
import { Empty, Failure, Loading } from "../components/State";
import type { Dictionary, Page, PartOfSpeech, WordItem } from "../types";

const LIMIT = 30;
// Lug'atdagi so'zlarda bor darajalar
const LEVELS = ["A1", "A2", "B1", "B2"];
const SORTS = [["az", "A → Z"], ["za", "Z → A"], ["new", "Avval yangilari"], ["old", "Avval eskilari"], ["short", "Qisqa so'zlar"], ["long", "Uzun so'zlar"]];
// Filtr maydonlari (URL dagi nomi), "sort" faol filtr hisoblanmaydi
const FILTERS = ["pos", "level", "inBook", "examples"];

const LEVEL_NAMES: Record<string, string> = { A1: "Boshlang'ich", A2: "Elementar", B1: "O'rta", B2: "O'rtadan yuqori" };

// Lug'atlar va turkumlar kam o'zgaradi: sessiyada bir marta yuklanadi
let dictionariesRequest: Promise<Dictionary[]> | null = null;
let partsRequest: Promise<PartOfSpeech[]> | null = null;

// Sahifalar keshi: qaytganda yoki filtrni qaytarganda qayta yuklanmaydi
const requests = new Map<string, Promise<Page<WordItem>>>();
const ready = new Map<string, Page<WordItem>>();
function fetchPage(queryKey: string, page: number) {
    const key = `${queryKey}#${page}`;
    let request = requests.get(key);
    if (!request) {
        if (requests.size > 300) {
            requests.clear();
            ready.clear();
        }
        request = api.get<Page<WordItem>>("/words/get-all", { params: { ...JSON.parse(queryKey), page } }).then(r => {
            ready.set(key, r.data);
            return r.data;
        });
        request.catch(() => requests.delete(key));
        requests.set(key, request);
    }
    return request;
}

export default function WordsPage() {
    const [params, setParams] = useSearchParams();
    const search = params.get("search") ?? "";
    const dictionaryId = Number(params.get("dictionaryId")) || null;
    const book = params.get("book") === "essential2" ? 2 : params.get("book") === "essential" ? 1 : 0;
    const essential = book > 0;
    const filter = Object.fromEntries([...FILTERS, "sort"].map(key => [key, params.get(key) ?? ""]));
    const active = FILTERS.filter(key => filter[key]).length;

    const [text, setText] = useState(search);
    const [dictionaries, setDictionaries] = useState<Dictionary[]>([]);
    const [partsOfSpeech, setPartsOfSpeech] = useState<Map<number, PartOfSpeech>>(new Map());
    const [words, setWords] = useState<WordItem[]>([]);
    const [total, setTotal] = useState<number | null>(null);
    const [nextPage, setNextPage] = useState<number | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState("");
    const [moreError, setMoreError] = useState("");
    const [reload, setReload] = useState(0);
    const [scrolled, setScrolled] = useState(false);
    const sentinel = useRef<HTMLDivElement>(null);

    // So'rov parametrlari: o'zgarsa ro'yxat boshidan yuklanadi
    const query = {
        search: search || undefined, dictionaryId: dictionaryId ?? undefined, limit: LIMIT,
        partOfSpeechId: filter.pos || undefined, level: filter.level || undefined, book: filter.inBook || undefined,
        sort: filter.sort || undefined, hasExamples: filter.examples || undefined,
    };
    const queryKey = JSON.stringify(query);
    const currentKey = useRef(queryKey);

    const update = (changes: Record<string, string | number | null>) => {
        const next = new URLSearchParams(params);
        next.delete("page");
        for (const [key, value] of Object.entries(changes)) {
            if (value === null || value === "") next.delete(key);
            else next.set(key, String(value));
        }
        setParams(next, { replace: true });
    };

    useEffect(() => {
        dictionariesRequest ??= api.get<Dictionary[]>("/dictionaries/get-all").then(r => r.data);
        partsRequest ??= api.get<PartOfSpeech[]>("/parts-of-speech/get-all").then(r => r.data);
        dictionariesRequest.then(setDictionaries).catch(() => {
            dictionariesRequest = null;
            setDictionaries([]);
        });
        partsRequest.then(data => setPartsOfSpeech(new Map(data.map(x => [x.id, x])))).catch(() => {
            partsRequest = null;
            setPartsOfSpeech(new Map());
        });
    }, []);

    useEffect(() => {
        setText(search);
    }, [search]);

    useEffect(() => {
        const timer = setTimeout(() => {
            if (text.trim() !== search) update({ search: text.trim() });
        }, 350);
        return () => clearTimeout(timer);
    }, [text]);

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 1200);
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    // Birinchi sahifa
    useEffect(() => {
        if (essential) return;
        currentKey.current = queryKey;
        let alive = true;
        setError("");
        setMoreError("");
        const show = (data: Page<WordItem>) => {
            setWords(data.data);
            setTotal(data.totalCount);
            setNextPage(data.nextPage);
        };
        const cached = ready.get(`${queryKey}#1`);
        if (cached) {
            show(cached);
            setLoading(false);
            return;
        }
        setLoading(true);
        fetchPage(queryKey, 1)
            .then(data => alive && show(data))
            .catch(e => alive && setError(errorText(e)))
            .finally(() => alive && setLoading(false));
        return () => {
            alive = false;
        };
    }, [queryKey, reload, essential]);

    // Keyingi sahifa: ro'yxat oxiriga yaqinlashganda
    const loadMore = () => {
        if (loading || loadingMore || nextPage === null || moreError) return;
        const key = queryKey;
        setLoadingMore(true);
        fetchPage(key, nextPage)
            .then(data => {
                if (currentKey.current !== key) return;
                setWords(prev => [...prev, ...data.data.filter(w => !prev.some(x => x.id === w.id))]);
                setNextPage(data.nextPage);
            })
            .catch(e => currentKey.current === key && setMoreError(errorText(e)))
            .finally(() => setLoadingMore(false));
    };

    useEffect(() => {
        const node = sentinel.current;
        if (!node) return;
        const observer = new IntersectionObserver(entries => {
            if (entries[0].isIntersecting) loadMore();
        }, { rootMargin: "400px 0px" });
        observer.observe(node);
        return () => observer.disconnect();
    });

    const dictionaryTitle = (id: number) => dictionaries.find(d => d.id === id)?.title;
    const filtered = Boolean(search) || active > 0;

    return <div className="flex flex-col gap-5">
        <section className="relative overflow-hidden rounded-[28px] bg-navy p-6 text-white sm:p-8">
            <div className="absolute -top-24 -right-10 size-72 rounded-full bg-lime/20 blur-3xl"/>
            <div className="relative flex items-center gap-5">
                <div className="flex-1">
                    <p className="text-sm font-bold tracking-wider text-lime uppercase">Lug'at</p>
                    <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">{essential ? `4000 Essential English Words ${book}` : "Barcha so'zlar"}</h1>
                    <p className="mt-2 text-white/70">
                        {essential
                            ? <><b className="text-white">30</b> unit · <b className="text-white">600</b> so'z · o'zbekcha tarjima va misollar bilan</>
                            : total === null ? "So'zlar yuklanmoqda"
                                : <>{filtered ? "Topildi" : "Jami"} <b className="text-white">{total.toLocaleString("uz")}</b> ta so'z</>}
                    </p>
                </div>
                <Icon name="books" size={96} className="hidden sm:block"/>
            </div>
            <label className="relative mt-6 flex h-14 items-center gap-3 rounded-2xl bg-white px-4 text-navy shadow-xl">
                <Icon name="search" size={28}/>
                <input value={text} onChange={e => setText(e.target.value)} placeholder={essential ? `Essential ${book} ichidan: inglizcha yoki o'zbekcha` : "Inglizcha so'z qidirish…"} aria-label="So'z qidirish"
                       className="h-full min-w-0 flex-1 bg-transparent text-lg font-semibold outline-none placeholder:text-slate-400"/>
                {text && <button type="button" onClick={() => setText("")} aria-label="Tozalash"
                                 className="grid size-8 cursor-pointer place-items-center rounded-full bg-slate-100 font-bold">×</button>}
            </label>
        </section>

        <nav aria-label="Bo'lim" className="flex flex-wrap gap-2">
            <Chip active={!essential && dictionaryId === null} onClick={() => update({ book: null, unit: null, dictionaryId: null })}>Barcha so'zlar</Chip>
            {dictionaries.length > 1 && dictionaries.map(d => <Chip key={d.id} active={!essential && dictionaryId === d.id} onClick={() => update({ book: null, unit: null, dictionaryId: d.id })}>
                {d.title} <span className="opacity-60">{d.wordCount}</span>
            </Chip>)}
            <Chip active={book === 1} onClick={() => update({ book: "essential", unit: null, dictionaryId: null, search: null })}>
                Essential 1 <span className="opacity-60">600</span>
            </Chip>
            <Chip active={book === 2} onClick={() => update({ book: "essential2", unit: null, dictionaryId: null, search: null })}>
                Essential 2 <span className="opacity-60">600</span>
            </Chip>
        </nav>

        {essential && <EssentialWords key={book} book={book} search={search}/>}

        {!essential && <>
            <section aria-label="Filtr" className="flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-card p-2">
                <span className="flex items-center gap-1.5 px-2 text-sm font-extrabold">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>
                    Filtr
                </span>
                <PillSelect label="Daraja" value={filter.level} onChange={v => update({ level: v })}
                            options={LEVELS.map(level => [level, level, <span className="flex items-center gap-2.5">
                                <span className={`w-8 rounded-md py-0.5 text-center text-xs font-extrabold ${LEVEL_COLORS[level]}`}>{level}</span>
                                {LEVEL_NAMES[level]}
                            </span>])}/>
                <PillSelect label="Turkum" value={filter.pos} onChange={v => update({ pos: v })}
                            options={[...partsOfSpeech.values()].sort((a, b) => a.position - b.position).map(p => [String(p.id), p.title])}/>
                <PillSelect label="Kitob" value={filter.inBook} onChange={v => update({ inBook: v })}
                            options={[["1", "Essential 1"], ["2", "Essential 2"]]}/>
                <label className={`flex h-9 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-sm font-bold transition ${filter.examples ? "border-lime bg-lime text-navy" : "border-line hover:bg-chip"}`}>
                    <input type="checkbox" checked={filter.examples === "true"} onChange={e => update({ examples: e.target.checked ? "true" : null })}
                           className="size-4 accent-navy"/>
                    Misoli bor
                </label>
                {active > 0 && <button type="button" onClick={() => update(Object.fromEntries(FILTERS.map(key => [key, null])))}
                                       className="h-9 cursor-pointer rounded-full px-3 text-sm font-bold text-muted transition hover:bg-chip hover:text-ink">
                    Tozalash ×
                </button>}
                <div className="ml-auto flex items-center gap-2 text-sm font-semibold text-muted">
                    <span className="hidden sm:inline">Tartib</span>
                    <Menu label="Tartib" align="right" text={SORTS.find(([key]) => key === (filter.sort || "az"))?.[1] ?? ""}
                          value={filter.sort || "az"} options={SORTS.map(([key, title]) => [key, title])}
                          onChange={key => update({ sort: key === "az" ? null : key })}/>
                </div>
            </section>

            {loading && words.length === 0 && !error && <Loading/>}
            {error && <Failure text={error} retry={() => setReload(reload + 1)}/>}

            {!error && !loading && words.length === 0 &&
                <Empty icon="search" title="Hech narsa topilmadi"
                       text={search ? `"${search}" bilan boshlanadigan so'z topilmadi` : active ? "Tanlangan filtrlarga mos so'z yo'q" : "Lug'atda hali so'z yo'q"}/>}

            {!error && words.length > 0 && <>
                <ul className={`grid gap-3 transition-opacity sm:grid-cols-2 lg:grid-cols-3 ${loading ? "opacity-50" : ""}`}>
                    {words.map(word => {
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
                                        {dictionaries.length > 1 && dictionaryId === null && dictionaryTitle(word.dictionaryId) && <> · {dictionaryTitle(word.dictionaryId)}</>}
                                    </span>
                                </span>
                                {word.level && <span className={`rounded-lg px-2 py-1 text-xs font-extrabold ${LEVEL_COLORS[word.level] ?? "bg-chip text-muted"}`}>{word.level}</span>}
                                {pos?.shortTitle && <span className="rounded-lg bg-chip px-2 py-1 text-xs font-bold text-muted">{pos.shortTitle}</span>}
                                <span className="text-xl text-muted group-hover:text-ink">›</span>
                            </Link>
                        </li>;
                    })}
                </ul>

                <div ref={sentinel} className="flex min-h-16 items-center justify-center text-sm font-semibold text-muted">
                    {loadingMore ? <span className="flex items-center gap-2"><span className="size-5 animate-spin rounded-full border-2 border-lime border-t-transparent"/>Yuklanmoqda…</span>
                        : moreError ? <button type="button" onClick={() => setMoreError("")} className="cursor-pointer rounded-full border border-line bg-card px-4 py-2 font-bold text-ink hover:bg-chip">
                                Yuklab bo'lmadi · qayta urinish
                            </button>
                            : nextPage === null && <span>Hammasi ko'rsatildi · {words.length.toLocaleString("uz")} ta so'z</span>}
                </div>
            </>}
        </>}

        {scrolled && <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="Yuqoriga"
                             className="fixed right-5 bottom-24 z-20 grid size-12 cursor-pointer place-items-center rounded-full bg-lime text-navy shadow-xl transition hover:brightness-105 lg:bottom-6">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>
        </button>}
    </div>;
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
    return <button type="button" onClick={onClick} aria-pressed={active}
                   className={`h-9 cursor-pointer rounded-full px-3.5 text-sm font-bold transition ${active ? "bg-lime text-navy" : "border border-line bg-card hover:bg-chip"}`}>
        {children}
    </button>;
}

type Option = [key: string, title: string, view?: ReactNode];

// Ixcham ochiladigan filtr: tanlanganda yashil bo'ladi
function PillSelect({ label, value, options, onChange }: { label: string; value: string; options: Option[]; onChange: (value: string | null) => void }) {
    const selected = options.find(([key]) => key === value);
    return <Menu label={label} active={Boolean(selected)} text={selected ? `${label}: ${selected[1]}` : label} value={value}
                 options={[["", "Hammasi"], ...options]} onChange={key => onChange(key || null)}/>;
}

// Ochiladigan ro'yxat: tashqariga bosilsa yoki Esc bosilsa yopiladi, strelkalar bilan yuriladi
function Menu({ label, text, value, options, onChange, active = false, align = "left" }: {
    label: string; text: string; value: string; options: Option[]; onChange: (key: string) => void; active?: boolean; align?: "left" | "right";
}) {
    const [open, setOpen] = useState(false);
    const root = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!open) return;
        const onDown = (e: PointerEvent) => {
            if (!root.current?.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener("pointerdown", onDown);
        (root.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]') ?? root.current?.querySelector<HTMLButtonElement>('[role="option"]'))?.focus();
        return () => document.removeEventListener("pointerdown", onDown);
    }, [open]);

    const close = () => {
        setOpen(false);
        trigger.current?.focus();
    };

    const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
        if (!open) return;
        if (e.key === "Escape" || e.key === "Tab") {
            if (e.key === "Escape") e.preventDefault();
            setOpen(false);
            if (e.key === "Escape") trigger.current?.focus();
            return;
        }
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        e.preventDefault();
        const items = [...(root.current?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? [])];
        const index = items.indexOf(document.activeElement as HTMLButtonElement);
        items[(index + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
    };

    return <div ref={root} className="relative" onKeyDown={onKey}>
        <button ref={trigger} type="button" aria-haspopup="listbox" aria-expanded={open} aria-label={`${label}: ${text}`} onClick={() => setOpen(!open)}
                className={`flex h-9 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-sm font-bold whitespace-nowrap text-ink transition ${active ? "border-lime bg-lime text-navy" : open ? "border-ink/20 bg-chip" : "border-line bg-card hover:bg-chip"}`}>
            {text}
            <svg className={`transition-transform ${open ? "rotate-180" : ""}`} width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
        </button>
        {open && <div role="listbox" aria-label={label}
                      className={`animate-pop absolute top-full z-30 mt-2 max-h-80 w-max max-w-[calc(100vw-2rem)] min-w-52 overflow-y-auto rounded-2xl border border-line bg-card p-1.5 shadow-2xl ${align === "right" ? "right-0" : "left-0"}`}>
            <p className="px-3 pt-1.5 pb-1 text-[11px] font-extrabold tracking-wider text-muted uppercase">{label}</p>
            {options.map(([key, title, view]) => {
                const selected = key === value;
                return <button key={key} type="button" role="option" aria-selected={selected}
                               onClick={() => {
                                   if (!selected) onChange(key);
                                   close();
                               }}
                               className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-bold text-ink outline-none transition hover:bg-chip focus-visible:bg-chip ${selected ? "bg-lime/15" : ""}`}>
                    <span className="flex-1">{view ?? title}</span>
                    <svg className={selected ? "text-lime-700 dark:text-lime" : "invisible"} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5 10 17 19 7"/></svg>
                </button>;
            })}
        </div>}
    </div>;
}
