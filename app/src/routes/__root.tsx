import { createRootRoute, Outlet } from "@tanstack/react-router";
import Header from "../components/Header";
import { TanStackDevtools } from "@tanstack/react-devtools";

const RootLayout = () => (
    <>
        <Header />
        <Outlet />
        <TanStackDevtools />
    </>
);

export const Route = createRootRoute({ component: RootLayout });
