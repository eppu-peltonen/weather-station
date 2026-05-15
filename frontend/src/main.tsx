import { QueryClient } from "@tanstack/react-query";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import ReactDOM from "react-dom/client";
import { routeTree } from "./routeTree.gen";
import { queryClient } from "./queryClient";
import "papercss/dist/paper.min.css";
import "./main.css";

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

ReactDOM.createRoot(root).render(<RouterProvider router={router} />);
