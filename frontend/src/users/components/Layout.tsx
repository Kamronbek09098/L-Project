import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { currentLogin, signOut } from "../api";
import Logo from "./Logo";
import Toggle from "./Toggle";

const LINKS = [
    { to: "/words", label: "So'zlar", path: "M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5zM4 19.5A1.5 1.5 0 0 0 5.5 21H20v-3M8 7h8M8 11h5" },
    { to: "/lists", label: "Ro'yxatlar", path: "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" },
    { to: "/progress", label: "Progress", path: "M4 20V13M10 20V8M16 20V4M2 20h20" },
];

function NavIcon({ path }: { path: string }) {
    return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={path}/>
    </svg>;
}

export default function Layout() {
    const navigate = useNavigate();
    const login = currentLogin();

    const exit = () => {
        signOut();
        navigate("/login", { replace: true });
    };

    return <div className="min-h-screen">
        <header className="sticky top-0 z-10 border-b border-line bg-bg/85 backdrop-blur">
            <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
                <Link to="/words"><Logo/></Link>
                <nav aria-label="Asosiy menyu" className="ml-4 hidden items-center gap-1 rounded-2xl bg-chip p-1 md:flex">
                    {LINKS.map(link => <NavLink key={link.to} to={link.to}
                                                className={({ isActive }) => `flex h-9 items-center gap-2 rounded-xl px-3.5 text-sm font-bold transition ${isActive ? "bg-lime text-navy shadow-[0_4px_16px_rgba(198,241,53,0.35)]" : "text-muted hover:text-ink"}`}>
                        <NavIcon path={link.path}/>{link.label}
                    </NavLink>)}
                </nav>
                <span className="flex-1"/>
                <Toggle/>
                <span className="hidden items-center gap-2 rounded-full bg-chip py-1 pr-3 pl-1 text-sm font-bold sm:flex">
                    <span className="grid size-7 place-items-center rounded-full bg-lime text-navy uppercase">{login.slice(0, 1) || "?"}</span>
                    {login}
                </span>
                <button type="button" onClick={exit}
                        className="h-9 cursor-pointer rounded-xl border border-line px-3 text-sm font-bold hover:bg-chip">
                    Chiqish
                </button>
            </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 pt-6 pb-28 sm:px-6 sm:pt-8 md:pb-8">
            <Outlet/>
        </main>
        <nav aria-label="Asosiy menyu"
             className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-3 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
            {LINKS.map(link => <NavLink key={link.to} to={link.to}
                                        className={({ isActive }) => `relative flex flex-col items-center gap-1 py-2.5 text-xs transition ${isActive ? "font-extrabold text-ink" : "font-semibold text-muted"}`}>
                {({ isActive }) => <>
                    <span className={`absolute top-0 h-[3px] w-10 rounded-b-full ${isActive ? "bg-lime" : "bg-transparent"}`}/>
                    <NavIcon path={link.path}/>{link.label}
                </>}
            </NavLink>)}
        </nav>
    </div>;
}
