// Inbound messages as /api/messages returns them, and the decisions the Sanomat page makes
// about them: which page and dates the URL asks for, and what path to fetch.
import { formatDate, formatTime } from "../format";

export const PAGE_SIZE = 50;
const DAY_MS = 24 * 3_600_000;
const WINDOW_DAYS = 7;
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

export type MessageDto = {
    id: number;
    created_at: string;
    error_count: number;
};

export type MessageErrorDto = {
    id: number;
    created_at: string;
    level: string;
    log_message: string;
};

export type MessageDetailDto = {
    id: number;
    message: string | null;
    created_at: string;
    errors: MessageErrorDto[];
};

export type PageDto<T> = {
    data: T[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
};

/** What the URL holds: the page and the date filter, each optional. */
export type MessagesSearch = { page?: number; from?: string; to?: string };

/** A filter that is always set: the URL's dates, or a week either side of today. */
export type MessagesQuery = { page: number; from: string; to: string };

const isoDay = (date: Date) => date.toISOString().slice(0, 10);

/** Reads the URL's search object once; anything malformed becomes "not set". */
export function parseSearch(raw: Record<string, unknown>): MessagesSearch {
    const page = Number(raw.page);
    const day = (v: unknown) =>
        typeof v === "string" && ISO_DAY.test(v) ? v : undefined;
    return {
        page: Number.isInteger(page) && page > 1 ? page : undefined,
        from: day(raw.from),
        to: day(raw.to),
    };
}

/** The filter to fetch: the URL's values with the default week-either-side filled in. */
export function resolveQuery(search: MessagesSearch, now: Date): MessagesQuery {
    return {
        page: search.page ?? 1,
        from:
            search.from ??
            isoDay(new Date(now.getTime() - WINDOW_DAYS * DAY_MS)),
        to: search.to ?? isoDay(new Date(now.getTime() + WINDOW_DAYS * DAY_MS)),
    };
}

/** The API path of one page of messages. */
export function messagesPath(q: MessagesQuery): string {
    const params = new URLSearchParams({
        page: String(q.page),
        pageSize: String(PAGE_SIZE),
        startDate: q.from,
        endDate: q.to,
    });
    return `/messages?${params}`;
}

/** A timestamp like `ti 2.12. klo 14.00`. */
export function formatStamp(iso: string): string {
    const date = new Date(iso);
    return `${formatDate(date)} ${formatTime(date)}`;
}

/** The raw message pretty-printed when it is JSON, as received otherwise. Null if missing. */
export function prettyMessage(raw: string | null): string | null {
    if (!raw) return null;
    try {
        return JSON.stringify(JSON.parse(raw), null, 2);
    } catch {
        return raw;
    }
}
