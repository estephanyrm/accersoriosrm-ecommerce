import { createBrowserRouter } from "react-router-dom";
import { RootLayout } from "../layouts/RootLayouts";
import { AboutPage, HomePage, AccesoriesPage } from "../pages";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <RootLayout />,
    children: [
        {
            index: true,
            element: <HomePage />,
        },
        {
            path: "accesorios",
            element: <AccesoriesPage />,
        },
        {
            path: "nosotros",
            element: <AboutPage />,
        },
    ]
  },
]);