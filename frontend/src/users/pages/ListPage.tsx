import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import Modal, { IconButton, TitleForm } from "../components/Modal";
import { categoryLook, percent, Ring, STATUS, STATUS_ORDER, StatusPicker } from "../components/Progress";
import { Empty, Failure, Loading } from "../components/State";
import type { LearningStatus, Page, PartOfSpeech, WordItem, WordListCategory, WordListDetail, WordProgress } from "../types";

export default function ListPage() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [list, setList] = useState<WordListDetail | null>(null);
    const [category, setCategory] = useState<WordListCategory | null>(null);
    const [statuses, setStatuses] = useState<Map<number, LearningStatus>>(new Map());
    const [partsOfSpeech, setPartsOfSpeech] = useState<Map<number, PartOfSpeech>>(new Map());
    const [filter, setFilter] = useState<LearningStatus | null>(null);
    const [editing, setEditing] = useState(false);
    const [busy, setBusy] = useState<number | null>(null);
    const [notice, setNotice] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [reload, setReload] = useState(0);

    useEffect(() => {
        let active = true;
        setError("");

        Promise.all([
            api.get<WordListDetail>(`/word-lists/get/${id}`).then(r => r.data),
            api.get<WordListCategory[]>("/word-list-categories/get-all").then(r => r.data).catch(() => []),
            api.get<WordProgress[]>("/word-progress/get-all").then(r => r.data).catch(() => []),
            api.get<PartOfSpeech[]>("/parts-of-speech/get-all").then(r => r.data).catch(() => []),
        ])
            .then(([detail, categories, progress, pos]) => {
                if (!active) return;
                setList(detail);
                setCategory(categories.find(c => c.id === detail.categoryId) ?? null);
                setStatuses(new Map(progress.map(p => [p.wordId, p.status])));
                setPartsOfSpeech(new Map(pos.map(p => [p.id, p])));
            })
            .catch(e => active && setError(e?.response?.status === 404 ? "Bunday ro'yxat topilmadi" : errorText(e)))
            .finally(() => active && setLoading(false));

        return () => {
            active = false;
        };
    }, [id, reload]);

    if (loading) return <Loading/>;
    if (error || !list) return <div className="flex flex-col gap-4">
        <BackLink/>
        <Failure text={error || "Ro'yxat topilmadi"} retry={() => setReload(reload + 1)}/>
    </div>;

    const look = categoryLook(list.categoryId);
    const statusOf = (wordId: number): LearningStatus => statuses.get(wordId) ?? "new";
    const counts = { new: 0, learning: 0, mastered: 0 } as Record<LearningStatus, number>;
    for (const w of list.words) counts[statusOf(w.id)]++;
    const ready = percent(counts.mastered, list.words.length);
    const shown = filter ? list.words.filter(w => statusOf(w.id) === filter) : list.words;

    const changeStatus = async (wordId: number, next: LearningStatus) => {
        setBusy(wordId);
        setNotice("");
        try {
            const current = statuses.get(wordId);
            const updated = new Map(statuses);
            if (current === next) {
                await api.delete(`/word-progress/delete/${wordId}`);
                updated.delete(wordId);
            } else {
                await api.put("/word-progress/set", { wordId, status: next });
                updated.set(wordId, next);
            }
            setStatuses(updated);
        } catch (e) {
            setNotice(errorText(e));
        } finally {
            setBusy(null);
        }
    };

    const removeWord = async (word: WordItem) => {
        setBusy(word.id);
        setNotice("");
        try {
            await api.delete(`/word-lists/remove-word/${list.id}/${word.id}`);
            setList({ ...list, wordCount: list.wordCount - 1, words: list.words.filter(w => w.id !== word.id) });
        } catch (e) {
            setNotice(errorText(e));
        } finally {
            setBusy(null);
        }
    };

    const removeList = async () => {
        if (!window.confirm(`"${list.title}" ro'yxati o'chirilsinmi?`)) return;
        try {
            await api.delete(`/word-lists/delete/${list.id}`);
            navigate("/lists", { replace: true });
        } catch (e) {
            setNotice(errorText(e));
        }
    };

    return <div className="flex flex-col gap-6">
        <BackLink/>

        <section className="relative overflow-hidden rounded-[28px] bg-navy p-6 text-white sm:p-8">
            <div className="absolute -top-24 -right-16 size-80 rounded-full blur-3xl" style={{ background: `${look.color}40` }}/>
            <div className="absolute -bottom-32 left-1/3 size-72 rounded-full bg-lime/15 blur-3xl"/>
            <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="flex items-center gap-1.5 rounded-full bg-white/10 py-1 pr-3 pl-1.5 font-bold">
                            <Icon name={look.icon} size={22}/>{category?.title ?? "Ro'yxat"}
                        </span>
                        <span className="rounded-full bg-white/10 px-3 py-1 font-bold">{list.words.length} so'z</span>
                    </div>
                    <h1 className="mt-3 text-4xl font-extrabold break-words sm:text-5xl">{list.title}</h1>
                    {list.description && <p className="mt-2 max-w-xl text-white/60">{list.description}</p>}
                    <div className="mt-5 flex flex-wrap gap-2">
                        <button type="button" onClick={() => setEditing(true)}
                                className="flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-white/10 px-4 text-sm font-bold hover:bg-white/20">
                            <Icon name="pencil" size={20}/>Tahrirlash
                        </button>
                        <button type="button" onClick={removeList}
                                className="flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-white/10 px-4 text-sm font-bold hover:bg-rose-500/30">
                            <Icon name="trash" size={20}/>O'chirish
                        </button>
                    </div>
                </div>

                <div className="flex items-center gap-5 rounded-3xl bg-white/5 p-4">
                    <Ring value={ready} size={112}>
                        <span><b className="block text-3xl leading-none">{ready}%</b><span className="text-xs text-white/60">tayyor</span></span>
                    </Ring>
                    <ul className="flex flex-col gap-1.5 text-sm">
                        {[...STATUS_ORDER].reverse().map(s => <li key={s} className="flex items-center gap-2">
                            <span className="size-2.5 rounded-full" style={{ background: STATUS[s].color }}/>
                            <b>{counts[s]}</b><span className="text-white/60">{STATUS[s].label.toLowerCase()}</span>
                        </li>)}
                    </ul>
                </div>
            </div>
        </section>

        {category && <AddWord dictionaryId={category.dictionaryId} existing={new Set(list.words.map(w => w.id))}
                              onAdd={async word => {
                                  await api.post(`/word-lists/add-word/${list.id}`, { wordId: word.id, position: list.words.length + 1 });
                                  setList({ ...list, wordCount: list.wordCount + 1, words: [...list.words, word] });
                              }}/>}

        {notice && <p role="alert" className="flex items-center gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm font-semibold text-rose-500">
            <Icon name="warning" size={22}/><span className="flex-1">{notice}</span>
            <button type="button" onClick={() => setNotice("")} aria-label="Yopish" className="cursor-pointer px-2 text-lg">×</button>
        </p>}

        {list.words.length > 0 && <nav aria-label="Holat bo'yicha" className="flex flex-wrap gap-2">
            <Tab active={filter === null} onClick={() => setFilter(null)} label="Hammasi" count={list.words.length}/>
            {STATUS_ORDER.map(s => <Tab key={s} active={filter === s} onClick={() => setFilter(s)} label={STATUS[s].label} count={counts[s]} icon={STATUS[s].icon}/>)}
        </nav>}

        {list.words.length === 0
            ? <Empty icon="search" title="Ro'yxat hali bo'sh" text="Yuqoridagi qidiruv orqali so'z qo'shing."/>
            : shown.length === 0
                ? <Empty icon={filter ? STATUS[filter].icon : "search"} title="Bu holatda so'z yo'q"/>
                : <ul className="flex flex-col gap-2">
                    {shown.map(word => {
                        const status = statusOf(word.id);
                        const pos = partsOfSpeech.get(word.partOfSpeechId);
                        return <li key={word.id}
                                   className={`flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-card p-3 transition sm:flex-nowrap ${busy === word.id ? "opacity-60" : ""}`}>
                            <Link to={`/words/${word.id}`} className="group flex min-w-0 flex-1 items-center gap-3">
                                <span className="grid size-12 shrink-0 place-items-center rounded-xl text-xl font-extrabold uppercase"
                                      style={{ background: `${STATUS[status].color}33` }}>
                                    {word.value.slice(0, 1)}
                                </span>
                                <span className="min-w-0">
                                    <span className="block truncate text-lg font-extrabold group-hover:underline">{word.value}</span>
                                    <span className="block truncate text-sm text-muted">{pos?.title ?? "—"}</span>
                                </span>
                            </Link>
                            <StatusPicker value={statuses.get(word.id) ?? null} disabled={busy === word.id} onChange={s => changeStatus(word.id, s)}/>
                            <IconButton icon="trash" label={`${word.value} so'zini ro'yxatdan olib tashlash`} onClick={() => removeWord(word)}/>
                        </li>;
                    })}
                </ul>}

        {editing && <Modal title="Ro'yxatni tahrirlash" icon="pencil" onClose={() => setEditing(false)}>
            <TitleForm initial={list} submitText="Saqlash" placeholder="masalan, Aeroportda"
                       onSubmit={async values => {
                           await api.patch(`/word-lists/update/${list.id}`, values);
                           setList({ ...list, ...values });
                           setEditing(false);
                       }}/>
        </Modal>}
    </div>;
}

