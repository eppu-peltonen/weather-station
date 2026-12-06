import { QueryClientProvider } from "@tanstack/react-query";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import ReactDOM from "react-dom/client";
import { createQueryClient } from "./queryClient";
import { routeTree } from "./routeTree.gen";
import { applyTheme, storedTheme } from "./theme";
import "@fontsource/caveat/700.css";
import "@fontsource-variable/inter/wght.css";
import "papercss/dist/paper.min.css";
import "./main.css";

applyTheme(storedTheme());

const queryClient = createQueryClient(() => {
    if (router.state.location.pathname !== "/login") {
        router.navigate({ to: "/login" });
    }
});

const router = createRouter({ routeTree, context: { queryClient } });

// Register the router instance for type safety
declare module "@tanstack/react-router" {
    interface Register {
        router: typeof router;
    }
}

const root = document.getElementById("root");

if (!root) {
    throw Error("Root element not found");
}

ReactDOM.createRoot(root).render(
    <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
    </QueryClientProvider>,
);
