import { fixtures } from "../chart/fixtures";
import { strings } from "../strings";
import { Chart } from "./Chart";

const s = strings.styleguide;

const samples = [
    { key: "line", label: s.line, height: "standard" },
    { key: "band", label: s.band, height: "standard" },
    { key: "bar", label: s.bar, height: "standard" },
    { key: "heat", label: s.heat, height: "tall" },
    { key: "rose", label: s.rose, height: "tall" },
] as const;

/** Every chart type once on fixture data, plus a sparkline and the three states. */
export const ChartSamples = () => (
    <>
        <h3>{s.charts}</h3>
        {samples.map(({ key, label, height }) => (
            <section key={key}>
                <h4>{label}</h4>
                <Chart
                    height={height}
                    state={{ status: "ready", spec: fixtures[key] }}
                />
            </section>
        ))}
        <h4>{s.hourly}</h4>
        <Chart
            height="sparkline"
            state={{ status: "ready", spec: fixtures.line }}
        />
    </>
);
