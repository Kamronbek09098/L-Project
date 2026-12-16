import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import { ghostButton, primaryButton } from "../components/Modal";
import { Failure, Loading } from "../components/State";
import { Bar, Card, CardTitle, PageHead } from "../components/Ui";
import type { Course, CourseUnit, LessonState } from "../me";

const STATUS: Record<CourseUnit["status"], string> = { done: "tugallangan", current: "hozir", locked: "qulflangan" };

function Lesson({ lesson }: { lesson: LessonState }) {
    const look = lesson.status === "current" ? "border-lime bg-lime/5" : "border-line";
    const body = <>
        <div className="flex items-start gap-3">
            <Icon name={lesson.icon} size={48} className={lesson.status === "locked" ? "opacity-40 grayscale" : ""}/>
            <span className="ml-auto text-xs font-bold text-muted">{lesson.position}-dars</span>
        </div>
        <p className="mt-4 text-lg font-extrabold">{lesson.title}</p>
        <p className="mt-1 text-sm text-muted">
            {lesson.status === "done" && <>Tugallandi · <span className="text-amber-400">{"★".repeat(lesson.stars)}{"☆".repeat(3 - lesson.stars)}</span></>}
            {lesson.status === "current" && `Boshlash · ${lesson.total} mashq`}
            {lesson.status === "locked" && "Qulflangan"}
        </p>
        {lesson.status === "current" && <span className={`${primaryButton} mt-4 h-10`}>Davom etish</span>}
    </>;
    if (lesson.status === "locked") {
        return <div className={`rounded-[22px] border bg-card p-5 opacity-60 ${look}`} aria-disabled="true">{body}</div>;
    }
    return <Link to={`/course/lessons/${lesson.id}`} className={`rounded-[22px] border bg-card p-5 transition hover:-translate-y-0.5 hover:border-lime ${look}`}>{body}</Link>;
}

export default function CoursePage() {
    const [course, setCourse] = useState<Course | null>(null);
    const [selected, setSelected] = useState<number | null>(null);
    const [error, setError] = useState("");

    const load = () => {
        setError("");
        api.get<Course>("/course").then(r => {
            setCourse(r.data);
            setSelected(old => old ?? r.data.current);
        }).catch(e => setError(errorText(e)));
    };
    useEffect(load, []);

    if (error) return <Failure text={error} retry={load}/>;
    if (!course) return <Loading/>;

    const unit = course.units.find(x => x.id === selected) ?? course.units[0];
    const current = course.units.find(x => x.id === course.current) ?? unit;
    if (!unit) return <Failure text="Kurs hali tayyor emas"/>;

    return <div className="grid gap-5">
        <PageHead title="Kurs yo'li" text={`Ingliz tili · ${current.level} · ${current.position}-bo'lim: ${current.title}`}
                  right={current.status === "done" && !current.exam
                      ? <Link to={`/course/exam/${current.id}`} className={ghostButton}>Darajani tekshirish</Link>
                      : <Link to="/grammar" className={ghostButton}>Grammatika</Link>}/>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
            <div className="grid h-fit gap-5">
                <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#4B3BE0] to-[#9B4DFF] p-6 text-white md:p-8">
                    <Icon name="globe2" size={150} className="absolute -right-4 -bottom-6 opacity-90"/>
                    <p className="text-xs font-extrabold tracking-wider text-white/80 uppercase">{unit.position}-bo'lim · {unit.lessons.length} ta dars</p>
                    <h2 className="mt-2 text-[32px] leading-tight font-extrabold">{unit.title}</h2>
                    <p className="mt-1 max-w-md text-white/85">{unit.description}</p>
                    <div className="mt-5 flex max-w-md items-center gap-3">
                        <span className="flex-1"><Bar value={(unit.doneCount / unit.lessons.length) * 100} className="bg-lime"/></span>
                        <span className="text-sm font-bold">{unit.doneCount}/{unit.lessons.length}</span>
                    </div>
                    {unit.grammarSlug && <Link to={`/grammar/${unit.grammarSlug}`}
                                               className="relative mt-5 inline-flex h-11 items-center rounded-2xl bg-white px-5 font-extrabold text-navy hover:brightness-95">Bo'lim qo'llanmasi</Link>}
                </section>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {unit.lessons.map(lesson => <Lesson key={lesson.id} lesson={lesson}/>)}
                </div>

                <Card className="flex flex-wrap items-center gap-4">
                    <Icon name="trophy" size={52} className={unit.status === "done" ? "" : "opacity-50 grayscale"}/>
                    <div className="min-w-0 flex-1">
                        <p className="text-lg font-extrabold">Bo'lim imtihoni</p>
                        <p className="text-sm text-muted">
                            {unit.exam ? `Topshirildi · ${unit.exam.score}%` : unit.status === "done" ? `10 savol · mukofot ${course.reward} olmos` : `Barcha darslardan keyin ochiladi · mukofot ${course.reward} olmos`}
                        </p>
                    </div>
                    {unit.status === "done" && <Link to={`/course/exam/${unit.id}`} className={unit.exam ? ghostButton : primaryButton}>{unit.exam ? "Qayta topshirish" : "Boshlash"}</Link>}
                </Card>
            </div>

            <div className="grid h-fit gap-5">
                <Card>
                    <CardTitle>Kurs xaritasi</CardTitle>
                    <ol className="grid gap-1">
                        {course.units.map(x => <li key={x.id}>
                            <button type="button" onClick={() => setSelected(x.id)}
                                    className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl p-2.5 text-left transition ${x.id === unit.id ? "bg-chip" : "hover:bg-chip/60"}`}>
                                <span className={`grid size-9 shrink-0 place-items-center rounded-full text-sm font-extrabold ${x.status === "done" ? "bg-emerald-500 text-white" : x.status === "current" ? "bg-lime text-navy" : "bg-chip text-muted"}`}>
                                    {x.status === "done" ? "✓" : x.position}
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className={`block truncate font-bold ${x.status === "locked" ? "text-muted" : ""}`}>{x.title}</span>
                                    <span className="block text-xs text-muted">{x.level} · {STATUS[x.status]}</span>
                                </span>
                                {x.status === "locked" && <Icon name="lock" size={18} className="opacity-60"/>}
                            </button>
                        </li>)}
                    </ol>
                </Card>
                <Card className="flex items-center gap-4">
                    <Icon name="gem" size={48}/>
                    <div>
                        <p className="font-extrabold">Sandiq: {course.reward} olmos</p>
                        <p className="text-sm text-muted">Bo'lim imtihonini 70% dan yuqori topshiring</p>
                    </div>
                </Card>
            </div>
        </div>
    </div>;
}
