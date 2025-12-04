import express from "express";
import dotenv from "dotenv";
import { fillWeatherData } from "./services/weatherService.ts";
import { connectRealtimeAPI } from "./services/realtimeService.ts";

dotenv.config();

const app = express();
const port = process.env.PORT;

console.log("=".repeat(50));
console.log("Starting weather station server...");
console.log("=".repeat(50));

// Use an async function to allow await
const startServer = async () => {
    app.listen(port, async () => {
        console.log(`\nServer is running on port ${port}`);

        // Load all the missing data at startup
        await fillWeatherData();

        // Start realtime connection
        await connectRealtimeAPI();
    });
};

startServer().catch((error) => {
    console.error("Error starting server: ", error);
    process.exit(1);
})
