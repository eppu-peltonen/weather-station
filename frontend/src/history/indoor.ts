// Whether the Historia charts draw the indoor series.
import { metaHasIndoor } from "../meta";
import type { HistorySearch } from "./range";

/**
 * The indoor series are on when the URL asks for them and /api/meta lists them; a visitor's
 * meta never does, so a shared link with the toggle on asks a visitor for no indoor field.
 */
export const indoorOn = (
    search: HistorySearch,
    measures: readonly string[] | undefined,
) => search.indoor === true && metaHasIndoor(measures);
