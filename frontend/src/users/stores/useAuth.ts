import { create } from "zustand";
import type { Me } from "../me";

const TOKEN_KEY = "tilyor.token";
const LOGIN_KEY = "tilyor.login";

interface AuthState {
    token: string | null;
    login: string;
    me: Me | null;
    setAuth: (token: string, login: string) => void;
    setMe: (me: Me | null) => void;
    signOut: () => void;
}

// Token va login localStorage'da ham saqlanadi (sahifa yangilansa ham kirgan holat qoladi).
// "me" ichida foydalanuvchi ma'lumoti va permissionlari bor
const useAuthStore = create<AuthState>()((setState) => ({
    token: localStorage.getItem(TOKEN_KEY),
    login: localStorage.getItem(LOGIN_KEY) ?? "",
    me: null,
    setAuth: (token, login) => {
        localStorage.setItem(TOKEN_KEY, token);
        localStorage.setItem(LOGIN_KEY, login);
        setState({ token, login });
    },
    setMe: (me) => setState({ me }),
    signOut: () => {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(LOGIN_KEY);
        setState({ token: null, login: "", me: null });
    },
}));

export default useAuthStore;
