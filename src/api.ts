import express, { Request, Response } from "express";

const router = express.Router();

// Routes
router.get("/", (req: Request, res: Response) => {
    res.send("Server time: " + new Date().toISOString());
});

export default router;
