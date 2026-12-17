import { type FormEvent, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useShallow } from "zustand/shallow";
import { api, endSession } from "../api";
import useAuthStore from "../stores/useAuth";
import { type Duel, fullName, type Notifications, number } from "../me";
import Icon from "./Icon";
import Logo from "./Logo";
import MeProvider, { useMe } from "./MeProvider";
import Toggle from "./Toggle";
import { Avatar, Soon } from "./Ui";

type Item = { to: string; label: string; icon: string; soon?: boolean; end?: boolean };

const LINKS: Item[] = [
    { to: "/", label: "Bugun", icon: "house", end: true },
    { to: "/course", label: "Kurs yo'li", icon: "gradcap" },
    { to: "/translator", label: "Tarjimon", icon: "globe" },
    { to: "/ai", label: "AI Yor", icon: "robot" },
    { to: "/words", label: "Lug'at", icon: "book" },
    { to: "/lists", label: "So'zlarim", icon: "bookstack" },
    { to: "/review", label: "Takrorlash", icon: "refresh" },
    { to: "/speaking", label: "Gapirish", icon: "mic" },
    { to: "/games", label: "O'yinlar", icon: "gamepad" },
    { to: "/content", label: "Kontent", icon: "film" },
    { to: "/community", label: "Hamjamiyat", icon: "people" },
    { to: "/stats", label: "Statistika", icon: "barchart" },
];

const MOBILE: Item[] = [
    { to: "/", label: "Bugun", icon: "house", end: true },
    { to: "/words", label: "Lug'at", icon: "book" },
    { to: "/review", label: "Takrorlash", icon: "refresh" },
    { to: "/games", label: "O'yinlar", icon: "gamepad" },
];

function NavItem({ item, onClick }: { item: Item; onClick?: () => void }) {
    if (item.soon) {
        return <span title="Tez orada" aria-disabled="true"
                     className="flex h-10 cursor-not-allowed items-center gap-3 rounded-[14px] pr-2 pl-3 text-sm font-semibold text-muted opacity-60">
            <Icon name={item.icon} size={22}/>
            <span className="flex min-w-0 flex-1 items-center gap-1"><span className="min-w-0 flex-1 truncate">{item.label}</span><Soon label="tez orada" compact/></span>
        </span>;
    }
    return <NavLink to={item.to} end={item.end} onClick={onClick}
                    className={({ isActive }) => `flex h-10 items-center gap-3 rounded-[14px] px-3 text-sm transition ${isActive ? "bg-lime font-extrabold text-navy shadow-[0_6px_24px_rgba(198,241,53,0.25)]" : "font-semibold hover:bg-chip"}`}>
        <Icon name={item.icon} size={22}/>{item.label}
    </NavLink>;
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
    const { me } = useMe();
    return <div className="flex h-full flex-col gap-1 p-3">
        <Link to="/" onClick={onNavigate} className="mb-4 px-2 pt-2"><Logo/></Link>
        <nav aria-label="Asosiy menyu" className="flex flex-col gap-0.5">
            {LINKS.map(item => <NavItem key={item.to} item={item} onClick={onNavigate}/>)}
        </nav>
        <span className="flex-1"/>
        <Link to="/premium" onClick={onNavigate}
              className="relative mt-4 overflow-hidden rounded-[18px] bg-gradient-to-br from-[#4B3BE0] to-[#9B4DFF] p-3.5 text-white transition hover:brightness-110">
            <Icon name="crown" size={34} className="absolute top-2.5 right-2.5"/>
            <p className="font-extrabold">Premium</p>
            <p className="mt-1 pr-8 text-xs text-white/80">{me?.premium ? `Faol · ${me.premium.endDate} gacha` : "Cheksiz AI Yor va oflayn rejim"}</p>
        </Link>
        <NavLink to="/settings" onClick={onNavigate}
                 className={({ isActive }) => `mt-2 flex h-10 items-center gap-3 rounded-[14px] px-3 text-sm font-semibold transition ${isActive ? "bg-chip" : "hover:bg-chip"}`}>
            <Icon name="gear" size={22}/>Sozlamalar
        </NavLink>
    </div>;
}

