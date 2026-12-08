import { Link, Outlet, useNavigate } from "react-router-dom";
import { currentLogin, signOut } from "../api";
import Logo from "./Logo";
import Toggle from "./Toggle";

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
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
            <Outlet/>
        </main>
    </div>;
}
