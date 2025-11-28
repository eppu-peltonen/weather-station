import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import weatherRouter from "./routes/weatherRouter.js";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
	path: path.resolve(__dirname, "../../.env"),
});

const app = express();
const port = Number(process.env.API_PORT) || 3001;

app.use(cors({
	origin: (origin, callback) => {
		if (!origin) {
			return callback(null, true);
		}

		const allowedOrigins = process.env.CLIENT_HOSTNAME;

		if (allowedOrigins && origin.includes(allowedOrigins)) {
			return callback(null, true);
		}

		return callback(new Error("Not allowed by CORS"));
	},
	credentials: true,
}));

app.use(express.json());

app.use((req, res, next) => {
	console.log("Request received:", req);
	next();
});

app.use("/api", weatherRouter);

app.listen(port, "0.0.0.0", () => {
	console.log(`Server is running on port ${port}`);
});
