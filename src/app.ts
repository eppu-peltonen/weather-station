import express from "express";
import dotenv from "dotenv";
import { connectToDatabase } from "./db";
import apiRouter from "./api";

const app = express();
const port = process.env.PORT;

dotenv.config();

// DB
connectToDatabase();

// API routes
app.use("/api", apiRouter);

app.listen(port, () => {
    if (!port) {
        console.error("PORT is not defined");
        return;
    }
    return console.log(`Express is listening at http://localhost:${port}`);
});
