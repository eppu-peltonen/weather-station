import { createFileRoute } from "@tanstack/react-router";
import WeatherCard from "../components/WeatherCard";
import "./index.css";

const Home = () => {
    const weatherData = [
        { name: "Lämpötila", value: "22°C" },
        { name: "Kosteus", value: "60%" },
        { name: "Tuulennopeus", value: "15 km/h" },
        { name: "Ilmanpaine", value: "1015 hPa" },
        { name: "UV indeksi", value: "5" },
        { name: "Näkyvyys", value: "10 km" },
    ];

    return (
        <div className="Home-CardContainer paper container container-lg">
            <h2 className="text-center">Sää nyt</h2>
            <div className="row flex-spaces">
                {weatherData.map((data) => (
                    <div className="sm-4 md-4 col" key={data.name}>
                        <WeatherCard name={data.name} value={data.value} />
                    </div>
                ))}
            </div>
        </div>
    );
};

export const Route = createFileRoute("/")({
    component: Home,
});
