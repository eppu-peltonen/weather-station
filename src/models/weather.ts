import { Model, DataTypes, Sequelize } from "sequelize";

interface WeatherAttributes {
    id?: number;
    dateUtc: number;
    tempF: number;
    humidity: number;
    windSpeedMph: number;
    windGustMph: number;
    maxDailyGust: number;
    windDir: number;
    windDir_Avg10m: number;
    uv: number;
    solarRadiation: number;
    hourlyRainIn: number;
    eventRainIn: number;
    dailyRainIn: number;
    weeklyRainIn: number;
    monthlyRainIn: number;
    yearlyRainIn: number;
    battOut: number;
    tempInF: number;
    humidityIn: number;
    baromRelIn: number;
    baromAbsIn: number;
    battIn: number;
    feelsLike: number;
    dewPoint: number;
    feelsLikeIn: number;
    dewPointin: number;
    lastRain: Date;
    date: Date;
}

class Weather extends Model<WeatherAttributes> implements WeatherAttributes {
    public id!: number;
    public dateUtc!: number;
    public tempF!: number;
    public humidity!: number;
    public windSpeedMph!: number;
    public windGustMph!: number;
    public maxDailyGust!: number;
    public windDir!: number;
    public windDir_Avg10m!: number;
    public uv!: number;
    public solarRadiation!: number;
    public hourlyRainIn!: number;
    public eventRainIn!: number;
    public dailyRainIn!: number;
    public weeklyRainIn!: number;
    public monthlyRainIn!: number;
    public yearlyRainIn!: number;
    public battOut!: number;
    public tempInF!: number;
    public humidityIn!: number;
    public baromRelIn!: number;
    public baromAbsIn!: number;
    public battIn!: number;
    public feelsLike!: number;
    public dewPoint!: number;
    public feelsLikeIn!: number;
    public dewPointin!: number;
    public lastRain!: Date;
    public date!: Date;

    public readonly createdAt!: Date;
    public readonly updatedAt!: Date;
}

const initWeatherModel = (sequelize: Sequelize) => {
    Weather.init(
        {
            dateUtc: {
                type: DataTypes.BIGINT,
                allowNull: false,
            },
            tempF: {
                type: DataTypes.FLOAT,
                allowNull: false,
            },
            humidity: {
                type: DataTypes.INTEGER,
                allowNull: false,
            },
            windSpeedMph: {
                type: DataTypes.FLOAT,
                allowNull: false,
            },
            windGustMph: {
                type: DataTypes.FLOAT,
                allowNull: false,
            },
            maxDailyGust: {
                type: DataTypes.FLOAT,
                allowNull: false,
            },
            windDir: {
                type: DataTypes.INTEGER,
                allowNull: false,
            },
            windDir_Avg10m: {
                type: DataTypes.INTEGER,
                allowNull: false,
            },
            uv: {
                type: DataTypes.INTEGER,
                allowNull: false,
            },
            solarRadiation: {
                type: DataTypes.FLOAT,
                allowNull: false,
            },
            hourlyRainIn: {
                type: DataTypes.FLOAT,
                allowNull: false,
            },
            eventRainIn: {
                type: DataTypes.FLOAT,
                allowNull: false,
            },
            dailyRainIn: {
                type: DataTypes.FLOAT,
                allowNull: false,
            },
            weeklyRainIn: {
                type: DataTypes.FLOAT,
                allowNull: false,
            },
            monthlyRainIn: {
                type: DataTypes.FLOAT,
                allowNull: false,
            },
            yearlyRainIn: {
                type: DataTypes.FLOAT,
                allowNull: false,
            },
            battOut: {
                type: DataTypes.INTEGER,
                allowNull: false,
            },
            tempInF: {
                type: DataTypes.FLOAT,
                allowNull: false,
            },
            humidityIn: {
                type: DataTypes.INTEGER,
                allowNull: false,
            },
            baromRelIn: {
                type: DataTypes.FLOAT,
                allowNull: false,
            },
            baromAbsIn: {
                type: DataTypes.FLOAT,
                allowNull: false,
            },
            battIn: {
                type: DataTypes.INTEGER,
                allowNull: false,
            },
            feelsLike: {
                type: DataTypes.FLOAT,
                allowNull: false,
            },
            dewPoint: {
                type: DataTypes.FLOAT,
                allowNull: false,
            },
            feelsLikeIn: {
                type: DataTypes.FLOAT,
                allowNull: false,
            },
            dewPointin: {
                type: DataTypes.FLOAT,
                allowNull: false,
            },
            lastRain: {
                type: DataTypes.DATE,
                allowNull: false,
            },
            date: {
                type: DataTypes.DATE,
                allowNull: false,
            },
        },
        {
            sequelize,
            tableName: "Weather",
            timestamps: true,
        }
    );

    return Weather;
};

export { Weather, initWeatherModel };
