import { createFileRoute } from "@tanstack/react-router";
import WeatherCard from "../components/WeatherCard";
import "./index.css";
import { useQuery } from "@tanstack/react-query";
import { measureLookup } from "../consts";
import {
    getLocalizedDateTimeString,
    getLocalizedTimeString,
    getMillimetersDisplayName,
    getPercentageDisplayName,
    getTemperatureDisplayName,
} from "../helpers";
import { getLatestWeather } from "../services/weatherService";

const Home = () => {
    const { data: weatherData } = useQuery({
        queryKey: ["latestWeather"],
        queryFn: getLatestWeather,
    });

    if (!weatherData) {
        return <div>Ladataan säätietoja...</div>;
    }

    const title = getLocalizedDateTimeString(weatherData.date);

    return (
        <div className="Home-CardContainer paper container container-lg">
            <h2 className="text-center">{title}</h2>
            <div className="row flex-spaces">
                <div className="sm-4 col">
                    <WeatherCard
                        name={measureLookup.temperature}
                        value={getTemperatureDisplayName(weatherData.temp_c)}
                    />
                </div>
                <div className="sm-4 col">
                    <WeatherCard
                        name={measureLookup.indoorTemperature}
                        value={getTemperatureDisplayName(weatherData.temp_in_c)}
                    />
                </div>
                <div className="sm-4 col">
                    <WeatherCard
                        name={measureLookup.humidity}
                        value={getPercentageDisplayName(weatherData.humidity)}
                    />
                </div>
                <div className="sm-4 col">
                    <WeatherCard
                        name={measureLookup.humidityIndoor}
                        value={getPercentageDisplayName(
                            weatherData.humidity_in,
                        )}
                    />
                </div>
                <div className="sm-4 col">
                    <WeatherCard
                        name={measureLookup.temperatureMax}
                        value={getTemperatureDisplayName(
                            weatherData.daily_max_temp,
                        )}
                        occurrence={getLocalizedTimeString(
                            weatherData.daily_max_temp_at,
                        )}
                    />
                </div>
                <div className="sm-4 col">
                    <WeatherCard
                        name={measureLookup.temperatureMin}
                        value={getTemperatureDisplayName(
                            weatherData.daily_min_temp,
                        )}
                        occurrence={getLocalizedTimeString(
                            weatherData.daily_min_temp_at,
                        )}
                    />
                </div>
                <div className="sm-4 col">
                    <WeatherCard
                        name={measureLookup.rainfall}
                        value={getMillimetersDisplayName(
                            weatherData.daily_rain_mm,
                        )}
                    />
                </div>
            </div>
        </div>
    );
};

export const Route = createFileRoute("/")({
    component: Home,
});
