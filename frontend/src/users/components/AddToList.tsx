import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, errorText } from "../api";
import type { WordList, WordListCategory } from "../types";
import Icon from "./Icon";
import Modal, { primaryButton } from "./Modal";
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
            <Picker wordId={wordId} dictionaryId={dictionaryId}/>
        </Modal>}
    </>;
}

function Picker({ wordId, dictionaryId }: { wordId: number; dictionaryId: number }) {
    const [groups, setGroups] = useState<Group[] | null>(null);
    const [added, setAdded] = useState<Map<number, string>>(new Map());
    const [busy, setBusy] = useState<number | null>(null);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        api.get<WordListCategory[]>("/word-list-categories/get-all", { params: { dictionaryId } })
            .then(async r => {
                const lists = await Promise.all(r.data.map(c => api.get<WordList[]>("/word-lists/get-all", { params: { categoryId: c.id } })
                    .then(x => x.data).catch(() => [])));
                if (active) setGroups(r.data.map((category, i) => ({ category, lists: lists[i] })));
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

    const add = async (list: WordList) => {
        setBusy(list.id);
        setError("");
        try {
            await api.post(`/word-lists/add-word/${list.id}`, { wordId, position: list.wordCount + 1 });
            setAdded(new Map(added).set(list.id, "Qo'shildi"));
        } catch (e) {
            const text = errorText(e);
            if (text === "Word is already in this list") {
                setAdded(new Map(added).set(list.id, "Ro'yxatda bor"));
            } else {
                setError(text);
            }
        } finally {
            setBusy(null);
        }
    };

    if (groups === null) return <div className="flex justify-center py-10">
        <span className="size-6 animate-spin rounded-full border-2 border-lime border-t-transparent"/>
    </div>;

    const hasLists = groups.some(g => g.lists.length > 0);

    return <div className="flex flex-col gap-4">
        {error && <p role="alert" className="flex items-center gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm font-semibold text-rose-500">
            <Icon name="warning" size={20}/>{error}
        </p>}

        {!hasLists && <div className="flex flex-col items-center gap-3 py-6 text-center">
            <Icon name="books" size={64}/>
            <p className="font-extrabold">Hali ro'yxat yo'q</p>
            <p className="text-sm text-muted">Avval bo'lim va ro'yxat yarating, keyin so'zlarni shu yerdan qo'shasiz.</p>
            <Link to="/lists" className={primaryButton}>Ro'yxatlarga o'tish ›</Link>
        </div>}

        {groups.filter(g => g.lists.length > 0).map(({ category, lists }) => {
            const look = categoryLook(category.id);
            return <section key={category.id}>
                <h3 className="mb-2 flex items-center gap-2 text-xs font-extrabold tracking-wider text-muted uppercase">
                    <Icon name={look.icon} size={20}/>{category.title}
                </h3>
                <ul className="flex flex-col gap-1.5">
                    {lists.map(list => {
                        const state = added.get(list.id);
                        return <li key={list.id}>
                            <button type="button" disabled={busy !== null || state !== undefined} onClick={() => add(list)}
                                    className="flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-line px-4 py-3 text-left transition hover:border-lime hover:bg-chip disabled:cursor-default disabled:hover:border-line disabled:hover:bg-transparent">
                                <span className="h-8 w-1.5 shrink-0 rounded-full" style={{ background: look.color }}/>
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate font-extrabold">{list.title}</span>
                                    <span className="text-xs text-muted">{list.wordCount} so'z</span>
                                </span>
                                {state
                                    ? <span className="flex items-center gap-1 text-sm font-bold text-muted"><Icon name="check" size={20}/>{state}</span>
                                    : <span className="grid size-8 place-items-center rounded-full bg-lime text-lg font-extrabold text-navy">{busy === list.id ? "…" : "+"}</span>}
                            </button>
                        </li>;
                    })}
                </ul>
            </section>;
        })}
    </div>;
}
