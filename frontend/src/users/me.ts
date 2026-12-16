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

// Liga nomi: bazada "Oltin liga" ham, "Oltin" ham bo'lishi mumkin
export function leagueName(title: string) {
    return /liga$/i.test(title.trim()) ? title.trim() : `${title.trim()} liga`;
}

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

// AI Yor, Tarjimon, Xatolarim
export type AiScene = { id: string; title: string; subtitle: string; level: string; start: string };
export type AiStatus = { enabled: boolean; model: string; scenes: AiScene[]; used: number; limit: number | null; premium: boolean };
export type ChatTurn = { role: "user" | "assistant"; content: string };
export type AiCorrection = { hasMistake: boolean; category: "grammar" | "vocabulary"; wrong: string; correct: string; note: string };
export type ChatAnswer = { reply: string; replyUz: string; correction: AiCorrection; newWords: string[]; analysis: { grammar: number; vocabulary: number; fluency: number } };
export type TranslateAnswer = { translation: string; explanation: string; variants: { text: string; label: string }[] };
export type TranslatorItem = { id: number; source: string; target: string; text: string; translation: string; createdAt: string };
export type MistakeCategory = "grammar" | "vocabulary" | "pronunciation";
export type Mistake = { id: number; category: MistakeCategory; source: string; wrong: string; correct: string; note: string; count: number; fixed: boolean; updatedAt: string };
export type MistakeList = { total: number; fixed: number; byCategory: { category: MistakeCategory; count: number }[]; items: Mistake[] };

export const MISTAKE_LABEL: Record<MistakeCategory, string> = { grammar: "Grammatika", vocabulary: "Lug'at", pronunciation: "Talaffuz" };

// AI xatolarini o'zbekchaga o'giradi
export function aiErrorText(error: unknown, fallback: string) {
    const status = (error as { response?: { status?: number } })?.response?.status;
    if (status === 503) return "AI hozircha ulanmagan yoki band. Birozdan keyin urinib ko'ring.";
    if (status === 429) return "Bugungi bepul AI so'rovlar tugadi. Premium bilan cheklovsiz foydalaning.";
    return fallback;
}

// Kurs yo'li, grammatika, kontent, hamjamiyat, kundalik, bildirishnomalar, profil
export type Exercise = { prompt: string; sentence: string; options: string[]; answer: number; uz: string };
export type LessonState = { id: number; position: number; title: string; icon: string; total: number; stars: number; status: "done" | "current" | "locked" };
export type CourseUnit = { id: number; position: number; title: string; description: string; level: string; grammarSlug: string | null; status: "done" | "current" | "locked"; doneCount: number; exam: { score: number } | null; lessons: LessonState[] };
export type Course = { current: number | null; reward: number; units: CourseUnit[] };
export type Lesson = { id: number; title: string; unit: { id: number; position: number; title: string; level: string }; exercises: Exercise[] };
export type Exam = { id: number; title: string; level: string; reward: number; exercises: Exercise[] };

export type GrammarItem = { id: number; slug: string; title: string; level: string; minutes: number; position: number };
export type GrammarTopic = GrammarItem & {
    body: {
        uses: { title: string; text: string; example: string }[];
        structure: { sign: string; form: string; example: string }[];
        quiz: { sentence: string; options: string[]; answer: number };
        mistake: { wrong: string; correct: string; note: string };
    };
};

export type ContentType = "podcast" | "video" | "article" | "book";
export type ContentWord = { word: string; ipa: string; pos: string; level: string; uz: string; example: string };
export type ContentItem = { id: number; title: string; type: ContentType; level: string; minutes: number; icon: string; featured: boolean; familiarity: number; progress: number; updatedAt: string | null };
export type ContentFull = ContentItem & { body: string; words: ContentWord[] };
export const CONTENT_LABEL: Record<ContentType, string> = { podcast: "Podkast", video: "Video", article: "Maqola", book: "Kitob" };

export type PostType = "check" | "question";
export type Post = { id: number; userId: number; type: PostType; text: string; likes: number; comments: number; createdAt: string; user: PublicUser; level: string | null; liked: boolean; mine: boolean };
export type PostComment = { id: number; text: string; createdAt: string; user: PublicUser };
export type Group = { id: number; title: string; icon: string; members: number; joined: boolean };
export type Partner = PublicUser & { level: string | null; goal: string | null };

