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
import PremiumPage from "./users/pages/PremiumPage";
import PaymentPage from "./users/pages/PaymentPage";
import SettingsPage from "./users/pages/SettingsPage";
import AiPage from "./users/pages/AiPage";
import TranslatorPage from "./users/pages/TranslatorPage";
import MistakesPage from "./users/pages/MistakesPage";
import CoursePage from "./users/pages/CoursePage";
import LessonPage from "./users/pages/LessonPage";
import GrammarPage from "./users/pages/GrammarPage";
import SpeakingPage from "./users/pages/SpeakingPage";
import ContentPage from "./users/pages/ContentPage";
import ReaderPage from "./users/pages/ReaderPage";
import CommunityPage from "./users/pages/CommunityPage";
import JournalPage from "./users/pages/JournalPage";
import NotificationsPage from "./users/pages/NotificationsPage";
import ProfilePage from "./users/pages/ProfilePage";
import PublicProfilePage from "./users/pages/PublicProfilePage";
import GoalsPage from "./users/pages/GoalsPage";
import DevicesPage from "./users/pages/DevicesPage";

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
            { path: "premium", element: <PremiumPage/> },
            { path: "premium/pay", element: <PaymentPage/> },
            { path: "settings", element: <SettingsPage/> },
            { path: "settings/devices", element: <DevicesPage/> },
            { path: "ai", element: <AiPage/> },
            { path: "translator", element: <TranslatorPage/> },
            { path: "mistakes", element: <MistakesPage/> },
            { path: "course", element: <CoursePage/> },
            { path: "course/lessons/:id", element: <LessonPage/> },
            { path: "course/exam/:id", element: <LessonPage exam/> },
            { path: "grammar", element: <GrammarPage/> },
            { path: "grammar/:slug", element: <GrammarPage/> },
            { path: "speaking", element: <SpeakingPage/> },
            { path: "content", element: <ContentPage/> },
            { path: "content/:id", element: <ReaderPage/> },
            { path: "community", element: <CommunityPage/> },
            { path: "journal", element: <JournalPage/> },
            { path: "notifications", element: <NotificationsPage/> },
            { path: "profile", element: <ProfilePage/> },
            { path: "u/:username", element: <PublicProfilePage/> },
            { path: "goals", element: <GoalsPage/> },
        ],
    },
    { path: "*", element: <Navigate to="/" replace/> },
]);

createRoot(document.getElementById("root")!).render(<RouterProvider router={router}/>);
