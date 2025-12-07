import type { Month } from "../consts";
import type { MonthlyAvgDto } from "../dtos";

type Props = {
    measure: string;
    unit: string;
    selectedMonth: Month;
    dataSource: MonthlyAvgDto[] | undefined;
};

const MonthlyAverageStats = ({ measure, dataSource, unit }: Props) => {
    return (
        <div className="paper container margin-top">
            <div className="row">
                <h4>{measure}</h4>
            </div>
            {dataSource?.length === 0 ? (
                <p>Ei tietoja saatavilla.</p>
            ) : (
                <table>
                    <thead>
                        <tr>
                            <th>Vuosi</th>
                            <th>{`${measure} ${unit}`}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {dataSource?.map((item) => (
                            <tr key={item.year}>
                                <td>{item.year}</td>
                                <td>{item.avgValue.toFixed(2)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
};

export default MonthlyAverageStats;
