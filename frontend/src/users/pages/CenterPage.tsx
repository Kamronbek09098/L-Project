import { type FormEvent, useEffect, useState } from "react";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import Modal, { Field, ghostButton, inputClass, primaryButton } from "../components/Modal";
import { Empty, Failure, Loading } from "../components/State";
import { Avatar, Card, CardTitle, Notice, PageHead } from "../components/Ui";
import { type AssignmentType, type CenterMe, fullName, type StudentAssignment, type TeachingDetail, type TeachingGroup } from "../me";

const TYPES: Record<AssignmentType, { label: string; icon: string }> = {
    writing: { label: "Yozish", icon: "pencil" },
    speaking: { label: "Gapirish", icon: "mic" },
    reading: { label: "O'qish", icon: "openbook" },
    listening: { label: "Tinglash", icon: "headphones" },
    vocabulary: { label: "Lug'at", icon: "bookstack" },
    mock: { label: "Mock test", icon: "target" },
};

function date(value: string | null) {
    if (!value) return "Muddatsiz";
    return new Date(value).toLocaleString("uz-UZ", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export default function CenterPage() {
    const [data, setData] = useState<CenterMe | null>(null);
    const [error, setError] = useState("");
    const [reload, setReload] = useState(0);
    const [tab, setTab] = useState<"student" | "teacher">("student");

    useEffect(() => {
        setError("");
        api.get<CenterMe>("/center/me")
            .then(r => {
                setData(r.data);
                if (r.data.groups.length === 0 && r.data.isTeacher) setTab("teacher");
            })
            .catch(e => setError(errorText(e)));
    }, [reload]);

    if (error) return <Failure text={error} retry={() => setReload(reload + 1)}/>;
    if (!data) return <Loading/>;

    return <div className="flex flex-col gap-5">
        {data.isTeacher && <div role="tablist" className="flex w-fit gap-1 rounded-2xl border border-line bg-card p-1">
            {(["student", "teacher"] as const).map(t => <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
                                                              className={`h-9 cursor-pointer rounded-xl px-4 text-sm font-extrabold ${tab === t ? "bg-lime text-navy" : "text-muted"}`}>
                {t === "student" ? "O'quvchi" : "O'qituvchi paneli"}
            </button>)}
        </div>}
        {tab === "student" ? <Student data={data} onChange={() => setReload(reload + 1)}/> : <Teacher/>}
    </div>;
}

function Student({ data, onChange }: { data: CenterMe; onChange: () => void }) {
    const [groupId, setGroupId] = useState(data.groups[0]?.id ?? 0);
    const [open, setOpen] = useState<StudentAssignment | null>(null);

    if (data.groups.length === 0) {
        return <Empty icon="school" title="Siz hali o'quv markaziga a'zo emassiz"
                      text="O'quv markazingiz sizni guruhga qo'shgach, vazifalar va natijalar shu yerda ko'rinadi."/>;
    }

    const group = data.groups.find(g => g.id === groupId) ?? data.groups[0];
    const assignments = data.assignments.filter(a => a.group.id === group.id);
    const pending = assignments.filter(a => !a.submission);
    const graded = assignments.filter(a => a.submission?.status === "graded").reverse();
    const top = [...pending, ...assignments.filter(a => a.submission)].slice(0, 3);

    return <div className="grid gap-5 xl:grid-cols-[1fr_300px]">
        <div className="flex min-w-0 flex-col gap-5">
            <PageHead title={`${group.center?.title ?? "O'quv markazi"} · ${group.title}`}
                      text={[group.teacher && `O'qituvchi: ${fullName(group.teacher)}`, group.schedule, group.level].filter(Boolean).join(" · ")}
                      right={data.groups.length > 1 && <select value={group.id} onChange={e => setGroupId(Number(e.target.value))} className={`${inputClass} h-11 w-auto`}>
                          {data.groups.map(g => <option key={g.id} value={g.id}>{g.title}</option>)}
                      </select>}/>

            {top.length === 0 && <Card><p className="text-sm text-muted">Hali vazifa berilmagan</p></Card>}
            <div className="grid gap-3 md:grid-cols-3">
                {top.map((a, i) => {
                    const hot = i === 0 && !a.submission;
                    return <section key={a.id} className={`flex flex-col gap-1 rounded-[22px] border p-4 ${hot ? "border-lime bg-lime text-navy" : "border-line bg-card"}`}>
                        <Icon name={TYPES[a.type].icon} size={36}/>
                        <h3 className="mt-2 font-extrabold">{a.title}</h3>
                        <p className={`text-xs ${hot ? "text-navy/70" : "text-muted"}`}>
                            {a.submission ? a.submission.status === "graded" ? `Baho: ${a.submission.score}` : "Topshirildi · tekshirilmoqda" : `${date(a.dueDate)} gacha`}
                        </p>
                        <span className="flex-1"/>
                        <button type="button" onClick={() => setOpen(a)}
                                className={`mt-3 h-9 w-fit cursor-pointer rounded-xl px-4 text-sm font-extrabold ${hot ? "bg-navy text-lime" : "bg-chip"}`}>
                            {a.submission ? "Ko'rish" : "Topshirish"}
                        </button>
                    </section>;
                })}
            </div>

            <Card>
                <CardTitle>Natijalar</CardTitle>
                {graded.length === 0 && <p className="text-sm text-muted">Hali baholangan vazifa yo'q</p>}
                {graded.length > 0 && <div className="flex h-44 items-end gap-3 overflow-x-auto">
                    {graded.slice(-8).map((a, i, all) => {
                        const score = Number(a.submission?.score ?? 0);
                        return <div key={a.id} className="flex min-w-16 flex-1 flex-col items-center gap-1.5">
                            <span className="text-sm font-extrabold">{score}</span>
                            <div className={`w-full rounded-xl ${i === all.length - 1 ? "bg-lime" : "bg-violet/40"}`} style={{ height: `${Math.max(6, score * 11)}px` }}/>
                            <span className="w-full truncate text-center text-xs text-muted" title={a.title}>{a.title}</span>
                        </div>;
                    })}
                </div>}
            </Card>

            <Card>
                <CardTitle>Barcha vazifalar</CardTitle>
                <ul className="flex flex-col divide-y divide-line">
                    {assignments.map(a => <li key={a.id}>
                        <button type="button" onClick={() => setOpen(a)} className="flex w-full cursor-pointer items-center gap-3 py-3 text-left">
                            <Icon name={TYPES[a.type].icon} size={28}/>
                            <span className="min-w-0 flex-1">
                                <span className="block truncate font-extrabold">{a.title}</span>
                                <span className="block text-xs text-muted">{TYPES[a.type].label} · {date(a.dueDate)}</span>
                            </span>
                            <Status a={a}/>
                        </button>
                    </li>)}
                </ul>
            </Card>
        </div>

        <aside className="flex flex-col gap-5">
            {group.teacher && <Card>
                <div className="flex items-center gap-3">
                    <Avatar user={group.teacher} size={44}/>
                    <div><p className="font-extrabold">{fullName(group.teacher)}</p><p className="text-xs text-muted">O'qituvchi</p></div>
                </div>
                {graded[graded.length - 1]?.submission?.feedback &&
                    <p className="mt-3 rounded-2xl bg-chip p-3 text-sm">{graded[graded.length - 1].submission!.feedback}</p>}
            </Card>}
            <Card>
                <CardTitle>Jadval</CardTitle>
                {group.schedule
                    ? <ul className="flex flex-col gap-2">{group.schedule.split(/[,;\n]/).map(x => x.trim()).filter(Boolean).map(x => <li key={x} className="flex items-center gap-2 text-sm font-bold"><Icon name="pin" size={20}/>{x}</li>)}</ul>
                    : <p className="text-sm text-muted">Jadval kiritilmagan</p>}
            </Card>
            {group.center && <Card>
                <CardTitle>{group.center.title}</CardTitle>
                {group.center.address && <p className="text-sm text-muted">{group.center.address}</p>}
                {group.center.phoneNumber && <a href={`tel:${group.center.phoneNumber}`} className="mt-1 block text-sm font-bold text-accent">{group.center.phoneNumber}</a>}
            </Card>}
        </aside>

        {open && <SubmitModal assignment={open} onClose={() => setOpen(null)} onDone={() => {
            setOpen(null);
            onChange();
        }}/>}
    </div>;
}

function Status({ a }: { a: StudentAssignment }) {
    if (!a.submission) return <span className="rounded-full bg-amber-400/15 px-3 py-1 text-xs font-extrabold text-amber-500">Topshirilmagan</span>;
    if (a.submission.status === "graded") return <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-extrabold text-emerald-500">{a.submission.score}</span>;
    return <span className="rounded-full bg-sky-500/15 px-3 py-1 text-xs font-extrabold text-sky-500">Tekshirilmoqda</span>;
}

function SubmitModal({ assignment, onClose, onDone }: { assignment: StudentAssignment; onClose: () => void; onDone: () => void }) {
    const [content, setContent] = useState(assignment.submission?.content ?? "");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const graded = assignment.submission?.status === "graded";

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        if (!content.trim()) {
            setError("Javobni yozing");
            return;
        }
        setSaving(true);
        setError("");
        try {
            await api.post(`/center/submit/${assignment.id}`, { content: content.trim() });
            onDone();
        } catch (e) {
            setError(errorText(e));
            setSaving(false);
        }
    };

    return <Modal title={assignment.title} icon={TYPES[assignment.type].icon} onClose={onClose}>
        <form onSubmit={submit} className="flex flex-col gap-4">
            <p className="text-sm text-muted">{TYPES[assignment.type].label} · {date(assignment.dueDate)} gacha</p>
            {assignment.description && <p className="rounded-2xl bg-chip p-3 text-sm whitespace-pre-wrap">{assignment.description}</p>}
            {graded && <Notice tone="ok" text={`Baho: ${assignment.submission!.score}${assignment.submission!.feedback ? ` — ${assignment.submission!.feedback}` : ""}`}/>}
            <Field label="Javobingiz">
                <textarea value={content} onChange={e => setContent(e.target.value)} rows={8} maxLength={5000} disabled={graded}
                          className={`${inputClass} h-auto resize-y py-3`} placeholder="Javobni shu yerga yozing…"/>
            </Field>
            <Notice text={error}/>
            {!graded && <button type="submit" disabled={saving} className={primaryButton}>{saving ? "Yuborilmoqda…" : assignment.submission ? "Yangilash" : "Topshirish"}</button>}
        </form>
    </Modal>;
}

function Teacher() {
    const [groups, setGroups] = useState<TeachingGroup[] | null>(null);
    const [groupId, setGroupId] = useState<number | null>(null);
    const [detail, setDetail] = useState<TeachingDetail | null>(null);
    const [error, setError] = useState("");
    const [reload, setReload] = useState(0);
    const [creating, setCreating] = useState(false);
    const [grading, setGrading] = useState<TeachingDetail["assignments"][number]["submissions"][number] | null>(null);

    useEffect(() => {
        api.get<TeachingGroup[]>("/center/teaching")
            .then(r => {
                setGroups(r.data);
                setGroupId(id => id ?? r.data[0]?.id ?? null);
            })
            .catch(e => setError(errorText(e)));
    }, []);

    useEffect(() => {
        if (!groupId) return;
        api.get<TeachingDetail>(`/center/teaching/${groupId}`).then(r => setDetail(r.data)).catch(e => setError(errorText(e)));
    }, [groupId, reload]);

    if (error) return <Failure text={error}/>;
    if (!groups) return <Loading/>;
    if (groups.length === 0) return <Empty icon="school" title="Sizga guruh biriktirilmagan"/>;

    return <div className="grid gap-5 xl:grid-cols-[260px_1fr]">
        <aside className="flex flex-col gap-2">
            {groups.map(g => <button key={g.id} type="button" onClick={() => setGroupId(g.id)}
                                     className={`cursor-pointer rounded-2xl border p-3 text-left ${g.id === groupId ? "border-lime bg-lime/10" : "border-line bg-card"}`}>
                <p className="font-extrabold">{g.title}</p>
                <p className="text-xs text-muted">{g.center?.title} · {g.members} o'quvchi</p>
            </button>)}
        </aside>

        {!detail ? <Loading/> : <div className="flex min-w-0 flex-col gap-5">
            <PageHead title={detail.group.title} text={[detail.group.center?.title, detail.group.schedule].filter(Boolean).join(" · ")}
                      right={<button type="button" onClick={() => setCreating(true)} className={primaryButton}>+ Vazifa berish</button>}/>

            <Card>
                <CardTitle>O'quvchilar · {detail.members.length}</CardTitle>
                <div className="flex flex-wrap gap-2">
                    {detail.members.map(m => <span key={m.id} className="flex items-center gap-2 rounded-full bg-chip py-1 pr-3 pl-1 text-sm font-bold"><Avatar user={m} size={26}/>{fullName(m)}</span>)}
                    {detail.members.length === 0 && <p className="text-sm text-muted">Guruhda o'quvchi yo'q</p>}
                </div>
            </Card>

            {detail.assignments.length === 0 && <Empty icon="pencil" title="Hali vazifa berilmagan"/>}
            {detail.assignments.map(a => <Card key={a.id}>
                <CardTitle right={<span className="text-xs font-bold text-muted">{a.submissions.length}/{detail.members.length} topshirdi</span>}>
                    <span className="flex items-center gap-2"><Icon name={TYPES[a.type].icon} size={24}/>{a.title}</span>
                </CardTitle>
                <p className="-mt-2 mb-3 text-xs text-muted">{TYPES[a.type].label} · {date(a.dueDate)}</p>
                <ul className="flex flex-col divide-y divide-line">
                    {a.submissions.map(s => <li key={s.id} className="flex items-center gap-3 py-2.5">
                        <Avatar user={s.user} size={30}/>
                        <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-extrabold">{fullName(s.user)}</span>
                            <span className="block truncate text-xs text-muted">{s.content}</span>
                        </span>
                        {s.status === "graded" && <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-extrabold text-emerald-500">{s.score}</span>}
                        <button type="button" onClick={() => setGrading(s)} className="h-9 cursor-pointer rounded-xl bg-chip px-3 text-xs font-extrabold">{s.status === "graded" ? "O'zgartirish" : "Baholash"}</button>
                    </li>)}
                </ul>
            </Card>)}
        </div>}

        {creating && groupId && <CreateModal groupId={groupId} onClose={() => setCreating(false)} onDone={() => {
            setCreating(false);
            setReload(reload + 1);
        }}/>}
        {grading && <GradeModal submission={grading} onClose={() => setGrading(null)} onDone={() => {
            setGrading(null);
            setReload(reload + 1);
        }}/>}
    </div>;
}

function CreateModal({ groupId, onClose, onDone }: { groupId: number; onClose: () => void; onDone: () => void }) {
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [type, setType] = useState<AssignmentType>("writing");
    const [due, setDue] = useState("");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        if (!title.trim()) {
            setError("Nomini kiriting");
            return;
        }
        setSaving(true);
        setError("");
        try {
            await api.post(`/center/teaching/${groupId}/assignments`, {
                title: title.trim(), description: description.trim() || undefined, type, dueDate: due ? new Date(due).toISOString() : undefined,
            });
            onDone();
        } catch (e) {
            setError(errorText(e));
            setSaving(false);
        }
    };

    return <Modal title="Yangi vazifa" icon="pencil" onClose={onClose}>
        <form onSubmit={submit} className="flex flex-col gap-4">
            <Field label="Nomi"><input value={title} onChange={e => setTitle(e.target.value)} maxLength={128} autoFocus className={inputClass}/></Field>
            <Field label="Turi">
                <select value={type} onChange={e => setType(e.target.value as AssignmentType)} className={inputClass}>
                    {Object.entries(TYPES).map(([key, t]) => <option key={key} value={key}>{t.label}</option>)}
                </select>
            </Field>
            <Field label="Muddat (ixtiyoriy)"><input type="datetime-local" value={due} onChange={e => setDue(e.target.value)} className={inputClass}/></Field>
            <Field label="Tavsif (ixtiyoriy)">
                <textarea value={description} onChange={e => setDescription(e.target.value)} rows={4} maxLength={2000} className={`${inputClass} h-auto resize-none py-3`}/>
            </Field>
            <Notice text={error}/>
            <button type="submit" disabled={saving} className={primaryButton}>{saving ? "Saqlanmoqda…" : "Vazifa berish"}</button>
        </form>
    </Modal>;
}

function GradeModal({ submission, onClose, onDone }: { submission: TeachingDetail["assignments"][number]["submissions"][number]; onClose: () => void; onDone: () => void }) {
    const [score, setScore] = useState(submission.score ?? "");
    const [feedback, setFeedback] = useState(submission.feedback ?? "");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        const value = Number(score);
        if (score === "" || Number.isNaN(value) || value < 0 || value > 10) {
            setError("Baho 0 dan 10 gacha bo'lsin");
            return;
        }
        setSaving(true);
        setError("");
        try {
            await api.patch(`/center/grade/${submission.id}`, { score: Math.round(value * 10) / 10, feedback: feedback.trim() || undefined });
            onDone();
        } catch (e) {
            setError(errorText(e));
            setSaving(false);
        }
    };

    return <Modal title={fullName(submission.user)} icon="pencil" onClose={onClose}>
        <form onSubmit={submit} className="flex flex-col gap-4">
            <p className="max-h-60 overflow-y-auto rounded-2xl bg-chip p-3 text-sm whitespace-pre-wrap">{submission.content}</p>
            <Field label="Baho (0–10)"><input type="number" min={0} max={10} step={0.5} value={score} onChange={e => setScore(e.target.value)} className={inputClass}/></Field>
            <Field label="Izoh"><textarea value={feedback} onChange={e => setFeedback(e.target.value)} rows={3} maxLength={2000} className={`${inputClass} h-auto resize-none py-3`}/></Field>
            <Notice text={error}/>
            <div className="flex gap-2">
                <button type="button" onClick={onClose} className={`${ghostButton} flex-1`}>Bekor qilish</button>
                <button type="submit" disabled={saving} className={`${primaryButton} flex-1`}>{saving ? "Saqlanmoqda…" : "Saqlash"}</button>
            </div>
        </form>
    </Modal>;
}
