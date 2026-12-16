import type { ReactNode } from "react";
import { initials, type PublicUser } from "../me";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
    return <section className={`rounded-[22px] border border-line bg-card p-5 ${className}`}>{children}</section>;
}

export function CardTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
    return <div className="mb-4 flex items-center gap-3">
        <h2 className="flex-1 text-[15px] font-extrabold">{children}</h2>
        {right}
    </div>;
}

export function PageHead({ title, text, right }: { title: ReactNode; text?: ReactNode; right?: ReactNode }) {
    return <div className="flex flex-wrap items-end gap-4">
        <div className="min-w-0 flex-1">
            <h1 className="text-[28px] leading-tight font-extrabold">{title}</h1>
            {text && <p className="mt-1 text-sm text-muted">{text}</p>}
        </div>
        {right}
    </div>;
}

const COLORS = ["from-sky-400 to-blue-600", "from-orange-400 to-rose-500", "from-teal-400 to-cyan-600", "from-violet-400 to-indigo-600", "from-pink-400 to-fuchsia-600", "from-slate-400 to-slate-600"];

export function Avatar({ user, size = 36, ring = false }: { user: PublicUser; size?: number; ring?: boolean }) {
    const style = { width: size, height: size, fontSize: Math.max(10, size * 0.36) };
    const border = ring ? "ring-2 ring-lime ring-offset-2 ring-offset-card" : "";
    if (user.profileImage) {
        return <img src={user.profileImage} alt="" style={style} className={`shrink-0 rounded-full object-cover ${border}`}/>;
    }
    return <span style={style}
                 className={`grid shrink-0 place-items-center rounded-full bg-gradient-to-br font-extrabold text-white ${COLORS[user.id % COLORS.length]} ${border}`}>
        {initials(user)}
    </span>;
}

export function Bar({ value, className = "bg-lime" }: { value: number; className?: string }) {
    return <div className="h-2 w-full overflow-hidden rounded-full bg-chip">
        <div className={`h-full rounded-full transition-all ${className}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }}/>
    </div>;
}

export function Notice({ text, tone = "error" }: { text: string; tone?: "error" | "ok" | "info" }) {
    if (!text) return null;
    const look = {
        error: "border-rose-500/40 bg-rose-500/10 text-rose-500",
        ok: "border-emerald-500/40 bg-emerald-500/10 text-emerald-500",
        info: "border-violet/40 bg-violet/10 text-violet dark:text-[#C4BCFF]",
    }[tone];
    return <p role={tone === "error" ? "alert" : "status"} className={`rounded-2xl border px-4 py-3 text-sm font-semibold ${look}`}>{text}</p>;
}

export function Soon({ label = "Tez orada", compact = false }: { label?: string; compact?: boolean }) {
    const size = compact ? "px-1.5 text-[9px]" : "px-2 text-[10px] tracking-wide";
    return <span className={`shrink-0 rounded-full bg-chip py-0.5 font-extrabold whitespace-nowrap text-muted uppercase ${size}`}>{label}</span>;
}
