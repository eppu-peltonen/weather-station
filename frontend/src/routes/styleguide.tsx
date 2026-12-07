import { createFileRoute } from "@tanstack/react-router";
import { ChartSamples } from "../components/ChartSamples";
import { ComponentSamples } from "../components/ComponentSamples";
import { Navigation } from "../components/Navigation";
import { strings } from "../strings";
import {
    colourRoles,
    elevationLevels,
    shapeTokens,
    spacingTokens,
    statuses,
    typeRoles,
} from "../tokens";

const themes = ["light", "dark"] as const;
const sample = "Sääasema: ä ö å Ä Ö Å 0123456789";
const v = (name: string) => `var(--${name})`;

const Colours = () => (
    <div className="sg-grid">
        {colourRoles.map(({ role, on }) => (
            <div
                key={role}
                className="sg-role"
                style={
                    on
                        ? { background: v(role), color: v(on) }
                        : { borderColor: v(role) }
                }
            >
                --{role}
                {on && (
                    <>
                        <br />
                        --{on}
                    </>
                )}
            </div>
        ))}
    </div>
);

const Status = () => (
    <div className="sg-grid">
        {Object.entries(statuses).map(([name, s]) => (
            <div key={name}>
                <p style={{ color: v(s.text) }}>--{s.text}</p>
                <p
                    className="sg-role"
                    style={{
                        background: v(s.container),
                        color: v(`on-${s.container}`),
                    }}
                >
                    {name}: Hälytys
                </p>
            </div>
        ))}
    </div>
);

const Type = () => (
    <>
        {typeRoles.map((role) => (
            <p
                key={role}
                className="sg-type"
                style={{
                    fontSize: v(`${role}-size`),
                    lineHeight: v(`${role}-line-height`),
                    fontWeight: v(`${role}-weight`),
                }}
            >
                <span className="sg-type-name">--{role}</span>
                Säätila 1 234,5
            </p>
        ))}
        <p>{sample}</p>
    </>
);

const Spacing = () => (
    <>
        {spacingTokens.map((name) => (
            <div key={name} className="sg-space">
                <span className="sg-bar" style={{ width: v(name) }} />
                --{name}
            </div>
        ))}
    </>
);

const Shapes = () => (
    <div className="sg-grid">
        {shapeTokens.map((name) => (
            <div
                key={name}
                className="sg-shape"
                style={{ borderRadius: v(name) }}
            >
                --{name}
            </div>
        ))}
    </div>
);

const Elevations = () => (
    <div className="sg-grid">
        {elevationLevels.map((n) => (
            <div
                key={n}
                className="sg-elevation"
                style={{
                    background: v(`elevation-${n}-surface`),
                    boxShadow: v(`elevation-${n}`),
                }}
            >
                --elevation-{n}
            </div>
        ))}
    </div>
);

const Panel = ({ theme }: { theme: (typeof themes)[number] }) => (
    <section className="sg-panel" data-theme={theme}>
        <h2>Teema: {theme}</h2>
        <h3>{strings.styleguide.colours}</h3>
        <Colours />
        <h3>{strings.styleguide.state}</h3>
        <Status />
        <h3>{strings.styleguide.fonts}</h3>
        <Type />
        <h3>{strings.styleguide.spacing}</h3>
        <Spacing />
        <h3>{strings.styleguide.shapes}</h3>
        <Shapes />
        <h3>{strings.styleguide.elevation}</h3>
        <Elevations />
        <ComponentSamples />
        <ChartSamples />
    </section>
);

const Styleguide = () => (
    <>
        <Navigation />
        <main className="sg-page">
            <h1>Styleguide</h1>
            {themes.map((theme) => (
                <Panel key={theme} theme={theme} />
            ))}
        </main>
    </>
);

export const Route = createFileRoute("/styleguide")({ component: Styleguide });
