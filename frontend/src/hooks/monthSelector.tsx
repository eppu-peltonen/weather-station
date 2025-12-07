import { type Month, months } from "../consts";

type Props = {
    selectedMonth: Month;
    onMonthChange: (month: Month) => void;
};

const MonthSelector = ({ selectedMonth, onMonthChange }: Props) => {
    const handleChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
        const monthNumber = parseInt(event.target.value, 10);
        const month = months.find((m) => m.monthNumber === monthNumber);
        if (month) {
            onMonthChange(month);
        }
    };

    return (
        <div className="container">
            <select
                id="month-select"
                value={selectedMonth.monthNumber}
                onChange={handleChange}
            >
                {months.map((month) => (
                    <option key={month.monthNumber} value={month.monthNumber}>
                        {month.name}
                    </option>
                ))}
            </select>
        </div>
    );
};

export default MonthSelector;
