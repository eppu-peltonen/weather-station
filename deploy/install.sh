#!/bin/bash
# One-time (and re-runnable) server setup for tag deploys. Run as root on the server from a
# copy of this deploy/ folder:  sudo bash install.sh
#
# It installs saa-asema-deploy and saa-asema-env in /usr/local/sbin, the sudoers rule for
# servu's aiuser, makes the settings files readable by root only, and the first time moves
# what runs now into releases/v0-initial with symlinks in its place. It restarts nothing:
# the running services keep running, and the next deploy starts the new layout.
set -euo pipefail
umask 022
export PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin

ROOT=/var/www/saa-asema
HERE=$(cd "$(dirname "$0")" && pwd)
INITIAL=v0-initial

die() { echo "install.sh: $*" >&2; exit 1; }
say() { echo "install.sh: $*"; }

[[ $EUID -eq 0 ]] || die "run it as root: sudo bash $0"
[[ -d $ROOT ]] || die "$ROOT does not exist; this is for the server Sääasema already runs on"
for f in saa-asema-deploy saa-asema-env sudoers; do
  [[ -f $HERE/$f ]] || die "$HERE/$f is missing; copy the whole deploy/ folder"
done
example=$HERE/env.example
[[ -f $example ]] || example=$HERE/../.env.example
[[ -f $example ]] || die "no env.example next to $0 or .env.example above it"

# 1. The tools, root's and not writable by anyone else.
install -o root -g root -m 755 "$HERE/saa-asema-deploy" /usr/local/sbin/saa-asema-deploy
install -o root -g root -m 755 "$HERE/saa-asema-env" /usr/local/sbin/saa-asema-env
say "installed /usr/local/sbin/saa-asema-deploy and /usr/local/sbin/saa-asema-env"

# 2. The sudoers rule, checked before it goes live.
tmp=$(mktemp /etc/sudoers.d/.saa-asema.XXXXXX)
trap 'rm -f -- "$tmp"' EXIT
cat "$HERE/sudoers" > "$tmp"
chmod 440 "$tmp"
visudo -cf "$tmp" >/dev/null || die "visudo rejected $HERE/sudoers; nothing was changed in /etc/sudoers.d"
mv -f "$tmp" /etc/sudoers.d/saa-asema
trap - EXIT
say "installed /etc/sudoers.d/saa-asema"

# 3. The settings files: root only (systemd reads them as root).
for service in backend integration; do
  if [[ -f $ROOT/$service/.env ]]; then
    chown root:root "$ROOT/$service/.env"
    chmod 600 "$ROOT/$service/.env"
  fi
done
say "made $ROOT/backend/.env and $ROOT/integration/.env readable by root only"

# 4. The release layout, once.
if [[ -L $ROOT/current ]]; then
  say "$ROOT/current exists; the release layout is already in place"
else
  [[ -f $ROOT/backend/saa-asema-api && ! -L $ROOT/backend/saa-asema-api ]] || die "$ROOT/backend/saa-asema-api is not a file"
  [[ -f $ROOT/integration/saa-asema-integration && ! -L $ROOT/integration/saa-asema-integration ]] || die "$ROOT/integration/saa-asema-integration is not a file"
  [[ -d $ROOT/frontend && ! -L $ROOT/frontend ]] || die "$ROOT/frontend is not a folder"

  release=$ROOT/releases/$INITIAL
  rm -rf -- "$ROOT/releases/.staging-$INITIAL"
  staging=$ROOT/releases/.staging-$INITIAL
  mkdir -p "$staging/backend" "$staging/integration"
  cp -p "$ROOT/backend/saa-asema-api" "$staging/backend/"
  cp -p "$ROOT/integration/saa-asema-integration" "$staging/integration/"
  cp -a "$ROOT/frontend" "$staging/frontend"
  cp "$example" "$staging/env.example"
  chown -R root:root "$staging"
  chmod -R go-w "$staging"
  mv -T "$staging" "$release"

  ln -sfn "releases/$INITIAL" "$ROOT/current"
  ln -sfn "$ROOT/current/backend/saa-asema-api" "$ROOT/backend/.saa-asema-api.new"
  mv -T "$ROOT/backend/.saa-asema-api.new" "$ROOT/backend/saa-asema-api"
  ln -sfn "$ROOT/current/integration/saa-asema-integration" "$ROOT/integration/.saa-asema-integration.new"
  mv -T "$ROOT/integration/.saa-asema-integration.new" "$ROOT/integration/saa-asema-integration"
  mv -T "$ROOT/frontend" "$ROOT/.frontend.old"
  ln -sfn current/frontend "$ROOT/frontend"
  rm -rf -- "$ROOT/.frontend.old"
  say "moved what runs now into $release; $ROOT/current points at it"
fi

echo
/usr/local/sbin/saa-asema-deploy status
