import { createRootRoute, Outlet } from "@tanstack/react-router";
import Header from "../components/Header";
import { TanStackDevtools } from "@tanstack/react-devtools";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const RootLayout = () => {
    const queryClient = new QueryClient();
    return (
        <QueryClientProvider client={queryClient}>
            <Header />
            <Outlet />
            <TanStackDevtools />
        </QueryClientProvider>
    );
};

export const Route = createRootRoute({ component: RootLayout });
