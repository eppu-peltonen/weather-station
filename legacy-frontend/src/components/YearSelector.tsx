type Props = {
    selectedYear: number | null;
    years: number[] | undefined;
    onYearChange: (year: number) => void;
};

const YearSelector = ({ selectedYear, years, onYearChange }: Props) => {
    const handleChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
        const year = parseInt(event.target.value, 10);
        if (year) {
            onYearChange(year);
        }
    };

    if (!years) {
        return <div>Ladataan vuosia...</div>;
    }

    return (
        <div className="container">
            <select value={selectedYear ?? undefined} onChange={handleChange}>
                {years.map((year) => (
                    <option key={year} value={year}>
                        {year}
                    </option>
                ))}
            </select>
        </div>
    );
};

export default YearSelector;
