import { createBrowserRouter } from "react-router-dom";
import { RootLayout } from "../layouts/RootLayouts";
import { AboutPage, HomePage, RingsPage, EarringsPage, NecklacesPage, EarcuffsPage, BraceletsPage  } from "../pages";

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
            path: "anillos",
            element: <RingsPage />,
        },
        {
            path: "aretes",
            element: <EarringsPage />,
        },
        {
            path: "collares",
            element: <NecklacesPage />,
        },
        {
            path: "earcuffs",
            element: <EarcuffsPage />,
        },
        {
            path: "pulseras",
            element: <BraceletsPage />,
        },
        {
            path: "nosotros",
            element: <AboutPage />,
        },
    ]
  },
]);