function Bell() {
    const [open, setOpen] = useState(false);
    const [invites, setInvites] = useState<Duel[]>([]);
    const [news, setNews] = useState<Notifications | null>(null);
    const location = useLocation();

    useEffect(() => {
        const load = () => api.get<Notifications>("/notifications").then(r => setNews(r.data)).catch(() => setNews(null));
        api.get<Duel[]>("/duels/get-all")
            .then(r => setInvites(r.data.filter(d => d.status === "active" && d.myScore === null)))
            .catch(() => setInvites([]));
        load();
        setOpen(false);
        window.addEventListener("tilyor:notifications", load);
        return () => window.removeEventListener("tilyor:notifications", load);
    }, [location.pathname]);

    const unread = (news?.unread ?? 0) + invites.length;

    return <div className="relative">
        <button type="button" onClick={() => setOpen(!open)} aria-label="Bildirishnomalar" aria-expanded={open}
                className="relative grid size-11 cursor-pointer place-items-center rounded-2xl border border-line bg-card hover:bg-chip">
            <Icon name="bell" size={24}/>
            {unread > 0 && <span className="absolute top-1.5 right-1.5 grid min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-extrabold text-white">{unread}</span>}
        </button>
        {open && <div className="animate-pop absolute right-0 z-40 mt-2 w-80 rounded-2xl border border-line bg-card p-2 shadow-2xl">
            {unread === 0 && <p className="p-3 text-sm text-muted">Yangi bildirishnoma yo'q</p>}
            {invites.map(d => <Link key={d.id} to="/games/duel" className="flex items-center gap-3 rounded-xl p-2 hover:bg-chip">
                <Avatar user={d.rival} size={34}/>
                <span className="min-w-0 flex-1 text-sm">
                    <b>{fullName(d.rival)}</b>
                    <span className="block text-muted">Duel sizni kutyapti</span>
                </span>
            </Link>)}
            {news?.items.filter(x => !x.read).slice(0, 4).map(x => <Link key={x.key} to={x.link ?? "/notifications"} className="flex items-center gap-3 rounded-xl p-2 hover:bg-chip">
                <Icon name={x.icon} size={30}/>
                <span className="min-w-0 flex-1 text-sm">
                    <b className="block truncate">{x.title}</b>
                    <span className="block truncate text-muted">{x.text}</span>
                </span>
            </Link>)}
            <Link to="/notifications" className="mt-1 block rounded-xl p-2 text-center text-sm font-bold text-lime hover:bg-chip">Barchasini ko'rish →</Link>
        </div>}
    </div>;
}

function Profile() {
    const { me } = useMe();
    const { signOut } = useAuthStore(useShallow(state => ({ signOut: state.signOut })));
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);

    const exit = async () => {
        await endSession();
        signOut();
        navigate("/", { replace: true });
        window.location.reload();
    };

    if (!me) {
        return <span className="size-11 animate-pulse rounded-full bg-chip"/>;
    }
    return <div className="relative">
        <button type="button" onClick={() => setOpen(!open)} aria-label="Profil" aria-expanded={open} className="cursor-pointer rounded-full">
            <Avatar user={me.user} size={40} ring/>
        </button>
        {open && <div className="animate-pop absolute right-0 z-40 mt-2 w-60 rounded-2xl border border-line bg-card p-2 shadow-2xl" onMouseLeave={() => setOpen(false)}>
            <div className="px-3 py-2">
                <p className="truncate font-extrabold">{fullName(me.user)}</p>
                <p className="truncate text-sm text-muted">@{me.user.username}</p>
            </div>
            {([["/profile", "people", "Profil"], ["/journal", "pencil", "Kundalik"], ["/mistakes", "warning", "Xatolarim"], ["/grammar", "openbook", "Grammatika"], ["/settings", "gear", "Sozlamalar"]] as const).map(([to, icon, label]) =>
                <Link key={to} to={to} onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold hover:bg-chip">
                    <Icon name={icon} size={20}/>{label}
                </Link>)}
            <Link to="/league" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold hover:bg-chip">
                <Icon name="trophy" size={20}/>Liga
            </Link>
            <button type="button" onClick={exit} className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-rose-500 hover:bg-chip">
                <Icon name="key" size={20}/>Chiqish
            </button>
        </div>}
    </div>;
}

