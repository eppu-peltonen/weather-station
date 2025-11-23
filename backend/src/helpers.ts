/**  */
export const roundToPrecision = (
    value: number | null,
    precision: number,
): number | null => {
    if (value === null) {
        return value;
    }
    const factor = 10 ** precision;
    return Math.round(value * factor) / factor;
};