export type JournalFix = { wrong: string; correct: string; note: string };
export type JournalEntry = { id: number; topic: string; text: string; corrected: string; fixes: JournalFix[]; words: number; date: string; createdAt: string };
export type Journal = { topics: string[]; streak: number; totalWords: number; week: { date: string; done: boolean }[]; items: JournalEntry[] };

export type NotificationItem = { id: number | null; key: string; icon: string; title: string; text: string; link: string | null; date: string; read: boolean };
export type Notifications = { unread: number; settings: { reminder: string; duelAlerts: boolean }; items: NotificationItem[] };

export type Badge = { id: string; title: string; icon: string; done: boolean };
export type ProfileSummary = { streak: number; totalXp: number; words: number; mastered: number; league: { title: string; icon: string | null } | null; rank: number | null; duels: { total: number; won: number }; badges: Badge[] };
export type UserProfile = { goal: string | null; interests: string[]; dailyMinutes: number; level: string; reminder: string; duelAlerts: boolean };
export type MyProfile = { profile: UserProfile; summary: ProfileSummary; activity: { date: string; xp: number }[] };
export type PublicProfile = { user: PublicUser; profile: { level: string; goal: string | null; interests: string[] }; summary: ProfileSummary; activity: { icon: string; text: string; date: string }[] };

export const GOALS: { id: string; title: string; text: string; icon: string }[] = [
    { id: "travel", title: "Sayohat", text: "Aeroport, mehmonxona", icon: "plane" },
    { id: "career", title: "Ish va karyera", text: "Intervyu, yig'ilish", icon: "brief" },
    { id: "exam", title: "IELTS / imtihon", text: "Band 6.5 → 7.5", icon: "target" },
    { id: "move", title: "Ko'chish", text: "Hujjatlar, kundalik", icon: "house" },
    { id: "talk", title: "Erkin muloqot", text: "Do'stlar, kino", icon: "people" },
    { id: "hobby", title: "Qiziqish", text: "O'z sur'atimda", icon: "sparkles" },
];

// "2 soat oldin", "kecha", "3 kun"
export function ago(value: string) {
    const minutes = Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 60000));
    if (minutes < 1) return "hozir";
    if (minutes < 60) return `${minutes} daq oldin`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours} soat oldin`;
    const days = Math.round(hours / 24);
    return days === 1 ? "kecha" : `${days} kun oldin`;
}

// Qurilmalar (Sozlamalar → Qurilmalar)
export type DeviceKind = "desktop" | "mobile" | "tablet" | "unknown";
export type Device = { id: number; userAgent: string | null; ipAddress: string | null; lastSeenAt: string; createdAt: string; isCurrent: boolean; canRevoke: boolean; revokeLockedUntil: string | null };

// User-Agent dan brauzer, tizim va qurilma turini aniqlaydi
export function describeDevice(userAgent: string | null | undefined): { browser: string; os: string; kind: DeviceKind } {
    const ua = userAgent ?? "";
    if (!ua) return { browser: "Noma'lum brauzer", os: "Noma'lum qurilma", kind: "unknown" };

    let browser = "Brauzer";
    if (/Edg(e|A|iOS)?\//.test(ua)) browser = "Edge";
    else if (/OPR\/|Opera/.test(ua)) browser = "Opera";
    else if (/YaBrowser\//.test(ua)) browser = "Yandex";
    else if (/SamsungBrowser\//.test(ua)) browser = "Samsung Internet";
    else if (/Firefox\/|FxiOS\//.test(ua)) browser = "Firefox";
    else if (/Chrome\/|CriOS\//.test(ua)) browser = "Chrome";
    else if (/Safari\//.test(ua)) browser = "Safari";
    else if (/^(curl|node|undici|PostmanRuntime|insomnia)/i.test(ua)) browser = "Dastur (API)";

    let os = "Noma'lum tizim";
    if (/iPhone|iPad|iPod/.test(ua)) os = "iOS";
    else if (/Android/.test(ua)) os = "Android";
    else if (/Windows/.test(ua)) os = "Windows";
    else if (/Mac OS X|Macintosh/.test(ua)) os = "macOS";
    else if (/CrOS/.test(ua)) os = "ChromeOS";
    else if (/Linux|X11/.test(ua)) os = "Linux";

    let kind: DeviceKind = "desktop";
    if (/iPad|Tablet/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua))) kind = "tablet";
    else if (/iPhone|iPod|Android|Mobile/.test(ua)) kind = "mobile";
    else if (browser === "Dastur (API)") kind = "unknown";

    return { browser, os, kind };
}
