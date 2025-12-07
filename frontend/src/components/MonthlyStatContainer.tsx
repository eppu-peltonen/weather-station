import type { Month } from "../consts";
import type { ValueByMonthDto } from "../dtos";

type Props = {
    measure: string;
    unit: string;
    selectedMonth: Month;
    dataSource: ValueByMonthDto[] | undefined;
};

const MonthlyStatContainer = ({ measure, dataSource, unit }: Props) => {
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
                        {dataSource?.map((item) => {
                            const displayValue = item.value
                                ? item.value.toFixed(2)
                                : "-";
                            return (
                                <tr key={item.year}>
                                    <td>{item.year}</td>
                                    <td>{displayValue}</td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            )}
        </div>
    );
};

export default MonthlyStatContainer;
