import { useEffect, useRef, useState } from "react";
import Icon from "../components/Icon";
import { ghostButton, primaryButton } from "../components/Modal";
import { Bar, Card, CardTitle, Notice, PageHead } from "../components/Ui";
import { awardXp, today } from "../me";

const SENTENCES = [
    { en: "Could I get a small coffee, please?", uz: "Kichik kofe olsam bo'ladimi?" },
    { en: "I have a reservation under the name Karimov.", uz: "Karimov nomiga bron qilganman." },
    { en: "Where is the boarding gate for my flight?", uz: "Reysimning chiqish darvozasi qayerda?" },
    { en: "I've been learning English for two years.", uz: "Ikki yildan beri ingliz tilini o'rganyapman." },
    { en: "Would you mind repeating that more slowly?", uz: "Sekinroq takrorlab yuborsangiz?" },
    { en: "The weather is lovely today, isn't it?", uz: "Bugun havo ajoyib, shunday emasmi?" },
    { en: "I think this is a good opportunity for me.", uz: "Menimcha, bu men uchun yaxshi imkoniyat." },
    { en: "If it rains tomorrow, we will stay at home.", uz: "Ertaga yomg'ir yog'sa, uyda qolamiz." },
];

const SOUNDS = [
    { ipa: "/θ/", title: "think · three", tip: "Til uchini old tishlar orasiga qo'ying va havoni sekin chiqaring. «s» yoki «t» emas.", words: ["think", "three", "thank", "bath"] },
    { ipa: "/w/", title: "west · wine", tip: "Lablarni yumaloqlab oldinga cho'zing, tishlar labga tegmasin. «v» bilan adashtirmang.", words: ["west", "wine", "water", "window"] },
    { ipa: "/æ/", title: "bad · cat", tip: "Og'izni keng oching, jag' pastga tushadi — «e» va «a» orasidagi ochiq tovush.", words: ["bad", "cat", "black", "apple"] },
    { ipa: "/ɡ/", title: "go · bag", tip: "Tilning orqa qismi tanglayga tegadi, ovoz paychalari titraydi. So'z oxirida ham «k» ga aylanmasin.", words: ["go", "bag", "big", "dog"] },
    { ipa: "/ŋ/", title: "sing · long", tip: "Til orqasi yumshoq tanglayga tegib turadi, havo burundan chiqadi. Oxirida «g» eshitilmaydi.", words: ["sing", "long", "morning", "thing"] },
];

type Scores = { accuracy: number; fluency: number; stress: number; heard: string };
type Week = Record<string, number[]>;

