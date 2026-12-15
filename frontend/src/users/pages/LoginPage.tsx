import { type FormEvent, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useShallow } from "zustand/shallow";
import { errorText, signIn } from "../api";
import useAuthStore from "../stores/useAuth";
import Icon from "../components/Icon";
import Logo from "../components/Logo";
import Toggle from "../components/Toggle";

export default function LoginPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const from = (location.state as { from?: string } | null)?.from ?? "/";

    const [login, setLogin] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const { token, setAuth } = useAuthStore(useShallow(state => ({ token: state.token, setAuth: state.setAuth })));

    if (token) {
        return <Navigate to="/" replace/>;
    }

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        if (!login.trim() || !password) {
            setError("Login va parolni kiriting");
            return;
        }
        setLoading(true);
        setError("");
        try {
            await signIn(login.trim(), password, setAuth);
            navigate(from, { replace: true });
        } catch (e) {
            setError(errorText(e));
        } finally {
            setLoading(false);
        }
    };

    return <div className="grid min-h-screen lg:grid-cols-2">
        <section className="relative hidden overflow-hidden bg-navy p-12 text-white lg:flex lg:flex-col">
            <div className="absolute -top-32 -right-32 size-96 rounded-full bg-lime/25 blur-3xl"/>
            <div className="absolute -bottom-40 -left-24 size-96 rounded-full bg-indigo-600/40 blur-3xl"/>
            <Logo/>
            <div className="relative mt-auto flex flex-col gap-6">
                <div className="flex gap-3">
                    <Icon name="openbook" size={72}/>
                    <Icon name="headphone" size={72}/>
                    <Icon name="sparkles" size={72}/>
                </div>
                <h1 className="max-w-md text-5xl leading-tight font-extrabold">
                    Har bir so'zni <span className="text-lime">to'liq</span> biling
                </h1>
                <p className="max-w-md text-lg text-white/70">
                    Talaffuz, ma'nolar, misollar, xususiyatlar va tarjimalar — hammasi bitta sahifada.
                </p>
            </div>
        </section>

        <section className="flex flex-col p-6 sm:p-10">
            <div className="flex items-center justify-between">
                <Link to="/" className="lg:invisible"><Logo/></Link>
                <Toggle/>
            </div>
            <form onSubmit={submit} className="m-auto flex w-full max-w-sm flex-col gap-4 py-10">
                <Icon name="key" size={64}/>
                <div>
                    <h2 className="text-3xl font-extrabold">Kirish</h2>
                    <p className="mt-1 text-muted">Lug'atdan foydalanish uchun hisobingizga kiring</p>
                </div>

                <label className="flex flex-col gap-1.5">
                    <span className="text-sm font-bold">Login</span>
                    <input value={login} onChange={e => setLogin(e.target.value)} autoComplete="username" autoFocus
                           placeholder="masalan, user"
                           className="h-12 rounded-2xl border border-line bg-card px-4 outline-none focus:border-lime focus:ring-4 focus:ring-lime/25"/>
                </label>

                <label className="flex flex-col gap-1.5">
                    <span className="text-sm font-bold">Parol</span>
                    <span className="flex h-12 items-center rounded-2xl border border-line bg-card pr-2 pl-4 focus-within:border-lime focus-within:ring-4 focus-within:ring-lime/25">
                        <input value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password"
                               type={showPassword ? "text" : "password"} placeholder="••••••••"
                               className="h-full min-w-0 flex-1 bg-transparent outline-none"/>
                        <button type="button" onClick={() => setShowPassword(!showPassword)}
                                className="cursor-pointer rounded-lg px-2 py-1 text-sm font-bold text-muted hover:bg-chip">
                            {showPassword ? "Yashirish" : "Ko'rsatish"}
                        </button>
                    </span>
                </label>

                {error && <p role="alert" className="flex items-center gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm font-semibold text-rose-500">
                    <Icon name="warning" size={22}/>{error}
                </p>}

                <button type="submit" disabled={loading}
                        className="mt-2 h-12 cursor-pointer rounded-2xl bg-lime font-extrabold text-navy shadow-[0_8px_30px_rgba(198,241,53,0.35)] transition hover:brightness-105 disabled:cursor-wait disabled:opacity-60">
                    {loading ? "Kirilmoqda…" : "Kirish"}
                </button>
                <p className="text-center text-sm text-muted">Hisobingiz yo'qmi? <Link to="/register" className="font-extrabold text-accent">Ro'yxatdan o'tish</Link></p>
            </form>
        </section>
    </div>;
}
