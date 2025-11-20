import { io, Socket } from "socket.io-client";
import dotenv from "dotenv";
import { RealtimeResponse } from "../types/realtimeResponse.ts";
import { convertWeatherData } from "../helpers/convert.ts";
import { db } from "../db.ts";

dotenv.config();

const baseUrl = process.env.RT_BASE_URL || "";
const appKey = process.env.APP_KEY || "";
const apiKey = process.env.API_KEY || "";

let socket: Socket | null = null;

const connectRealtimeAPI = () => {
    if (!baseUrl || !apiKey) {
        console.error("Failed to connect realtime API. Server configuration error.");
        return;
    }

    console.log("\n" + "=".repeat(50));
    console.log("Connecting to Ambient Weather Realtime API...");
    console.log("=".repeat(50));

    socket = io(baseUrl, {
        transports: ["websocket"],
        query: {
            applicationKey: appKey,
            api: '1',
        },
    });

    socket.on("connect", () => {
        console.log("\n✔ Connected to Ambient Weather Realtime API");

        socket?.emit("subscribe", {
            apiKeys: [apiKey],
        });
    });

    socket.on("subscribed", () => {
        console.log("\n✔ Subscribed to Ambient Weather Realtime API updates");
    });

    // Data events are sent every minute. Save only events every 5 minutes.
    socket.on("data", async (data: RealtimeResponse) => {
        // check if minutes are divisible by 5
        const date = new Date(data.date);
        if (date.getUTCMinutes() % 5 !== 0) {
            return;
        }
        try {
            const newWeather = convertWeatherData(data);
            await db.insertInto("weather").values(newWeather).execute();
            console.log(`\n✔ Realtime data saved at ${new Date(newWeather.date).toISOString()}`);
        } catch (error) {
            console.error("Error processing realtime data: ", error);
        }
    })
}

const disconnectRealtimeAPI = () => {
    if (socket) {
        socket.disconnect();
        console.log("Disconnected from Ambient Weather Realtime API");
    }
}

export { connectRealtimeAPI, disconnectRealtimeAPI };