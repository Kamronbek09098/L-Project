import { type ReactNode, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import { Empty, Failure, Loading } from "../components/State";
import AddToList from "../components/AddToList";
import type { CefrLevel, Collocation, Dictionary, LearningStatus, Meaning, PropertyCategory, Pronunciation, WordDetail, WordProgress } from "../types";

const RELATIONS: Record<string, string> = {
    synonym: "Sinonimlar",
    antonym: "Antonimlar",
    hypernym: "Umumiy tushuncha (giperonim)",
    hyponym: "Xususiy tushuncha (giponim)",
    partMeronym: "Qismi (meronim)",
    memberMeronym: "A'zosi (meronim)",
    substanceMeronym: "Moddasi (meronim)",
    partHolonym: "Butuni (holonim)",
    memberHolonym: "Guruhi (holonim)",
    substanceHolonym: "Tarkibida (holonim)",
};

const CEFR: Record<CefrLevel, string> = {
    a1: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
    a2: "bg-teal-500/15 text-teal-600 dark:text-teal-400",
    b1: "bg-sky-500/15 text-sky-600 dark:text-sky-400",
    b2: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-300",
    c1: "bg-violet-500/15 text-violet-600 dark:text-violet-300",
    c2: "bg-rose-500/15 text-rose-600 dark:text-rose-400",
};

const STATUSES: { value: LearningStatus; label: string; icon: string }[] = [
    { value: "new", label: "Yangi", icon: "sparkles" },
    { value: "learning", label: "O'rganyapman", icon: "repeat" },
    { value: "mastered", label: "O'rgandim", icon: "check" },
];

export default function WordPage() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [word, setWord] = useState<WordDetail | null>(null);
    const [dictionary, setDictionary] = useState<Dictionary | null>(null);
    const [categories, setCategories] = useState<Map<number, PropertyCategory>>(new Map());
    const [collocations, setCollocations] = useState<Map<number, Collocation[]>>(new Map());
    const [status, setStatus] = useState<LearningStatus | null>(null);
    const [saving, setSaving] = useState(false);
    const [statusError, setStatusError] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [reload, setReload] = useState(0);

    useEffect(() => {
        let active = true;
        setLoading(true);
        setError("");
        setWord(null);
        setCollocations(new Map());
        setStatus(null);

        api.get<WordDetail>(`/words/get/${id}`)
            .then(async r => {
                if (!active) return;
                const data = r.data;
                data.meanings.sort((a, b) => a.position - b.position || a.id - b.id);
                for (const meaning of data.meanings) {
                    meaning.translations.sort((a, b) => a.position - b.position || a.id - b.id);
                    meaning.properties.sort((a, b) => (a.property?.position ?? 0) - (b.property?.position ?? 0));
                }
                setWord(data);
                setLoading(false);

                const [dictionaries, propertyCategories, progress, ...colls] = await Promise.all([
                    api.get<Dictionary[]>("/dictionaries/get-all").then(x => x.data).catch(() => []),
                    api.get<PropertyCategory[]>("/property-categories/get-all").then(x => x.data).catch(() => []),
                    api.get<WordProgress[]>("/word-progress/get-all").then(x => x.data).catch(() => []),
                    ...data.meanings.map(m => api.get<Collocation[]>("/collocations/get-all", { params: { meaningId: m.id } })
                        .then(x => x.data).catch(() => [])),
                ]);
                if (!active) return;
                setDictionary(dictionaries.find(d => d.id === data.dictionaryId) ?? null);
                setCategories(new Map(propertyCategories.map(c => [c.id, c])));
                setStatus(progress.find(p => p.wordId === data.id)?.status ?? null);
                setCollocations(new Map(data.meanings.map((m, i) => [m.id, colls[i]])));
            })
            .catch(e => {
                if (!active) return;
                setError(e?.response?.status === 404 ? "Bunday so'z topilmadi" : errorText(e));
                setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [id, reload]);

    const changeStatus = async (next: LearningStatus) => {
        if (!word || saving) return;
        setSaving(true);
        setStatusError("");
        try {
            if (status === next) {
                await api.delete(`/word-progress/delete/${word.id}`);
                setStatus(null);
            } else {
                await api.put("/word-progress/set", { wordId: word.id, status: next });
                setStatus(next);
            }
        } catch (e) {
            setStatusError(errorText(e));
        } finally {
            setSaving(false);
        }
    };

    const speak = () => {
        if (!word || !("speechSynthesis" in window)) return;
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(word.value));
    };

    if (loading) return <Loading/>;
    if (error) return <div className="flex flex-col gap-4">
        <BackLink/>
        <Failure text={error} retry={() => setReload(reload + 1)}/>
    </div>;
    if (!word) return null;

    const exampleCount = word.meanings.reduce((sum, m) => sum + m.examples.length, 0);
    const translationCount = word.meanings.reduce((sum, m) => sum + m.translations.length, 0);

    return <div className="flex flex-col gap-6">
        <BackLink/>

        <section className="relative overflow-hidden rounded-[28px] bg-navy p-6 text-white sm:p-8">
            <div className="absolute -top-24 -right-16 size-80 rounded-full bg-lime/20 blur-3xl"/>
            <div className="absolute -bottom-32 left-1/3 size-72 rounded-full bg-indigo-600/30 blur-3xl"/>
            <div className="relative flex flex-col gap-6">
                <div className="flex flex-wrap items-start gap-4">
                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                            {word.partOfSpeech && <span className="rounded-full bg-lime px-3 py-1 font-extrabold text-navy">
                                {word.partOfSpeech.title}{word.partOfSpeech.shortTitle && ` · ${word.partOfSpeech.shortTitle}`}
                            </span>}
                            {dictionary && <span className="rounded-full bg-white/10 px-3 py-1 font-bold">{dictionary.title}</span>}
                        </div>
                        <h1 className="mt-3 text-5xl font-extrabold break-words sm:text-6xl">{word.value}</h1>
                        {word.partOfSpeech?.description && <p className="mt-2 max-w-xl text-white/60">{word.partOfSpeech.description}</p>}
                    </div>
                    <button type="button" onClick={speak} aria-label="So'zni tinglash"
                            className="grid size-16 cursor-pointer place-items-center rounded-2xl bg-white/10 transition hover:bg-white/20">
                        <Icon name="headphone" size={44}/>
                    </button>
                </div>

                {word.pronunciations.length > 0 && <div className="flex flex-wrap gap-2">
                    {word.pronunciations.map(p => <PronunciationChip key={p.id} pronunciation={p}/>)}
                </div>}

                <div className="grid grid-cols-3 gap-2 sm:max-w-md">
                    <Stat value={word.meanings.length} label="ma'no"/>
                    <Stat value={exampleCount} label="misol"/>
                    <Stat value={translationCount} label="tarjima"/>
                </div>

                <div className="flex flex-col gap-2">
                    <span className="text-sm font-bold text-white/60">O'rganish holati</span>
                    <div className="flex flex-wrap gap-2">
                        {STATUSES.map(s => <button key={s.value} type="button" disabled={saving} onClick={() => changeStatus(s.value)}
                                                   aria-pressed={status === s.value}
                                                   className={`flex h-11 cursor-pointer items-center gap-2 rounded-xl px-4 text-sm font-extrabold transition disabled:cursor-wait ${status === s.value ? "bg-lime text-navy" : "bg-white/10 hover:bg-white/20"}`}>
                            <Icon name={s.icon} size={22}/>{s.label}
                        </button>)}
                        <span className="hidden w-px self-stretch bg-white/15 sm:block"/>
                        <AddToList wordId={word.id} dictionaryId={word.dictionaryId}/>
                    </div>
                    {statusError && <p role="alert" className="text-sm font-semibold text-rose-300">{statusError}</p>}
                </div>
            </div>
        </section>

        {word.meanings.length === 0
            ? <Empty icon="openbook" title="Ma'nolar hali qo'shilmagan" text="Bu so'zga hali birorta ma'no kiritilmagan."/>
            : <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
                <aside className="hidden lg:block">
                    <nav aria-label="Ma'nolar" className="sticky top-24 flex flex-col gap-1 rounded-3xl border border-line bg-card p-3">
                        <span className="px-3 pt-1 pb-2 text-xs font-extrabold tracking-wider text-muted uppercase">Ma'nolar</span>
                        {word.meanings.map((m, i) => <a key={m.id} href={`#meaning-${m.id}`}
                                                         className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold hover:bg-chip">
                            <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-chip text-xs font-extrabold">{i + 1}</span>
                            <span className="truncate">{m.shortValue || m.value}</span>
                        </a>)}
                    </nav>
                </aside>

                <div className="flex flex-col gap-4">
                    {word.meanings.map((m, i) => <MeaningCard key={m.id} index={i + 1} meaning={m} categories={categories}
                                                              collocations={collocations.get(m.id)}
                                                              open={targetWordId => navigate(`/words/${targetWordId}`)}/>)}
                </div>
            </div>}
    </div>;
}

function BackLink() {
    return <Link to="/words" className="flex w-fit items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-muted hover:bg-chip hover:text-ink">
        ‹ Barcha so'zlar
    </Link>;
}

function Stat({ value, label }: { value: number; label: string }) {
    return <div className="rounded-2xl bg-white/10 px-3 py-2 text-center">
        <b className="block text-2xl text-lime">{value}</b>
        <span className="text-xs text-white/60">{label}</span>
    </div>;
}

function PronunciationChip({ pronunciation }: { pronunciation: Pronunciation }) {
    const play = () => {
        if (pronunciation.audio) {
            new Audio(pronunciation.audio).play().catch(() => undefined);
        }
    };

    return <span className="flex items-center gap-2 rounded-2xl bg-white/10 py-1.5 pr-1.5 pl-4">
        <span className="flex flex-col leading-tight">
            <span className="text-xs font-bold text-white/60">{pronunciation.category?.title ?? "Talaffuz"}</span>
            <span className="font-mono text-lg">{pronunciation.value}</span>
        </span>
        {pronunciation.audio && <button type="button" onClick={play} aria-label={`${pronunciation.category?.title ?? ""} talaffuzni tinglash`}
                                        className="grid size-10 cursor-pointer place-items-center rounded-xl bg-lime text-navy hover:brightness-105">▶</button>}
    </span>;
}

type MeaningProps = {
    index: number;
    meaning: Meaning;
    categories: Map<number, PropertyCategory>;
    collocations: Collocation[] | undefined;
    open: (wordId: number) => void;
};

function MeaningCard({ index, meaning, categories, collocations, open }: MeaningProps) {
    const groups = new Map<string, string[]>();
    for (const item of meaning.properties) {
        if (!item.property) continue;
        const title = categories.get(item.property.categoryId)?.title ?? "Xususiyat";
        groups.set(title, [...(groups.get(title) ?? []), item.property.value]);
    }

    const relations = new Map<string, Meaning["relations"]>();
    for (const r of meaning.relations) {
        relations.set(r.relationType, [...(relations.get(r.relationType) ?? []), r]);
    }

    const domains = meaning.domains.filter(d => d.domain);

    return <article id={`meaning-${meaning.id}`} className="scroll-mt-24 rounded-3xl border border-line bg-card p-5 sm:p-6">
        <header className="flex items-start gap-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-lime text-lg font-extrabold text-navy">{index}</span>
            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                    {meaning.shortValue && <h2 className="text-xl font-extrabold">{meaning.shortValue}</h2>}
                    {meaning.cefrLevel && <span className={`rounded-lg px-2 py-0.5 text-xs font-extrabold uppercase ${CEFR[meaning.cefrLevel]}`}>{meaning.cefrLevel}</span>}
                </div>
                <p className={meaning.shortValue ? "mt-1 text-muted" : "text-lg font-semibold"}>{meaning.value}</p>
            </div>
        </header>

        {(domains.length > 0 || groups.size > 0) && <div className="mt-4 flex flex-wrap gap-2">
            {domains.map(d => <span key={d.domainId} title={d.domain!.description ?? undefined}
                                    className="flex items-center gap-1.5 rounded-full bg-indigo-500/15 px-3 py-1 text-sm font-bold text-indigo-600 dark:text-indigo-300">
                <Icon name="target" size={16}/>{d.domain!.title}
            </span>)}
            {[...groups].map(([title, values]) => <span key={title} className="rounded-full border border-line bg-chip px-3 py-1 text-sm">
                <span className="text-muted">{title}:</span> <b>{values.join(", ")}</b>
            </span>)}
        </div>}

        {meaning.notes && <p className="mt-4 flex gap-2 rounded-2xl bg-amber-500/10 px-4 py-3 text-sm">
            <Icon name="pin" size={20}/><span>{meaning.notes}</span>
        </p>}

        {meaning.translations.length > 0 && <Section title="Tarjimalar">
            <div className="flex flex-wrap gap-2">
                {meaning.translations.map(t => <span key={t.id} title={t.notes ?? undefined}
                                                     className="rounded-xl bg-lime/20 px-3 py-1.5 font-bold text-lime-800 dark:text-lime">
                    {t.value}{t.notes && <span className="ml-1 font-normal opacity-70">({t.notes})</span>}
                </span>)}
            </div>
        </Section>}

        {meaning.examples.length > 0 && <Section title="Misollar">
            <ul className="flex flex-col gap-2">
                {meaning.examples.map(e => <li key={e.id} className="rounded-2xl border-l-4 border-lime bg-chip px-4 py-3">
                    <p className="font-semibold italic">"{e.value}"</p>
                    {e.usage && <p className="mt-1 text-sm text-muted">{e.usage}</p>}
                </li>)}
            </ul>
        </Section>}

        {collocations && collocations.length > 0 && <Section title="Birikmalar">
            <div className="flex flex-wrap gap-2">
                {collocations.map(c => <span key={c.id} title={c.notes ?? undefined}
                                             className="rounded-xl border border-line px-3 py-1.5 text-sm font-semibold">
                    {c.value}{c.notes && <span className="ml-1 text-muted">— {c.notes}</span>}
                </span>)}
            </div>
        </Section>}

        {relations.size > 0 && <Section title="Bog'liq so'zlar">
            <div className="flex flex-col gap-3">
                {[...relations].map(([type, items]) => <div key={type} className="flex flex-wrap items-center gap-2">
                    <span className="w-full text-sm font-bold text-muted sm:w-56">{RELATIONS[type] ?? type}</span>
                    {items.map(r => r.targetMeaning && <button key={r.targetMeaningId} type="button" onClick={() => open(r.targetMeaning!.wordId)}
                                                               className="cursor-pointer rounded-xl bg-chip px-3 py-1.5 text-sm font-bold hover:bg-lime hover:text-navy">
                        {r.targetMeaning.shortValue || r.targetMeaning.value} ›
                    </button>)}
                </div>)}
            </div>
        </Section>}
    </article>;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
    return <section className="mt-5">
        <h3 className="mb-2 text-xs font-extrabold tracking-wider text-muted uppercase">{title}</h3>
        {children}
    </section>;
}
