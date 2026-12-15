export default function Logo() {
    return <span className="flex items-center gap-2">
        <img src="/logo.svg" alt="" width={32} height={29} className="shrink-0"/>
        <span className="text-xl font-extrabold tracking-tight">Til<span className="text-accent">yor</span></span>
    </span>;
}
