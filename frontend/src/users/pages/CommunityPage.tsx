import { type FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, errorText } from "../api";
import Icon from "../components/Icon";
import { primaryButton } from "../components/Modal";
import { Empty, Failure, Loading } from "../components/State";
import { Avatar, Card, CardTitle, Notice, PageHead } from "../components/Ui";
import { ago, fullName, type Group, number, type Partner, type Post, type PostComment, type PostType } from "../me";

type Tab = "" | PostType | "partners";

const TABS: { id: Tab; label: string }[] = [
    { id: "", label: "Hammasi" },
    { id: "check", label: "Tekshiruv" },
    { id: "question", label: "Savollar" },
    { id: "partners", label: "Suhbatdosh" },
];

const TYPE_LABEL: Record<PostType, string> = { check: "Tekshiruv", question: "Savol" };

function Comments({ post, onCount }: { post: Post; onCount: (count: number) => void }) {
    const [items, setItems] = useState<PostComment[] | null>(null);
    const [text, setText] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        api.get<PostComment[]>(`/community/posts/${post.id}/comments`).then(r => setItems(r.data)).catch(e => setError(errorText(e)));
    }, [post.id]);

    const send = async (event: FormEvent) => {
        event.preventDefault();
        if (!text.trim()) return;
        try {
            await api.post(`/community/posts/${post.id}/comments`, { text });
            setText("");
            const { data } = await api.get<PostComment[]>(`/community/posts/${post.id}/comments`);
            setItems(data);
            onCount(data.length);
        } catch (e) {
            setError(errorText(e));
        }
    };

    return <div className="mt-4 grid gap-3 border-t border-line pt-4">
        {items?.map(c => <div key={c.id} className="flex gap-3">
            <Avatar user={c.user} size={30}/>
            <div className="min-w-0 flex-1 rounded-2xl bg-chip px-3 py-2 text-sm">
                <b>{fullName(c.user)}</b> <span className="text-xs text-muted">· {ago(c.createdAt)}</span>
                <p className="mt-0.5">{c.text}</p>
            </div>
        </div>)}
        <Notice text={error}/>
        <form onSubmit={send} className="flex gap-2">
            <input value={text} onChange={e => setText(e.target.value)} maxLength={500}
                   placeholder={post.type === "check" ? "To'g'ri variantni yozing…" : "Javob yozing…"}
                   className="h-10 min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 text-sm outline-none focus:border-lime"/>
            <button type="submit" disabled={!text.trim()} className="h-10 cursor-pointer rounded-xl bg-lime px-4 text-sm font-extrabold text-navy disabled:opacity-50">Yuborish</button>
        </form>
    </div>;
}

function PostCard({ post, change }: { post: Post; change: (post: Post) => void }) {
    const [open, setOpen] = useState(false);
    const like = async () => {
        const { data } = await api.post<{ likes: number; liked: boolean }>(`/community/posts/${post.id}/like`);
        change({ ...post, ...data });
    };
    return <Card>
        <div className="flex items-center gap-3">
            <Link to={`/u/${post.user.username}`}><Avatar user={post.user} size={40}/></Link>
            <div className="min-w-0 flex-1">
                <Link to={`/u/${post.user.username}`} className="font-extrabold hover:underline">{fullName(post.user)}</Link>
                <p className="text-xs text-muted">{post.level ? `${post.level} · ` : ""}{ago(post.createdAt)} · {TYPE_LABEL[post.type]}</p>
            </div>
        </div>
        <p className="mt-3 text-[17px] font-semibold">{post.text}</p>
        <div className="mt-4 flex items-center gap-5 text-sm font-bold text-muted">
            <button type="button" onClick={like} className={`cursor-pointer ${post.liked ? "text-rose-500" : "hover:text-ink"}`}>{post.liked ? "♥" : "♡"} {post.likes}</button>
            <button type="button" onClick={() => setOpen(!open)} className="cursor-pointer hover:text-ink">{post.comments} izoh</button>
        </div>
        {open && <Comments post={post} onCount={comments => change({ ...post, comments })}/>}
    </Card>;
}

