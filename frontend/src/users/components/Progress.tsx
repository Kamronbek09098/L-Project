import type { ReactNode } from "react";
import type { LearningStatus } from "../types";
import Icon from "./Icon";

export function StatusPicker({ value, disabled, onChange }: { value: LearningStatus | null; disabled: boolean; onChange: (s: LearningStatus) => void }) {
    return <span role="group" aria-label="O'rganish holati" className="flex shrink-0 gap-1 rounded-2xl bg-chip p-1">
        {STATUS_ORDER.map(s => <button key={s} type="button" disabled={disabled} onClick={() => onChange(s)} aria-pressed={value === s}
                                       title={STATUS[s].label}
                                       className={`flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-2.5 text-xs font-extrabold transition disabled:cursor-wait ${value === s ? "bg-card shadow" : "opacity-55 hover:opacity-100"}`}>
            <Icon name={STATUS[s].icon} size={18}/><span className="hidden lg:inline">{STATUS[s].label}</span>
        </button>)}
    </span>;
}

export const STATUS: Record<LearningStatus, { label: string; icon: string; color: string; chip: string }> = {
    new: { label: "Yangi", icon: "sparkles", color: "#A78BFA", chip: "bg-violet-500/15 text-violet-600 dark:text-violet-300" },
    learning: { label: "O'rganyapman", icon: "repeat", color: "#38BDF8", chip: "bg-sky-500/15 text-sky-600 dark:text-sky-300" },
    mastered: { label: "O'rgandim", icon: "check", color: "#C6F135", chip: "bg-lime/25 text-lime-800 dark:text-lime" },
};

export const STATUS_ORDER: LearningStatus[] = ["new", "learning", "mastered"];

const LOOKS: { icon: string; color: string }[] = [
    { icon: "plane", color: "#0EA5E9" },
    { icon: "cap", color: "#8B5CF6" },
    { icon: "brief", color: "#F59E0B" },
    { icon: "clapper", color: "#F43F5E" },
    { icon: "globe2", color: "#10B981" },
    { icon: "rocket", color: "#6366F1" },
];

export function categoryLook(id: number) {
    return LOOKS[(id - 1) % LOOKS.length] ?? LOOKS[0];
}

export function percent(part: number, total: number) {
    return total > 0 ? Math.round((part / total) * 100) : 0;
}

type RingProps = {
    value: number;
    size?: number;
    stroke?: number;
    color?: string;
    track?: string;
    children?: ReactNode;
};

export function Ring({ value, size = 120, stroke = 12, color = "#C6F135", track = "rgba(255,255,255,0.12)", children }: RingProps) {
    const radius = (size - stroke) / 2;
    const length = 2 * Math.PI * radius;
    const offset = length - (Math.min(100, Math.max(0, value)) / 100) * length;

    return <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
            <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={track} strokeWidth={stroke}/>
            <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
                    strokeDasharray={length} strokeDashoffset={offset} className="transition-[stroke-dashoffset] duration-700"/>
        </svg>
        <span className="absolute inset-0 grid place-items-center text-center">{children}</span>
    </span>;
}

export function Bar({ value, color = "#C6F135", className = "" }: { value: number; color?: string; className?: string }) {
    return <span className={`block h-2 overflow-hidden rounded-full bg-chip ${className}`}>
        <span className="block h-full rounded-full transition-[width] duration-700" style={{ width: `${value}%`, background: color }}/>
    </span>;
}

export function StackedBar({ counts, total }: { counts: Record<LearningStatus, number>; total: number }) {
    return <span className="flex h-3 overflow-hidden rounded-full bg-chip" role="img"
                 aria-label={STATUS_ORDER.map(s => `${STATUS[s].label}: ${counts[s]}`).join(", ")}>
        {STATUS_ORDER.map(s => counts[s] > 0 && <span key={s} className="h-full transition-[width] duration-700"
                                                     style={{ width: `${percent(counts[s], total)}%`, background: STATUS[s].color }}/>)}
    </span>;
}
