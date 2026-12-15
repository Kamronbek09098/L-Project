import { Link } from "react-router-dom";
import Icon from "../components/Icon";
import Logo from "../components/Logo";
import Toggle from "../components/Toggle";

const FEATURES = [
    { icon: "book", title: "To'liq lug'at", text: "Talaffuz, ma'nolar, misollar va tarjimalar — har bir so'z bitta sahifada." },
    { icon: "refresh", title: "Aqlli takrorlash", text: "So'zlarni baholab takrorlang: qiyinlari tez-tez, osonlari kamroq." },
    { icon: "gamepad", title: "O'yinlar va duel", text: "So'z yomg'iri, Juftini top, detektiv va do'stlar bilan jonli duel." },
    { icon: "cup", title: "Liga va streak", text: "Har hafta XP to'plang, ligada ko'tariling va streakni uzmang." },
    { icon: "school", title: "O'quv markazlari uchun", text: "Guruhlar, vazifalar va baholar — o'qituvchi va o'quvchi bitta joyda." },
    { icon: "crown", title: "Premium", text: "Payme, Click yoki Uzum orqali qulay to'lov." },
];

export default function LandingPage() {
    return <div className="min-h-screen">
        <header className="mx-auto flex max-w-[1360px] items-center gap-4 px-5 py-5 sm:px-10">
            <Logo/>
            <nav className="mx-auto hidden gap-8 text-sm font-bold lg:flex">
                <a href="#features" className="hover:text-accent">Imkoniyatlar</a>
                <a href="#games" className="hover:text-accent">O'yinlar</a>
                <a href="#centers" className="hover:text-accent">O'quv markazlari uchun</a>
                <a href="#premium" className="hover:text-accent">Narxlar</a>
            </nav>
            <span className="flex-1 lg:hidden"/>
            <Toggle/>
            <Link to="/login" className="hidden h-11 items-center rounded-2xl border border-line bg-card px-5 text-sm font-extrabold hover:bg-chip sm:flex">Kirish</Link>
            <Link to="/register" className="flex h-11 items-center rounded-2xl bg-lime px-5 text-sm font-extrabold text-navy hover:brightness-105">Bepul boshlash</Link>
        </header>

        <main>
            <section className="mx-auto grid max-w-[1360px] items-center gap-12 px-5 pt-10 pb-20 sm:px-10 lg:grid-cols-[1fr_1.1fr] lg:pt-24">
                <div>
                    <span className="inline-flex items-center gap-2 rounded-full bg-lime/15 px-3 py-1.5 text-xs font-extrabold text-accent">
                        <Icon name="sparkles" size={16}/>O'zbekistonda yaratilgan til yordamchisi
                    </span>
                    <h1 className="mt-6 text-5xl leading-[1.05] font-extrabold tracking-tight sm:text-6xl">
                        So'zni o'rganing.<br/>Takrorlang.<br/><span className="text-accent">Gapiring.</span>
                    </h1>
                    <p className="mt-6 max-w-lg text-lg text-muted">
                        Tilyor — lug'at, aqlli takrorlash va o'yinlar bitta joyda. Kuniga 10 daqiqa bilan sayohat, ish va IELTS uchun so'z boyligingizni oshiring.
                    </p>
                    <div className="mt-8 flex flex-wrap gap-3">
                        <Link to="/register" className="flex h-14 items-center gap-2 rounded-2xl bg-lime px-7 text-lg font-extrabold text-navy shadow-[0_10px_40px_rgba(198,241,53,0.3)] hover:brightness-105">▶ Bepul boshlash</Link>
                        <Link to="/login" className="flex h-14 items-center gap-2 rounded-2xl border border-line bg-card px-6 text-lg font-extrabold hover:bg-chip"><Icon name="globe" size={26}/>Hisobim bor</Link>
                    </div>
                    <div className="mt-10 flex gap-10">
                        <div><p className="text-2xl font-extrabold">4 xil</p><p className="text-sm text-muted">so'z o'yini</p></div>
                        <div><p className="text-2xl font-extrabold">A1–C2</p><p className="text-sm text-muted">CEFR darajalar</p></div>
                        <div><p className="text-2xl font-extrabold">24/7</p><p className="text-sm text-muted">istalgan qurilmada</p></div>
                    </div>
                </div>

                <div className="relative aspect-[1.17] overflow-hidden rounded-[36px] bg-navy shadow-2xl">
                    <img src="/img/city.jpg" alt="" className="absolute inset-0 size-full object-cover"/>
                    <div className="absolute inset-0 bg-gradient-to-t from-navy/80 via-transparent to-transparent"/>
                    <div className="absolute top-6 left-6 flex items-center gap-3 rounded-2xl bg-white px-4 py-3 font-extrabold text-navy shadow-xl">
                        <Icon name="plane" size={30}/>"Where is gate 12?"
                    </div>
                    <div className="absolute top-28 right-6 flex items-center gap-3 rounded-2xl bg-lime px-4 py-3 font-extrabold text-navy shadow-xl">
                        <Icon name="globe" size={28}/>12-chiqish qayerda?
                    </div>
                    <div className="absolute inset-x-6 bottom-6 flex items-center gap-3 rounded-2xl bg-navy/70 p-4 text-white backdrop-blur">
                        <Icon name="robot" size={44}/>
                        <div><p className="font-extrabold">Tilyor</p><p className="text-sm text-white/80">Ajoyib! "boarding pass" so'zini ham takrorlab qo'ying.</p></div>
                    </div>
                </div>
            </section>

            <section id="features" className="mx-auto max-w-[1360px] px-5 pb-20 sm:px-10">
                <h2 className="text-3xl font-extrabold sm:text-4xl">Hammasi bitta ilovada</h2>
                <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {FEATURES.map(f => <div key={f.title} className="rounded-[24px] border border-line bg-card p-6">
                        <Icon name={f.icon} size={48}/>
                        <h3 className="mt-4 text-lg font-extrabold">{f.title}</h3>
                        <p className="mt-1 text-muted">{f.text}</p>
                    </div>)}
                </div>
            </section>

            <section id="games" className="mx-auto max-w-[1360px] px-5 pb-20 sm:px-10">
                <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-r from-[#3B2FD0] via-[#5B3FE8] to-[#9B4DFF] p-8 text-white sm:p-12">
                    <h2 className="max-w-xl text-3xl font-extrabold sm:text-4xl">O'ynab o'rganing — so'zlar o'zi yodda qoladi</h2>
                    <p className="mt-3 max-w-lg text-white/80">So'z yomg'iri, Juftini top, So'z detektivi va do'stlar bilan jonli duel. Har bir o'yin XP beradi.</p>
                    <Link to="/register" className="mt-6 inline-flex h-12 items-center rounded-2xl bg-lime px-6 font-extrabold text-navy">O'ynashni boshlash</Link>
                    <Icon name="rain" size={160} className="absolute top-1/2 right-10 hidden -translate-y-1/2 md:block"/>
                </div>
            </section>

            <section id="centers" className="mx-auto grid max-w-[1360px] items-center gap-8 px-5 pb-20 sm:px-10 lg:grid-cols-2">
                <div>
                    <h2 className="text-3xl font-extrabold sm:text-4xl">O'quv markazlari uchun</h2>
                    <p className="mt-3 text-lg text-muted">O'qituvchi guruhga vazifa beradi, o'quvchi topshiradi, o'qituvchi baholaydi — natijalar grafikda ko'rinadi.</p>
                </div>
                <div className="grid grid-cols-3 gap-3">
                    {["pencil", "headphones", "mic"].map(i => <div key={i} className="grid aspect-square place-items-center rounded-[24px] border border-line bg-card"><Icon name={i} size={64}/></div>)}
                </div>
            </section>

            <section id="premium" className="mx-auto max-w-[1360px] px-5 pb-24 sm:px-10">
                <div className="flex flex-col items-center gap-4 rounded-[32px] border border-line bg-card p-10 text-center">
                    <Icon name="crown" size={72}/>
                    <h2 className="text-3xl font-extrabold">Bepul boshlang, xohlasangiz Premium oling</h2>
                    <p className="max-w-lg text-muted">Asosiy imkoniyatlar bepul. Premium — Payme, Click yoki Uzum orqali.</p>
                    <Link to="/register" className="flex h-12 items-center rounded-2xl bg-lime px-6 font-extrabold text-navy">Bepul boshlash</Link>
                </div>
            </section>
        </main>

        <footer className="border-t border-line">
            <div className="mx-auto flex max-w-[1360px] flex-wrap items-center gap-4 px-5 py-6 text-sm text-muted sm:px-10">
                <Logo/><span className="flex-1"/>© {new Date().getFullYear()} Tilyor
            </div>
        </footer>
    </div>;
}
