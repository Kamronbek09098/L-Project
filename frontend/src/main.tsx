import { createRoot } from "react-dom/client";
import { createBrowserRouter, Navigate, RouterProvider, useLocation } from "react-router-dom";
import "./users/styles.css";
import { useShallow } from "zustand/shallow";
import useAuthStore from "./users/stores/useAuth";
import Layout from "./users/components/Layout";
import RequireAuth from "./users/components/RequireAuth";
import LoginPage from "./users/pages/LoginPage";
import WordsPage from "./users/pages/WordsPage";
import WordPage from "./users/pages/WordPage";
import ListsPage from "./users/pages/ListsPage";
import ListPage from "./users/pages/ListPage";
import ProgressPage from "./users/pages/ProgressPage";
import LandingPage from "./users/pages/LandingPage";
import RegisterPage from "./users/pages/RegisterPage";
import TodayPage from "./users/pages/TodayPage";
import ReviewPage from "./users/pages/ReviewPage";
import GamesPage from "./users/pages/GamesPage";
import RainPage from "./users/pages/RainPage";
import MatchPage from "./users/pages/MatchPage";
import DetectivePage from "./users/pages/DetectivePage";
import DuelPage from "./users/pages/DuelPage";
import LeaguePage from "./users/pages/LeaguePage";
import StatsPage from "./users/pages/StatsPage";
import CenterPage from "./users/pages/CenterPage";
import PremiumPage from "./users/pages/PremiumPage";
import PaymentPage from "./users/pages/PaymentPage";
import SettingsPage from "./users/pages/SettingsPage";

// Bosh sahifa: kirmagan foydalanuvchiga landing, kirganga ilova
function Root() {
    const location = useLocation();
    const { token } = useAuthStore(useShallow(state => ({ token: state.token })));
    if (!token && location.pathname === "/") {
        return <LandingPage/>;
    }
    return <RequireAuth><Layout/></RequireAuth>;
}

const router = createBrowserRouter([
    { path: "/login", element: <LoginPage/> },
    { path: "/register", element: <RegisterPage/> },
    {
        path: "/", element: <Root/>, children: [
            { index: true, element: <TodayPage/> },
            { path: "words", element: <WordsPage/> },
            { path: "words/:id", element: <WordPage/> },
            { path: "lists", element: <ListsPage/> },
            { path: "lists/:id", element: <ListPage/> },
            { path: "progress", element: <ProgressPage/> },
            { path: "review", element: <ReviewPage/> },
            { path: "games", element: <GamesPage/> },
            { path: "games/rain", element: <RainPage/> },
            { path: "games/match", element: <MatchPage/> },
            { path: "games/detective", element: <DetectivePage/> },
            { path: "games/duel", element: <DuelPage/> },
            { path: "league", element: <LeaguePage/> },
            { path: "stats", element: <StatsPage/> },
            { path: "center", element: <CenterPage/> },
            { path: "premium", element: <PremiumPage/> },
            { path: "premium/pay", element: <PaymentPage/> },
            { path: "settings", element: <SettingsPage/> },
        ],
    },
    { path: "*", element: <Navigate to="/" replace/> },
]);

createRoot(document.getElementById("root")!).render(<RouterProvider router={router}/>);
