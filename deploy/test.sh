#!/bin/bash
# Tests saa-asema-deploy, saa-asema-env, install.sh and the sudoers rule on a THROWAWAY
# Ubuntu machine or container, as root: it writes /var/www/saa-asema, /usr/local/sbin,
# /usr/local/bin and /etc/sudoers.d, adds the users ubuntu and aiuser, and puts fake
# systemctl, journalctl and curl first in PATH. Never run it on the server.
#
#   SAA_ASEMA_THROWAWAY=yes bash deploy/test.sh
set -euo pipefail
[[ ${SAA_ASEMA_THROWAWAY:-} == yes ]] || { echo "only on a throwaway machine: SAA_ASEMA_THROWAWAY=yes bash $0" >&2; exit 2; }
[[ $EUID -eq 0 ]] || { echo "run as root" >&2; exit 2; }

HERE=$(cd "$(dirname "$0")" && pwd)
ROOT=/var/www/saa-asema
FAKE=/tmp/saa-asema-fake
WORK=$(mktemp -d)
failures=0

pass() { echo "ok   $*"; }
fail() { echo "FAIL $*"; failures=$((failures + 1)); }
expect_ok() { local name=$1; shift; if "$@" >"$WORK/out" 2>&1; then pass "$name"; else fail "$name"; sed 's/^/     /' "$WORK/out"; fi; }
expect_fail() { local name=$1; shift; if "$@" >"$WORK/out" 2>&1; then fail "$name (it succeeded)"; sed 's/^/     /' "$WORK/out"; else pass "$name"; fi; }
expect_out() { if grep -q -- "$1" "$WORK/out"; then pass "  says: $1"; else fail "  should say: $1"; sed 's/^/     /' "$WORK/out"; fi; }
current() { basename "$(readlink "$ROOT/current")"; }
is() { if [[ $2 == "$3" ]]; then pass "$1"; else fail "$1: got '$2', want '$3'"; fi; }

# --- A server as it is before install.sh ----------------------------------------------------
id ubuntu >/dev/null 2>&1 || useradd -m ubuntu
id aiuser >/dev/null 2>&1 || useradd -m aiuser
rm -rf "$ROOT" "$FAKE" /etc/sudoers.d/saa-asema /usr/local/sbin/saa-asema-*
mkdir -p "$ROOT/backend" "$ROOT/integration" "$ROOT/frontend" "$ROOT/data" "$FAKE" /run/lock
echo old-api > "$ROOT/backend/saa-asema-api"
echo old-integration > "$ROOT/integration/saa-asema-integration"
echo old-frontend > "$ROOT/frontend/index.html"
chmod 755 "$ROOT/backend/saa-asema-api" "$ROOT/integration/saa-asema-integration"
printf 'DB_PATH=/x\nAPI_PORT=3003\nJWT_SECRET=s\nALLOWED_ORIGIN=https://x\nDERIVED_DB_PATH=/y\n' > "$ROOT/backend/.env"
printf 'DB_PATH=/x\nBASE_URL=u\nRT_BASE_URL=r\nDEVICE_MAC_ADDRESS=m\nAPI_KEY=k\nAPP_KEY=a\n' > "$ROOT/integration/.env"
chmod 644 "$ROOT/backend/.env" "$ROOT/integration/.env"

# Fakes: a service is "active" unless the binary it would run (through the symlinks) says
# "broken"; the API answers when saa-asema-api is active.
cat > /usr/local/bin/systemctl <<'EOF'
#!/bin/bash
echo "systemctl $*" >> /tmp/saa-asema-fake/calls
unit=${2:-}
bin() { case $unit in saa-asema-api) readlink -f /var/www/saa-asema/backend/saa-asema-api ;; *) readlink -f /var/www/saa-asema/integration/saa-asema-integration ;; esac; }
case $1 in
  restart) if grep -q broken "$(bin)"; then echo activating > "/tmp/saa-asema-fake/$unit"; else echo active > "/tmp/saa-asema-fake/$unit"; fi ;;
  is-active) s=$(cat "/tmp/saa-asema-fake/$unit" 2>/dev/null || echo active); echo "$s"; [[ $s == active ]] ;;
