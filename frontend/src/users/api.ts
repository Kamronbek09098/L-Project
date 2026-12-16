import axios from "axios";
import useAuthStore from "./stores/useAuth";

export const api = axios.create({ baseURL: "/api/v1" });

api.interceptors.request.use(config => {
    const token = useAuthStore.getState().token;
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

api.interceptors.response.use(
    response => response,
    error => {
        if (error.response?.status === 401 && useAuthStore.getState().token) {
            useAuthStore.getState().signOut();
            window.location.href = "/login";
        }
        return Promise.reject(error);
    },
);

type SetAuth = (token: string, login: string) => void;

// Komponent ichida: const setAuth = useAuthStore(state => state.setAuth); await signIn(login, password, setAuth)
export async function signIn(login: string, password: string, setAuth: SetAuth) {
    const { data } = await api.post<{ accessToken: string }>("/users/sign-in", { login, password });
    setAuth(data.accessToken, login);
}

export type SignUpValues = {
    login: string;
    firstName: string;
    lastName: string;
    gender: "male" | "female";
    birthDate: string;
    phoneNumber: string;
    password: string;
};

export async function signUp(values: SignUpValues, setAuth: SetAuth) {
    const { data } = await api.post<{ accessToken: string }>("/users/sign-up", values);
    setAuth(data.accessToken, values.login);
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

// Joriy qurilmani serverda ham yopadi (token boshqa ishlamaydi), keyin chiqiladi
export async function endSession() {
    await api.post("/devices/sign-out").catch(() => undefined);
}
