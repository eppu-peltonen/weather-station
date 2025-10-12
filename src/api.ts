import express, { Request, Response } from "express";

const router = express.Router();

const macAddress = process.env.DEVICE_MAC_ADDRESS;
const baseUrl = process.env.BASE_URL;
const apiKey = process.env.API_KEY;
const appKey = process.env.APP_KEY;

// Routes
router.get("/", (req: Request, res: Response) => {
    res.send("Server time: " + new Date().toISOString());
});

router.get("/weather/devices", async (req: Request, res: Response) => {
    if (!baseUrl || !macAddress || !apiKey || !appKey) {
        return res
            .status(500)
            .send("Server configuration error: Environment variables missing.");
    }

    try {
        const url = `${baseUrl}?applicationKey=${appKey}&apiKey=${apiKey}`;

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`Error fetching devices: ${response.statusText}`);
        }

        const data = await response.json();

        return res.json(data);
    } catch (error: any) {
        return res.status(500).send("Error: " + error);
    }
});

export default router;
