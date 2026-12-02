#!/usr/bin/env bash
# PhoeniXServ Cloud (phxserv-cloud) updater.
#
# Update an existing install:
#   curl -fsSL https://raw.githubusercontent.com/kangpcode/phxserv-cloud/main/scripts/update.sh | bash
#
# Or run locally inside the install directory:
#   bash scripts/update.sh
set -euo pipefail

CLOUD_REPO="${CLOUD_REPO:-https://github.com/kangpcode/phxserv-cloud.git}"
CLOUD_BRANCH="${CLOUD_BRANCH:-main}"
CLOUD_DIR="${CLOUD_DIR:-/opt/phxserv-cloud}"
SERVICE_NAME="phxserv-cloud"

log() { printf '\033[1;36m[phxserv-cloud]\033[0m %s\n' "$*"; }
err() { printf '\033[1;31m[phxserv-cloud]\033[0m %s\n' "$*" >&2; }

if [ ! -d "${CLOUD_DIR}/.git" ]; then
  err "No existing install at ${CLOUD_DIR}. Run install.sh first."
  exit 1
fi

cd "${CLOUD_DIR}"
log "Current version: $(node -p "require('./package.json').version" 2>/dev/null || echo unknown)"

log "Fetching latest ${CLOUD_BRANCH}..."
git fetch --depth 1 origin "${CLOUD_BRANCH}"
TARGET="$(git rev-parse "origin/${CLOUD_BRANCH}")"
CURRENT="$(git rev-parse HEAD)"
if [ "${TARGET}" = "${CURRENT}" ]; then
  log "Already up to date."
else
  git reset --hard "${TARGET}"
  log "Installing dependencies..."
  npm install --omit=dev || npm install
  log "Rebuilding..."
  npm run build
  log "Updated to $(node -p "require('./package.json').version")"
fi

if command -v systemctl >/dev/null 2>&1 && systemctl list-unit-files | grep -q "${SERVICE_NAME}.service"; then
  log "Restarting ${SERVICE_NAME}..."
  sudo systemctl restart "${SERVICE_NAME}"
fi

log "Update complete."