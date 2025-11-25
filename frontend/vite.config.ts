import { defineConfig , loadEnv} from "vite";
import react from "@vitejs/plugin-react";
import {tanstackRouter} from "@tanstack/router-plugin/vite";
import { devtools } from "@tanstack/devtools-vite";
import path from "path";

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
	const env = loadEnv(mode, path.resolve(__dirname, "../"), "");

	const additionalHosts = (env.VITE_ALLOWED_HOSTS || "")
		.split(",")
		.map(h => h.trim())
		.filter(h => h.length > 0);

	console.log("Additional allowed hosts for Vite server:", additionalHosts);
    
	return {
		envDir: path.resolve(__dirname, ".."),
		server: {
			host: "0.0.0.0",
			port: parseInt(env.VITE_CLIENT_PORT) || 3000,
			allowedHosts: additionalHosts,
        },
        plugins: [
            devtools(),
            tanstackRouter({
                target: "react",
                autoCodeSplitting: true,
            }),
            react(),
        ],
    };
});