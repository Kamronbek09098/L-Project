import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, errorText } from "../api";
import { primaryButton } from "../components/Modal";
import { Empty, Failure, Loading } from "../components/State";
import { Bar, Card, CardTitle, Notice, PageHead } from "../components/Ui";
import { MISTAKE_LABEL, type MistakeCategory, type MistakeList } from "../me";

const FILTERS: { id: MistakeCategory | ""; label: string }[] = [
    { id: "", label: "Hammasi" },
    { id: "grammar", label: "Grammatika" },
    { id: "vocabulary", label: "Lug'at" },
    { id: "pronunciation", label: "Talaffuz" },
];

const LOOK: Record<MistakeCategory, string> = { grammar: "bg-violet", vocabulary: "bg-lime", pronunciation: "bg-sky-400" };

export default function MistakesPage() {
    const [filter, setFilter] = useState<MistakeCategory | "">("");
    const [data, setData] = useState<MistakeList | null>(null);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [round, setRound] = useState(0);

    useEffect(() => {
        let active = true;
        setError("");
        api.get<MistakeList>("/mistakes/get-all", { params: filter ? { category: filter } : {} })
            .then(r => active && setData(r.data))
            .catch(e => active && setError(errorText(e)));
        return () => {
            active = false;
        };
    }, [filter, round]);

    const toggle = async (id: number, fixed: boolean) => {
        setNotice("");
        try {
            await api.patch(`/mistakes/${id}`, { fixed });
            setRound(x => x + 1);
        } catch (e) {
            setNotice(errorText(e));
        }
    };

    if (error) return <Failure text={error} retry={() => setRound(x => x + 1)}/>;
    if (!data) return <Loading/>;

    const top = Math.max(1, ...data.byCategory.map(x => x.count));

    return <div className="grid gap-5">
        <PageHead title="Xatolarim"
                  text={`Barcha mashqlardan yig'ilgan ${data.total} ta xato · ${data.fixed} tasi tuzatildi`}
                  right={<Link to="/ai" className={primaryButton}>Xatolar ustida ishlash</Link>}/>

        <div className="flex flex-wrap gap-2">
            {FILTERS.map(x => <button key={x.id} type="button" onClick={() => setFilter(x.id)}
                                      className={`h-10 cursor-pointer rounded-full px-4 text-sm font-bold ${filter === x.id ? "bg-lime text-navy" : "border border-line text-muted hover:bg-chip"}`}>{x.label}</button>)}
        </div>

        <Notice text={notice}/>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
            <div className="grid h-fit gap-3">
                {data.items.length === 0 && <Empty icon="check" title="Xato yo'q"
                                                   text="AI Yor bilan suhbatlashing: xatolaringiz shu yerga avtomatik yig'iladi."/>}
                {data.items.map(m => <Card key={m.id} className={m.fixed ? "opacity-60" : ""}>
                    <div className="mb-3 flex items-center gap-2 text-xs">
                        <span className="rounded-full bg-chip px-2 py-0.5 font-bold text-muted">{MISTAKE_LABEL[m.category]}</span>
                        <span className="flex-1 truncate text-muted">{m.source}</span>
                        <span className="font-extrabold text-orange-500">×{m.count}</span>
                    </div>
                    <p className="text-rose-500"><span className="mr-2 font-extrabold">✗</span><span className="line-through">{m.wrong}</span></p>
                    <p className="mt-1 font-semibold text-emerald-500"><span className="mr-2 font-extrabold">✓</span>{m.correct}</p>
                    {m.note && <p className="mt-2 text-sm text-muted">{m.note}</p>}
                    <button type="button" onClick={() => toggle(m.id, !m.fixed)}
                            className="mt-3 cursor-pointer text-sm font-bold text-lime">{m.fixed ? "Qayta ochish" : "Tuzatdim ✓"}</button>
                </Card>)}
            </div>

            <Card className="h-fit">
                <CardTitle>Eng ko'p uchraydigan</CardTitle>
                <div className="grid gap-4">
                    {data.byCategory.map(x => <div key={x.category}>
                        <div className="mb-1.5 flex text-sm"><span className="flex-1 text-muted">{MISTAKE_LABEL[x.category]}</span><b>{x.count}</b></div>
                        <Bar value={(x.count / top) * 100} className={LOOK[x.category]}/>
                    </div>)}
                </div>
            </Card>
        </div>
    </div>;
}
