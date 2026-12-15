import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useShallow } from "zustand/shallow";
import useAuthStore from "../stores/useAuth";

export default function RequireAuth({ children }: { children: ReactNode }) {
    const location = useLocation();
    const { token } = useAuthStore(useShallow(state => ({ token: state.token })));
    if (!token) {
        return <Navigate to="/login" replace state={{ from: location.pathname + location.search }}/>;
    }
    return children;
}
