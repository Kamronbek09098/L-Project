import { type FormEvent, type ReactNode, useEffect, useState } from "react";
import { errorText } from "../api";
import Icon from "./Icon";

type Props = {
    title: string;
    icon?: string;
    onClose: () => void;
    children: ReactNode;
};

export default function Modal({ title, icon, onClose, children }: Props) {
    useEffect(() => {
        const close = (event: KeyboardEvent) => event.key === "Escape" && onClose();
        document.addEventListener("keydown", close);
        document.body.style.overflow = "hidden";
        return () => {
            document.removeEventListener("keydown", close);
            document.body.style.overflow = "";
        };
    }, [onClose]);

    return <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy/60 p-0 backdrop-blur-sm sm:items-center sm:p-6"
                onMouseDown={e => e.target === e.currentTarget && onClose()}>
        <div role="dialog" aria-modal="true" aria-label={title}
             className="flex max-h-[90vh] w-full flex-col overflow-hidden rounded-t-[28px] border border-line bg-card text-ink shadow-2xl sm:max-w-lg sm:rounded-[28px]">
            <header className="flex items-center gap-3 border-b border-line px-5 py-4">
                {icon && <Icon name={icon} size={32}/>}
                <h2 className="flex-1 text-lg font-extrabold">{title}</h2>
                <button type="button" onClick={onClose} aria-label="Yopish"
                        className="grid size-9 cursor-pointer place-items-center rounded-full bg-chip text-lg font-bold hover:brightness-95">×</button>
            </header>
            <div className="overflow-y-auto p-5">{children}</div>
        </div>
    </div>;
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
    return <label className="flex flex-col gap-1.5">
        <span className="text-sm font-bold">{label}</span>
        {children}
    </label>;
}

export const inputClass = "h-12 w-full rounded-2xl border border-line bg-bg px-4 outline-none focus:border-lime focus:ring-4 focus:ring-lime/25";

export const primaryButton = "flex h-11 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-lime px-5 font-extrabold text-navy shadow-[0_8px_30px_rgba(198,241,53,0.3)] transition hover:brightness-105 disabled:cursor-wait disabled:opacity-60";

export type TitleValues = { title: string; description: string | null };

type TitleFormProps = {
    initial?: TitleValues;
    submitText: string;
    placeholder: string;
    extra?: ReactNode;
    onSubmit: (values: TitleValues) => Promise<void>;
};

export function TitleForm({ initial, submitText, placeholder, extra, onSubmit }: TitleFormProps) {
    const [title, setTitle] = useState(initial?.title ?? "");
    const [description, setDescription] = useState(initial?.description ?? "");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        if (!title.trim()) {
            setError("Nomini kiriting");
            return;
        }
        setSaving(true);
        setError("");
        try {
            await onSubmit({ title: title.trim(), description: description.trim() || null });
        } catch (e) {
            setError(errorText(e));
            setSaving(false);
        }
    };

    return <form onSubmit={submit} className="flex flex-col gap-4">
        {extra}
        <Field label="Nomi">
            <input value={title} onChange={e => setTitle(e.target.value)} autoFocus maxLength={100} placeholder={placeholder} className={inputClass}/>
        </Field>
        <Field label="Izoh (ixtiyoriy)">
            <textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} placeholder="Qisqacha tavsif…"
                      className={`${inputClass} h-auto resize-none py-3`}/>
        </Field>
        {error && <p role="alert" className="flex items-center gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm font-semibold text-rose-500">
            <Icon name="warning" size={20}/>{error}
        </p>}
        <button type="submit" disabled={saving} className={primaryButton}>{saving ? "Saqlanmoqda…" : submitText}</button>
    </form>;
}

export function IconButton({ icon, label, onClick }: { icon: string; label: string; onClick: () => void }) {
    return <button type="button" onClick={onClick} aria-label={label} title={label}
                   className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-xl transition hover:bg-chip">
        <Icon name={icon} size={24}/>
    </button>;
}

export const ghostButton = "flex h-11 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-line px-4 font-bold transition hover:bg-chip disabled:cursor-not-allowed disabled:opacity-50";