export default function CommunityPage() {
    const [tab, setTab] = useState<Tab>("");
    const [posts, setPosts] = useState<Post[] | null>(null);
    const [partners, setPartners] = useState<Partner[]>([]);
    const [groups, setGroups] = useState<Group[]>([]);
    const [text, setText] = useState("");
    const [type, setType] = useState<PostType>("check");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    useEffect(() => {
        api.get<Partner[]>("/community/partners").then(r => setPartners(r.data)).catch(() => undefined);
        api.get<Group[]>("/community/groups").then(r => setGroups(r.data)).catch(() => undefined);
    }, []);

    useEffect(() => {
        if (tab === "partners") return;
        setPosts(null);
        api.get<Post[]>("/community/posts", { params: tab ? { type: tab } : {} }).then(r => setPosts(r.data)).catch(e => setError(errorText(e)));
    }, [tab]);

    const publish = async (event: FormEvent) => {
        event.preventDefault();
        if (text.trim().length < 3 || busy) return;
        setBusy(true);
        setNotice("");
        try {
            await api.post("/community/posts", { type, text });
            setText("");
            const { data } = await api.get<Post[]>("/community/posts", { params: tab && tab !== "partners" ? { type: tab } : {} });
            setPosts(data);
        } catch (e) {
            setNotice(errorText(e));
        } finally {
            setBusy(false);
        }
    };

    const join = async (group: Group) => {
        const { data } = await api.post<{ joined: boolean; members: number }>(`/community/groups/${group.id}/join`);
        setGroups(list => list.map(g => g.id === group.id ? { ...g, ...data } : g));
    };

    if (error) return <Failure text={error} retry={() => window.location.reload()}/>;

    const partnerList = <div className="grid gap-3">
        {partners.length === 0 && <p className="text-sm text-muted">Hozircha boshqa foydalanuvchilar yo'q.</p>}
        {partners.map(p => <div key={p.id} className="flex items-center gap-3">
            <Avatar user={p} size={40}/>
            <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{fullName(p)}</p>
                <p className="truncate text-xs text-muted">@{p.username}{p.level ? ` · ${p.level}` : ""}</p>
            </div>
            <Link to={`/u/${p.username}`} className="text-xs font-bold text-lime">Profil</Link>
        </div>)}
    </div>;

    return <div className="grid gap-5">
        <PageHead title="Hamjamiyat" text="Savol bering, yozganingizni tekshirtiring, suhbatdosh toping"/>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
            <div className="grid h-fit gap-5">
                <Card>
                    <form onSubmit={publish} className="flex flex-wrap items-center gap-3">
                        <Icon name="pencil" size={32}/>
                        <input value={text} onChange={e => setText(e.target.value)} maxLength={500}
                               placeholder={type === "check" ? "Inglizcha gap yozing — boshqalar tekshiradi" : "Savolingizni yozing…"}
                               className="h-12 min-w-0 flex-1 rounded-2xl border border-line bg-bg px-4 outline-none focus:border-lime"/>
                        <select value={type} onChange={e => setType(e.target.value as PostType)} aria-label="Post turi"
                                className="h-12 cursor-pointer rounded-2xl border border-line bg-bg px-3 font-bold outline-none">
                            <option value="check">Tekshiruv</option>
                            <option value="question">Savol</option>
                        </select>
                        <button type="submit" disabled={busy || text.trim().length < 3} className={primaryButton}>Joylash</button>
                    </form>
                    <div className="mt-3"><Notice text={notice}/></div>
                </Card>

                <div className="flex flex-wrap gap-2">
                    {TABS.map(x => <button key={x.id} type="button" onClick={() => setTab(x.id)}
                                           className={`h-10 cursor-pointer rounded-full px-4 text-sm font-bold ${tab === x.id ? "bg-lime text-navy" : "border border-line text-muted hover:bg-chip"}`}>{x.label}</button>)}
                </div>

                {tab === "partners" ? <Card>{partnerList}</Card> : !posts ? <Loading/> : posts.length === 0
                    ? <Empty icon="people" title="Hali post yo'q" text="Birinchi bo'lib gap yozing yoki savol bering."/>
                    : posts.map(post => <PostCard key={post.id} post={post} change={next => setPosts(list => list?.map(p => p.id === next.id ? next : p) ?? null)}/>)}
            </div>

            <div className="grid h-fit gap-5">
                <Card>
                    <CardTitle>Suhbatdosh toping</CardTitle>
                    {partnerList}
                </Card>
                <Card>
                    <CardTitle>Guruhlar</CardTitle>
                    <div className="grid gap-3">
                        {groups.map(g => <div key={g.id} className="flex items-center gap-3">
                            <Icon name={g.icon} size={36}/>
                            <div className="min-w-0 flex-1">
                                <p className="truncate font-bold">{g.title}</p>
                                <p className="text-xs text-muted">{number(g.members)} a'zo</p>
                            </div>
                            <button type="button" onClick={() => join(g)}
                                    className={`h-8 cursor-pointer rounded-full px-3 text-xs font-extrabold ${g.joined ? "bg-chip text-muted" : "bg-lime text-navy"}`}>{g.joined ? "A'zosiz" : "Qo'shilish"}</button>
                        </div>)}
                    </div>
                </Card>
            </div>
        </div>
    </div>;
}
