import express from "express";
import dotenv from "dotenv";
import { connectToDatabase } from "./db";
import apiRouter from "./api";
import { fillWeatherData } from "./weatherService";

dotenv.config();

const app = express();
const port = process.env.PORT;

console.log("==================================");
console.log("Starting weather station server...");
console.log("==================================");

// API routes
app.use("/api", apiRouter);

const server = app.listen(port, async () => {
    console.log(`Server is running on port ${port}`);
    // Job to get all data that was missed while the server was down
    await connectToDatabase();
    await fillWeatherData();
});
