/// <reference types="vitest/config" />
import path from "node:path";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import { installable } from "./pwa";

const rootDir = path.resolve(import.meta.dirname, "..");

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, rootDir, "");

    return {
        envDir: rootDir,
        server: {
            host: "0.0.0.0",
            port: Number.parseInt(env.VITE_CLIENT_PORT, 10) || 3000,
        },
        plugins: [
            tanstackRouter({ target: "react", autoCodeSplitting: true }),
            react(),
            installable(path.resolve(import.meta.dirname, "src/tokens.css")),
        ],
        test: { environment: "node", setupFiles: ["src/testSetup.ts"] },
    };
});
