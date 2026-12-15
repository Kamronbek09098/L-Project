import { api } from "./api";

export type PublicUser = {
    id: number;
    username: string;
    firstName: string;
    lastName: string;
    profileImage: string | null;
};

export type League = {
    id: number;
    title: string;
    level: number;
    icon: string | null;
    promoteCount?: number;
    demoteCount?: number;
};

export type Me = {
    user: PublicUser & { gender: "male" | "female"; birthDate: string; phoneNumber: string };
    permissions: string[];
    league: League | null;
    rank: number | null;
    weeklyXp: number;
    totalXp: number;
    streak: number;
    activeToday: boolean;
    premium: { plan: string; endDate: string } | null;
};

export type MeStats = {
    words: { total: number; new: number; learning: number; mastered: number };
    dictionaries: { id: number; title: string; new: number; learning: number; mastered: number }[];
    categories: number;
    lists: number;
    listWords: number;
    duels: { total: number; won: number; lost: number };
    weeklyXp: number;
    totalXp: number;
    streak: number;
};

export type LeagueRow = {
    rank: number;
    user: PublicUser;
    weeklyXp: number;
    totalXp: number;
    streak: number;
    isMe: boolean;
};

export type LeagueInfo = {
    league: League | null;
    leagues: League[];
    promoteCount: number;
    demoteCount: number;
    members: LeagueRow[];
};

export type Question = {
    wordId: number;
    word: string;
    options: string[];
    answer?: number;
};

export type DuelStatus = "pending" | "active" | "finished" | "declined";

export type Duel = {
    id: number;
    status: DuelStatus;
    questionCount: number;
    dictionary: { id: number; title: string } | null;
    me: "challenger" | "opponent";
    rival: PublicUser;
    myScore: number | null;
    rivalScore: number | null;
    rivalPlayed: boolean;
    winnerId: number | null;
    createdAt: string;
    finishedAt: string | null;
};

export type Plan = {
    id: number;
    title: string;
    description: string | null;
    months: number;
    price: number;
    isActive: boolean;
};

export type PaymentProvider = "payme" | "click" | "uzum";

export type PaymentRow = {
    id: number;
    plan: string;
    provider: PaymentProvider;
    amount: number;
    status: "pending" | "paid" | "failed" | "refunded";
    createdAt: string;
};

export type Subscription = {
    id: number;
    planId: number;
    plan: Plan;
    startDate: string;
    endDate: string;
    status: string;
    autoRenew: boolean;
};

export type AssignmentType = "writing" | "speaking" | "reading" | "listening" | "vocabulary" | "mock";

export type Group = {
    id: number;
    title: string;
    level: string | null;
    schedule: string | null;
    center: { id: number; title: string; logo: string | null; address: string | null; phoneNumber: string | null } | null;
    teacher: PublicUser | null;
};

export type SubmissionView = {
    id: number;
    content: string | null;
    status: "submitted" | "graded";
    score: string | null;
    feedback: string | null;
    createdAt: string;
};

export type StudentAssignment = {
    id: number;
    title: string;
    description: string | null;
    type: AssignmentType;
    dueDate: string | null;
    group: { id: number; title: string };
    submission: SubmissionView | null;
};

export type CenterMe = {
    groups: Group[];
    isTeacher: boolean;
    assignments: StudentAssignment[];
};

export type TeachingGroup = Group & { members: number };

export type TeachingDetail = {
    group: Group;
    members: (PublicUser & { joinedAt: string })[];
    assignments: {
        id: number;
        title: string;
        description: string | null;
        type: AssignmentType;
        dueDate: string | null;
        submissions: (SubmissionView & { user: PublicUser })[];
    }[];
};

export function fullName(user: PublicUser) {
    return `${user.firstName} ${user.lastName}`.trim() || user.username;
}

export function initials(user: PublicUser) {
    return ((user.firstName?.[0] ?? "") + (user.lastName?.[0] ?? "")).toUpperCase() || user.username.slice(0, 2).toUpperCase();
}

export function can(me: Me | null, permission: string) {
    return Boolean(me?.permissions.includes(permission));
}

export function money(value: number) {
    return `${value.toLocaleString("ru-RU").replace(/,/g, " ")} so'm`;
}

export function number(value: number) {
    return value.toLocaleString("ru-RU").replace(/,/g, " ");
}

// Bugungi faollik brauzerda saqlanadi (kunlik maqsad va reja uchun)
const DAY_KEY = "tilyor.day";

export type DayState = { date: string; xp: number; done: string[] };

export function today() {
    return new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tashkent" });
}

export function readDay(): DayState {
    try {
        const saved = JSON.parse(localStorage.getItem(DAY_KEY) ?? "null") as DayState | null;
        if (saved && saved.date === today()) {
            return saved;
        }
    } catch {
        // buzilgan qiymat — yangidan boshlaymiz
    }
    return { date: today(), xp: 0, done: [] };
}

export const DAILY_GOAL = 30;

export type XpSource = "review" | "game" | "word-rain" | "list";

// Serverga XP yuboradi (bir martada 1–50) va bugungi rejani belgilaydi
export async function awardXp(amount: number, source: XpSource, task: string) {
    const value = Math.max(0, Math.min(50, Math.round(amount)));
    const day = readDay();
    day.xp += value;
    if (!day.done.includes(task)) {
        day.done.push(task);
    }
    localStorage.setItem(DAY_KEY, JSON.stringify(day));
    window.dispatchEvent(new Event("tilyor:me"));
    if (value > 0) {
        await api.post("/me/xp", { amount: value, source });
        window.dispatchEvent(new Event("tilyor:me"));
    }
}

// O'yin rekordlari (brauzerda)
export function readRecord(game: string) {
    return Number(localStorage.getItem(`tilyor.record.${game}`)) || 0;
}

export function saveRecord(game: string, value: number, higherIsBetter = true) {
    const old = readRecord(game);
    if (!old || (higherIsBetter ? value > old : value < old)) {
        localStorage.setItem(`tilyor.record.${game}`, String(value));
        return true;
    }
    return false;
}

export function shuffle<T>(items: T[]) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}
