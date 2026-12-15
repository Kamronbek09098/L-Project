import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import { primaryButton } from "../components/Modal";
import { percent, Ring, STATUS, STATUS_ORDER, StackedBar, StatusPicker } from "../components/Progress";
import { Empty, Failure, Loading } from "../components/State";
import type { Dictionary, LearningStatus, WordProgress } from "../types";

export default function ProgressPage() {
    const [dictionaries, setDictionaries] = useState<Dictionary[]>([]);
    const [dictionaryId, setDictionaryId] = useState<number | null>(null);
    const [items, setItems] = useState<WordProgress[]>([]);
    const [filter, setFilter] = useState<LearningStatus | null>(null);
    const [text, setText] = useState("");
    const [busy, setBusy] = useState<number | null>(null);
    const [notice, setNotice] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [reload, setReload] = useState(0);

    useEffect(() => {
        api.get<Dictionary[]>("/dictionaries/get-all").then(r => setDictionaries(r.data)).catch(() => setDictionaries([]));
    }, []);

    useEffect(() => {
        let active = true;
        setError("");
        api.get<WordProgress[]>("/word-progress/get-all", { params: { dictionaryId: dictionaryId ?? undefined } })
            .then(r => active && setItems(r.data.sort((a, b) => a.value.localeCompare(b.value))))
            .catch(e => active && setError(errorText(e)))
            .finally(() => active && setLoading(false));
        return () => {
            active = false;
        };
    }, [dictionaryId, reload]);

    const changeStatus = async (item: WordProgress, next: LearningStatus) => {
        setBusy(item.wordId);
        setNotice("");
        try {
            if (item.status === next) {
                await api.delete(`/word-progress/delete/${item.wordId}`);
                setItems(items.filter(x => x.wordId !== item.wordId));
            } else {
                await api.put("/word-progress/set", { wordId: item.wordId, status: next });
                setItems(items.map(x => x.wordId === item.wordId ? { ...x, status: next } : x));
            }
        } catch (e) {
            setNotice(errorText(e));
        } finally {
            setBusy(null);
        }
    };

    const counts = { new: 0, learning: 0, mastered: 0 } as Record<LearningStatus, number>;
    for (const item of items) counts[item.status]++;
    const total = items.length;
    const mastered = percent(counts.mastered, total);
    const search = text.trim().toLowerCase();
    const shown = items.filter(x => (!filter || x.status === filter) && (!search || x.value.toLowerCase().includes(search)));
    const dictionary = dictionaries.find(d => d.id === dictionaryId) ?? (dictionaries.length === 1 ? dictionaries[0] : null);

    return <div className="flex flex-col gap-6">
        <section className="relative overflow-hidden rounded-[28px] bg-navy p-6 text-white sm:p-8">
            <div className="absolute -top-24 -right-10 size-72 rounded-full bg-lime/20 blur-3xl"/>
            <div className="absolute -bottom-32 left-1/4 size-72 rounded-full bg-violet-600/30 blur-3xl"/>
            <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold tracking-wider text-lime uppercase">Progress</p>
                    <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">Mening so'zlarim</h1>
                    <p className="mt-2 text-white/70">
                        {dictionary ? `${dictionary.title} · ` : ""}<b className="text-white">{total}</b> ta so'z kuzatilmoqda
                    </p>
                    <div className="mt-6 max-w-md">
                        <StackedBar counts={counts} total={total}/>
                        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                            {STATUS_ORDER.map(s => <li key={s} className="flex items-center gap-2">
                                <span className="size-2.5 rounded-full" style={{ background: STATUS[s].color }}/>
                                <span className="text-white/70">{STATUS[s].label}</span><b>{counts[s]}</b>
                            </li>)}
                        </ul>
                    </div>
                </div>
                <Ring value={mastered} size={156} stroke={14}>
                    <span>
                        <b className="block text-4xl leading-none">{mastered}%</b>
                        <span className="text-xs text-white/60">o'zlashtirildi</span>
                    </span>
                </Ring>
            </div>
        </section>

        <div className="grid grid-cols-3 gap-3">
            {[...STATUS_ORDER].reverse().map(s => <button key={s} type="button" onClick={() => setFilter(filter === s ? null : s)} aria-pressed={filter === s}
                                                         className={`flex cursor-pointer flex-col items-start gap-2 rounded-3xl border bg-card p-4 text-left transition hover:-translate-y-0.5 sm:flex-row sm:items-center sm:p-5 ${filter === s ? "border-lime ring-4 ring-lime/25" : "border-line"}`}>
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl" style={{ background: `${STATUS[s].color}33` }}>
                    <Icon name={STATUS[s].icon} size={30}/>
                </span>
                <span>
                    <b className="block text-2xl leading-tight sm:text-3xl">{counts[s]}</b>
                    <span className="text-xs font-bold text-muted sm:text-sm">{STATUS[s].label}</span>
                </span>
            </button>)}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {dictionaries.length > 1 && <nav aria-label="Lug'atlar" className="flex flex-wrap gap-2">
                <Chip active={dictionaryId === null} onClick={() => setDictionaryId(null)}>Hammasi</Chip>
                {dictionaries.map(d => <Chip key={d.id} active={dictionaryId === d.id} onClick={() => setDictionaryId(d.id)}>{d.title}</Chip>)}
            </nav>}
            {total > 0 && <label className="flex h-11 flex-1 items-center gap-2 rounded-2xl border border-line bg-card px-3 focus-within:border-lime sm:ml-auto sm:max-w-xs">
                <Icon name="search" size={22}/>
                <input value={text} onChange={e => setText(e.target.value)} placeholder="Qidirish…" aria-label="So'zlar ichidan qidirish"
                       className="h-full min-w-0 flex-1 bg-transparent font-semibold outline-none"/>
            </label>}
        </div>

        {notice && <p role="alert" className="flex items-center gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm font-semibold text-rose-500">
            <Icon name="warning" size={22}/>{notice}
        </p>}

        {loading && <Loading/>}
        {error && <Failure text={error} retry={() => setReload(reload + 1)}/>}

        {!loading && !error && total === 0 && <div className="flex flex-col items-center gap-4">
            <Empty icon="target" title="Hali so'z belgilanmagan" text="So'z sahifasida “Yangi”, “O'rganyapman” yoki “O'rgandim” tugmasini bosing — progress shu yerda ko'rinadi."/>
            <Link to="/words" className={primaryButton}>So'zlarga o'tish ›</Link>
        </div>}

        {!loading && !error && total > 0 && (shown.length === 0
            ? <Empty icon="search" title="Hech narsa topilmadi"/>
            : <ul className="grid gap-3 md:grid-cols-2">
                {shown.map(item => <li key={item.wordId}
                                       className={`flex items-center gap-3 rounded-2xl border border-line bg-card p-3 ${busy === item.wordId ? "opacity-60" : ""}`}>
                    <Link to={`/words/${item.wordId}`} className="group flex min-w-0 flex-1 items-center gap-3">
                        <span className="grid size-12 shrink-0 place-items-center rounded-xl text-xl font-extrabold uppercase"
                              style={{ background: `${STATUS[item.status].color}33` }}>
                            {item.value.slice(0, 1)}
                        </span>
                        <span className="min-w-0">
                            <span className="block truncate text-lg font-extrabold group-hover:underline">{item.value}</span>
                            <span className={`mt-0.5 inline-block rounded-md px-2 py-0.5 text-xs font-extrabold ${STATUS[item.status].chip}`}>{STATUS[item.status].label}</span>
                        </span>
                    </Link>
                    <StatusPicker value={item.status} disabled={busy === item.wordId} onChange={s => changeStatus(item, s)}/>
                </li>)}
            </ul>)}
    </div>;
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
    return <button type="button" onClick={onClick} aria-pressed={active}
                   className={`h-10 cursor-pointer rounded-full px-4 text-sm font-bold transition ${active ? "bg-lime text-navy" : "border border-line bg-card hover:bg-chip"}`}>
        {children}
    </button>;
}
