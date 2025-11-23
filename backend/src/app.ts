import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import weatherRouter from "./routes/weatherRouter.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use("/api", weatherRouter);

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
