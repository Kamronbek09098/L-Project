import { createRoot } from "react-dom/client";
import { createBrowserRouter, Navigate, RouterProvider } from "react-router-dom";
import "./styles.css";
import Layout from "./components/Layout";
import RequireAuth from "./components/RequireAuth";
import LoginPage from "./pages/LoginPage";
import WordsPage from "./pages/WordsPage";
import WordPage from "./pages/WordPage";

const router = createBrowserRouter([
    { path: "/login", element: <LoginPage/> },
    {
        path: "/", element: <RequireAuth><Layout/></RequireAuth>, children: [
            { index: true, element: <Navigate to="/words" replace/> },
            { path: "words", element: <WordsPage/> },
            { path: "words/:id", element: <WordPage/> },
        ],
    },
    { path: "*", element: <Navigate to="/words" replace/> },
]);

createRoot(document.getElementById("root")!).render(<RouterProvider router={router}/>);
