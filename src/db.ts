import { Sequelize } from "sequelize";
import { initWeatherModel } from "./models/weather";

const dbFile = process.env.PATH_TO_DB_FILE;

const sequelize = new Sequelize({
    dialect: "sqlite",
    storage: dbFile,
});

const connectToDatabase = async () => {
    try {
        await sequelize.authenticate();
        console.log("Connection has been established successfully.");

        // Initialize models
        initWeatherModel(sequelize);

        // Sync database
        await sequelize.sync();
    } catch (error) {
        console.error("Unable to connect to the database:", error);
    }
};

export { connectToDatabase };
