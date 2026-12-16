import { useEffect, useState } from "react";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import { primaryButton } from "../components/Modal";
import { Card, CardTitle, Notice, PageHead, Soon } from "../components/Ui";
import { aiErrorText, type TranslateAnswer, type TranslatorItem } from "../me";
import { speak } from "./ReviewPage";

const LANGUAGES = [{ id: "uz", label: "O'zbekcha" }, { id: "en", label: "English" }, { id: "ru", label: "Русский" }];
const TONES = [{ id: "friendly", label: "Do'stona" }, { id: "neutral", label: "Neytral" }, { id: "formal", label: "Rasmiy" }];
const TABS = ["Matn", "Ovoz", "Rasm", "Hujjat"];
const LIMIT = 5000;

const selectClass = "h-10 cursor-pointer rounded-xl border border-line bg-bg px-3 font-bold outline-none focus:border-lime";

export default function TranslatorPage() {
    const [source, setSource] = useState("uz");
    const [target, setTarget] = useState("en");
    const [tone, setTone] = useState("neutral");
    const [text, setText] = useState("");
    const [answer, setAnswer] = useState<TranslateAnswer | null>(null);
    const [history, setHistory] = useState<TranslatorItem[]>([]);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [copied, setCopied] = useState(false);

    const loadHistory = () => api.get<TranslatorItem[]>("/ai/translate/history").then(r => setHistory(r.data)).catch(() => undefined);

    useEffect(() => {
        loadHistory();
    }, []);

    const translate = async () => {
        if (!text.trim() || busy) return;
        if (source === target) {
            setError("Ikki xil tilni tanlang");
            return;
        }
        setBusy(true);
        setError("");
        setCopied(false);
        try {
            const { data } = await api.post<TranslateAnswer>("/ai/translate", { text, source, target, tone });
            setAnswer(data);
            loadHistory();
        } catch (e) {
            setError(aiErrorText(e, errorText(e)));
        } finally {
            setBusy(false);
        }
    };

    const swap = () => {
        setSource(target);
        setTarget(source);
        if (answer) {
            setText(answer.translation);
            setAnswer(null);
        }
    };

    const copy = async () => {
        if (!answer) return;
        await navigator.clipboard?.writeText(answer.translation).catch(() => undefined);
        setCopied(true);
    };

    const label = (id: string) => LANGUAGES.find(x => x.id === id)?.label ?? id;

    return <div className="grid gap-5">
        <PageHead title="Tarjimon" text="Matnni tarjima qiling, ohangni tanlang va nega aynan shunday ekanini bilib oling"/>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
            <div className="grid h-fit gap-5">
                <div className="flex flex-wrap gap-2">
                    {TABS.map((tab, i) => <span key={tab}
                                                className={`flex h-10 items-center gap-2 rounded-full px-4 text-sm font-bold ${i === 0 ? "bg-lime text-navy" : "border border-line text-muted"}`}>
                        {tab}{i > 0 && <Soon compact/>}
                    </span>)}
                </div>

                <Card className="overflow-hidden p-0!">
                    <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3">
                        <select value={source} onChange={e => setSource(e.target.value)} className={selectClass} aria-label="Qaysi tildan">
                            {LANGUAGES.map(x => <option key={x.id} value={x.id}>{x.label}</option>)}
                        </select>
                        <button type="button" onClick={swap} aria-label="Tillarni almashtirish"
                                className="grid size-10 cursor-pointer place-items-center rounded-full border border-line font-bold hover:bg-chip">⇄</button>
                        <select value={target} onChange={e => setTarget(e.target.value)} className={selectClass} aria-label="Qaysi tilga">
                            {LANGUAGES.map(x => <option key={x.id} value={x.id}>{x.label}</option>)}
                        </select>
                        <div className="ml-auto flex gap-1 rounded-full bg-chip p-1">
                            {TONES.map(x => <button key={x.id} type="button" onClick={() => setTone(x.id)}
                                                    className={`cursor-pointer rounded-full px-3 py-1.5 text-sm font-bold ${tone === x.id ? "bg-card text-ink shadow" : "text-muted"}`}>{x.label}</button>)}
                        </div>
                    </div>

                    <div className="grid md:grid-cols-2">
                        <div className="flex min-h-64 flex-col border-line p-5 md:border-r">
                            <textarea value={text} onChange={e => setText(e.target.value.slice(0, LIMIT))}
                                      onKeyDown={e => (e.ctrlKey || e.metaKey) && e.key === "Enter" && translate()}
                                      placeholder={`${label(source)} matnni kiriting…`}
                                      className="min-h-44 flex-1 resize-none bg-transparent text-lg outline-none"/>
                            <div className="mt-3 flex items-center gap-3">
                                <span className="flex-1 text-xs text-muted">{text.length} / {LIMIT}</span>
                                <button type="button" onClick={translate} disabled={busy || !text.trim()} className={primaryButton}>
                                    {busy ? "Tarjima qilinmoqda…" : "Tarjima qilish"}
                                </button>
                            </div>
                        </div>
                        <div className="flex min-h-64 flex-col bg-chip/40 p-5">
                            <p className={`flex-1 text-lg ${answer ? "font-semibold" : "text-muted"}`}>{answer?.translation ?? "Tarjima shu yerda chiqadi"}</p>
                            {answer && <div className="mt-3 flex flex-wrap gap-2">
                                <button type="button" onClick={copy}
                                        className="cursor-pointer rounded-full border border-line px-3 py-1.5 text-sm font-semibold hover:bg-chip">{copied ? "Nusxa olindi ✓" : "Nusxa olish"}</button>
                                {target === "en" && <button type="button" onClick={() => speak(answer.translation)}
                                                            className="cursor-pointer rounded-full border border-line px-3 py-1.5 text-sm font-semibold hover:bg-chip">🔊 Tinglash</button>}
                            </div>}
                        </div>
                    </div>
                </Card>

                <Notice text={error}/>

                {answer?.explanation && <Card className="flex gap-4">
                    <Icon name="bulb" size={44}/>
                    <div>
                        <p className="font-extrabold">Nega shunday?</p>
                        <p className="mt-1 text-sm text-muted">{answer.explanation}</p>
                    </div>
                </Card>}
            </div>

            <div className="grid h-fit gap-5">
                <Card>
                    <CardTitle>Boshqa variantlar</CardTitle>
                    {answer && answer.variants.length > 0 ? <div className="grid gap-2">
                        {answer.variants.map((v, i) => <div key={i} className="rounded-2xl border border-line p-3">
                            <span className="rounded-full bg-chip px-2 py-0.5 text-[11px] font-bold text-muted">{v.label}</span>
                            <p className="mt-2 text-sm font-semibold">{v.text}</p>
                        </div>)}
                    </div> : <p className="text-sm text-muted">Tarjimadan keyin boshqa variantlar ko'rinadi.</p>}
                </Card>
                <Card>
                    <CardTitle>Tarix</CardTitle>
                    {history.length > 0 ? <div className="grid gap-1">
                        {history.slice(0, 8).map(item => <button key={item.id} type="button"
                                                                 onClick={() => {
                                                                     setSource(item.source);
                                                                     setTarget(item.target);
                                                                     setText(item.text);
                                                                     setAnswer({ translation: item.translation, explanation: "", variants: [] });
                                                                 }}
                                                                 className="cursor-pointer rounded-xl px-2 py-2 text-left hover:bg-chip">
                            <p className="truncate text-sm font-semibold">{item.text}</p>
                            <p className="truncate text-xs text-muted">{item.translation}</p>
                        </button>)}
                    </div> : <p className="text-sm text-muted">Hali tarjima qilmadingiz.</p>}
                </Card>
            </div>
        </div>
    </div>;
}
