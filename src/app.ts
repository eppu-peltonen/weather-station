import express, { NextFunction, Request, Response } from "express";
import dotenv from "dotenv";
import { connectToDatabase } from "./db";
import apiRouter from "./api";

dotenv.config();

const app = express();
const port = process.env.PORT;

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
