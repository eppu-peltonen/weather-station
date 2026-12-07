# Deploying Weather Station Dashboard

The server runs the backend (`saa-asema-api`), the integration (`saa-asema-integration`) and
the built web app behind Caddy, from `/var/www/saa-asema`. A merge to `main` never deploys:
a pushed release tag does.

## Deploy

Tag the commit on `main` with the date, adding `.2`, `.3` for a second deploy on one day:

```sh
git fetch origin main
git tag v2026.12.07 origin/main
git push origin v2026.12.07
```

The **Deploy to server** workflow (`.github/workflows/deploy.yml`) then tests the backend,
the integration and the web app, builds a bundle (both binaries, the web app and
`.env.example`), copies it to the server and runs `saa-asema-deploy release`. That:

1. unpacks the bundle into `releases/<tag>`;
2. stops, switching nothing, if `backend/.env` or `integration/.env` lacks a key that the
   release's `.env.example` lists for that service, and names each one;
3. points `current` at the release and restarts both services;
4. waits until both have stayed up for 8 seconds and `http://127.0.0.1:<API_PORT>/api/`
   answers, within 30 seconds;
5. if they don't, points `current` back at the release before, restarts it and fails the
   workflow.

It keeps the five newest releases, and always the current and previous ones.

## A new setting

`.env.example` is the list of settings. Its `# --- ... ---` headings say which service reads
a key: one that names `backend` or `integration` (or both). When a change adds a key there,
the next deploy stops until the server has it. Set it, then switch to the release that
stopped:

```sh
sudo saa-asema-env set backend STATION_TIME_ZONE Europe/Helsinki
sudo saa-asema-deploy switch v2026.12.07
```

`saa-asema-env` only sets keys the current release's `.env.example` lists, and only values
of letters, digits and `_./:@,+=-`. A value given on the command line shows in the process
list while it runs, so set secrets (`JWT_SECRET`, `API_KEY`, `APP_KEY`) by editing the file
as root. `sudo saa-asema-env keys backend` lists the keys set, never the values.

## Look, roll back, restart

```sh
sudo saa-asema-deploy status              # releases, services, API, missing settings
sudo saa-asema-deploy logs api 200        # or: logs integration 200
sudo saa-asema-deploy rollback            # back to the previous release
sudo saa-asema-deploy switch v2026.12.07  # any release still on the server
sudo saa-asema-deploy restart             # after a settings change
```

## On the server

```text
/var/www/saa-asema/
  releases/<tag>/                 backend/, integration/, frontend/, env.example
  current -> releases/<tag>       what runs
  previous -> releases/<tag>      what ran before
  backend/saa-asema-api           -> current/backend/saa-asema-api   (systemd's ExecStart)
  integration/saa-asema-integration -> current/integration/...
  frontend -> current/frontend    (Caddy's root)
  backend/.env, integration/.env  the settings, root's, mode 600
  data/                           the databases, never touched by a deploy
```

The systemd units and the Caddyfile point at the same paths as before; the symlinks move.
A rollback swaps binaries and web app, not data: a release that changed a database's shape
can leave data the release before doesn't expect.

servu's account (`aiuser`) may run `saa-asema-deploy` and `saa-asema-env` through sudo and
nothing else (`sudoers`). Both tools check their arguments themselves, and refuse `release`
to `aiuser`: it can switch between releases the workflow put on the server, roll back,
restart, read status and logs, and set listed settings.

## Setting the server up

Once, as root, from a copy of this folder plus the repository's `.env.example` (or with the
whole checkout):

```sh
sudo bash deploy/install.sh
```

It installs both tools in `/usr/local/sbin`, the sudoers rule (checked with `visudo` first),
makes both `.env` files root's with mode 600, and moves what runs now into
`releases/v0-initial` with the symlinks in its place. It restarts nothing. Run it again after
a change to anything in `deploy/`: the server only runs the installed copies.

## Testing these scripts

`test.sh` runs the tools, `install.sh` and the sudoers rule (with classic sudo, or sudo-rs
with `SUDO=/usr/lib/cargo/bin/sudo`) against fake `systemctl`, `journalctl` and `curl`. It
rewrites `/var/www/saa-asema`, `/usr/local` and `/etc/sudoers.d`, so only on a throwaway
Ubuntu machine or container, as root:

```sh
SAA_ASEMA_THROWAWAY=yes bash deploy/test.sh
```
