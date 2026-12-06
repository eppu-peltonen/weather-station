import { createFileRoute } from "@tanstack/react-router";
import { ComponentSamples } from "../components/ComponentSamples";
import { Navigation } from "../components/Navigation";
import {
    colourTokens,
    shapeTokens,
    spacingTokens,
    textTokens,
} from "../tokens";

const themes = ["light", "dark"] as const;
const sample = "Sääasema: ä ö å Ä Ö Å 0123456789";
const v = (name: string) => `var(--${name})`;

const Colours = () => (
    <div className="sg-grid">
        {colourTokens.map((name) => (
            <div key={name} className="sg-swatch">
                <span style={{ background: v(name) }} className="sg-chip" />
                --{name}
            </div>
        ))}
    </div>
);

const Faces = () => (
    <>
        <p className="sg-hand" style={{ fontSize: v("text-48") }}>
            {sample}
        </p>
        <p className="sg-tabular">{sample}</p>
        <p className="sg-tabular">1 111,11 / 8 888,88 °C</p>
    </>
);

const Type = () => (
    <>
        {textTokens.map((name) => (
            <p key={name} style={{ fontSize: v(name) }}>
                --{name} Säätila
            </p>
        ))}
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

const Status = () => (
    <div className="sg-grid">
        {(["good", "warning", "danger"] as const).map((s) => (
            <p
                key={s}
                className="sg-shape"
                style={{ background: v(`${s}-fill`), color: v(`${s}-text`) }}
            >
                {s}: Hälytys
            </p>
        ))}
    </div>
);

const Panel = ({ theme }: { theme: (typeof themes)[number] }) => (
    <section className="sg-panel" data-theme={theme}>
        <h2>Teema: {theme}</h2>
        <h3>Värit</h3>
        <Colours />
        <h3>Tila</h3>
        <Status />
        <h3>Kirjasimet</h3>
        <Faces />
        <Type />
        <h3>Välit</h3>
        <Spacing />
        <h3>Muodot ja varjo</h3>
        <Shapes />
        <ComponentSamples />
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
