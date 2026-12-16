import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import { ghostButton, primaryButton } from "../components/Modal";
import { Failure, Loading } from "../components/State";
import { Bar, Card, PageHead } from "../components/Ui";
import { CONTENT_LABEL, type ContentFull, type ContentWord } from "../me";
import { speak } from "./ReviewPage";

// Aqlli o'quvchi: matndagi muhim so'zlar ajratilgan, bosilsa tarjimasi chiqadi
export default function ReaderPage() {
    const { id } = useParams();
    const [item, setItem] = useState<ContentFull | null>(null);
    const [selected, setSelected] = useState<ContentWord | null>(null);
    const [reading, setReading] = useState(false);
    const [progress, setProgress] = useState(0);
    const [error, setError] = useState("");
    const sent = useRef(0);

    useEffect(() => {
        setItem(null);
        api.get<ContentFull>(`/content/${id}`).then(r => {
            setItem(r.data);
            setSelected(r.data.words[0] ?? null);
            setProgress(r.data.progress);
            sent.current = r.data.progress;
        }).catch(e => setError(errorText(e)));
        return () => window.speechSynthesis?.cancel();
    }, [id]);

    const save = (percent: number) => {
        if (percent <= sent.current) return;
        sent.current = percent;
        setProgress(percent);
        api.patch(`/content/${id}/progress`, { percent }).then(() => percent === 100 && window.dispatchEvent(new Event("tilyor:me"))).catch(() => undefined);
    };

    useEffect(() => {
        const scroll = () => {
            const max = document.documentElement.scrollHeight - window.innerHeight;
            if (max > 0) save(Math.min(95, Math.round((window.scrollY / max) * 100)));
        };
        window.addEventListener("scroll", scroll, { passive: true });
        return () => window.removeEventListener("scroll", scroll);
    });

    // Matnni bo'laklarga ajratib, muhim so'zlarni belgilaymiz
    const parts = useMemo(() => {
        if (!item) return [];
        const keys = [...item.words].sort((a, b) => b.word.length - a.word.length);
        const pattern = new RegExp(`(${keys.map(k => k.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "s?").join("|")})`, "gi");
        return item.body.split(pattern).map(text => ({ text, word: keys.find(k => text.toLowerCase().replace(/s$/, "") === k.word.toLowerCase() || text.toLowerCase() === k.word.toLowerCase()) ?? null }));
    }, [item]);

    const listen = () => {
        if (!item || !("speechSynthesis" in window)) return;
        if (reading) {
            window.speechSynthesis.cancel();
            setReading(false);
            return;
        }
        const voice = new SpeechSynthesisUtterance(item.body);
        voice.lang = "en-GB";
        voice.rate = 0.9;
        voice.onend = () => setReading(false);
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(voice);
        setReading(true);
    };

    if (error) return <Failure text={error}/>;
    if (!item) return <Loading/>;

    return <div className="grid gap-5">
        <Link to="/content" className="text-sm font-bold text-muted hover:text-ink">← Kontent kutubxonasi</Link>
        <PageHead title={item.title} text={`${CONTENT_LABEL[item.type]} · ${item.level} · ${item.minutes} daqiqa · ${item.familiarity}% tanish so'zlar`}
                  right={<button type="button" onClick={listen} className={ghostButton}><Icon name="headphones" size={20}/>{reading ? "To'xtatish" : "Ovozli o'qish"}</button>}/>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
            <div className="grid h-fit gap-5">
                <Card className="p-6 md:p-8">
                    <p className="text-lg leading-[1.75]">
                        {parts.map((part, i) => part.word
                            ? <button key={i} type="button" onClick={() => setSelected(part.word)}
                                      className={`cursor-pointer rounded-md px-0.5 font-semibold underline decoration-dotted underline-offset-4 ${selected?.word === part.word.word ? "bg-lime text-navy" : "bg-lime/15 text-lime"}`}>{part.text}</button>
                            : <Fragment key={i}>{part.text}</Fragment>)}
                    </p>
                </Card>
                <Card className="flex flex-wrap items-center gap-4">
                    <div className="min-w-48 flex-1">
                        <p className="mb-2 text-sm text-muted">O'qildi: {progress}%</p>
                        <Bar value={progress}/>
                    </div>
                    <button type="button" onClick={() => save(100)} disabled={progress === 100} className={primaryButton}>{progress === 100 ? "Tugatildi ✓" : "Tugatdim · +5 XP"}</button>
                </Card>
            </div>

            <div className="grid h-fit gap-5 xl:sticky xl:top-24">
                {selected && <Card>
                    <p className="text-xs font-extrabold tracking-wider text-muted uppercase">Tanlangan so'z</p>
                    <div className="mt-2 flex items-center gap-2">
                        <p className="text-[32px] leading-tight font-extrabold">{selected.word}</p>
                        <button type="button" onClick={() => speak(selected.word)} aria-label="Tinglash" className="cursor-pointer text-xl">🔊</button>
                    </div>
                    <p className="text-muted">{selected.ipa}</p>
                    <span className="mt-2 inline-block rounded-full bg-chip px-2 py-0.5 text-xs font-bold text-muted">{selected.pos} · {selected.level}</span>
                    <p className="mt-3 text-lg font-bold">{selected.uz}</p>
                    <p className="mt-1 text-sm text-muted italic">{selected.example}</p>
                    <Link to={`/words?search=${encodeURIComponent(selected.word)}`} className={`${primaryButton} mt-4`}>So'zlarimga qo'shish</Link>
                    <Link to={`/words?search=${encodeURIComponent(selected.word)}`} className="mt-3 block text-sm font-bold text-lime">Lug'atda to'liq ochish →</Link>
                </Card>}
                <Card>
                    <p className="font-extrabold">Bu {CONTENT_LABEL[item.type].toLowerCase()}dagi yangi so'zlar</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                        {item.words.map(w => <button key={w.word} type="button" onClick={() => setSelected(w)}
                                                     className={`cursor-pointer rounded-full px-3 py-1.5 text-sm font-semibold ${selected?.word === w.word ? "bg-lime text-navy" : "bg-chip hover:brightness-110"}`}>{w.word}</button>)}
                    </div>
                </Card>
            </div>
        </div>
    </div>;
}
