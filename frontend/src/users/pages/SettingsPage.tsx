import { type FormEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Icon from "../components/Icon";
import { useShallow } from "zustand/shallow";
import { api, endSession, errorText } from "../api";
import useAuthStore from "../stores/useAuth";
import { useMe } from "../components/MeProvider";
import { Field, ghostButton, inputClass, primaryButton } from "../components/Modal";
import { Loading } from "../components/State";
import Toggle from "../components/Toggle";
import { Avatar, Card, CardTitle, Notice, PageHead } from "../components/Ui";

export default function SettingsPage() {
    const { me, refresh } = useMe();
    const { signOut } = useAuthStore(useShallow(state => ({ signOut: state.signOut })));
    const navigate = useNavigate();
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [phoneNumber, setPhoneNumber] = useState("");
    const [profileImage, setProfileImage] = useState("");
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [saving, setSaving] = useState<"" | "profile" | "password">("");
    const [message, setMessage] = useState<{ text: string; tone: "ok" | "error"; place: "profile" | "password" } | null>(null);

    useEffect(() => {
        if (me) {
            setFirstName(me.user.firstName);
            setLastName(me.user.lastName);
            setPhoneNumber(me.user.phoneNumber);
            setProfileImage(me.user.profileImage ?? "");
        }
    }, [me]);

    if (!me) return <Loading/>;

    const saveProfile = async (event: FormEvent) => {
        event.preventDefault();
        setSaving("profile");
        setMessage(null);
        try {
            await api.patch("/me", { firstName: firstName.trim(), lastName: lastName.trim(), phoneNumber: phoneNumber.trim(), profileImage: profileImage.trim() });
            setMessage({ text: "Saqlandi", tone: "ok", place: "profile" });
            refresh();
        } catch (e) {
            setMessage({ text: errorText(e), tone: "error", place: "profile" });
        } finally {
            setSaving("");
        }
    };

    const savePassword = async (event: FormEvent) => {
        event.preventDefault();
        if (newPassword.length < 6) {
            setMessage({ text: "Yangi parol kamida 6 ta belgi", tone: "error", place: "password" });
            return;
        }
        setSaving("password");
        setMessage(null);
        try {
            await api.patch("/me", { currentPassword, newPassword });
            setCurrentPassword("");
            setNewPassword("");
            setMessage({ text: "Parol o'zgartirildi", tone: "ok", place: "password" });
        } catch (e) {
            setMessage({ text: errorText(e), tone: "error", place: "password" });
        } finally {
            setSaving("");
        }
    };

    const exit = async () => {
        await endSession();
        signOut();
        navigate("/", { replace: true });
        window.location.reload();
    };

    return <div className="mx-auto flex max-w-3xl flex-col gap-5">
        <PageHead title="Sozlamalar" text={`@${me.user.username}`}/>

        <Card>
            <CardTitle>Profil</CardTitle>
            <form onSubmit={saveProfile} className="flex flex-col gap-4">
                <div className="flex items-center gap-4">
                    <Avatar user={{ ...me.user, profileImage: profileImage || null }} size={64} ring/>
                    <Field label="Rasm havolasi (ixtiyoriy)">
                        <input value={profileImage} onChange={e => setProfileImage(e.target.value)} maxLength={256} placeholder="https://…" className={inputClass}/>
                    </Field>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Ism"><input value={firstName} onChange={e => setFirstName(e.target.value)} maxLength={32} required className={inputClass}/></Field>
                    <Field label="Familiya"><input value={lastName} onChange={e => setLastName(e.target.value)} maxLength={32} required className={inputClass}/></Field>
                </div>
                <Field label="Telefon"><input value={phoneNumber} onChange={e => setPhoneNumber(e.target.value)} pattern="\+?[0-9]{7,15}" className={inputClass}/></Field>
                {message?.place === "profile" && <Notice text={message.text} tone={message.tone}/>}
                <button type="submit" disabled={saving !== ""} className={`${primaryButton} w-fit`}>{saving === "profile" ? "Saqlanmoqda…" : "Saqlash"}</button>
            </form>
        </Card>

        <Card>
            <CardTitle>Parolni o'zgartirish</CardTitle>
            <form onSubmit={savePassword} className="flex flex-col gap-4">
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Joriy parol"><input type="password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} autoComplete="current-password" required className={inputClass}/></Field>
                    <Field label="Yangi parol"><input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} autoComplete="new-password" required className={inputClass}/></Field>
                </div>
                {message?.place === "password" && <Notice text={message.text} tone={message.tone}/>}
                <button type="submit" disabled={saving !== ""} className={`${primaryButton} w-fit`}>{saving === "password" ? "Saqlanmoqda…" : "Parolni yangilash"}</button>
            </form>
        </Card>

        <Link to="/settings/devices" className="flex items-center gap-4 rounded-[22px] border border-line bg-card p-5 transition hover:border-lime">
            <Icon name="lock" size={40}/>
            <span className="min-w-0 flex-1">
                <span className="block font-extrabold">Qurilmalar va xavfsizlik</span>
                <span className="block text-sm text-muted">Faol seanslar, boshqa qurilmalardan chiqish</span>
            </span>
            <span className="text-lg font-bold text-muted">→</span>
        </Link>

        <Card className="flex flex-wrap items-center gap-4">
            <span className="flex-1 font-extrabold">Mavzu (qorong'i / yorug')</span>
            <Toggle/>
        </Card>

        <button type="button" onClick={exit} className={`${ghostButton} w-fit border-rose-500/50 text-rose-500`}>Hisobdan chiqish</button>
    </div>;
}
