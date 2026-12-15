import { type ReactNode, useCallback, useEffect } from "react";
import { useShallow } from "zustand/shallow";
import { api } from "../api";
import type { Me } from "../me";
import useAuthStore from "../stores/useAuth";

// Endi Context yo'q: "me" (permissionlar bilan) Zustand store'da saqlanadi, bu komponent faqat uni yuklaydi
export default function MeProvider({ children }: { children: ReactNode }) {
    const { refresh } = useMe();

    useEffect(() => {
        refresh();
        window.addEventListener("tilyor:me", refresh);
        return () => window.removeEventListener("tilyor:me", refresh);
    }, [refresh]);

    return <>{children}</>;
}

export function useMe() {
    const { me, setMe } = useAuthStore(useShallow(state => ({ me: state.me, setMe: state.setMe })));

    const refresh = useCallback(() => {
        api.get<Me>("/me").then(r => setMe(r.data)).catch(() => undefined);
    }, [setMe]);

    return { me, refresh };
}
