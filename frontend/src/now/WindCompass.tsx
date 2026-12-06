import { strings } from "../strings";
import type { Compass as CompassModel } from "./current";

const POINTS = [
    { text: strings.now.compassNorth, x: 20, y: 7 },
    { text: strings.now.compassEast, x: 33, y: 22 },
    { text: strings.now.compassSouth, x: 20, y: 37 },
    { text: strings.now.compassWest, x: 7, y: 22 },
];

/** A small compass: the arrow points to where the wind blows from, per the 10 minute mean. */
export const Compass = ({ compass }: { compass: CompassModel }) => (
    <div className="compass">
        <svg
            className="compass-dial"
            viewBox="0 0 40 40"
            role="img"
            aria-label={compass.label}
        >
            <circle cx="20" cy="20" r="18" className="compass-ring" />
            {POINTS.map((p) => (
                <text key={p.text} x={p.x} y={p.y} className="compass-point">
                    {p.text}
                </text>
            ))}
            {compass.degrees != null && (
                <polygon
                    points="20,9 23,22 20,20 17,22"
                    className="compass-arrow"
                    transform={`rotate(${compass.degrees} 20 20)`}
                />
            )}
        </svg>
        <small className="now-note">{compass.gust}</small>
    </div>
);
