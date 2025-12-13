type Props = {
    name: string;
    value: string;
    occurrence?: string;
};

const WeatherCard = ({ name, value, occurrence }: Props) => {
    return (
        <div className="card">
            <div className="card-body">
                <h4 className="card-title">{name}</h4>
                <p className="card-text">
                    {value}
                    {occurrence && (
                        <span style={{ marginLeft: "0.5rem" }}>
                            - Klo {occurrence}
                        </span>
                    )}
                </p>
            </div>
        </div>
    );
};

export default WeatherCard;
