type Props = {
    name: string;
    value: string;
};

const WeatherCard = ({ name, value }: Props) => {
    return (
        <div className="card">
            <div className="card-body">
                <h4 className="card-title">{name}</h4>
                <p className="card-text">{value}</p>
            </div>
        </div>
    );
};

export default WeatherCard;
