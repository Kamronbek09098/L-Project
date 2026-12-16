import { type FormEvent, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import { primaryButton } from "../components/Modal";
import { Failure, Loading } from "../components/State";
import { Bar, Card, CardTitle, Notice } from "../components/Ui";
import { aiErrorText, type AiCorrection, type AiStatus, type ChatAnswer, type ChatTurn } from "../me";
import { speak } from "./ReviewPage";

type Line = ChatTurn & { uz?: string; correction?: AiCorrection };

const QUICK = ["For a week.", "Could you repeat?"];

export default function AiPage() {
    const [status, setStatus] = useState<AiStatus | null>(null);
    const [scene, setScene] = useState("airport");
    const [lines, setLines] = useState<Line[]>([]);
    const [text, setText] = useState("");
    const [busy, setBusy] = useState(false);
    const [voice, setVoice] = useState(false);
    const [words, setWords] = useState<string[]>([]);
    const [analysis, setAnalysis] = useState<ChatAnswer["analysis"] | null>(null);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const bottom = useRef<HTMLDivElement>(null);

    useEffect(() => {
        api.get<AiStatus>("/ai/status").then(r => setStatus(r.data)).catch(e => setError(errorText(e)));
    }, []);

    const current = status?.scenes.find(x => x.id === scene);

    useEffect(() => {
        if (current) {
            setLines([{ role: "assistant", content: current.start }]);
            setWords([]);
            setAnalysis(null);
            setNotice("");
        }
    }, [current]);

    useEffect(() => {
        bottom.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, [lines, busy]);

    const send = async (message: string) => {
        const content = message.trim();
        if (!content || busy || !current) return;
        const next: Line[] = [...lines, { role: "user", content }];
        setLines(next);
        setText("");
        setBusy(true);
        setNotice("");
        try {
            // Birinchi qator sahna boshlanishi: backend uni o'zi qo'shadi
            const messages = next.slice(1).map(({ role, content }) => ({ role, content }));
            const { data } = await api.post<ChatAnswer>("/ai/chat", { scene, messages });
            setLines(list => {
                const copy = [...list];
                if (data.correction.hasMistake) copy[copy.length - 1] = { ...copy[copy.length - 1], correction: data.correction };
                return [...copy, { role: "assistant", content: data.reply, uz: data.replyUz }];
            });
            setWords(old => [...new Set([...data.newWords, ...old])].slice(0, 8));
            setAnalysis(data.analysis);
            setStatus(old => old && { ...old, used: old.used + 1 });
            if (voice) speak(data.reply);
        } catch (e) {
            setLines(lines);
            setText(content);
            setNotice(aiErrorText(e, errorText(e)));
        } finally {
            setBusy(false);
        }
    };

    const translateLast = () => {
        const last = [...lines].reverse().find(x => x.role === "assistant");
        setNotice(last?.uz ? `Tarjima: ${last.uz}` : "Bu xabar uchun tarjima yo'q.");
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        send(text);
    };

    if (error) return <Failure text={error} retry={() => window.location.reload()}/>;
    if (!status) return <Loading/>;

    return <div className="grid gap-5 xl:grid-cols-[260px_minmax(0,1fr)_300px]">
        <Card className="h-fit">
            <CardTitle>Sahnalar</CardTitle>
            <div className="grid gap-2">
                {status.scenes.map(x => <button key={x.id} type="button" onClick={() => setScene(x.id)}
                                                className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3 text-left transition ${x.id === scene ? "border-lime bg-lime/10" : "border-line hover:bg-chip"}`}>
                    <Icon name={SCENE_ICON[x.id] ?? "robot"} size={36}/>
                    <span className="min-w-0 flex-1">
                        <span className="block truncate font-extrabold">{x.title}</span>
                        <span className="block truncate text-xs text-muted">{x.subtitle} · {x.level}</span>
                    </span>
                </button>)}
            </div>
            <p className="mt-4 text-xs text-muted">
                {status.premium ? "Premium: cheklovsiz suhbat" : `Bugun: ${status.used} / ${status.limit} so'rov`}
            </p>
        </Card>

        <Card className="flex min-h-[620px] flex-col p-0!">
            <div className="flex items-center gap-3 border-b border-line px-5 py-4">
                <Icon name="robot" size={44}/>
                <div className="min-w-0 flex-1">
                    <p className="truncate font-extrabold">AI Yor · {current?.title}</p>
                    <p className="text-xs text-muted">
                        <span className={status.enabled ? "text-emerald-500" : "text-rose-500"}>●</span> {status.enabled ? "onlayn" : "oflayn"} · {current?.level} darajada gapiradi
                    </p>
                </div>
                <button type="button" onClick={() => setVoice(!voice)}
                        className={`flex h-9 cursor-pointer items-center gap-2 rounded-full border px-3 text-sm font-bold ${voice ? "border-lime text-lime" : "border-line text-muted"}`}>
                    <Icon name="headphones" size={18}/> Ovozli
                </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto px-5 py-5">
                {lines.map((line, i) => <div key={i} className={`flex ${line.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div className="max-w-[80%]">
                        <div className={`rounded-[20px] px-4 py-3 ${line.role === "user" ? "rounded-br-md bg-lime font-semibold text-navy" : "rounded-bl-md bg-chip"}`}>
                            {line.content}
                            {line.role === "assistant" &&
                                <button type="button" onClick={() => speak(line.content)} aria-label="Tinglash"
                                        className="ml-2 cursor-pointer align-middle text-muted hover:text-ink">🔊</button>}
                        </div>
                        {line.correction && <div className="mt-2 rounded-2xl border border-orange-500/40 bg-orange-500/10 px-4 py-2 text-sm">
                            <span className="font-extrabold text-orange-500">Tuzatish: </span>
                            <span className="text-muted line-through">{line.correction.wrong}</span> → <span className="font-bold">{line.correction.correct}</span>
                            {line.correction.note && <p className="mt-1 text-xs text-muted">{line.correction.note}</p>}
                        </div>}
                    </div>
                </div>)}
                {busy && <div className="flex"><div className="rounded-[20px] rounded-bl-md bg-chip px-4 py-3 text-muted">yozmoqda…</div></div>}
                <div ref={bottom}/>
            </div>

            <div className="space-y-3 border-t border-line px-5 py-4">
                <Notice text={notice} tone={notice.startsWith("Tarjima") ? "info" : "error"}/>
                <div className="flex flex-wrap gap-2">
                    {QUICK.map(q => <button key={q} type="button" disabled={busy} onClick={() => send(q)}
                                            className="cursor-pointer rounded-full border border-line px-3 py-1.5 text-sm font-semibold hover:bg-chip disabled:opacity-50">{q}</button>)}
                    <button type="button" onClick={translateLast}
                            className="cursor-pointer rounded-full border border-line px-3 py-1.5 text-sm font-semibold hover:bg-chip">Tarjima qil</button>
                </div>
                <form onSubmit={submit} className="flex gap-2">
                    <input value={text} onChange={e => setText(e.target.value)} maxLength={1000} disabled={!status.enabled}
                           placeholder="Javob yozing yoki mikrofonni bosing…"
                           className="h-12 min-w-0 flex-1 rounded-2xl border border-line bg-bg px-4 outline-none focus:border-lime focus:ring-4 focus:ring-lime/25"/>
                    <button type="submit" disabled={busy || !text.trim() || !status.enabled} className={primaryButton}>Yuborish</button>
                </form>
                {!status.enabled && <p className="text-xs text-muted">AI hozircha ulanmagan. Administrator OPENAI_API_KEY ni sozlashi kerak.</p>}
            </div>
        </Card>

        <div className="grid h-fit gap-5">
            <Card>
                <CardTitle>Suhbat tahlili</CardTitle>
                {analysis ? <div className="grid gap-4">
                    {([["Grammatika", analysis.grammar, "bg-lime"], ["Lug'at boyligi", analysis.vocabulary, "bg-violet"], ["Ravonlik", analysis.fluency, "bg-sky-400"]] as const).map(([label, value, look]) =>
                        <div key={label}>
                            <div className="mb-1.5 flex text-sm"><span className="flex-1 text-muted">{label}</span><b>{value}%</b></div>
                            <Bar value={value} className={look}/>
                        </div>)}
                </div> : <p className="text-sm text-muted">Bir-ikki javob yozing, AI Yor nutqingizni baholaydi.</p>}
            </Card>
            <Card>
                <CardTitle>Yangi so'zlar</CardTitle>
                {words.length > 0 ? <div className="flex flex-wrap gap-2">
                    {words.map(w => <button key={w} type="button" onClick={() => speak(w)}
                                            className="cursor-pointer rounded-full bg-chip px-3 py-1.5 text-sm font-semibold hover:brightness-110">{w}</button>)}
                </div> : <p className="text-sm text-muted">Suhbatdagi foydali so'zlar shu yerda yig'iladi.</p>}
                <Link to="/lists" className="mt-4 inline-block text-sm font-bold text-lime">So'zlarimga saqlash →</Link>
            </Card>
            <Card>
                <CardTitle right={<Link to="/mistakes" className="text-sm font-bold text-lime">Barchasi</Link>}>Xatolarim</CardTitle>
                <p className="text-sm text-muted">Suhbatdagi xatolar avtomatik saqlanadi va keyin ular ustida ishlaysiz.</p>
            </Card>
        </div>
    </div>;
}

const SCENE_ICON: Record<string, string> = { airport: "plane", cafe: "pin", interview: "brief", hotel: "key" };
