import { useState } from "react";
import { strings } from "../strings";
import { Button } from "./Button";
import { Card, type CardVariant } from "./Card";
import { DataTable } from "./DataTable";
import { SegmentedControl } from "./SegmentedControl";
import { EmptyState, ErrorState, LoadingState } from "./States";
import { StatTile } from "./StatTile";
import { Tabs } from "./Tabs";

const s = strings.styleguide;

const ranges = [
    { value: "day", label: s.day },
    { value: "week", label: s.week },
    { value: "month", label: s.month },
] as const;

const cardVariants: readonly CardVariant[] = ["filled", "elevated", "outlined"];

const columns = [
    { key: "time", label: s.time },
    { key: "temp", label: s.temperature },
] as const;

const rows = [
    { key: "1", cells: { time: "12:00", temp: "-3,4 °C" } },
    { key: "2", cells: { time: "13:00", temp: "-2,9 °C" } },
];

/** Every base component once, for the styleguide. */
export const ComponentSamples = () => {
    const [range, setRange] = useState<(typeof ranges)[number]["value"]>("day");

    return (
        <>
            <h3>{s.buttons}</h3>
            <div className="sg-row">
                <Button variant="primary">{s.primary}</Button>
                <Button>{s.secondary}</Button>
                <Button variant="text">{s.text}</Button>
                <Button disabled>{s.disabled}</Button>
            </div>
            <h3>{s.choosers}</h3>
            <SegmentedControl
                label={s.range}
                segments={ranges}
                value={range}
                onChange={setRange}
            />
            <Tabs
                label={s.range}
                tabs={ranges}
                value={range}
                onChange={setRange}
            />
            <h3>{s.cards}</h3>
            <div className="sg-grid">
                {cardVariants.map((variant) => (
                    <Card
                        key={variant}
                        variant={variant}
                        title={s.cardVariants[variant]}
                    >
                        <p>{s.observations}</p>
                    </Card>
                ))}
            </div>
            <h3>{s.cardAndStats}</h3>
            <Card title={s.outdoorTemp}>
                <div className="sg-grid">
                    <StatTile label={s.now} value="-3,4" unit="°C" />
                    <StatTile
                        label={s.wind}
                        value="12"
                        unit="m/s"
                        status="warning"
                    />
                    <StatTile
                        label={s.frost}
                        value="-30"
                        unit="°C"
                        status="danger"
                    />
                    <StatTile
                        label={s.airQuality}
                        value={s.good}
                        status="good"
                    />
                </div>
            </Card>
            <h3>{s.table}</h3>
            <DataTable caption={s.observations} columns={columns} rows={rows} />
            <h3>{s.states}</h3>
            <LoadingState />
            <EmptyState title={s.emptyTitle} hint={s.emptyHint} />
            <ErrorState hint={s.errorHint} onRetry={() => undefined} />
        </>
    );
};