esac
EOF
cat > /usr/local/bin/curl <<'EOF'
#!/bin/bash
[[ $(cat /tmp/saa-asema-fake/saa-asema-api 2>/dev/null || echo active) == active ]]
EOF
cat > /usr/local/bin/journalctl <<'EOF'
#!/bin/bash
echo "journal $*"
EOF
chmod 755 /usr/local/bin/systemctl /usr/local/bin/curl /usr/local/bin/journalctl

# Bundles shaped like the deploy workflow's.
bundle() { # bundle <tag> <api content> [env.example]
  local d=$WORK/b-$1
  mkdir -p "$d/backend" "$d/integration" "$d/frontend"
  echo "$2" > "$d/backend/saa-asema-api"
  echo "integration-$1" > "$d/integration/saa-asema-integration"
  echo "frontend-$1" > "$d/frontend/index.html"
  cp "${3:-$HERE/../.env.example}" "$d/env.example"
  tar -czf "$WORK/$1.tar.gz" -C "$d" backend integration frontend env.example
  echo "$WORK/$1.tar.gz"
}

# --- install.sh -----------------------------------------------------------------------------
expect_ok "install.sh runs" bash "$HERE/install.sh"
expect_out "STATION_TIME_ZONE"
is "current is v0-initial" "$(current)" v0-initial
is "api binary is a symlink into current" "$(readlink -f "$ROOT/backend/saa-asema-api")" "$ROOT/releases/v0-initial/backend/saa-asema-api"
is "frontend is served through current" "$(cat "$ROOT/frontend/index.html")" old-frontend
is "backend .env is root's, 600" "$(stat -c '%U %a' "$ROOT/backend/.env")" "root 600"
is "integration .env is root's, 600" "$(stat -c '%U %a' "$ROOT/integration/.env")" "root 600"
is "sudoers rule is 440" "$(stat -c '%a' /etc/sudoers.d/saa-asema)" 440
expect_ok "install.sh runs again" bash "$HERE/install.sh"
expect_out "already in place"
is "no restart at install" "$(grep -c restart "$FAKE/calls" 2>/dev/null || true)" 0

# --- A release that needs a setting the server lacks ----------------------------------------
b=$(bundle v2026.12.07 new-api)
expect_fail "release stops on a missing setting" saa-asema-deploy release "$b" v2026.12.07
expect_out "STATION_TIME_ZONE in $ROOT/backend/.env"
is "still on v0-initial" "$(current)" v0-initial

# --- saa-asema-env -------------------------------------------------------------------------
expect_ok "env set an allowed key" saa-asema-env set backend STATION_TIME_ZONE Europe/Helsinki
is ".env stays root's, 600" "$(stat -c '%U %a' "$ROOT/backend/.env")" "root 600"
expect_fail "env refuses a key env.example does not list" saa-asema-env set backend LD_PRELOAD /tmp/x.so
expect_fail "env refuses an integration key for backend" saa-asema-env set backend API_KEY x
expect_fail "env refuses a value with a newline" saa-asema-env set backend ALLOWED_ORIGIN $'a\nLD_PRELOAD=/x'
expect_fail "env refuses quotes" saa-asema-env set backend ALLOWED_ORIGIN 'a"b'
expect_ok "env keys lists names" saa-asema-env keys backend
if grep -q '=' "$WORK/out"; then fail "  keys printed a value"; else pass "  keys printed no values"; fi
expect_ok "env set replaces, not duplicates" saa-asema-env set backend STATION_TIME_ZONE Europe/Helsinki
is "one STATION_TIME_ZONE line" "$(grep -c '^STATION_TIME_ZONE=' "$ROOT/backend/.env")" 1

# --- Deploy, switch, rollback --------------------------------------------------------------
expect_ok "release goes live" saa-asema-deploy switch v2026.12.07
is "current is v2026.12.07" "$(current)" v2026.12.07
is "previous is v0-initial" "$(basename "$(readlink "$ROOT/previous")")" v0-initial
is "frontend follows" "$(cat "$ROOT/frontend/index.html")" frontend-v2026.12.07

