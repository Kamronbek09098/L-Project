import { type FormEvent, useEffect, useState } from "react";
import { api, errorText } from "../api";
import type { WordList, WordListCategory } from "../types";
import Icon from "./Icon";
import Modal, { ghostButton, inputClass, primaryButton } from "./Modal";
import { categoryLook } from "./Progress";

type Group = { category: WordListCategory; lists: WordList[] };

export default function AddToList({ wordId, dictionaryId }: { wordId: number; dictionaryId: number }) {
    const [open, setOpen] = useState(false);

    return <>
        <button type="button" onClick={() => setOpen(true)}
                className="flex h-11 cursor-pointer items-center gap-2 rounded-xl bg-white/10 px-4 text-sm font-extrabold transition hover:bg-white/20">
            <Icon name="books" size={22}/>Ro'yxatga qo'shish
        </button>
        {open && <Modal title="Ro'yxatga qo'shish" icon="books" onClose={() => setOpen(false)}>
            <ListPicker wordIds={[wordId]} dictionaryId={dictionaryId}/>
        </Modal>}
    </>;
}

// So'z(lar)ni tanlangan ro'yxatga qo'shadi, kerak bo'lsa yangi bo'lim yoki ro'yxat yaratadi
export function ListPicker({ wordIds, dictionaryId }: { wordIds: number[]; dictionaryId: number }) {
    const [groups, setGroups] = useState<Group[] | null>(null);
    const [added, setAdded] = useState<Map<number, string>>(new Map());
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [newList, setNewList] = useState<number | null>(null);
    const [newCategory, setNewCategory] = useState(false);
    const [selected, setSelected] = useState<Set<number>>(new Set());

    useEffect(() => {
        let active = true;
        api.get<WordListCategory[]>("/word-list-categories/get-all", { params: { dictionaryId } })
            .then(async r => {
                const lists = await Promise.all(r.data.map(c => api.get<WordList[]>("/word-lists/get-all", { params: { categoryId: c.id } })
                    .then(x => x.data).catch(() => [])));
                if (!active) return;
                setGroups(r.data.map((category, i) => ({ category, lists: lists[i] })));
                setNewCategory(r.data.length === 0);
            })
            .catch(e => {
                if (!active) return;
                setError(errorText(e));
                setGroups([]);
            });
        return () => {
            active = false;
        };
    }, [dictionaryId]);

    const fill = async (list: WordList) => {
        let count = 0;
        for (const [i, wordId] of wordIds.entries()) {
            try {
                await api.post(`/word-lists/add-word/${list.id}`, { wordId, position: list.wordCount + i + 1 });
                count++;
            } catch (e) {
                if (errorText(e) !== "Word is already in this list") throw e;
            }
        }
        const skipped = wordIds.length - count;
        const label = count === 0 ? "Ro'yxatda bor" : wordIds.length === 1 ? "Qo'shildi" : skipped ? `${count} ta qo'shildi, ${skipped} tasi bor edi` : `${count} ta qo'shildi`;
        setAdded(prev => new Map(prev).set(list.id, label));
        return count;
    };

    const run = async (task: () => Promise<void>) => {
        setBusy(true);
        setError("");
        try {
            await task();
        } catch (e) {
            setError(errorText(e));
        } finally {
            setBusy(false);
        }
    };

    const toggle = (id: number) => setSelected(prev => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id); else next.add(id);
        return next;
    });

    // Belgilangan barcha ro'yxatlarga birdaniga qo'shadi
    const addSelected = () => run(async () => {
        const lists = (groups ?? []).flatMap(g => g.lists).filter(l => selected.has(l.id));
        for (const list of lists) {
            const count = await fill(list);
            setGroups(prev => prev && prev.map(g => ({ ...g, lists: g.lists.map(l => l.id === list.id ? { ...l, wordCount: l.wordCount + count } : l) })));
            setSelected(prev => {
                const next = new Set(prev);
                next.delete(list.id);
                return next;
            });
        }
    });

    const createList = (category: WordListCategory, title: string) => run(async () => {
        const position = (groups?.find(g => g.category.id === category.id)?.lists.length ?? 0) + 1;
        const { data: list } = await api.post<WordList>("/word-lists/create", { title, categoryId: category.id, position });
        const count = await fill({ ...list, wordCount: 0 });
        setGroups(prev => prev && prev.map(g => g.category.id === category.id ? { ...g, lists: [...g.lists, { ...list, wordCount: count }] } : g));
        setNewList(null);
    });

    const createCategory = (categoryTitle: string, listTitle: string) => run(async () => {
        const position = (groups?.length ?? 0) + 1;
        const { data: category } = await api.post<WordListCategory>("/word-list-categories/create", { title: categoryTitle, dictionaryId, position });
        const { data: list } = await api.post<WordList>("/word-lists/create", { title: listTitle, categoryId: category.id, position: 1 });
        const count = await fill({ ...list, wordCount: 0 });
        setGroups(prev => [...(prev ?? []), { category: { ...category, listCount: 1, wordCount: count }, lists: [{ ...list, wordCount: count }] }]);
        setNewCategory(false);
    });

    if (groups === null) return <div className="flex justify-center py-10">
        <span className="size-6 animate-spin rounded-full border-2 border-lime border-t-transparent"/>
    </div>;

    return <div className="flex flex-col gap-4">
        <p className="text-sm text-muted">
            {wordIds.length > 1 ? <><b className="text-ink">{wordIds.length}</b> ta so'zni</> : "So'zni"} qaysi ro'yxatlarga qo'shamiz? Bir yoki bir nechta ro'yxatni belgilang yoki yangisini yarating.
        </p>

        {error && <p role="alert" className="flex items-center gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm font-semibold text-rose-500">
            <Icon name="warning" size={20}/>{error}
        </p>}

        {groups.length > 0 && <div className="-mx-1 flex max-h-[55vh] flex-col gap-3 overflow-y-auto px-1">
            {groups.map(({ category, lists }) => {
                const look = categoryLook(category.id);
                return <section key={category.id} className="shrink-0 overflow-hidden rounded-2xl border border-line">
                    <header className="flex items-center gap-3 bg-chip/60 px-4 py-3">
                        <span className="grid size-10 shrink-0 place-items-center rounded-xl" style={{ background: `${look.color}26` }}>
                            <Icon name={look.icon} size={26}/>
                        </span>
                        <span className="min-w-0 flex-1">
                            <span className="block truncate font-extrabold">{category.title}</span>
                        </span>
                        <span className="shrink-0 text-xs font-bold text-muted">{lists.length} ta ro'yxat</span>
                    </header>

                    <ul className="flex flex-col divide-y divide-line">
                        {lists.length === 0 && newList !== category.id &&
                            <li className="px-4 py-3 text-sm text-muted">Bu bo'limda hali ro'yxat yo'q.</li>}
                        {lists.map(list => {
                            const state = added.get(list.id);
                            const checked = selected.has(list.id);
                            return <li key={list.id}>
                                <label className={`flex items-center gap-3 px-4 py-3 transition ${state ? "" : "cursor-pointer hover:bg-chip/50"} ${checked ? "bg-lime/10" : ""}`}>
                                <span className="h-9 w-1.5 shrink-0 rounded-full" style={{ background: look.color }}/>
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate font-extrabold">{list.title}</span>
                                    <span className="text-xs text-muted">Ro'yxat · {list.wordCount} so'z</span>
                                </span>
                                {state
                                    ? <span className="flex items-center gap-1 text-sm font-bold text-emerald-600 dark:text-emerald-400"><Icon name="check" size={20}/>{state}</span>
                                    : <input type="checkbox" checked={checked} disabled={busy} onChange={() => toggle(list.id)}
                                             aria-label={`${list.title}: tanlash`} className="size-5 shrink-0 cursor-pointer accent-lime"/>}
                                </label>
                            </li>;
                        })}
                        <li className="px-4 py-3">
                            {newList === category.id
                                ? <NameForm fields={[`Yangi ro'yxat nomi (“${category.title}” ichida)`]} submit="Yaratish va qo'shish" busy={busy}
                                            onCancel={() => setNewList(null)} onSubmit={([title]) => createList(category, title)}/>
                                : <button type="button" disabled={busy} onClick={() => { setNewList(category.id); setNewCategory(false); }}
                                          className="cursor-pointer text-sm font-bold text-muted transition hover:text-ink">
                                    + “{category.title}” ichida yangi ro'yxat
                                </button>}
                        </li>
                    </ul>
                </section>;
            })}
        </div>}

        {selected.size > 0 && <button type="button" disabled={busy} onClick={addSelected} className={primaryButton}>
            {busy ? "Qo'shilmoqda..." : `Tanlangan ${selected.size} ta ro'yxatga qo'shish`}
        </button>}

        {newCategory
            ? <section className="rounded-2xl border border-lime/60 bg-lime/5 p-4">
                <h3 className="font-extrabold">Yangi bo'lim va ro'yxat</h3>
                <p className="mb-3 text-sm text-muted">Bo'lim — ro'yxatlar to'plami, masalan “Essential 1”. Ro'yxat — uning ichidagi so'zlar, masalan “Unit 1”.</p>
                <NameForm fields={["Bo'lim nomi", "Ro'yxat nomi"]} submit="Yaratish va qo'shish" busy={busy}
                          onCancel={groups.length ? () => setNewCategory(false) : undefined}
                          onSubmit={([categoryTitle, listTitle]) => createCategory(categoryTitle, listTitle)}/>
            </section>
            : <button type="button" disabled={busy} onClick={() => { setNewCategory(true); setNewList(null); }} className={ghostButton}>+ Yangi bo'lim yaratish</button>}
    </div>;
}

type NameFormProps = { fields: string[]; submit: string; busy: boolean; onCancel?: () => void; onSubmit: (values: string[]) => void };

function NameForm({ fields, submit, busy, onCancel, onSubmit }: NameFormProps) {
    const [values, setValues] = useState(fields.map(() => ""));

    const send = (e: FormEvent) => {
        e.preventDefault();
        const clean = values.map(v => v.trim());
        if (clean.every(Boolean)) onSubmit(clean);
    };

    return <form onSubmit={send} className="flex flex-col gap-2">
        {fields.map((label, i) => <label key={label} className="flex flex-col gap-1">
            <span className="text-xs font-bold text-muted">{label}</span>
            <input autoFocus={i === 0} required maxLength={100} value={values[i]}
                   onChange={e => setValues(values.map((v, j) => j === i ? e.target.value : v))} className={inputClass}/>
        </label>)}
        <div className="flex justify-end gap-2">
            {onCancel && <button type="button" onClick={onCancel} disabled={busy} className={ghostButton}>Bekor qilish</button>}
            <button type="submit" disabled={busy} className={primaryButton}>{busy ? "Qo'shilmoqda..." : submit}</button>
        </div>
    </form>;
}
