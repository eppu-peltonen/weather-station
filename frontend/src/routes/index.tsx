import { createFileRoute } from "@tanstack/react-router";
import WeatherCard from "../components/WeatherCard";
import "./index.css";
import { useQuery } from "@tanstack/react-query";
import {
    getLocalizedDateTimeString,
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

    const title = `Sää nyt - ${getLocalizedDateTimeString(weatherData.date)}`;

    return (
        <div className="Home-CardContainer paper container container-lg">
            <h2 className="text-center">{title}</h2>
            <div className="row flex-spaces">
                <div className="sm-4 col">
                    <WeatherCard
                        name={propertyLookup.temp_c}
                        value={getTemperatureDisplayName(weatherData.temp_c)}
                    />
                </div>
                <div className="sm-4 col">
                    <WeatherCard
                        name={propertyLookup.temp_in_c}
                        value={getTemperatureDisplayName(weatherData.temp_in_c)}
                    />
                </div>
                <div className="sm-4 col">
                    <WeatherCard
                        name={propertyLookup.humidity}
                        value={getPercentageDisplayName(weatherData.humidity)}
                    />
                </div>
                <div className="sm-4 col">
                    <WeatherCard
                        name={propertyLookup.humidity_in}
                        value={getPercentageDisplayName(
                            weatherData.humidity_in,
                        )}
                    />
                </div>
            </div>
        </div>
    );
};

const propertyLookup: Record<string, string> = {
    temp_c: "Lämpötila",
    temp_in_c: "Sisälämpötila",
    humidity: "Ilmankosteus",
    humidity_in: "Sisäilman kosteus",
};

export const Route = createFileRoute("/")({
    component: Home,
});
