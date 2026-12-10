import { type ReactNode, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import Modal, { Field, ghostButton, IconButton, inputClass, primaryButton, TitleForm, type TitleValues } from "../components/Modal";
import { Bar, categoryLook, percent } from "../components/Progress";
import { Empty, Failure, Loading } from "../components/State";
import type { Dictionary, WordList, WordListCategory, WordListDetail, WordProgress } from "../types";

type Dialog =
    | { kind: "category" }
    | { kind: "edit-category"; category: WordListCategory }
    | { kind: "list"; category: WordListCategory }
    | { kind: "delete-category"; category: WordListCategory }
    | null;

export default function ListsPage() {
    const [dictionaries, setDictionaries] = useState<Dictionary[]>([]);
    const [categories, setCategories] = useState<WordListCategory[]>([]);
    const [lists, setLists] = useState<Map<number, WordList[]>>(new Map());
    const [ready, setReady] = useState<Map<number, number>>(new Map());
    const [dictionaryId, setDictionaryId] = useState<number | null>(null);
    const [dialog, setDialog] = useState<Dialog>(null);
    const [notice, setNotice] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [reload, setReload] = useState(0);

    useEffect(() => {
        let active = true;
        setError("");

        Promise.all([
            api.get<Dictionary[]>("/dictionaries/get-all").then(r => r.data),
            api.get<WordListCategory[]>("/word-list-categories/get-all").then(r => r.data),
            api.get<WordProgress[]>("/word-progress/get-all").then(r => r.data).catch(() => []),
        ])
            .then(async ([dicts, cats, progress]) => {
                const groups = await Promise.all(cats.map(c => api.get<WordList[]>("/word-lists/get-all", { params: { categoryId: c.id } })
                    .then(r => r.data).catch(() => [])));
                if (!active) return;
                setDictionaries(dicts);
                setCategories(cats);
                setLists(new Map(cats.map((c, i) => [c.id, groups[i]])));
                setLoading(false);

                const mastered = new Set(progress.filter(p => p.status === "mastered").map(p => p.wordId));
                const all = groups.flat().filter(l => l.wordCount > 0);
                const details = await Promise.all(all.map(l => api.get<WordListDetail>(`/word-lists/get/${l.id}`).then(r => r.data).catch(() => null)));
                if (!active) return;
                setReady(new Map(details.filter(d => d !== null).map(d => [d.id, percent(d.words.filter(w => mastered.has(w.id)).length, d.words.length)])));
            })
            .catch(e => {
                if (!active) return;
                setError(errorText(e));
                setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [reload]);

    const refresh = () => {
        setDialog(null);
        setReload(reload + 1);
    };

    const removeCategory = async (category: WordListCategory) => {
        setNotice("");
        if (categories.some(c => c.parentId === category.id)) {
            setDialog(null);
            setNotice("Bu bo'lim ichida boshqa bo'limlar bor, avval ularni o'chiring.");
            return;
        }
        try {
            for (const list of lists.get(category.id) ?? []) {
                await api.delete(`/word-lists/delete/${list.id}`);
            }
            await api.delete(`/word-list-categories/delete/${category.id}`);
            refresh();
        } catch (e) {
            const text = errorText(e);
            setDialog(null);
            setReload(reload + 1);
            setNotice(text === "Category is being used" ? "Bu bo'lim ichida boshqa bo'limlar bor, avval ularni o'chiring." : text);
        }
    };

    const visible = dictionaryId === null ? categories : categories.filter(c => c.dictionaryId === dictionaryId);
    const listCount = visible.reduce((sum, c) => sum + (lists.get(c.id)?.length ?? 0), 0);
    const wordCount = visible.reduce((sum, c) => sum + c.wordCount, 0);

    return <div className="flex flex-col gap-6">
        <section className="relative overflow-hidden rounded-[28px] bg-navy p-6 text-white sm:p-8">
            <div className="absolute -top-24 -right-10 size-72 rounded-full bg-lime/20 blur-3xl"/>
            <div className="absolute -bottom-32 left-1/4 size-72 rounded-full bg-indigo-600/30 blur-3xl"/>
            <div className="relative flex flex-wrap items-center gap-5">
                <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold tracking-wider text-lime uppercase">Ro'yxatlarim</p>
                    <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">So'z ro'yxatlari</h1>
                    <p className="mt-2 text-white/70">
                        <b className="text-white">{visible.length}</b> bo'lim · <b className="text-white">{listCount}</b> ro'yxat · <b className="text-white">{wordCount}</b> so'z
                    </p>
                </div>
                <Icon name="books" size={96} className="hidden sm:block"/>
            </div>
            <button type="button" onClick={() => setDialog({ kind: "category" })} disabled={dictionaries.length === 0}
                    className={`relative mt-6 ${primaryButton}`}>
                <span className="text-xl leading-none">+</span> Yangi bo'lim
            </button>
        </section>

        {dictionaries.length > 1 && <nav aria-label="Lug'atlar" className="flex flex-wrap gap-2">
            <FilterChip active={dictionaryId === null} onClick={() => setDictionaryId(null)}>Hammasi</FilterChip>
            {dictionaries.map(d => <FilterChip key={d.id} active={dictionaryId === d.id} onClick={() => setDictionaryId(d.id)}>{d.title}</FilterChip>)}
        </nav>}

        {notice && <p role="alert" className="flex items-center gap-2 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm font-semibold">
            <Icon name="warning" size={22}/><span className="flex-1">{notice}</span>
            <button type="button" onClick={() => setNotice("")} aria-label="Yopish" className="cursor-pointer px-2 text-lg">×</button>
        </p>}

        {loading && <Loading/>}
        {error && <Failure text={error} retry={() => setReload(reload + 1)}/>}

        {!loading && !error && visible.length === 0 && <div className="flex flex-col items-center gap-4">
            <Empty icon="books" title="Hali bo'lim yo'q" text="So'zlarni mavzularga ajrating: masalan, “Sayohat” bo'limida “Aeroportda” ro'yxati."/>
            <button type="button" onClick={() => setDialog({ kind: "category" })} disabled={dictionaries.length === 0} className={primaryButton}>
                + Birinchi bo'limni yaratish
            </button>
        </div>}

        {!loading && !error && visible.length > 0 && <div className="grid gap-5 lg:grid-cols-2">
            {visible.map(category => <CategoryCard key={category.id} category={category} lists={lists.get(category.id) ?? []} ready={ready}
                                                   dictionary={dictionaries.length > 1 ? dictionaries.find(d => d.id === category.dictionaryId) : undefined}
                                                   onAdd={() => setDialog({ kind: "list", category })}
                                                   onEdit={() => setDialog({ kind: "edit-category", category })}
                                                   onDelete={() => setDialog({ kind: "delete-category", category })}/>)}
        </div>}

        {dialog?.kind === "category" && <Modal title="Yangi bo'lim" icon="books" onClose={() => setDialog(null)}>
            <CategoryForm dictionaries={dictionaries} defaultDictionaryId={dictionaryId} onDone={refresh}/>
        </Modal>}

        {dialog?.kind === "edit-category" && <Modal title="Bo'limni tahrirlash" icon="pencil" onClose={() => setDialog(null)}>
            <TitleForm initial={dialog.category} submitText="Saqlash" placeholder="masalan, Sayohat"
                       onSubmit={async values => {
                           await api.patch(`/word-list-categories/update/${dialog.category.id}`, values);
                           refresh();
                       }}/>
        </Modal>}

        {dialog?.kind === "list" && <Modal title={`${dialog.category.title}: yangi ro'yxat`} icon={categoryLook(dialog.category.id).icon} onClose={() => setDialog(null)}>
            <TitleForm submitText="Ro'yxat yaratish" placeholder="masalan, Aeroportda"
                       onSubmit={async (values: TitleValues) => {
                           const position = (lists.get(dialog.category.id)?.length ?? 0) + 1;
                           await api.post("/word-lists/create", { ...values, categoryId: dialog.category.id, position });
                           refresh();
                       }}/>
        </Modal>}

        {dialog?.kind === "delete-category" && <Modal title="Bo'limni o'chirish" icon="trash" onClose={() => setDialog(null)}>
            <DeleteCategory category={dialog.category} lists={lists.get(dialog.category.id) ?? []}
                            onCancel={() => setDialog(null)} onConfirm={() => removeCategory(dialog.category)}/>
        </Modal>}
    </div>;
}

type DeleteCategoryProps = {
    category: WordListCategory;
    lists: WordList[];
    onCancel: () => void;
    onConfirm: () => Promise<void>;
};

function DeleteCategory({ category, lists, onCancel, onConfirm }: DeleteCategoryProps) {
    const [busy, setBusy] = useState(false);
    const words = lists.reduce((sum, l) => sum + l.wordCount, 0);

    const confirm = async () => {
        setBusy(true);
        await onConfirm();
        setBusy(false);
    };

    return <div className="flex flex-col gap-5">
        {lists.length > 0
            ? <p className="flex items-start gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm font-semibold">
                <Icon name="warning" size={22}/>
                <span>“{category.title}” bo'limi ichida <b>{lists.length}</b> ta ro'yxat va <b>{words}</b> ta so'z bor. Bo'lim o'chirilsa, ular ham butunlay o'chib ketadi.</span>
            </p>
            : <p className="text-sm">“{category.title}” bo'limi o'chirilsinmi?</p>}
        {lists.length > 0 && <ul className="flex flex-col gap-1 text-sm text-muted">
            {lists.map(l => <li key={l.id}>• {l.title} · {l.wordCount} so'z</li>)}
        </ul>}
        <div className="flex justify-end gap-3">
            <button type="button" onClick={onCancel} disabled={busy} className={ghostButton}>Yo'q, qoldirish</button>
            <button type="button" onClick={confirm} disabled={busy}
                    className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-rose-500 px-5 font-extrabold text-white transition hover:brightness-105 disabled:cursor-wait disabled:opacity-60">
                {busy ? "O'chirilmoqda..." : "Ha, o'chirish"}
            </button>
        </div>
    </div>;
}

type CategoryCardProps = {
    category: WordListCategory;
    lists: WordList[];
    ready: Map<number, number>;
    dictionary?: Dictionary;
    onAdd: () => void;
    onEdit: () => void;
    onDelete: () => void;
};

function CategoryCard({ category, lists, ready, dictionary, onAdd, onEdit, onDelete }: CategoryCardProps) {
    const look = categoryLook(category.id);

    return <article className="flex flex-col overflow-hidden rounded-3xl border border-line bg-card">
        <header className="flex items-start gap-4 p-5">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl" style={{ background: `${look.color}26` }}>
                <Icon name={look.icon} size={38}/>
            </span>
            <div className="min-w-0 flex-1">
                <h2 className="truncate text-xl font-extrabold">{category.title}</h2>
                <p className="text-sm text-muted">
                    {lists.length} ro'yxat · {category.wordCount} so'z{dictionary && <> · {dictionary.title}</>}
                </p>
                {category.description && <p className="mt-1 line-clamp-2 text-sm text-muted">{category.description}</p>}
            </div>
            <div className="flex shrink-0 gap-1">
                <IconButton icon="pencil" label="Bo'limni tahrirlash" onClick={onEdit}/>
                <IconButton icon="trash" label="Bo'limni o'chirish" onClick={onDelete}/>
            </div>
        </header>

        {lists.length > 0 && <ul className="flex flex-col gap-1 px-3">
            {lists.map(list => {
                const value = ready.get(list.id) ?? 0;
                return <li key={list.id}>
                    <Link to={`/lists/${list.id}`} className="group flex items-center gap-3 rounded-2xl p-3 transition hover:bg-chip">
                        <span className="h-10 w-1.5 shrink-0 rounded-full" style={{ background: look.color }}/>
                        <span className="min-w-0 flex-1">
                            <span className="flex items-baseline gap-2">
                                <span className="truncate font-extrabold">{list.title}</span>
                                <span className="ml-auto shrink-0 text-xs font-bold text-muted">{list.wordCount} so'z · {value}%</span>
                            </span>
                            <Bar value={value} color={look.color} className="mt-2"/>
                        </span>
                        <span className="text-xl text-muted group-hover:text-ink">›</span>
                    </Link>
                </li>;
            })}
        </ul>}

        <div className="mt-auto p-3">
            <button type="button" onClick={onAdd}
                    className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-line font-bold text-muted transition hover:border-lime hover:text-ink">
                + Ro'yxat qo'shish
            </button>
        </div>
    </article>;
}

function CategoryForm({ dictionaries, defaultDictionaryId, onDone }: { dictionaries: Dictionary[]; defaultDictionaryId: number | null; onDone: () => void }) {
    const [dictionaryId, setDictionaryId] = useState(defaultDictionaryId ?? dictionaries[0]?.id ?? 0);

    return <TitleForm submitText="Bo'lim yaratish" placeholder="masalan, Sayohat"
                      extra={dictionaries.length > 1 && <Field label="Lug'at">
                          <select value={dictionaryId} onChange={e => setDictionaryId(Number(e.target.value))} className={inputClass}>
                              {dictionaries.map(d => <option key={d.id} value={d.id}>{d.title}</option>)}
                          </select>
                      </Field>}
                      onSubmit={async values => {
                          await api.post("/word-list-categories/create", { ...values, dictionaryId });
                          onDone();
                      }}/>;
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
    return <button type="button" onClick={onClick} aria-pressed={active}
                   className={`h-10 cursor-pointer rounded-full px-4 text-sm font-bold transition ${active ? "bg-lime text-navy" : "border border-line bg-card hover:bg-chip"}`}>
        {children}
    </button>;
}

