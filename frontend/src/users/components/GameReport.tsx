import { useState } from "react";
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
    const [saved, setSaved] = useState(false);
    const [notice, setNotice] = useState("");
    const mistakes = attempts.filter(x => x.answer !== x.correct);

    const addMistakes = async () => {
        if (mistakes.length === 0) return;
        setSaving(true);
        setNotice("");
        try {
            await api.post("/mistakes/record-game", {
                source,
                items: mistakes.map(x => ({
                    wrong: x.answer || "Javob berilmadi",
                    correct: x.correct,
                    note: `${x.word} so'zi uchun noto'g'ri javob`,
                })),
            });
            setSaved(true);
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
            <h3 className="mb-2 text-sm font-extrabold">Savollar natijasi</h3>
            <ul className="max-h-72 divide-y divide-line overflow-y-auto rounded-2xl border border-line">
                {attempts.map((x, i) => {
                    const ok = x.answer === x.correct;
                    return <li key={`${x.word}-${i}`} className="flex items-center gap-3 px-4 py-3 text-sm">
                        <span className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-extrabold ${ok ? "bg-emerald-500/15 text-emerald-500" : "bg-rose-500/15 text-rose-500"}`}>{ok ? "✓" : "✗"}</span>
                        <span className="min-w-0 flex-1"><b>{x.word}</b><span className="block truncate text-muted">To'g'ri: {x.correct}</span></span>
                        {!ok && <span className="max-w-44 truncate text-right text-xs text-rose-500 line-through">{x.answer || "Javob berilmadi"}</span>}
                    </li>;
                })}
            </ul>
        </div>}

        <Notice text={notice}/>
        {saved && <Notice text={`${mistakes.length} ta xato takrorlash ro'yxatiga qo'shildi`} tone="ok"/>}
        <div className="mt-2 flex flex-wrap justify-center gap-3">
            {mistakes.length > 0 && !saved && <button type="button" disabled={saving} onClick={addMistakes}
                                                       className="h-11 cursor-pointer rounded-2xl border border-rose-500/40 px-5 font-extrabold text-rose-500 hover:bg-rose-500/10 disabled:opacity-50">
                Xatolarni takrorlashga qo'shish
            </button>}
            <button type="button" onClick={replay} className={primaryButton}>Yana o'ynash</button>
            <Link to="/games" className="flex h-11 items-center rounded-2xl border border-line px-5 font-bold hover:bg-chip">O'yinlarga</Link>
        </div>
    </Card>;
}
