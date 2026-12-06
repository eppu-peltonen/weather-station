import { strings } from "../strings";

/** Adds the indoor series to the temperature and humidity charts. */
export const IndoorToggle = ({
    checked,
    onChange,
}: {
    checked: boolean;
    onChange: (checked: boolean) => void;
}) => (
    <label className="history-indoor">
        <input
            type="checkbox"
            checked={checked}
            onChange={(e) => onChange(e.target.checked)}
        />{" "}
        {strings.history.indoorToggle}
    </label>
);
