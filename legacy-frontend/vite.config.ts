import { defineConfig , loadEnv} from "vite";
import react from "@vitejs/plugin-react";
import {tanstackRouter} from "@tanstack/router-plugin/vite";
import { devtools } from "@tanstack/devtools-vite";
import path from "path";
import dotenv from "dotenv";

dotenv.config();

const env = loadEnv(process.env.NODE_ENV || "development", path.resolve(__dirname, ".."), "");

// https://vite.dev/config/
export default defineConfig(() => {
	const additionalHost = env.__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS;

	return {
		envDir: path.resolve(__dirname, ".."),
		server: {
			host: "0.0.0.0",
			port: parseInt(env.VITE_CLIENT_PORT) || 3000,
			allowedHosts: [additionalHost],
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