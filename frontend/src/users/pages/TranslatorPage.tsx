import { useEffect, useRef, useState } from "react";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import { Card, CardTitle, Notice, PageHead } from "../components/Ui";
import { aiErrorText, type TranslateAnswer, type TranslatorItem } from "../me";

const LANGUAGES = [{ id: "uz", label: "O'zbekcha", voice: "uz-UZ" }, { id: "en", label: "Inglizcha", voice: "en-US" }, { id: "ru", label: "Ruscha", voice: "ru-RU" }];
const LIMIT = 5000;

type Recognition = { lang: string; interimResults: boolean; continuous: boolean; start: () => void; stop: () => void; onresult: ((e: any) => void) | null; onerror: ((e: any) => void) | null; onend: (() => void) | null };

const label = (id: string) => LANGUAGES.find(x => x.id === id)?.label ?? id;
const voice = (id: string) => LANGUAGES.find(x => x.id === id)?.voice ?? "en-US";

function say(text: string, lang: string) {
    if (!("speechSynthesis" in window) || !text) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = voice(lang);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
}

export default function TranslatorPage() {
    const [source, setSource] = useState("auto");
    const [target, setTarget] = useState("en");
    const [text, setText] = useState("");
    const [answer, setAnswer] = useState<TranslateAnswer | null>(null);
    const [history, setHistory] = useState<TranslatorItem[]>([]);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [copied, setCopied] = useState(false);
    const [listening, setListening] = useState(false);
    const mic = useRef<Recognition | null>(null);
    const box = useRef<HTMLTextAreaElement>(null);

    const loadHistory = () => api.get<TranslatorItem[]>("/ai/translate/history").then(r => setHistory(r.data)).catch(() => undefined);

    useEffect(() => {
        loadHistory();
        return () => mic.current?.stop();
    }, []);

    const detected = source === "auto" && answer?.detected && answer.detected !== "other" ? answer.detected : null;
    const spoken = source === "auto" ? detected ?? "en" : source;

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
            const { data } = await api.post<TranslateAnswer>("/ai/translate", { text, source, target });
            setAnswer(data);
            loadHistory();
        } catch (e) {
            setError(aiErrorText(e, errorText(e)));
        } finally {
            setBusy(false);
        }
    };

    const pickSource = (id: string) => {
        if (id === target) setTarget(source === "auto" ? (id === "en" ? "uz" : "en") : source);
        setSource(id);
        setAnswer(null);
    };

    const pickTarget = (id: string) => {
        if (id === source) setSource(target);
        setTarget(id);
        setAnswer(null);
    };

    const swap = () => {
        const from = source === "auto" ? detected ?? (target === "en" ? "uz" : "en") : source;
        setSource(target);
        setTarget(from);
        if (answer) setText(answer.translation);
        setAnswer(null);
    };

    const clear = () => {
        setText("");
        setAnswer(null);
        setError("");
        box.current?.focus();
    };

    const copy = async () => {
        if (!answer) return;
        await navigator.clipboard?.writeText(answer.translation).catch(() => undefined);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
    };

    const dictate = () => {
        if (listening) {
            mic.current?.stop();
            return;
        }
        const Ctor = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (!Ctor) {
            setError("Brauzeringiz ovozni tanimaydi. Chrome yoki Edge'da oching.");
            return;
        }
        const rec: Recognition = new Ctor();
        rec.lang = voice(spoken);
        rec.interimResults = false;
        rec.continuous = false;
        rec.onresult = event => {
            const heard = Array.from(event.results as ArrayLike<ArrayLike<{ transcript: string }>>).map(r => r[0].transcript).join(" ");
            setText(prev => `${prev ? `${prev.trimEnd()} ` : ""}${heard}`.slice(0, LIMIT));
            setAnswer(null);
        };
        rec.onerror = event => setError(event.error === "not-allowed" ? "Mikrofonga ruxsat bering." : "Ovoz eshitilmadi, yana urinib ko'ring.");
        rec.onend = () => setListening(false);
        mic.current = rec;
        setError("");
        setListening(true);
        rec.start();
    };

    return <div className="grid gap-5">
        <PageHead title="Tarjimon" text="O'zbekcha, inglizcha va ruscha matnlarni tarjima qiling — izoh va boshqa variantlari bilan"/>

        <div className="grid gap-5">
            <div className="grid min-w-0 gap-5">
                <Card className="overflow-hidden p-0!">
                    <div className="grid grid-cols-[1fr_auto_1fr] items-center border-b border-line">
                        <LanguageTabs value={source} onChange={pickSource} items={[{ id: "auto", label: detected ? `${label(detected)} (aniqlandi)` : "Tilni aniqlash" }, ...LANGUAGES]}/>
                        <button type="button" onClick={swap} aria-label="Tillarni almashtirish" title="Tillarni almashtirish"
                                className="mx-1 grid size-11 cursor-pointer place-items-center rounded-full text-xl transition hover:bg-chip">⇄</button>
                        <LanguageTabs value={target} onChange={pickTarget} items={LANGUAGES}/>
                    </div>

                    <div className="grid md:grid-cols-2">
                        <div className="relative flex min-h-72 flex-col border-line md:border-r">
                            <textarea ref={box} value={text} autoFocus
                                      onChange={e => {
                                          setText(e.target.value.slice(0, LIMIT));
                                          if (answer) setAnswer(null);
                                      }}
                                      onKeyDown={e => {
                                          if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                                              e.preventDefault();
                                              void translate();
                                          }
                                      }}
                                      placeholder="Matnni kiriting"
                                      aria-label="Tarjima qilinadigan matn"
                                      className="min-h-52 flex-1 resize-none bg-transparent px-6 pt-5 pr-14 text-2xl leading-snug outline-none placeholder:text-muted"/>
                            {text && <button type="button" onClick={clear} aria-label="Matnni tozalash" title="Tozalash"
                                             className="absolute top-4 right-4 grid size-9 cursor-pointer place-items-center rounded-full text-xl text-muted transition hover:bg-chip hover:text-ink">×</button>}
                            <div className="flex items-center gap-1 px-3 pb-3">
                                <ToolButton label={listening ? "To'xtatish" : "Ovoz bilan yozish"} onClick={dictate} active={listening}>🎤</ToolButton>
                                {text && <ToolButton label="Tinglash" onClick={() => say(text, spoken)}>🔊</ToolButton>}
                                <span className="ml-auto px-2 text-xs text-muted">{text.length.toLocaleString("uz")} / {LIMIT.toLocaleString("uz")}</span>
                                <button type="button" onClick={translate} disabled={busy || !text.trim()} title="Ctrl + Enter"
                                        className="flex h-10 cursor-pointer items-center gap-2 rounded-full bg-lime px-5 text-sm font-extrabold text-navy transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50">
                                    {busy ? "Tarjima qilinmoqda…" : "Tarjima qilish"}
                                </button>
                            </div>
                        </div>

                        <div className="flex min-h-72 flex-col bg-chip/50" aria-live="polite">
                            <div className="flex-1 px-6 pt-5 pb-3">
                                {busy
                                    ? <div className="flex flex-col gap-3 pt-2">
                                        <span className="h-5 w-4/5 animate-pulse rounded-full bg-line"/>
                                        <span className="h-5 w-3/5 animate-pulse rounded-full bg-line"/>
                                        <span className="h-5 w-2/5 animate-pulse rounded-full bg-line"/>
                                    </div>
                                    : answer
                                        ? <p className="text-2xl leading-snug break-words whitespace-pre-wrap">{answer.translation}</p>
                                        : <p className="text-2xl text-muted">Tarjima</p>}
                            </div>
                            {answer && !busy && <div className="flex items-center gap-1 px-3 pb-3">
                                <ToolButton label="Tinglash" onClick={() => say(answer.translation, target)}>🔊</ToolButton>
                                <ToolButton label={copied ? "Nusxa olindi" : "Nusxa olish"} onClick={copy}>{copied ? "✓" : "⧉"}</ToolButton>
                                {copied && <span className="text-xs font-bold text-muted">Nusxa olindi</span>}
                            </div>}
                        </div>
                    </div>
                </Card>

                <Notice text={error}/>

                {answer && !busy && (answer.variants.length > 0 || answer.explanation) && <div className="grid gap-5 lg:grid-cols-2">
                    {answer.variants.length > 0 && <Card>
                        <CardTitle>Boshqa variantlar</CardTitle>
                        <div className="grid gap-2">
                            {answer.variants.map((v, i) => <button key={i} type="button" onClick={() => setAnswer({ ...answer, translation: v.text })}
                                                                   title="Asosiy tarjima qilish"
                                                                   className="cursor-pointer rounded-2xl border border-line p-3 text-left transition hover:border-lime hover:bg-chip">
                                <span className="rounded-full bg-chip px-2 py-0.5 text-[11px] font-bold text-muted">{v.label}</span>
                                <p className="mt-2 font-semibold">{v.text}</p>
                            </button>)}
                        </div>
                    </Card>}
                    {answer.explanation && <Card className="flex gap-4">
                        <Icon name="bulb" size={44}/>
                        <div>
                            <p className="font-extrabold">Nega shunday tarjima qilindi?</p>
                            <p className="mt-1 text-sm text-muted">{answer.explanation}</p>
                        </div>
                    </Card>}
                </div>}
            </div>

            <Card>
                <CardTitle>Tarix</CardTitle>
                {history.length > 0 ? <div className="grid gap-1 sm:grid-cols-2 xl:grid-cols-3">
                    {history.slice(0, 10).map(item => <button key={item.id} type="button"
                                                              onClick={() => {
                                                                  setSource(item.source);
                                                                  setTarget(item.target);
                                                                  setText(item.text);
                                                                  setAnswer({ translation: item.translation, explanation: "", variants: [] });
                                                              }}
                                                              className="cursor-pointer rounded-xl px-2 py-2 text-left hover:bg-chip">
                        <p className="text-[11px] font-bold text-muted uppercase">{label(item.source)} → {label(item.target)}</p>
                        <p className="truncate text-sm font-semibold">{item.text}</p>
                        <p className="truncate text-xs text-muted">{item.translation}</p>
                    </button>)}
                </div> : <p className="text-sm text-muted">Hali tarjima qilmadingiz.</p>}
            </Card>
        </div>
    </div>;
}

function LanguageTabs({ value, onChange, items }: { value: string; onChange: (id: string) => void; items: { id: string; label: string }[] }) {
    return <div className="flex min-w-0 overflow-x-auto">
        {items.map(x => <button key={x.id} type="button" onClick={() => onChange(x.id)} aria-pressed={value === x.id}
                                className={`relative h-14 shrink-0 cursor-pointer px-3 text-sm sm:px-4 font-bold whitespace-nowrap transition hover:bg-chip ${value === x.id ? "text-ink" : "text-muted"}`}>
            {x.label}
            {value === x.id && <span className="absolute inset-x-3 bottom-0 h-[3px] rounded-t-full bg-lime"/>}
        </button>)}
    </div>;
}

function ToolButton({ label, onClick, active = false, children }: { label: string; onClick: () => void; active?: boolean; children: string }) {
    return <button type="button" onClick={onClick} aria-label={label} title={label}
                   className={`grid size-10 cursor-pointer place-items-center rounded-full text-lg transition ${active ? "animate-pulse bg-rose-500/15 text-rose-600" : "hover:bg-chip"}`}>
        {children}
    </button>;
}
