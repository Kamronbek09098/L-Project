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

    return <Card className="animate-pop flex flex-col items-center gap-3 py-8 text-center">
        <Icon name="trophy" size={80}/>
        <h2 className="text-2xl font-extrabold">{title}</h2>
        <p className="text-lg font-extrabold text-violet dark:text-[#C4BCFF]">{score} / {total}</p>
        <p className="text-sm text-muted">
            {xp !== undefined && `+${xp} XP`}
            {xp !== undefined && record && " · "}
            {record && "Yangi rekord!"}
        </p>

        {attempts.length > 0 && <div className="mt-2 w-full max-w-2xl text-left">
            <div className="mb-2 flex items-center gap-3">
                <h3 className="flex-1 text-sm font-extrabold">Savollar natijasi</h3>
                {mistakes.length > 0 && saved === 0 && <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-muted">
                    <input type="checkbox" checked={selected.length === mistakeKeys.length && mistakeKeys.length > 0}
                           onChange={toggleAll} className="size-4 accent-rose-500"/>
                    Barchasini tanlash
                </label>}
            </div>
            <ul className="max-h-72 divide-y divide-line overflow-y-auto rounded-2xl border border-line">
                {attempts.map((x, i) => {
                    const ok = x.answer === x.correct;
                    const key = `${x.word}-${x.correct}-${i}`;
                    return <li key={`${x.word}-${i}`} className="flex items-center gap-3 px-4 py-3 text-sm">
                        {!ok && <input type="checkbox" aria-label={`${x.word} xatosini tanlash`}
                                       checked={selected.includes(key)} onChange={() => toggleOne(key)}
                                       className="size-4 shrink-0 accent-rose-500"/>}
                        <span className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-extrabold ${ok ? "bg-emerald-500/15 text-emerald-500" : "bg-rose-500/15 text-rose-500"}`}>{ok ? "✓" : "✗"}</span>
                        <span className="min-w-0 flex-1"><b>{x.word}</b><span className="block truncate text-muted">To'g'ri: {x.correct}</span></span>
                        {!ok && <span className="max-w-44 truncate text-right text-xs text-rose-500 line-through">{x.answer || "Javob berilmadi"}</span>}
                    </li>;
                })}
            </ul>
        </div>}

        <Notice text={notice}/>
        {saved > 0 && <Notice text={`${saved} ta xato takrorlash ro'yxatiga qo'shildi`} tone="ok"/>}
        <div className="mt-2 flex flex-wrap justify-center gap-3">
            {mistakes.length > 0 && saved === 0 && <button type="button" disabled={saving || selectedMistakes.length === 0} onClick={addMistakes}
                                                       className="h-11 cursor-pointer rounded-2xl border border-rose-500/40 px-5 font-extrabold text-rose-500 hover:bg-rose-500/10 disabled:opacity-50">
                Xatolarni takrorlashga qo'shish
            </button>}
            <button type="button" onClick={replay} className={primaryButton}>Yana o'ynash</button>
            <Link to="/games" className="flex h-11 items-center rounded-2xl border border-line px-5 font-bold hover:bg-chip">O'yinlarga</Link>
        </div>
    </Card>;
}
