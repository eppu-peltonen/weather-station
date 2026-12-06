import { useState } from "react";
import { Button } from "./Button";
import { Card } from "./Card";
import { DataTable } from "./DataTable";
import { SegmentedControl } from "./SegmentedControl";
import { EmptyState, ErrorState, LoadingState } from "./States";
import { StatTile } from "./StatTile";
import { Tabs } from "./Tabs";

const ranges = [
    { value: "day", label: "Vuorokausi" },
    { value: "week", label: "Viikko" },
    { value: "month", label: "Kuukausi" },
] as const;

const columns = [
    { key: "time", label: "Aika" },
    { key: "temp", label: "Lämpötila" },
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
            <h3>Painikkeet</h3>
            <div className="sg-row">
                <Button variant="primary">Ensisijainen</Button>
                <Button>Toissijainen</Button>
                <Button disabled>Ei käytössä</Button>
            </div>
            <h3>Valitsin ja välilehdet</h3>
            <SegmentedControl
                label="Aikaväli"
                segments={ranges}
                value={range}
                onChange={setRange}
            />
            <Tabs
                label="Aikaväli"
                tabs={ranges}
                value={range}
                onChange={setRange}
            />
            <h3>Kortti ja tunnusluvut</h3>
            <Card title="Ulkolämpötila">
                <div className="sg-grid">
                    <StatTile label="Nyt" value="-3,4" unit="°C" />
                    <StatTile
                        label="Tuuli"
                        value="12"
                        unit="m/s"
                        status="warning"
                    />
                    <StatTile
                        label="Pakkanen"
                        value="-30"
                        unit="°C"
                        status="danger"
                    />
                    <StatTile label="Ilmanlaatu" value="Hyvä" status="good" />
                </div>
            </Card>
            <h3>Taulukko</h3>
            <DataTable caption="Havainnot" columns={columns} rows={rows} />
            <h3>Tilat</h3>
            <LoadingState />
            <EmptyState title="Ei havaintoja" hint="Valitse toinen aikaväli." />
            <ErrorState
                hint="Tarkista yhteys ja yritä uudelleen."
                onRetry={() => undefined}
            />
        </>
    );
};
