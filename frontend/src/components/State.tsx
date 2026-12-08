import Icon from "./Icon";

export function Loading({ text = "Yuklanmoqda…" }: { text?: string }) {
    return <div className="flex items-center justify-center gap-3 py-16 text-muted">
        <span className="size-5 animate-spin rounded-full border-2 border-lime border-t-transparent"/>
        {text}
    </div>;
}

export function Failure({ text, retry }: { text: string; retry?: () => void }) {
    return <div className="flex flex-col items-center gap-3 rounded-3xl border border-line bg-card px-6 py-12 text-center">
        <Icon name="warning" size={56}/>
        <p className="max-w-md font-semibold">{text}</p>
        {retry && <button type="button" onClick={retry}
                          className="h-10 cursor-pointer rounded-xl bg-lime px-5 font-extrabold text-navy">Qayta urinish</button>}
    </div>;
}

export function Empty({ icon, title, text }: { icon: string; title: string; text?: string }) {
    return <div className="flex flex-col items-center gap-2 rounded-3xl border border-dashed border-line px-6 py-14 text-center">
        <Icon name={icon} size={64}/>
        <p className="text-lg font-extrabold">{title}</p>
        {text && <p className="max-w-md text-muted">{text}</p>}
    </div>;
}