function BackLink() {
    return <Link to="/lists" className="flex w-fit items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-muted hover:bg-chip hover:text-ink">
        ‹ Ro'yxatlarim
    </Link>;
}

function Tab({ active, onClick, label, count, icon }: { active: boolean; onClick: () => void; label: string; count: number; icon?: string }) {
    return <button type="button" onClick={onClick} aria-pressed={active}
                   className={`flex h-10 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-bold transition ${active ? "bg-lime text-navy" : "border border-line bg-card hover:bg-chip"}`}>
        {icon && <Icon name={icon} size={18}/>}{label}<span className="opacity-60">{count}</span>
    </button>;
}

function AddWord({ dictionaryId, existing, onAdd }: { dictionaryId: number; existing: Set<number>; onAdd: (word: WordItem) => Promise<void> }) {
    const [text, setText] = useState("");
    const [results, setResults] = useState<WordItem[]>([]);
    const [searching, setSearching] = useState(false);
    const [adding, setAdding] = useState<number | null>(null);
    const [error, setError] = useState("");

    useEffect(() => {
        const search = text.trim();
        if (!search) {
            setResults([]);
            return;
        }
        let active = true;
        setSearching(true);
        const timer = setTimeout(() => {
            api.get<Page<WordItem>>("/words/get-all", { params: { search, dictionaryId, page: 1, limit: 8 } })
                .then(r => active && setResults(r.data.data))
                .catch(() => active && setResults([]))
                .finally(() => active && setSearching(false));
        }, 300);
        return () => {
            active = false;
            clearTimeout(timer);
        };
    }, [text, dictionaryId]);

    const add = async (word: WordItem) => {
        setAdding(word.id);
        setError("");
        try {
            await onAdd(word);
        } catch (e) {
            setError(errorText(e));
        } finally {
            setAdding(null);
        }
    };

    return <section className="rounded-3xl border border-line bg-card p-4">
        <label className="flex h-12 items-center gap-3 rounded-2xl border border-line bg-bg px-4 focus-within:border-lime focus-within:ring-4 focus-within:ring-lime/25">
            <Icon name="search" size={24}/>
            <input value={text} onChange={e => setText(e.target.value)} placeholder="Ro'yxatga so'z qo'shish…" aria-label="Ro'yxatga so'z qo'shish"
                   className="h-full min-w-0 flex-1 bg-transparent font-semibold outline-none"/>
            {searching && <span className="size-4 animate-spin rounded-full border-2 border-lime border-t-transparent"/>}
            {text && <button type="button" onClick={() => setText("")} aria-label="Tozalash"
                             className="grid size-7 cursor-pointer place-items-center rounded-full bg-chip font-bold">×</button>}
        </label>

        {error && <p role="alert" className="mt-3 text-sm font-semibold text-rose-500">{error}</p>}

        {text.trim() && !searching && results.length === 0 && <p className="mt-3 px-2 text-sm text-muted">Hech narsa topilmadi</p>}

        {results.length > 0 && <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {results.map(word => {
                const inList = existing.has(word.id);
                return <li key={word.id}>
                    <button type="button" disabled={inList || adding !== null} onClick={() => add(word)}
                            className="flex w-full cursor-pointer items-center gap-3 rounded-2xl bg-chip px-4 py-2.5 text-left font-bold transition hover:bg-lime hover:text-navy disabled:cursor-default disabled:hover:bg-chip disabled:hover:text-ink">
                        <span className="flex-1 truncate">{word.value}</span>
                        {inList
                            ? <span className="flex items-center gap-1 text-xs text-muted"><Icon name="check" size={18}/>Ro'yxatda</span>
                            : <span className="text-lg">{adding === word.id ? "…" : "+"}</span>}
                    </button>
                </li>;
            })}
        </ul>}
    </section>;
}
