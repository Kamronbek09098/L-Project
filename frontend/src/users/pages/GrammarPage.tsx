import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import { primaryButton } from "../components/Modal";
import { Failure, Loading } from "../components/State";
import { Card, CardTitle, PageHead } from "../components/Ui";
import type { GrammarItem, GrammarTopic } from "../me";
import { speak } from "./ReviewPage";

const SIGN_LOOK: Record<string, string> = { "+": "bg-emerald-500/15 text-emerald-500", "−": "bg-rose-500/15 text-rose-500", "?": "bg-violet/15 text-violet" };

export default function GrammarPage() {
    const { slug } = useParams();
    const [topics, setTopics] = useState<GrammarItem[]>([]);
    const [topic, setTopic] = useState<GrammarTopic | null>(null);
    const [picked, setPicked] = useState<number | null>(null);
    const [error, setError] = useState("");
    const quiz = useRef<HTMLDivElement>(null);

    useEffect(() => {
        api.get<GrammarItem[]>("/grammar").then(r => setTopics(r.data)).catch(e => setError(errorText(e)));
    }, []);

    const active = slug ?? topics.find(x => x.slug === "present-perfect")?.slug ?? topics[0]?.slug;

    useEffect(() => {
        if (!active) return;
        setTopic(null);
        setPicked(null);
        api.get<GrammarTopic>(`/grammar/${active}`).then(r => setTopic(r.data)).catch(e => setError(errorText(e)));
    }, [active]);

    if (error) return <Failure text={error} retry={() => window.location.reload()}/>;
    if (!topic) return <Loading/>;

    const { uses, structure, quiz: test, mistake } = topic.body;
    const [before, after] = test.sentence.split("___");

    return <div className="grid gap-5">
        <PageHead title={topic.title} text={`Grammatika · ${topic.level} · ${topic.minutes} daqiqa`}
                  right={<button type="button" onClick={() => quiz.current?.scrollIntoView({ behavior: "smooth", block: "center" })} className={primaryButton}>Mashqni boshlash</button>}/>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
            <div className="grid h-fit gap-5">
                <Card>
                    <CardTitle>Qachon ishlatiladi?</CardTitle>
                    <div className="grid gap-3 md:grid-cols-3">
                        {uses.map((x, i) => <div key={x.title} className="rounded-2xl bg-chip p-4">
                            <span className="grid size-8 place-items-center rounded-full bg-lime text-sm font-extrabold text-navy">{i + 1}</span>
                            <p className="mt-3 font-extrabold">{x.title}</p>
                            <p className="mt-1 text-sm text-muted">{x.text}</p>
                            <button type="button" onClick={() => speak(x.example)} className="mt-3 cursor-pointer text-left text-sm font-semibold text-lime">«{x.example}» 🔊</button>
                        </div>)}
                    </div>
                </Card>

                <Card>
                    <CardTitle>Tuzilishi</CardTitle>
                    <div className="overflow-hidden rounded-2xl border border-line">
                        {structure.map(row => <div key={row.sign} className="grid grid-cols-[44px_minmax(0,1fr)] items-center gap-3 border-b border-line p-3 last:border-0 md:grid-cols-[44px_minmax(0,1fr)_minmax(0,1fr)]">
                            <span className={`grid size-9 place-items-center rounded-xl text-lg font-extrabold ${SIGN_LOOK[row.sign] ?? "bg-chip"}`}>{row.sign}</span>
                            <span className="font-bold">{row.form}</span>
                            <span className="col-start-2 text-sm text-muted md:col-start-auto">{row.example}</span>
                        </div>)}
                    </div>
                </Card>

                <div ref={quiz}>
                    <Card>
                        <CardTitle>Tez tekshiruv</CardTitle>
                        <p className="rounded-2xl bg-chip px-5 py-4 text-xl font-bold">
                            {before}<span className={`mx-1 border-b-2 px-1 ${picked === null ? "border-lime" : picked === test.answer ? "border-emerald-500 text-emerald-500" : "border-rose-500 text-rose-500"}`}>{picked === null ? "    " : test.options[picked]}</span>{after}
                        </p>
                        <div className="mt-4 flex flex-wrap gap-2">
                            {test.options.map((option, i) => {
                                const look = picked === null ? "border-line hover:bg-chip" : i === test.answer ? "border-emerald-500 bg-emerald-500/10" : i === picked ? "border-rose-500 bg-rose-500/10" : "border-line opacity-60";
                                return <button key={option} type="button" disabled={picked !== null} onClick={() => setPicked(i)}
                                               className={`h-11 cursor-pointer rounded-2xl border-2 px-4 font-bold disabled:cursor-default ${look}`}>{option}</button>;
                            })}
                            {picked !== null && <button type="button" onClick={() => setPicked(null)} className="h-11 cursor-pointer px-3 text-sm font-bold text-lime">Qayta</button>}
                        </div>
                        {picked !== null && <p className={`mt-3 font-bold ${picked === test.answer ? "text-emerald-500" : "text-rose-500"}`}>
                            {picked === test.answer ? "To'g'ri!" : `To'g'ri javob: ${test.options[test.answer]}`}
                        </p>}
                    </Card>
                </div>

                <section className="rounded-[22px] border border-orange-500/40 bg-orange-500/10 p-5">
                    <p className="flex items-center gap-2 font-extrabold"><Icon name="warning" size={24}/>O'zbek tilida so'zlashuvchilarning ko'p xatosi</p>
                    <p className="mt-3 text-rose-500"><span className="mr-2 font-extrabold">✗</span><span className="line-through">{mistake.wrong}</span></p>
                    <p className="mt-1 font-semibold text-emerald-500"><span className="mr-2 font-extrabold">✓</span>{mistake.correct}</p>
                    <p className="mt-2 text-sm text-muted">{mistake.note}</p>
                </section>
            </div>

            <div className="grid h-fit gap-5">
                <Card>
                    <CardTitle>Mavzular</CardTitle>
                    <div className="grid gap-1">
                        {topics.map(x => <Link key={x.slug} to={`/grammar/${x.slug}`}
                                               className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${x.slug === topic.slug ? "bg-lime font-extrabold text-navy" : "hover:bg-chip"}`}>
                            <span className="flex-1">{x.title}</span>
                            <span className={x.slug === topic.slug ? "text-navy/70" : "text-muted"}>{x.level}</span>
                        </Link>)}
                    </div>
                </Card>
                <Card className="bg-gradient-to-br from-violet/20 to-card">
                    <Icon name="robot" size={52}/>
                    <p className="mt-3 font-extrabold">AI Yor bilan mashq</p>
                    <p className="mt-1 text-sm text-muted">{topic.title} ni jonli suhbatda ishlating — AI Yor xatolaringizni darhol tuzatadi.</p>
                    <Link to="/ai" className={`${primaryButton} mt-4`}>Suhbatni boshlash</Link>
                </Card>
            </div>
        </div>
    </div>;
}