const WEEK_KEY = "tilyor.speaking";
const words = (text: string) => text.toLowerCase().replace(/[^a-z' ]/g, " ").split(/\s+/).filter(Boolean);

type Recognition = { lang: string; interimResults: boolean; maxAlternatives: number; start: () => void; stop: () => void; onresult: ((e: any) => void) | null; onerror: ((e: any) => void) | null; onend: (() => void) | null };

function recognizer(): Recognition | null {
    const Ctor = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    return Ctor ? new Ctor() : null;
}

function say(text: string, rate = 1) {
    if (!("speechSynthesis" in window)) return;
    const voice = new SpeechSynthesisUtterance(text);
    voice.lang = "en-GB";
    voice.rate = rate;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(voice);
}

function readWeek(): Week {
    try {
        return JSON.parse(localStorage.getItem(WEEK_KEY) || "{}");
    } catch {
        return {};
    }
}

export default function SpeakingPage() {
    const [tab, setTab] = useState<"shadow" | "lab">("shadow");
    const [index, setIndex] = useState(0);
    const [sound, setSound] = useState(0);
    const [listening, setListening] = useState(false);
    const [scores, setScores] = useState<Scores | null>(null);
    const [notice, setNotice] = useState("");
    const [week, setWeek] = useState<Week>(readWeek);
    const started = useRef(0);
    const active = useRef<Recognition | null>(null);

    const target = tab === "shadow" ? SENTENCES[index].en : SOUNDS[sound].words.join(", ");

    useEffect(() => () => active.current?.stop(), []);

    const record = () => {
        if (listening) {
            active.current?.stop();
            return;
        }
        const rec = recognizer();
        if (!rec) {
            setNotice("Brauzeringiz nutqni tanimaydi. Chrome yoki Edge'da oching.");
            return;
        }
        setNotice("");
        setScores(null);
        rec.lang = "en-US";
        rec.interimResults = false;
        rec.maxAlternatives = 1;
        rec.onresult = event => {
            const result = event.results[0][0];
            const heard: string = result.transcript;
            const expected = words(target);
            const said = words(heard);
            const hit = expected.filter(w => said.includes(w)).length;
            const seconds = (Date.now() - started.current) / 1000;
            const pace = said.length / Math.max(1, seconds);
            const accuracy = Math.round((hit / expected.length) * 100);
            const fluency = Math.round(Math.max(20, Math.min(100, (pace / 2.2) * 100)));
            const stress = Math.round(Math.max(20, Math.min(100, (result.confidence || 0.7) * 100)));
            setScores({ accuracy, fluency, stress, heard });
            const day = today();
            const next = { ...readWeek(), [day]: [...(readWeek()[day] ?? []), accuracy] };
            localStorage.setItem(WEEK_KEY, JSON.stringify(next));
            setWeek(next);
            if (accuracy >= 80) awardXp(2, "game", "speaking").catch(() => undefined);
        };
        rec.onerror = event => setNotice(event.error === "not-allowed" ? "Mikrofonga ruxsat bering." : "Ovoz eshitilmadi, yana urinib ko'ring.");
        rec.onend = () => setListening(false);
        active.current = rec;
        started.current = Date.now();
        setListening(true);
        rec.start();
    };

    const days = [...Array(7)].map((_, i) => {
        const date = new Date();
        date.setDate(date.getDate() - (6 - i));
        const key = date.toLocaleDateString("sv-SE", { timeZone: "Asia/Tashkent" });
        const list = week[key] ?? [];
        return { key, label: ["Ya", "Du", "Se", "Ch", "Pa", "Ju", "Sh"][date.getDay()], value: list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : 0, count: list.length };
    });
    const attempts = days.reduce((sum, x) => sum + x.count, 0);

    return <div className="grid gap-5">
        <PageHead title="Gapirish va talaffuz" text="Namunani tinglang, takrorlang va natijani darhol ko'ring"/>

        <div className="flex w-fit gap-1 rounded-full bg-chip p-1">
            {([["shadow", "Soya mashqi"], ["lab", "Tovush laboratoriyasi"]] as const).map(([id, label]) =>
                <button key={id} type="button" onClick={() => { setTab(id); setScores(null); }}
                        className={`h-10 cursor-pointer rounded-full px-5 text-sm font-bold ${tab === id ? "bg-lime text-navy" : "text-muted"}`}>{label}</button>)}
        </div>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
            <div className="grid h-fit gap-5">
                <Card className="p-6 md:p-8">
                    {tab === "shadow" ? <>
                        <p className="text-xs font-extrabold tracking-wider text-muted uppercase">{index + 1} / {SENTENCES.length} · Tinglang va takrorlang</p>
                        <p className="mt-4 text-[28px] leading-snug font-bold">{SENTENCES[index].en}</p>
                        <p className="mt-2 text-muted">{SENTENCES[index].uz}</p>
                    </> : <>
                        <p className="text-xs font-extrabold tracking-wider text-muted uppercase">Tovush {SOUNDS[sound].ipa} · so'zlarni ketma-ket ayting</p>
                        <p className="mt-4 text-[28px] leading-snug font-bold">{SOUNDS[sound].words.join(" · ")}</p>
                    </>}
                    <div className="mt-6 flex flex-wrap items-center gap-3">
                        <button type="button" onClick={() => say(target)} className={ghostButton}><Icon name="headphones" size={20}/>Namuna</button>
                        <button type="button" onClick={() => say(target, 0.6)} className={ghostButton}>Sekin</button>
                        <button type="button" onClick={record}
                                className={`${primaryButton} ${listening ? "animate-pulse bg-rose-500 text-white" : ""}`}>
                            <Icon name="mic" size={20}/>{listening ? "To'xtatish" : "Gapirish"}
                        </button>
                        {tab === "shadow" && <button type="button" onClick={() => { setIndex((index + 1) % SENTENCES.length); setScores(null); }}
                                                     className="ml-auto cursor-pointer text-sm font-bold text-lime">Keyingi gap →</button>}
                    </div>
                    {scores && <p className="mt-4 rounded-2xl bg-chip px-4 py-3 text-sm"><span className="text-muted">Eshitildi: </span><b>{scores.heard}</b></p>}
                    <div className="mt-4"><Notice text={notice}/></div>
                </Card>

                <div className="grid gap-4 sm:grid-cols-3">
                    {([["Aniqlik", scores?.accuracy, "bg-lime"], ["Ravonlik", scores?.fluency, "bg-violet"], ["Urg'u", scores?.stress, "bg-sky-400"]] as const).map(([label, value, look]) =>
                        <Card key={label}>
                            <p className="text-sm text-muted">{label}</p>
                            <p className="mt-1 text-[32px] font-extrabold">{value !== undefined ? `${value}%` : "—"}</p>
                            <div className="mt-2"><Bar value={value ?? 0} className={look}/></div>
                        </Card>)}
                </div>
            </div>

            <div className="grid h-fit gap-5">
                <Card>
                    <CardTitle>Og'iz holati: {SOUNDS[sound].ipa}</CardTitle>
                    <p className="text-sm text-muted">{SOUNDS[sound].tip}</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                        {SOUNDS.map((x, i) => <button key={x.ipa} type="button" onClick={() => { setSound(i); setTab("lab"); setScores(null); }}
                                                      className={`h-9 cursor-pointer rounded-full px-3 text-sm font-bold ${i === sound ? "bg-lime text-navy" : "bg-chip hover:brightness-110"}`}>{x.ipa}</button>)}
                    </div>
                </Card>
                <Card>
                    <CardTitle right={<span className="text-xs text-muted">{attempts} urinish</span>}>Haftalik natija</CardTitle>
                    <div className="flex h-32 items-end gap-2">
                        {days.map(x => <div key={x.key} className="flex flex-1 flex-col items-center gap-1.5">
                            <div className="flex w-full flex-1 items-end rounded-lg bg-chip">
                                <div className="w-full rounded-lg bg-lime transition-all" style={{ height: `${x.value}%` }} title={`${x.value}%`}/>
                            </div>
                            <span className="text-[11px] text-muted">{x.label}</span>
                        </div>)}
                    </div>
                </Card>
            </div>
        </div>
    </div>;
}