function TopBar({ openMenu }: { openMenu: () => void }) {
    const { me } = useMe();
    const navigate = useNavigate();
    const [text, setText] = useState("");

    const search = (event: FormEvent) => {
        event.preventDefault();
        if (text.trim()) {
            navigate(`/words?search=${encodeURIComponent(text.trim())}`);
            setText("");
        }
    };

    return <header className="sticky top-0 z-30 border-b border-line bg-bg/80 backdrop-blur">
        <div className="flex items-center gap-2 px-4 py-3 sm:gap-3 lg:px-6">
            <button type="button" onClick={openMenu} aria-label="Menyu"
                    className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-2xl border border-line bg-card lg:hidden">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
            </button>
            <form onSubmit={search} role="search" className="hidden h-11 max-w-md flex-1 items-center gap-3 rounded-2xl border border-line bg-card px-3.5 focus-within:border-lime sm:flex">
                <Icon name="magnifier" size={20}/>
                <input value={text} onChange={e => setText(e.target.value)} placeholder="So'z, dars yoki kontent qidirish" aria-label="So'z qidirish"
                       className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted"/>
            </form>
            <span className="flex-1"/>
            <Link to="/stats" title="Streak" className="flex h-11 items-center gap-1.5 rounded-full border border-line bg-card px-3.5 text-sm font-extrabold">
                <Icon name="flame" size={22}/>{me?.streak ?? 0}
            </Link>
            <Link to="/league" title="Jami XP" className="hidden h-11 items-center gap-1.5 rounded-full border border-line bg-card px-3.5 text-sm font-extrabold sm:flex">
                <Icon name="gem" size={22}/>{number(me?.totalXp ?? 0)}
            </Link>
            <Bell/>
            <span className="hidden sm:block"><Toggle/></span>
            <Profile/>
        </div>
    </header>;
}

function Shell() {
    const [menu, setMenu] = useState(false);
    const location = useLocation();

    useEffect(() => {
        setMenu(false);
        window.scrollTo(0, 0);
    }, [location.pathname]);

    return <div className="min-h-screen lg:pl-[232px]">
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-[232px] overflow-y-auto border-r border-line bg-side lg:block">
            <Sidebar/>
        </aside>

        {menu && <div className="fixed inset-0 z-50 bg-navy/60 backdrop-blur-sm lg:hidden" onMouseDown={e => e.target === e.currentTarget && setMenu(false)}>
            <aside className="animate-pop h-full w-[260px] overflow-y-auto border-r border-line bg-side">
                <div className="flex justify-end p-2 sm:hidden"><Toggle/></div>
                <Sidebar onNavigate={() => setMenu(false)}/>
            </aside>
        </div>}

        <TopBar openMenu={() => setMenu(true)}/>
        <main className="mx-auto max-w-[1180px] px-4 pt-6 pb-28 lg:px-6 lg:pb-10">
            <Outlet/>
        </main>

        <nav aria-label="Asosiy menyu"
             className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-side/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
            {MOBILE.map(item => <NavLink key={item.to} to={item.to} end={item.end}
                                         className={({ isActive }) => `relative flex flex-col items-center gap-1 py-2 text-[11px] transition ${isActive ? "font-extrabold text-ink" : "font-semibold text-muted"}`}>
                {({ isActive }) => <>
                    <span className={`absolute top-0 h-[3px] w-10 rounded-b-full ${isActive ? "bg-lime" : "bg-transparent"}`}/>
                    <Icon name={item.icon} size={24}/>{item.label}
                </>}
            </NavLink>)}
            <button type="button" onClick={() => setMenu(true)} className="flex cursor-pointer flex-col items-center gap-1 py-2 text-[11px] font-semibold text-muted">
                <Icon name="gear" size={24}/>Menyu
            </button>
        </nav>
    </div>;
}

export default function Layout() {
    return <MeProvider><Shell/></MeProvider>;
}
