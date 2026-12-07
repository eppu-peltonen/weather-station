# Sääasema

A personal dashboard for an [Ambient Weather](https://ambientweather.net) station. It keeps the
station's full history in its own database and shows live readings, history charts, year-on-year
comparisons and monthly and yearly reports.

![The Now view: live readings from the station](docs/screenshots/now.png)

## Features

The web app's text is in Finnish; every string is in
[`frontend/src/strings.ts`](frontend/src/strings.ts), so another language can be added there.
The weather views are public. Signing in adds the Messages view and indoor readings.

**Now (Nyt).** The latest outdoor readings, refreshed every minute: temperature
and what it feels like, the day's low and high, wind with a compass and the day's strongest
gust, humidity, pressure with its three-hour trend, and rain today, this month and when it last
rained. A new station record for the day is called out.

**History (Historia).** Charts of temperature, wind, pressure, humidity, rain and sun (solar
radiation and UV) over 24 hours, 7, 30 or 90 days, a year, all time or a range of your own. The
Patterns tab (Kuviot) shows a calendar heat map of daily values, temperature by hour of the day,
and a wind rose.

![The History view: charts over a chosen range](docs/screenshots/history.png)

**Compare (Vertailu).** Each year side by side: the daily mean temperature of a month,
cumulative rain over the year, and monthly mean temperature and rainfall.

![The Compare view: years side by side](docs/screenshots/compare.png)

**Reports (Raportit).** A month or a year in figures (means, extremes with their dates, rain,
wind and pressure) and climate indicators such as frost days, hot days, tropical nights, dry and
wet spells and the effective heat sum, plus the station's records.

![The Reports view: a month in figures](docs/screenshots/reports.png)

**Messages (Sanomat).** Signed in only: the raw messages the station delivered in the last seven
days, searchable by time and flagged when they carried errors, and a chart of how many readings
arrived each day. Useful when readings go missing.

## How it works

```mermaid
flowchart LR
    AW["Ambient Weather<br/>REST and realtime APIs"] --> I["integration (Go)"]
    I --> DB[("SQLite")]
    DB --> API["API (Go)"]
    API --> WEB["web app (React, Vite)"]
```

- **integration** ([`integration/`](integration)) fetches the history it is missing at start-up,
  then follows the realtime feed, and writes every reading to SQLite. It also creates logins
  (`create-user`) and backfills missing columns (`backfill`).
- **API** ([`backend/src/`](backend/src)) reads that database, keeps a derived store of daily
  summaries and records in a second SQLite file, and serves JSON under `/api`.
- **web app** ([`frontend/`](frontend)) is a React single-page app built with Vite.

`legacy-backend/`, `legacy-frontend/` and `legacy-integration/` are old versions kept for
reference.

## Run your own

You need:

- an Ambient Weather station that reports to ambientweather.net, and its MAC address (shown on
  ambientweather.net);
- an API key and an application key, from Account > API Keys on ambientweather.net;
- Docker with Compose.

Then:

1. Copy the settings and fill them in:

   ```sh
   cp .env.example .env
   ```

   Set `DEVICE_MAC_ADDRESS`, `API_KEY` and `APP_KEY` to yours, and `JWT_SECRET` to a long
   random string (for example the output of `openssl rand -hex 32`). Each setting is explained
   in [`.env.example`](.env.example).

2. Set `STATION_TIME_ZONE` to the IANA name of the zone the station is in, for example
   `America/Denver`. It decides where a day starts in the daily summaries, records and reports,
   and the web app shows times in it. Unset, it is `Europe/Helsinki`; the API refuses to start
   on a name it cannot load, and rebuilds its derived store by itself after a change.

3. Start it:

   ```sh
   docker compose up -d --build
   ```

   This runs three containers: `integration`, `api`, and `web`, which serves the web app and
   proxies `/api` to the API. On its first start the integration fetches the station's history
   from Ambient Weather, which can take a while.

4. Create a login. The password is read from standard input; read it without echoing it, so it
   stays out of your shell history:

   ```bash
   read -rs PASSWORD
   printf '%s' "$PASSWORD" | docker compose exec -T integration /integration create-user alice
   unset PASSWORD
   ```

   Add `--reset` to change the password of an existing user.

5. Open `http://localhost:3000` (the port is `VITE_CLIENT_PORT`).

### Without Docker

Build the two Go programs (Go 1.25) and the web app (Node.js):

```sh
(cd integration/src && go build -o ../../bin/integration .)
(cd backend/src && go build -o ../../bin/api .)
(cd frontend && npm ci && npm run build)
```

Both programs read their settings from the environment, or from a `.env` file in the directory
they start in. Give both the same `DB_PATH`, as an absolute path in a directory that exists, and
the API a `DERIVED_DB_PATH` next to it. Run them as
services, serve `frontend/dist/` as static files with every unknown path falling back to
`index.html`, and proxy `/api/` to the API's `API_PORT` on the same origin.
[`frontend/nginx.conf.template`](frontend/nginx.conf.template) is a working example.

## Development

Fill in `.env` in the repository root, with `DB_PATH` and `DERIVED_DB_PATH` as absolute paths
in a directory that exists, so both programs open the same database. Then, each in its own
terminal from the repository root:

```sh
cd integration/src && cp ../../.env . && go run .   # fetch readings
cd backend/src && cp ../../.env . && go run .       # serve the API on API_PORT
cd frontend && npm install && npm run dev           # web app on VITE_CLIENT_PORT
```

The two Go programs read `.env` from the directory they start in; the web app reads the one in
the repository root.

The dev server does not proxy `/api`, so set `VITE_API_URL` to the API's address, for example
`http://localhost:3001/api`, and `ALLOWED_ORIGIN` to the dev server's origin
(`http://localhost:3000`, the default in `.env.example`).

The checks, which must pass before a change lands, are in [`.paja/checks`](.paja/checks): `go
vet` and `go test` for both Go programs, and the web app's type check and build. The web app
also has `npm test` and `npm run lint`.

Changes are built by Paja from GitHub issues labelled `factory`: an agent writes the change, the
checks run, and independent reviewer agents decide whether it lands.

## Operations

A merge to `main` never deploys. A pushed release tag, such as `v2026.12.07`, runs the **Deploy
to server** workflow, which tests and builds a release and hands it to the server's deploy
script. That script refuses a release whose settings the server lacks, checks that the services
come up, and goes back to the release before if they don't. Details, and how to add a setting,
roll back or read the logs, are in [`deploy/README.md`](deploy/README.md).

### Re-fetching missing UV and solar history

Since 16 May 2026 the stored rows lack `uv`, `solar_radiation` and some other fields that the
realtime messages used to drop. The integration has a one-off `backfill` command that pages
Ambient Weather's history endpoint (one request per second) back to that date and fills only the
empty columns of existing rows, matched on `date_utc`. It inserts no rows and never overwrites a
value that is already set.

Run it where the integration has its settings (`DB_PATH`, `BASE_URL`, `DEVICE_MAC_ADDRESS`,
`API_KEY`, `APP_KEY`), for example in the running container, where the database lives in its
volume:

    docker compose exec integration /integration backfill --dry-run   # how many rows it would fill
    docker compose exec integration /integration backfill             # fills them

The real run ends by reporting how many rows since 16 May 2026 still have no `uv`, and the date
ranges Ambient Weather no longer returned.

## License

MIT. See [`LICENSE`](LICENSE).
