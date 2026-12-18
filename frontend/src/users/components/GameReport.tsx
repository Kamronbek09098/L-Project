import { type ReactNode, useState } from "react";
import { Link } from "react-router-dom";
import { api, errorText } from "../api";
import Icon from "./Icon";
import { primaryButton } from "./Modal";
import { Card, Notice } from "./Ui";

export type GameAttempt = {
    word: string;
    correct: string;
    answer?: string;
};

// O'yin sahifalarining umumiy sarlavhasi: orqaga qaytish, nom va holat ko'rsatkichlari
export function GameHead({ title, text, children }: { title: string; text: ReactNode; children?: ReactNode }) {
    return <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1">
            <Link to="/games" className="mb-1 inline-flex items-center gap-1 text-sm font-bold text-muted transition hover:text-ink">← O'yinlar</Link>
            <h1 className="text-[28px] leading-tight font-extrabold">{title}</h1>
            <p className="mt-1 text-sm text-muted">{text}</p>
        </div>
        {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>;
}

export function Pill({ children, lime = false, warn = false, label }: { children: ReactNode; lime?: boolean; warn?: boolean; label?: string }) {
    return <span aria-label={label} className={`flex h-11 items-center gap-1.5 rounded-2xl px-4 font-extrabold tabular-nums transition-colors ${lime ? "bg-lime text-navy" : warn ? "border border-rose-500/40 bg-rose-500/10 text-rose-500" : "border border-line bg-card"}`}>
        {children}
    </span>;
}

export default function GameReport({ title, source, score, total, xp, record, attempts, replay }: {
    title: string;
    source: string;
    score: number;
    total: number;
    xp?: number;
    record?: boolean;
    attempts: GameAttempt[];
    replay: () => void;
}) {
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(0);
    const [notice, setNotice] = useState("");
    const mistakes = attempts.filter(x => x.answer !== x.correct);
    const mistakeKeys = mistakes.map((x, i) => `${x.word}-${x.correct}-${i}`);
    const [selected, setSelected] = useState<string[]>([]);

    const selectedMistakes = mistakes.filter((_x, i) => selected.includes(mistakeKeys[i]));

    const toggleAll = () => {
        setSelected(current => current.length === mistakeKeys.length ? [] : mistakeKeys);
    };

    const toggleOne = (key: string) => {
        setSelected(current => current.includes(key) ? current.filter(x => x !== key) : [...current, key]);
    };

    const addMistakes = async () => {
        if (selectedMistakes.length === 0) return;
        setSaving(true);
        setNotice("");
        try {
            await api.post("/mistakes/record-game", {
                source,
                items: selectedMistakes.map(x => ({
                    wrong: x.answer || "Javob berilmadi",
                    correct: x.correct,
                    note: `${x.word} so'zi uchun noto'g'ri javob`,
                })),
            });
            setSaved(selectedMistakes.length);
        } catch (e) {
            setNotice(errorText(e));
        } finally {
            setSaving(false);
        }
    };

    const percent = total > 0 ? Math.round((score / total) * 100) : 0;

    // Ixcham natija: sarlavha va tugmalar tepada, ro'yxat ekran balandligiga sig'adi
    return <Card className="animate-pop flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-4">
            <Icon name="trophy" size={56}/>
            <div className="min-w-0 flex-1">
                <h2 className="text-2xl leading-tight font-extrabold">{title}</h2>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
                    <b className="text-violet dark:text-[#C4BCFF]">{score} / {total} to'g'ri</b>
                    {xp !== undefined && <span>· +{xp} XP</span>}
                    {record && <span className="rounded-full bg-lime/25 px-2 py-0.5 text-xs font-extrabold text-lime-700 dark:text-lime">Yangi rekord!</span>}
                </p>
            </div>
            <div className="flex flex-wrap gap-2">
                <Link to="/games" className="flex h-11 items-center rounded-2xl border border-line px-5 font-bold hover:bg-chip">O'yinlarga</Link>
                <button type="button" onClick={replay} className={primaryButton}>↻ Yana o'ynash</button>
            </div>
        </div>

        <div className="flex items-center gap-3">
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-rose-500/20">
                <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${percent}%` }}/>
            </div>
            <span className="w-12 text-right text-sm font-extrabold tabular-nums">{percent}%</span>
        </div>

        {attempts.length > 0 && <div className="flex min-h-0 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-3">
                <h3 className="flex-1 text-sm font-extrabold">Savollar natijasi <span className="font-bold text-muted">· {attempts.length}</span></h3>
                {mistakes.length > 0 && saved === 0 && <>
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-muted">
                        <input type="checkbox" checked={selected.length === mistakeKeys.length && mistakeKeys.length > 0}
                               onChange={toggleAll} className="size-4 accent-rose-500"/>
                        Barcha xatolar
                    </label>
                    <button type="button" disabled={saving || selectedMistakes.length === 0} onClick={addMistakes}
                            className="h-9 cursor-pointer rounded-xl border border-rose-500/40 px-3 text-sm font-extrabold text-rose-500 hover:bg-rose-500/10 disabled:cursor-default disabled:opacity-50">
                        {selectedMistakes.length > 0 ? `${selectedMistakes.length} ta xatoni takrorlashga qo'shish` : "Xatolarni belgilang"}
                    </button>
                </>}
            </div>
            <Notice text={notice}/>
            {saved > 0 && <Notice text={`${saved} ta xato takrorlash ro'yxatiga qo'shildi`} tone="ok"/>}
            <ul className="grid max-h-[max(11rem,calc(100dvh-27rem))] grid-cols-1 gap-2 overflow-y-auto overscroll-contain pr-1 lg:grid-cols-2">
                {attempts.map((x, i) => {
                    const ok = x.answer === x.correct;
                    const key = `${x.word}-${x.correct}-${i}`;
                    const pick = !ok && saved === 0;
                    const Row = pick ? "label" : "div";
                    return <li key={`${x.word}-${i}`}>
                        <Row className={`flex min-w-0 items-center gap-3 rounded-xl border px-3 py-2.5 text-sm ${ok ? "border-line" : "border-rose-500/25 bg-rose-500/5"} ${pick ? "cursor-pointer hover:border-rose-500/50" : ""}`}>
                            {pick && <input type="checkbox" aria-label={`${x.word} xatosini tanlash`}
                                            checked={selected.includes(key)} onChange={() => toggleOne(key)}
                                            className="size-4 shrink-0 accent-rose-500"/>}
                            <span className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-extrabold ${ok ? "bg-emerald-500/15 text-emerald-500" : "bg-rose-500/15 text-rose-500"}`}>{ok ? "✓" : "✗"}</span>
                            <span className="min-w-0 flex-1">
                                <b className="block truncate">{x.word}</b>
                                <span className="block truncate text-muted">To'g'ri: {x.correct}</span>
                                {!ok && <span className="block truncate text-xs text-rose-500 sm:hidden">Sizniki: <span className="line-through">{x.answer || "Javob berilmadi"}</span></span>}
                            </span>
                            {!ok && <span className="hidden max-w-[40%] shrink-0 truncate sm:block text-right text-xs text-rose-500 line-through" title={x.answer || "Javob berilmadi"}>{x.answer || "Javob berilmadi"}</span>}
                        </Row>
                    </li>;
                })}
            </ul>
        </div>}
    </Card>;
}
