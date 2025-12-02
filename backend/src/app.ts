import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import weatherRouter from "./routes/weatherRouter.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
    path: path.resolve(__dirname, "../../.env"),
});

const app = express();
const port = Number(process.env.API_PORT) || 3001;

app.use(cors());

app.use(express.json());

app.use("/api", weatherRouter);

app.listen(port, "0.0.0.0", () => {
    console.log(`Server is running on port ${port}`);
});
