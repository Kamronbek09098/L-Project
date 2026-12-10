import { createRoot } from "react-dom/client";
import { createBrowserRouter, Navigate, RouterProvider } from "react-router-dom";
import "./users/styles.css";
import Layout from "./users/components/Layout";
import RequireAuth from "./users/components/RequireAuth";
import LoginPage from "./users/pages/LoginPage";
import WordsPage from "./users/pages/WordsPage";
import WordPage from "./users/pages/WordPage";
import ListsPage from "./users/pages/ListsPage";
import ListPage from "./users/pages/ListPage";
import ProgressPage from "./users/pages/ProgressPage";

const router = createBrowserRouter([
    { path: "/login", element: <LoginPage/> },
    {
        path: "/", element: <RequireAuth><Layout/></RequireAuth>, children: [
            { index: true, element: <Navigate to="/words" replace/> },
            { path: "words", element: <WordsPage/> },
            { path: "words/:id", element: <WordPage/> },
            { path: "lists", element: <ListsPage/> },
            { path: "lists/:id", element: <ListPage/> },
            { path: "progress", element: <ProgressPage/> },
        ],
    },
    { path: "*", element: <Navigate to="/words" replace/> },
]);

createRoot(document.getElementById("root")!).render(<RouterProvider router={router}/>);
