#!/usr/bin/env bash
# PhoeniXServ Cloud (phxserv-cloud) one-shot installer.
#
# One-time install via curl:
#   curl -fsSL https://raw.githubusercontent.com/kangpcode/phxserv-cloud/main/scripts/install.sh | bash
#
# Or with options:
#   CLOUD_REPO=https://github.com/kangpcode/phxserv-cloud.git CLOUD_BRANCH=main \
#   CLOUD_DIR=/opt/phxserv-cloud PORT=8888 bash scripts/install.sh
#
# The installer is idempotent: running it again updates the existing install
# while preserving the existing .env (credentials are NOT regenerated).
set -euo pipefail

CLOUD_REPO="${CLOUD_REPO:-https://github.com/kangpcode/phxserv-cloud.git}"
CLOUD_BRANCH="${CLOUD_BRANCH:-main}"
CLOUD_DIR="${CLOUD_DIR:-/opt/phxserv-cloud}"
PORT="${PORT:-8888}"
HOST="${HOST:-0.0.0.0}"
NODE_MAJOR="${NODE_MAJOR:-22}"
SERVICE_NAME="phxserv-cloud"

log() { printf '\033[1;36m[phxserv-cloud]\033[0m %s\n' "$*"; }
err() { printf '\033[1;31m[phxserv-cloud]\033[0m %s\n' "$*" >&2; }

need_cmd() {
  command -v "$1" >/dev/null 2>&1 || { err "Missing required command: $1"; exit 1; }
}

rand_hex() { (openssl rand -hex 16 2>/dev/null || head -c 16 /dev/urandom | od -An -tx1 | tr -d ' \n'); }

install_node() {
  if command -v node >/dev/null 2>&1; then
    local cur
    cur="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)"
    if [ "$cur" -ge "$NODE_MAJOR" ]; then
      log "Node.js $(node -v) already satisfies >= ${NODE_MAJOR}."
      return
    fi
    log "Node.js ${cur}.x found, need >= ${NODE_MAJOR}. Installing Node ${NODE_MAJOR}..."
  fi

  if command -v apt-get >/dev/null 2>&1; then
    curl -fsSL "https://deb.nodesource.com/setup_${NODE_MAJOR}.x" | sudo -E bash -
    sudo apt-get install -y nodejs
  elif command -v dnf >/dev/null 2>&1; then
    curl -fsSL "https://rpm.nodesource.com/setup_${NODE_MAJOR}.x" | sudo bash -
    sudo dnf install -y nodejs
  elif command -v yum >/dev/null 2>&1; then
    curl -fsSL "https://rpm.nodesource.com/setup_${NODE_MAJOR}.x" | sudo bash -
    sudo yum install -y nodejs
  elif command -v apk >/dev/null 2>&1; then
    sudo apk add --no-cache "nodejs>=${NODE_MAJOR}" npm
  else
    err "Could not detect a supported package manager. Install Node.js >= ${NODE_MAJOR} manually."
    exit 1
  fi
  log "Node.js $(node -v) installed."
}

fetch_source() {
  need_cmd git
  if [ -d "${CLOUD_DIR}/.git" ]; then
    log "Updating existing source in ${CLOUD_DIR}..."
    git -C "${CLOUD_DIR}" fetch --depth 1 origin "${CLOUD_BRANCH}"
    git -C "${CLOUD_DIR}" reset --hard "origin/${CLOUD_BRANCH}"
  else
    log "Cloning ${CLOUD_REPO} (${CLOUD_BRANCH}) into ${CLOUD_DIR}..."
    sudo mkdir -p "$(dirname "${CLOUD_DIR}")"
    sudo rm -rf "${CLOUD_DIR}"
    git clone --depth 1 --branch "${CLOUD_BRANCH}" "${CLOUD_REPO}" "${CLOUD_DIR}"
    sudo chown -R "$(id -u):$(id -g)" "${CLOUD_DIR}"
  fi
}

build_app() {
  cd "${CLOUD_DIR}"
  log "Installing npm dependencies (incl. dev for build)..."
  npm install --no-audit --no-fund
  log "Building TypeScript -> dist/..."
  npm run build
}

write_env() {
  if [ -f "${CLOUD_DIR}/.env" ]; then
    log "Existing .env found — keeping current credentials."
    return
  fi
  local admin_pass session_secret
  admin_pass="$(rand_hex)"
  session_secret="$(rand_hex)"
  log "Writing new .env with generated credentials..."
  cat > "${CLOUD_DIR}/.env" <<EOF
PORT=${PORT}
HOST=${HOST}
CLOUD_ADMIN_USER=rootadmin
CLOUD_ADMIN_PASS=${admin_pass}
CLOUD_SESSION_SECRET=${session_secret}
CLOUD_EXEC_MODE=dry-run
CLOUD_WORKSPACE_ROOT=${CLOUD_DIR}/workspace
CLOUD_DATA_FILE=${CLOUD_DIR}/.data/state.json
PHOENIXSERV_API_URL=https://portal-phxserv.vercel.app
PHOENIXSERV_API_KEY=
CLOUD_LICENSE_KEY=
EOF
  mkdir -p "${CLOUD_DIR}/workspace" "${CLOUD_DIR}/.data"
  log "Admin credentials: rootadmin / ${admin_pass}"
}

install_service() {
  if command -v systemctl >/dev/null 2>&1; then
    log "Creating systemd service ${SERVICE_NAME}..."
    sudo tee "/etc/systemd/system/${SERVICE_NAME}.service" >/dev/null <<EOF
[Unit]
Description=PhoeniXServ Cloud Panel
After=network.target

[Service]
Type=simple
WorkingDirectory=${CLOUD_DIR}
EnvironmentFile=${CLOUD_DIR}/.env
ExecStart=/usr/bin/env node ${CLOUD_DIR}/dist/server.js
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF
    sudo systemctl daemon-reload
    sudo systemctl enable "${SERVICE_NAME}"
    sudo systemctl restart "${SERVICE_NAME}"
    log "Service started: systemctl status ${SERVICE_NAME}"
  else
    log "systemd not available. Start manually with: cd ${CLOUD_DIR} && node dist/server.js"
  fi
}

main() {
  log "Installing PhoeniXServ Cloud ${CLOUD_VERSION:-latest} -> ${CLOUD_DIR}"
  need_cmd curl
  install_node
  need_cmd npm
  fetch_source
  build_app
  write_env
  install_service
  log "Done. Panel: http://127.0.0.1:${PORT}"
  log "Update later with: curl -fsSL ${CLOUD_REPO%.git}/raw/${CLOUD_BRANCH}/scripts/update.sh | bash"
}

main "$@"