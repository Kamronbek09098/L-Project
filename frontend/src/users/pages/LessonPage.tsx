import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import { ghostButton, primaryButton } from "../components/Modal";
import Practice from "../components/Practice";
import { Failure, Loading } from "../components/State";
import { Card } from "../components/Ui";
import type { Exam, Exercise, Lesson } from "../me";

type Data = { title: string; subtitle: string; exercises: Exercise[] };

// Dars (/course/lessons/:id) yoki bo'lim imtihoni (/course/exam/:id)
export default function LessonPage({ exam = false }: { exam?: boolean }) {
    const { id } = useParams();
    const [data, setData] = useState<Data | null>(null);
    const [error, setError] = useState("");
    const [round, setRound] = useState(0);

    useEffect(() => {
        setData(null);
        setError("");
        const request = exam
            ? api.get<Exam>(`/course/units/${id}/exam`).then(r => ({ title: "Bo'lim imtihoni", subtitle: `${r.data.title} · ${r.data.level} · mukofot ${r.data.reward} olmos`, exercises: r.data.exercises }))
            : api.get<Lesson>(`/course/lessons/${id}`).then(r => ({ title: r.data.title, subtitle: `${r.data.unit.position}-bo'lim: ${r.data.unit.title} · ${r.data.unit.level}`, exercises: r.data.exercises }));
        request.then(setData).catch(e => setError(errorText(e) === "Lesson is locked" ? "Bu dars hali qulflangan. Avvalgi darslarni tugating." : errorText(e)));
    }, [id, exam, round]);

    const finish = async (correct: number, total: number) => {
        const percent = Math.round((correct / total) * 100);
        if (exam) {
            const { data: result } = await api.post<{ score: number; passed: boolean; reward: number }>(`/course/units/${id}/exam`, { correct, total });
            window.dispatchEvent(new Event("tilyor:me"));
            return <Result icon={result.passed ? "trophy" : "refresh"} title={result.passed ? "Imtihon topshirildi!" : "Yana bir urinish"}
                           text={`${correct} / ${total} to'g'ri · ${result.score}%${result.reward ? ` · +${result.reward} olmos` : ""}${result.passed ? "" : " · o'tish uchun 70% kerak"}`}
                           again={() => setRound(x => x + 1)}/>;
        }
        const { data: result } = await api.post<{ stars: number; xp: number }>(`/course/lessons/${id}/finish`, { correct, total });
        window.dispatchEvent(new Event("tilyor:me"));
        return <Result icon="star3" title="Dars tugallandi!" stars={result.stars}
                       text={`${correct} / ${total} to'g'ri · ${percent}% · +${result.xp} XP`} again={() => setRound(x => x + 1)}/>;
    };

    if (error) return <Failure text={error} retry={() => setRound(x => x + 1)}/>;
    if (!data) return <Loading/>;

    return <div className="grid gap-5">
        <div className="mx-auto flex w-full max-w-3xl items-center gap-3">
            <Link to="/course" aria-label="Kurs yo'liga qaytish" className="grid size-11 place-items-center rounded-2xl border border-line bg-card text-lg font-bold hover:bg-chip">✕</Link>
            <div className="min-w-0">
                <h1 className="truncate text-xl font-extrabold">{data.title}</h1>
                <p className="truncate text-sm text-muted">{data.subtitle}</p>
            </div>
        </div>
        <Practice key={round} exercises={data.exercises} finish={finish}/>
    </div>;
}

function Result({ icon, title, text, stars, again }: { icon: string; title: string; text: string; stars?: number; again: () => void }) {
    return <Card className="mx-auto grid w-full max-w-xl justify-items-center gap-3 p-8 text-center">
        <Icon name={icon} size={96}/>
        <h2 className="text-2xl font-extrabold">{title}</h2>
        {stars !== undefined && <p className="text-3xl text-amber-400">{"★".repeat(stars)}{"☆".repeat(3 - stars)}</p>}
        <p className="text-muted">{text}</p>
        <div className="mt-2 flex flex-wrap justify-center gap-3">
            <button type="button" onClick={again} className={ghostButton}>Qayta o'tish</button>
            <Link to="/course" className={primaryButton}>Kurs yo'liga</Link>
        </div>
    </Card>;
}
