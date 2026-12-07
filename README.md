# Ambient Weather stuff

## The station's time zone

Set `STATION_TIME_ZONE` in the backend's environment to the IANA name of the zone the station is
in, for example `America/Denver`. It decides where a day starts in the daily summaries, records and
reports, and the web app shows times in it. Unset, it is `Europe/Helsinki`; the backend refuses to
start on a name it cannot load. After a change the backend rebuilds its derived store
(`DERIVED_DB_PATH`) by itself at start-up.

## Re-fetching missing UV and solar history

Since 16 May 2026 the stored rows lack `uv`, `solar_radiation` and some other fields that the
realtime messages used to drop. The integration binary has a one-off `backfill` command that pages
Ambient Weather's history endpoint (one request per second) back to that date and fills only the
empty columns of existing rows, matched on `date_utc`. It inserts no rows and never overwrites a
value that is already set.

Run it where the integration has its `.env` / environment (`DB_PATH`, `BASE_URL`, `DEVICE_MAC_ADDRESS`,
`API_KEY`, `APP_KEY`), for example in the running container (the DB lives in its volume):

    docker exec saa-asema-integration /integration backfill --dry-run   # prints how many rows it would fill
    docker exec saa-asema-integration /integration backfill             # fills them

The real run ends by reporting how many rows since 16 May 2026 still have no `uv`, and the date
ranges Ambient Weather no longer returned.
