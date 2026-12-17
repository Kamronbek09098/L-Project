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
import type { MyProfile, UserProfile } from "../me";

export default function SettingsPage() {
    const { me, refresh } = useMe();
    const { signOut } = useAuthStore(useShallow(state => ({ signOut: state.signOut })));
    const navigate = useNavigate();
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [phoneNumber, setPhoneNumber] = useState("");
    const [profileImage, setProfileImage] = useState("");
    const [username, setUsername] = useState("");
    const [gender, setGender] = useState<"male" | "female">("male");
    const [birthDate, setBirthDate] = useState("");
    const [level, setLevel] = useState("");
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [saving, setSaving] = useState<"" | "profile" | "password">("");
    const [message, setMessage] = useState<{ text: string; tone: "ok" | "error"; place: "profile" | "password" } | null>(null);
    const [tab, setTab] = useState<Tab>("profile");
    const [alerts, setAlerts] = useState<Pick<UserProfile, "reminder" | "duelAlerts"> | null>(null);

    useEffect(() => {
        api.get<MyProfile>("/profile/me").then(r => {
            setAlerts({ reminder: r.data.profile.reminder, duelAlerts: r.data.profile.duelAlerts });
            setLevel(r.data.profile.level);
        }).catch(() => {});
    }, []);

    const saveAlerts = async (values: Partial<Pick<UserProfile, "reminder" | "duelAlerts">>) => {
        setAlerts(a => a && { ...a, ...values });
        await api.patch("/profile/me", values).catch(() => {});
    };

    useEffect(() => {
        if (me) {
            setFirstName(me.user.firstName);
            setLastName(me.user.lastName);
            setPhoneNumber(me.user.phoneNumber);
            setProfileImage(me.user.profileImage ?? "");
            setUsername(me.user.username);
            setGender(me.user.gender);
            setBirthDate(me.user.birthDate);
        }
    }, [me]);

    const resetProfile = () => {
        if (!me) return;
        setFirstName(me.user.firstName);
        setLastName(me.user.lastName);
        setPhoneNumber(me.user.phoneNumber);
        setProfileImage(me.user.profileImage ?? "");
        setUsername(me.user.username);
        setGender(me.user.gender);
        setBirthDate(me.user.birthDate);
        setMessage(null);
    };

    if (!me) return <Loading/>;

    const saveProfile = async (event: FormEvent) => {
        event.preventDefault();
        setSaving("profile");
        setMessage(null);
        try {
            await api.patch("/me", { firstName: firstName.trim(), lastName: lastName.trim(), phoneNumber: phoneNumber.trim(), profileImage: profileImage.trim(), username: username.trim(), gender, birthDate });
            if (username.trim() !== me.user.username) localStorage.setItem("tilyor.login", username.trim());
            setMessage({ text: "Saqlandi", tone: "ok", place: "profile" });
            refresh();
        } catch (e) {
            const text = errorText(e);
            setMessage({ text: text.includes("already taken") ? "Bu username band" : text.includes("username") ? "Username: 3–64 ta lotin harfi, raqam, _ yoki ." : text, tone: "error", place: "profile" });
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

    return <div className="flex flex-col gap-5">
        <PageHead title="Sozlamalar" text={`@${me.user.username}`}/>

        <div className="grid items-start gap-5 lg:grid-cols-[260px_1fr]">
        <nav className="flex flex-col gap-1 rounded-[22px] border border-line bg-card p-2">
            {TABS.map(t => <button key={t.id} type="button" onClick={() => setTab(t.id)}
                                   className={`flex h-11 items-center gap-3 rounded-2xl px-3 text-left text-sm font-bold transition ${tab === t.id ? "bg-lime text-navy" : "hover:bg-chip"}`}>
                <Icon name={t.icon} size={22}/>{t.label}
            </button>)}
            <button type="button" onClick={exit} className="flex h-11 items-center gap-3 rounded-2xl px-3 text-left text-sm font-bold text-rose-500 hover:bg-chip">
                <Icon name="key" size={22}/>Chiqish
            </button>
        </nav>

        <div className="flex min-w-0 flex-col gap-5">
        {tab === "profile" && <Card>
            <CardTitle>Profilni tahrirlash</CardTitle>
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
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Username"><input value={username} onChange={e => setUsername(e.target.value)} pattern="[a-zA-Z0-9_.]{3,64}" required className={inputClass}/></Field>
                    <Field label="Telefon"><input value={phoneNumber} onChange={e => setPhoneNumber(e.target.value)} pattern="\+?[0-9]{7,15}" className={inputClass}/></Field>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Jins">
                        <select value={gender} onChange={e => setGender(e.target.value as "male" | "female")} className={inputClass}>
                            <option value="female">Ayol</option>
                            <option value="male">Erkak</option>
                        </select>
                    </Field>
                    <Field label="Tug'ilgan sana"><input type="date" value={birthDate} onChange={e => setBirthDate(e.target.value)} max={new Date().toISOString().slice(0, 10)} required className={inputClass}/></Field>
                </div>

                <div>
                    <p className="mb-2 text-sm font-bold">Tillar</p>
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-3 rounded-2xl bg-chip px-4 py-3">
                            <Icon name="globe" size={26}/>
                            <span><b className="block text-sm">Ingliz · {level || "—"}</b><span className="text-xs text-muted">Asosiy til</span></span>
                        </div>
                        <Link to="/goals" className="text-sm font-bold text-accent">Darajani o'zgartirish →</Link>
                        <span className="ml-auto text-xs text-muted" title="Tez kunda">+ Til qo'shish · tez kunda</span>
                    </div>
                </div>

                <div>
                    <p className="mb-2 text-sm font-bold">Ulangan akkauntlar</p>
                    <div className="grid gap-3 sm:grid-cols-3">
                        {["Google", "Telegram", "Apple"].map(name => <div key={name} className="flex items-center justify-between rounded-2xl bg-chip px-4 py-3">
                            <b className="text-sm">{name}</b><span className="text-xs text-muted">tez kunda</span>
                        </div>)}
                    </div>
                </div>

                {message?.place === "profile" && <Notice text={message.text} tone={message.tone}/>}
                <div className="flex justify-end gap-3">
                    <button type="button" onClick={resetProfile} className={ghostButton}>Bekor qilish</button>
                    <button type="submit" disabled={saving !== ""} className={primaryButton}>{saving === "profile" ? "Saqlanmoqda…" : "Saqlash"}</button>
                </div>
            </form>
        </Card>}

        {tab === "security" && <><Card>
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
        </Link></>}

        {tab === "look" && <Card className="flex flex-wrap items-center gap-4">
            <span className="flex-1 font-extrabold">Mavzu (qorong'i / yorug')</span>
            <Toggle/>
        </Card>}

        {tab === "alerts" && <Card>
            <CardTitle>Bildirishnomalar</CardTitle>
            {!alerts ? <Loading/> : <div className="flex flex-col gap-3">
                <label className="flex items-center gap-4 rounded-2xl bg-chip p-4">
                    <span className="flex-1"><b className="block">Kunlik eslatma</b><span className="text-sm text-muted">Shu vaqtda mashq qilishni eslatamiz</span></span>
                    <input type="time" value={alerts.reminder} onChange={e => e.target.value && saveAlerts({ reminder: e.target.value })} className={`${inputClass} w-32`}/>
                </label>
                <label className="flex cursor-pointer items-center gap-4 rounded-2xl bg-chip p-4">
                    <span className="flex-1"><b className="block">Duel chaqiruvlari</b><span className="text-sm text-muted">Kimdir duelga chaqirsa xabar berish</span></span>
                    <input type="checkbox" checked={alerts.duelAlerts} onChange={e => saveAlerts({ duelAlerts: e.target.checked })} className="size-5 cursor-pointer accent-[#C6F135]"/>
                </label>
            </div>}
        </Card>}

        {tab === "billing" && <Card>
            <CardTitle>Obuna va to'lovlar</CardTitle>
            <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-chip p-4">
                <Icon name="crown" size={40}/>
                <span className="min-w-0 flex-1">
                    <b className="block">{me.premium ? `Premium · ${me.premium.plan}` : "Bepul tarif"}</b>
                    <span className="text-sm text-muted">{me.premium ? `${me.premium.endDate} gacha faol` : "Cheksiz AI Yor va oflayn rejim Premium'da"}</span>
                </span>
                <Link to="/premium" className={`${me.premium ? ghostButton : primaryButton} w-fit`}>{me.premium ? "Uzaytirish" : "Premium olish"}</Link>
            </div>
        </Card>}
        </div>
        </div>
    </div>;
}

type Tab = "profile" | "security" | "look" | "alerts" | "billing";

const TABS: { id: Tab; label: string; icon: string }[] = [
    { id: "profile", label: "Profil", icon: "people" },
    { id: "security", label: "Xavfsizlik va qurilmalar", icon: "lock" },
    { id: "look", label: "Ko'rinish", icon: "sparkles" },
    { id: "alerts", label: "Bildirishnomalar", icon: "bell" },
    { id: "billing", label: "Obuna va to'lovlar", icon: "crown" },
];
