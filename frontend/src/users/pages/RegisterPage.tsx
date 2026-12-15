import { type FormEvent, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useShallow } from "zustand/shallow";
import { errorText, signUp, type SignUpValues } from "../api";
import useAuthStore from "../stores/useAuth";
import Icon from "../components/Icon";
import Logo from "../components/Logo";
import { Field, inputClass, primaryButton } from "../components/Modal";
import Toggle from "../components/Toggle";
import { Notice } from "../components/Ui";

export default function RegisterPage() {
    const navigate = useNavigate();
    const [values, setValues] = useState<SignUpValues>({ login: "", firstName: "", lastName: "", gender: "male", birthDate: "", phoneNumber: "+998", password: "" });
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const { token, setAuth } = useAuthStore(useShallow(state => ({ token: state.token, setAuth: state.setAuth })));

    if (token) {
        return <Navigate to="/" replace/>;
    }

    const set = (key: keyof SignUpValues) => (event: { target: { value: string } }) => setValues({ ...values, [key]: event.target.value });

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        if (!/^[a-zA-Z0-9_.]{3,64}$/.test(values.login)) {
            setError("Login 3–64 ta lotin harfi, raqam, _ yoki . bo'lsin");
            return;
        }
        if (values.password.length < 6) {
            setError("Parol kamida 6 ta belgi");
            return;
        }
        setLoading(true);
        setError("");
        try {
            await signUp({ ...values, firstName: values.firstName.trim(), lastName: values.lastName.trim(), phoneNumber: values.phoneNumber.replace(/[\s-]/g, "") }, setAuth);
            navigate("/", { replace: true });
        } catch (e) {
            setError(errorText(e));
        } finally {
            setLoading(false);
        }
    };

    return <div className="flex min-h-screen flex-col p-5 sm:p-8">
        <div className="flex items-center justify-between">
            <Link to="/"><Logo/></Link>
            <Toggle/>
        </div>
        <form onSubmit={submit} className="m-auto flex w-full max-w-lg flex-col gap-4 py-10">
            <Icon name="rocket" size={64}/>
            <div>
                <h1 className="text-3xl font-extrabold">Ro'yxatdan o'tish</h1>
                <p className="mt-1 text-muted">Bepul hisob oching va bugunoq boshlang</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Ism"><input value={values.firstName} onChange={set("firstName")} required maxLength={32} autoFocus className={inputClass}/></Field>
                <Field label="Familiya"><input value={values.lastName} onChange={set("lastName")} required maxLength={32} className={inputClass}/></Field>
                <Field label="Jins">
                    <select value={values.gender} onChange={set("gender")} className={inputClass}>
                        <option value="male">Erkak</option>
                        <option value="female">Ayol</option>
                    </select>
                </Field>
                <Field label="Tug'ilgan sana"><input type="date" value={values.birthDate} onChange={set("birthDate")} required max={new Date().toISOString().slice(0, 10)} className={inputClass}/></Field>
            </div>
            <Field label="Telefon"><input value={values.phoneNumber} onChange={set("phoneNumber")} required inputMode="tel" className={inputClass}/></Field>
            <Field label="Login"><input value={values.login} onChange={set("login")} required autoComplete="username" placeholder="masalan, aziza_r" className={inputClass}/></Field>
            <Field label="Parol"><input type="password" value={values.password} onChange={set("password")} required autoComplete="new-password" className={inputClass}/></Field>
            <Notice text={error}/>
            <button type="submit" disabled={loading} className={`${primaryButton} h-12`}>{loading ? "Yaratilmoqda…" : "Hisob yaratish"}</button>
            <p className="text-center text-sm text-muted">Hisobingiz bormi? <Link to="/login" className="font-extrabold text-accent">Kirish</Link></p>
        </form>
    </div>;
}
