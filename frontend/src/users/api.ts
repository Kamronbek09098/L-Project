import axios from "axios";

const TOKEN_KEY = "tilyor.token";
const LOGIN_KEY = "tilyor.login";

export const api = axios.create({ baseURL: "/api/v1" });

api.interceptors.request.use(config => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

api.interceptors.response.use(
    response => response,
    error => {
        if (error.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
            signOut();
            window.location.href = "/login";
        }
        return Promise.reject(error);
    },
);

export function isSignedIn() {
    return Boolean(localStorage.getItem(TOKEN_KEY));
}

export function currentLogin() {
    return localStorage.getItem(LOGIN_KEY) ?? "";
}

export async function signIn(login: string, password: string) {
    const { data } = await api.post<{ accessToken: string }>("/users/sign-in", { login, password });
    localStorage.setItem(TOKEN_KEY, data.accessToken);
    localStorage.setItem(LOGIN_KEY, login);
}

export function signOut() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(LOGIN_KEY);
}

export function errorText(error: unknown): string {
    if (axios.isAxiosError(error)) {
        if (!error.response) {
            return "Server bilan aloqa yo'q. Backend ishga tushganini tekshiring.";
        }
        if (error.response.status === 403) {
            return "Bu amal uchun ruxsatingiz yo'q";
        }
        const message = error.response.data?.message;
        if (Array.isArray(message)) {
            return message.join(", ");
        }
        if (typeof message === "string") {
            return message;
        }
        return `Xato: ${error.response.status}`;
    }
    return "Nimadir xato ketdi";
}
