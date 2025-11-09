import express from "express";
import dotenv from "dotenv";
import apiRouter from "./routes/api.ts";
import { fillWeatherData } from "./services/weatherService.ts";

dotenv.config();

const app = express();
const port = process.env.PORT;

console.log("=".repeat(50));
console.log("Starting weather station server...");
console.log("=".repeat(50));

// API routes
app.use("/api", apiRouter);

// Define as a function so we can await async operations before listening
const startServer = async () => {
    app.listen(port, async () => {
        console.log(`\nServer is running on port ${port}`);
        await fillWeatherData();
    });
};

startServer();