b=$(bundle v2026.12.07.2 broken)
expect_fail "a broken release fails" saa-asema-deploy release "$b" v2026.12.07.2
expect_out "going back to v2026.12.07"
expect_out "is live again"
is "back on v2026.12.07" "$(current)" v2026.12.07
is "previous unchanged" "$(basename "$(readlink "$ROOT/previous")")" v0-initial

expect_ok "rollback" saa-asema-deploy rollback
is "rolled back to v0-initial" "$(current)" v0-initial
expect_ok "rollback again" saa-asema-deploy rollback
is "and forward to v2026.12.07" "$(current)" v2026.12.07

mkdir -p "$WORK/bad"; echo x > "$WORK/bad/x"; tar -czf "$WORK/bad.tar.gz" -C "$WORK/bad" x
expect_fail "a bundle without the binaries is refused" saa-asema-deploy release "$WORK/bad.tar.gz" v2026.12.08
if [[ -e $ROOT/releases/v2026.12.08 ]]; then fail "  left releases/v2026.12.08"; else pass "  and leaves nothing"; fi
expect_fail "a bad tag is refused" saa-asema-deploy switch ../../etc
expect_fail "an unknown release is refused" saa-asema-deploy switch v1999.01.01
expect_ok "status" saa-asema-deploy status
expect_out "current:  v2026.12.07"
expect_out "settings: all present"
expect_ok "logs" saa-asema-deploy logs integration 20
expect_out "journal --no-pager -n 20 -u saa-asema-integration"
expect_fail "logs refuses another unit" saa-asema-deploy logs ssh
expect_fail "logs refuses an option as lines" saa-asema-deploy logs api --pager

for i in 1 2 3 4 5 6; do
  b=$(bundle "v2026.12.1$i" "api-$i"); saa-asema-deploy release "$b" "v2026.12.1$i" >/dev/null
done
is "old releases pruned to 5" "$(find "$ROOT/releases" -mindepth 1 -maxdepth 1 -type d ! -name '.*' | wc -l)" 5
if [[ -d $ROOT/releases/v2026.12.15 ]]; then pass "  previous kept"; else fail "  previous release was pruned"; fi

# --- Through sudo as aiuser ------------------------------------------------------------------
SUDO=${SUDO:-sudo}  # SUDO=/usr/lib/cargo/bin/sudo tests sudo-rs, which Ubuntu 25.10 uses
as_aiuser() { su -s /bin/bash aiuser -c "$*"; }
b=$(bundle v2026.12.20 ok-api); chmod 644 "$b"; chmod 755 "$WORK"
expect_ok "aiuser: status" as_aiuser "$SUDO -n /usr/local/sbin/saa-asema-deploy status"
expect_ok "aiuser: rollback" as_aiuser "$SUDO -n /usr/local/sbin/saa-asema-deploy rollback"
is "  rolled back" "$(current)" v2026.12.15
expect_ok "aiuser: switch" as_aiuser "$SUDO -n /usr/local/sbin/saa-asema-deploy switch v2026.12.16"
expect_ok "aiuser: restart" as_aiuser "$SUDO -n /usr/local/sbin/saa-asema-deploy restart"
expect_ok "aiuser: env set" as_aiuser "$SUDO -n /usr/local/sbin/saa-asema-env set backend ALLOWED_ORIGIN https://example.org"
expect_fail "aiuser: may not install a release" as_aiuser "$SUDO -n /usr/local/sbin/saa-asema-deploy release $b v2026.12.20"
expect_out "may not install a new release"
expect_fail "aiuser: no other sudo" as_aiuser "$SUDO -n /usr/bin/id"
expect_fail "aiuser: no sudo bash" as_aiuser "$SUDO -n /bin/bash -c id"
expect_fail "aiuser: cannot read .env" as_aiuser "cat $ROOT/backend/.env"
expect_fail "aiuser: cannot write releases" as_aiuser "touch $ROOT/releases/x"

rm -rf "$WORK"
echo
if [[ $failures -eq 0 ]]; then echo "all passed"; else echo "$failures failed"; exit 1; fi
