import { QueryClientProvider } from "@tanstack/react-query";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import ReactDOM from "react-dom/client";
import { meQueryKey } from "./auth";
import { createQueryClient } from "./queryClient";
import { routeTree } from "./routeTree.gen";
import { applyTheme, storedTheme } from "./theme";
import "@fontsource-variable/roboto-flex/index.css";
import "./main.css";

applyTheme(storedTheme());

// A 401 means the session ended: check it again and rerun the route guards, so a private page
// goes to the login page and a public one stays where it is.
const queryClient = createQueryClient(async () => {
    await queryClient.invalidateQueries({ queryKey: meQueryKey });
    await router.invalidate();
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
