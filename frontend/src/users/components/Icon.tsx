type Props = {
    name: string;
    size?: number;
    className?: string;
};

export default function Icon({ name, size = 24, className = "" }: Props) {
    return <img src={`/3d/${name}.png`} alt="" width={size} height={size} className={`shrink-0 select-none ${className}`} draggable={false}/>;
}
