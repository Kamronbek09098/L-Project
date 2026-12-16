import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import { Empty, Failure, Loading } from "../components/State";
import { Bar, Card, CardTitle, PageHead } from "../components/Ui";
import { CONTENT_LABEL, type ContentItem, type ContentType } from "../me";

const FILTERS: { id: ContentType | ""; label: string }[] = [
    { id: "", label: "Hammasi" },
    { id: "podcast", label: "Podkast" },
    { id: "video", label: "Video" },
    { id: "article", label: "Maqola" },
    { id: "book", label: "Kitob" },
];

const zone = (value: number) => value >= 80 && value <= 95 ? "text-lime" : value > 95 ? "text-sky-400" : "text-orange-400";

export default function ContentPage() {
    const [filter, setFilter] = useState<ContentType | "">("");
    const [items, setItems] = useState<ContentItem[] | null>(null);
    const [error, setError] = useState("");

    useEffect(() => {
        setError("");
        api.get<ContentItem[]>("/content", { params: filter ? { type: filter } : {} }).then(r => setItems(r.data)).catch(e => setError(errorText(e)));
    }, [filter]);

    if (error) return <Failure text={error} retry={() => setFilter(filter)}/>;
    if (!items) return <Loading/>;

    const hero = items.find(x => x.featured) ?? items[0];
    const rest = items.filter(x => x !== hero);
    const going = items.filter(x => x.progress > 0 && x.progress < 100);

    return <div className="grid gap-5">
        <PageHead title="Kontent kutubxonasi" text="Darajangizga mos podkast, video, maqola va kitoblar — har birida tanish so'zlar foizi"/>

        <div className="flex flex-wrap gap-2">
            {FILTERS.map(x => <button key={x.id} type="button" onClick={() => setFilter(x.id)}
                                      className={`h-10 cursor-pointer rounded-full px-4 text-sm font-bold ${filter === x.id ? "bg-lime text-navy" : "border border-line text-muted hover:bg-chip"}`}>{x.label}</button>)}
        </div>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
            <div className="grid h-fit gap-5">
                {!hero && <Empty icon="film" title="Bu turda kontent yo'q"/>}
                {hero && <Link to={`/content/${hero.id}`}
                               className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#0F5E73] via-[#1D3F8F] to-[#4B3BE0] p-6 text-white transition hover:brightness-110 md:p-8">
                    <Icon name={hero.icon} size={150} className="absolute -right-2 -bottom-4 opacity-90"/>
                    <p className="text-xs font-extrabold tracking-wider text-white/80 uppercase">{CONTENT_LABEL[hero.type]} · {hero.level} · {hero.minutes} daqiqa</p>
                    <h2 className="mt-2 max-w-lg text-[30px] leading-tight font-extrabold">{hero.title}</h2>
                    <p className="mt-2 font-bold text-lime">{hero.familiarity}% bilasiz</p>
                    <span className="relative mt-5 inline-flex h-11 items-center rounded-2xl bg-white px-6 font-extrabold text-navy">{hero.type === "podcast" ? "Tinglash" : hero.type === "video" ? "Ko'rish" : "O'qish"}</span>
                </Link>}

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {rest.map(x => <Link key={x.id} to={`/content/${x.id}`} className="flex flex-col rounded-[22px] border border-line bg-card p-5 transition hover:-translate-y-0.5 hover:border-lime">
                        <div className="flex items-start gap-3">
                            <Icon name={x.icon} size={48}/>
                            <span className="ml-auto rounded-full bg-chip px-2 py-0.5 text-[11px] font-bold text-muted">{CONTENT_LABEL[x.type]}</span>
                        </div>
                        <p className="mt-4 flex-1 font-extrabold">{x.title}</p>
                        <p className="mt-2 text-sm text-muted">{x.level} · {x.minutes} daq · <b className={zone(x.familiarity)}>{x.familiarity}% tanish</b></p>
                        {x.progress > 0 && <div className="mt-3"><Bar value={x.progress}/></div>}
                    </Link>)}
                </div>
            </div>

            <div className="grid h-fit gap-5">
                <Card>
                    <CardTitle>Eng yaxshi zona: 80–95%</CardTitle>
                    <p className="text-sm text-muted">Matndagi so'zlarning 80–95% ini bilsangiz, yangi so'zlarni kontekstdan tez o'rganasiz. Undan pasti — qiyin, yuqorisi — juda oson.</p>
                    <div className="mt-4 flex gap-1 text-[11px] font-bold">
                        <span className="flex-[8] rounded-full bg-orange-400/30 py-1 text-center">&lt;80</span>
                        <span className="flex-[15] rounded-full bg-lime/40 py-1 text-center">80–95</span>
                        <span className="flex-[5] rounded-full bg-sky-400/30 py-1 text-center">95+</span>
                    </div>
                </Card>
                <Card>
                    <CardTitle>Davom eting</CardTitle>
                    {going.length === 0 && <p className="text-sm text-muted">Boshlagan kontentlaringiz shu yerda turadi.</p>}
                    <div className="grid gap-3">
                        {going.map(x => <Link key={x.id} to={`/content/${x.id}`} className="flex items-center gap-3 rounded-xl p-1 hover:bg-chip">
                            <Icon name={x.icon} size={36}/>
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-bold">{x.title}</span>
                                <span className="mt-1.5 block"><Bar value={x.progress}/></span>
                            </span>
                            <span className="text-xs font-bold text-muted">{x.progress}%</span>
                        </Link>)}
                    </div>
                </Card>
            </div>
        </div>
    </div>;
}
