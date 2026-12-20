#!/bin/bash
# ---------------------------------------------------------------------------
# Aether Mailer Linux installer — Dokploy-style guided flow, Aether Mailer topology.
#
# The presentation layer (steps, log file, spinners, clean `curl | sh` output)
# follows the upstream Dokploy installer. The runtime contract stays Aether Mailer's:
#   aether-mailer-postgres  PostgreSQL 16-alpine, private overlay network
#   aether-mailer-redis     Redis 7-alpine, private overlay network
#   aether-mailer-traefik   Edge proxy (80, 443 and the 8080 dashboard)
#   aether-mailer           client role, host port ${AETHER_MAILER_PORT:-3000}
#   aether-mailer-api       api role, host port ${AETHER_MAILER_API_PORT:-4000} and DNS 53
#
# Both application roles run the SAME image; AETHER_MAILER_ROLE selects api/client.
# docker-compose.yml is the source of truth this script mirrors, and `update`
# is the explicit path that preserves data.
#
# This file doubles as a library: entrypoint.sh sources it with
# AETHER_MAILER_SOURCE_ONLY=1 and calls bootstrap_identity(). Keep the identity
# helpers independent from the installer state below. The body stays POSIX sh
# so `curl -fsSL https://aether-mailer.com/install.sh | sh` works on Debian/Ubuntu.
# ---------------------------------------------------------------------------

# Toolchain versions.
DOCKER_VERSION="28.5.2"
TRAEFIK_IMAGE="${AETHER_MAILER_TRAEFIK_IMAGE:-traefik:v${TRAEFIK_VERSION:-3.6.25}}"
AETHER_MAILER_IMAGE="${AETHER_MAILER_IMAGE:-${AETHER_MAILER_REGISTRY:-ghcr.io/skygenesisenterprise}/aether-mailer}"
# Support images used by the Swarm services. Declared here so every image can
# be pulled BEFORE any service or container is created.
POSTGRES_IMAGE="${AETHER_MAILER_POSTGRES_IMAGE:-postgres:16-alpine}"
REDIS_IMAGE="${AETHER_MAILER_REDIS_IMAGE:-redis:7-alpine}"

# Host ports, kept in sync with docker-compose.yml.
AETHER_MAILER_APP_PORT="${AETHER_MAILER_PORT:-3000}"
AETHER_MAILER_API_PORT_VALUE="${AETHER_MAILER_API_PORT:-4000}"
# The API publishes its internal DNS listener on this host port (container
# port 53). Debian/Ubuntu hosts commonly run systemd-resolved's stub listener
# on 127.0.0.53:53; resolve_dns_host_port() detects that conflict and switches
# to AETHER_MAILER_DNS_FALLBACK_PORT before the preflight check.
AETHER_MAILER_DNS_HOST_PORT="${AETHER_MAILER_DNS_HOST_PORT:-53}"
AETHER_MAILER_DNS_FALLBACK_PORT="${AETHER_MAILER_DNS_FALLBACK_PORT:-5353}"
TRAEFIK_HTTP_PORT="${TRAEFIK_HTTP_PORT:-80}"
TRAEFIK_HTTPS_PORT="${TRAEFIK_HTTPS_PORT:-443}"
TRAEFIK_DASHBOARD_PORT="${TRAEFIK_DASHBOARD_PORT:-8080}"


# Installation modes. `--self` (default) is free and autonomous: a local trust
# anchor and instance identity are generated on this host. `--cloud` and
# `--console` require a Aether Mailer-signed entitlement and fail closed without a
# verifiable one. A local flag is not a security boundary.
# Resolution: AETHER_MAILER_PRODUCT > AETHER_MAILER_FLAVOR > IS_CLOUD > self.
AETHER_MAILER_VERSION="${AETHER_MAILER_VERSION:-}"
AETHER_MAILER_PRODUCT="${AETHER_MAILER_PRODUCT:-}"
if [ -z "$AETHER_MAILER_PRODUCT" ]; then
    case "${AETHER_MAILER_FLAVOR:-}" in
        self | selfhosted) AETHER_MAILER_PRODUCT="self" ;;
        cloud) AETHER_MAILER_PRODUCT="cloud" ;;
        console) AETHER_MAILER_PRODUCT="console" ;;
        *)
            if [ "${IS_CLOUD:-false}" = "true" ]; then
                AETHER_MAILER_PRODUCT="cloud"
            else
                AETHER_MAILER_PRODUCT="self"
            fi
            ;;
    esac
fi

FORCE_IDENTITY=0
ACTION="install"
# Tri-state: "" = migrate automatically when Dokploy is detected,
# "1" = --migrate, "-1" = --fresh (never touch Dokploy).
MIGRATION_REQUESTED="${AETHER_MAILER_MIGRATION:-}"
DRY_RUN="${AETHER_MAILER_DRY_RUN:-0}"
ASSUME_YES="${AETHER_MAILER_ASSUME_YES:-0}"
OUTPUT_JSON="${AETHER_MAILER_OUTPUT_JSON:-0}"
REINSTALL="${AETHER_MAILER_REINSTALL:-0}"
SWARM_OWNED_BY_AETHER_MAILER=0

case "$REINSTALL" in
    1 | true | yes | reinstall | clean | reset) REINSTALL=1 ;;
    *) REINSTALL=0 ;;
esac
case "$MIGRATION_REQUESTED" in
    1 | true | yes | migrate) MIGRATION_REQUESTED="1" ;;
    0 | false | no | fresh) MIGRATION_REQUESTED="-1" ;;
    *) MIGRATION_REQUESTED="" ;;
esac

# AETHER_MAILER_SOURCE_ONLY=1 turns this script into a library: no argument parsing,
# no log file, no mutation. The container entrypoint uses that mode.
if [ "${AETHER_MAILER_SOURCE_ONLY:-0}" != "1" ]; then
    while [ $# -gt 0 ]; do
        case "$1" in
            --self) AETHER_MAILER_PRODUCT="self" ;;
            --cloud) AETHER_MAILER_PRODUCT="cloud" ;;
            --console) AETHER_MAILER_PRODUCT="console" ;;
            --force-identity) FORCE_IDENTITY=1 ;;
            --migrate | --migration) MIGRATION_REQUESTED="1" ;;
            --fresh | --no-migration) MIGRATION_REQUESTED="-1" ;;
            --dry-run) DRY_RUN=1 ;;
            --version)
                shift
                [ $# -gt 0 ] || {
                    echo "Error: --version requires a release tag (e.g. v1.2.2)." >&2
                    exit 1
                }
                AETHER_MAILER_VERSION="$1"
                ;;
            --version=*) AETHER_MAILER_VERSION="${1#*=}" ;;
            --reinstall | --clean | --reset) REINSTALL=1 ;;
            -y | --yes) ASSUME_YES=1 ;;
            --json) OUTPUT_JSON=1 ;;
            update) ACTION="update" ;;
            -h | --help)
                cat <<'USAGE'
Usage: install.sh [--self|--cloud|--console] [--force-identity] [options] [update]

Installation options:
  --self|--cloud|--console   Select the Aether Mailer product to install.
  --version TAG              Install a specific image tag (default: latest, as in
                             docker-compose.yml).
  --force-identity           Regenerate the local instance identity and PKI.
  --reinstall                Purge previous Aether Mailer resources and install from
                             scratch (aliases: --clean, --reset).

Topology (mirrors docker-compose.yml, deployed with Docker Swarm):
  aether-mailer-postgres           PostgreSQL 16-alpine, private network, named volume.
  aether-mailer-redis              Redis 7-alpine, private network, named volume.
  aether-mailer-traefik            Edge proxy, host ports 80/443 and dashboard 8080.
  aether-mailer                    Client role (PORT=3000), published on 3000.
  aether-mailer-api                API role (PORT=4000), published on 4000 and DNS 53.
  Both application roles use the SAME image; AETHER_MAILER_ROLE selects the role.

Platforms:
  This script is the Linux installer (native Linux or WSL).
  Windows Server 2022/2025/2026 uses the standalone install.ps1 instead.

Migration options:
  --migrate                  Perform the Dokploy -> Aether Mailer migration (the default
                             whenever Dokploy is detected).
  --fresh                    Force a fresh installation even if Dokploy is present;
                             Dokploy is never modified.
  --dry-run                  Never install; only run the read-only preflight and
                             the Dokploy assessment.
  -y, --yes                  Assume yes for migration prompts (non-interactive).
  --json                     Emit the detection result as JSON and exit.

Environment:
  AETHER_MAILER_MIGRATION          Same as --migrate (1) or --fresh (0).
  AETHER_MAILER_VERSION            Image tag to install/update (default: latest).
  AETHER_MAILER_PORT               Client host port (default 3000).
  AETHER_MAILER_API_PORT           API host port (default 4000).
  AETHER_MAILER_DNS_HOST_PORT      DNS host port (default 53). When systemd-resolved's
                             stub listener holds it, the installer switches to
                             AETHER_MAILER_DNS_FALLBACK_PORT automatically.
  AETHER_MAILER_DNS_FALLBACK_PORT  Alternative DNS host port (default 5353).
  TRAEFIK_HTTP_PORT          Traefik HTTP host port (default 80).
  TRAEFIK_HTTPS_PORT         Traefik HTTPS host port (default 443).
  TRAEFIK_DASHBOARD_PORT     Traefik dashboard host port (default 8080).
  AETHER_MAILER_API_READY_TIMEOUT  API migration/startup wait (default 300s).
  AETHER_MAILER_CONFIG_MODE        Permissions for the config dir (default 700; 750 when
                             AETHER_MAILER_CONFIG_GROUP is set).
  AETHER_MAILER_CONFIG_GROUP       Group granted access to the config dir (optional).
  AETHER_MAILER_DOKPLOY_AUTH_SECRET  Dokploy's BETTER_AUTH_SECRET, to supply it explicitly
                             when it cannot be read from the running container.

Safety:
  An active Docker Swarm that this installer did not create is never left or
  modified. Resources created by a previous Aether Mailer install are purged
  automatically before a fresh install; use 'update' to preserve data.
USAGE
                exit 0
                ;;
            *)
                echo "Warning: ignoring unknown argument '$1'" >&2
                ;;
        esac
        shift
    done
fi

case "$AETHER_MAILER_PRODUCT" in
    self | cloud | console) ;;
    *)
        echo "Error: unknown product '$AETHER_MAILER_PRODUCT' (expected self, cloud or console)" >&2
        exit 1
        ;;
esac

# Cloud and Console share the cloud runtime behaviour, so keep IS_CLOUD in sync
# with the product. Exported so the value also reaches the app when install.sh is
# sourced by the container entrypoint.
if [ "$AETHER_MAILER_PRODUCT" != "self" ]; then
    export IS_CLOUD=true
fi

AETHER_MAILER_CONFIG_DIR="${AETHER_MAILER_CONFIG_PATH:-/etc/aether-mailer}"
INSTANCE_IDENTITY_DIR="$AETHER_MAILER_CONFIG_DIR/identity"
INSTANCE_VALIDITY_DAYS="${AETHER_MAILER_INSTANCE_VALIDITY_DAYS:-825}"
CA_VALIDITY_DAYS="${AETHER_MAILER_CA_VALIDITY_DAYS:-3650}"

# The config directory holds private keys: 0700 root-owned by default, 0750
# with AETHER_MAILER_CONFIG_GROUP, never world-readable.
AETHER_MAILER_CONFIG_GROUP="${AETHER_MAILER_CONFIG_GROUP:-}"
if [ -n "${AETHER_MAILER_CONFIG_MODE:-}" ]; then
    CONFIG_DIR_MODE="$AETHER_MAILER_CONFIG_MODE"
elif [ -n "$AETHER_MAILER_CONFIG_GROUP" ]; then
    CONFIG_DIR_MODE="750"
else
    CONFIG_DIR_MODE="700"
fi
CONFIG_FILE_MODE="600"

# Runtime state, filled in during install/update.
VERSION_TAG=""
DOCKER_IMAGE=""
POSTGRES_PASSWORD=""
REDIS_PASSWORD=""
REDIS_URL_VALUE=""
AUTH_SECRET=""
AETHER_MAILER_API_READY_TIMEOUT="${AETHER_MAILER_API_READY_TIMEOUT:-300}"
AETHER_MAILER_INSTALLED=0
SWARM_STATE=""

# Edition signals stay aligned with docker-compose.yml. Console keeps cloud
# runtime behaviour but remains a distinct product value.
case "$AETHER_MAILER_PRODUCT" in
    self)
        AETHER_MAILER_FLAVOR="selfhosted"
        export IS_CLOUD=false
        ;;
    cloud)
        AETHER_MAILER_FLAVOR="cloud"
        export IS_CLOUD=true
        ;;
    console)
        AETHER_MAILER_FLAVOR="console"
        export IS_CLOUD=true
        ;;
esac
export AETHER_MAILER_PRODUCT AETHER_MAILER_FLAVOR

# Released copies are pinned by .github/workflows/docker-publish.yml. The
# canonical script defaults to `latest`, exactly like docker-compose.yml.
# __AETHER_MAILER_RELEASE_PIN__

# ---------------------------------------------------------------------------
# Guided output (from the upstream Dokploy installer).
#
# In a terminal, each step shows a spinner and a one-line result; command
# output goes to a log file and its last lines are shown when a step fails.
# Elsewhere (CI, redirected output) output streams as before. Keep this POSIX:
# the installer is published as `curl ... | sh` and sh is dash on Debian/Ubuntu.
# ---------------------------------------------------------------------------
if [ -t 1 ] && [ "${TERM:-}" != "dumb" ]; then
    PRETTY=1
else
    PRETTY=0
fi

ESC=$(printf '\033')
if [ "$PRETTY" = 1 ] && [ -z "${NO_COLOR:-}" ]; then
    GREEN="${ESC}[0;32m"
    YELLOW="${ESC}[1;33m"
    BLUE="${ESC}[0;34m"
    RED="${ESC}[0;31m"
    CYAN="${ESC}[0;36m"
    BOLD="${ESC}[1m"
    DIM="${ESC}[2m"
    NC="${ESC}[0m"
else
    GREEN=""; YELLOW=""; BLUE=""; RED=""; CYAN=""; BOLD=""; DIM=""; NC=""
fi

case "${LC_ALL:-${LC_CTYPE:-${LANG:-}}}" in
    *UTF-8* | *utf-8* | *UTF8* | *utf8*)
        SYM_OK="✓"; SYM_WARN="⚠"; SYM_FAIL="✗"; SYM_ARROW="›"; BAR="│"
        SPIN_FRAMES="⠋ ⠙ ⠹ ⠸ ⠼ ⠴ ⠦ ⠧ ⠇ ⠏"
        ;;
    *)
        SYM_OK="+"; SYM_WARN="!"; SYM_FAIL="x"; SYM_ARROW=">"; BAR="|"
        SPIN_FRAMES="- \\ | /"
        ;;
esac

LOG_FILE=""
STEP_TOTAL=0
STEP_NUM=0
STEP_LABEL=""
STEP_PREFIX=""
STEP_START=0
SPINNER_PID=""
RAN_COMMANDS=0
WARNINGS=0
START_FAILED=0
RUN_START=$(date +%s)

setup_log() {
    [ "$PRETTY" = 1 ] || return 0
    if [ -d /var/log ] && [ -w /var/log ]; then
        LOG_FILE=/var/log/aether-mailer-install.log
    else
        LOG_FILE=$(mktemp /tmp/aether-mailer-install.XXXXXX 2>/dev/null) || LOG_FILE=""
    fi
    if [ -z "$LOG_FILE" ] || ! touch "$LOG_FILE" 2>/dev/null; then
        LOG_FILE=""
        PRETTY=0
        return 0
    fi
    [ -f "$LOG_FILE" ] && chmod 600 "$LOG_FILE" 2>/dev/null
    printf '\n===== %s: install.sh %s =====\n' "$(date)" "$1" >>"$LOG_FILE"
    trap on_exit EXIT
    trap on_interrupt INT
    trap on_terminate TERM
}

on_exit() {
    spinner_stop
}

on_interrupt() {
    spinner_stop
    printf '\n  %sCancelled.%s\n\n' "$RED" "$NC" >&2
    exit 130
}

# Same exit code as a shell killed by SIGTERM (128 + 15).
on_terminate() {
    spinner_stop
    exit 143
}

fmt_duration() {
    if [ "$1" -ge 60 ]; then
        printf '%dm %ds' $(($1 / 60)) $(($1 % 60))
    else
        printf '%ds' "$1"
    fi
}

terminal_width() {
    width=$(stty size </dev/tty 2>/dev/null | cut -d' ' -f2)
    case "$width" in
        '' | *[!0-9]*) width=$(tput cols 2>/dev/null) ;;
    esac
    case "$width" in
        '' | *[!0-9]*) width=80 ;;
    esac
    printf '%s' "$width"
}

spinner_start() {
    [ "$PRETTY" = 1 ] || return 0
    printf '%s[?25l' "$ESC"
    # A line wider than the terminal wraps; keep the label within one row.
    room=$(($(terminal_width) - ${#STEP_PREFIX} - 6))
    [ "$room" -lt 10 ] && room=10
    label=$(printf '%s' "$STEP_LABEL" | cut -c1-"$room")
    (
        parent=$$
        trap 'exit 0' TERM
        while kill -0 "$parent" 2>/dev/null; do
            for frame in $SPIN_FRAMES; do
                printf '\r  %s%s%s%s%s%s %s' "$DIM" "$STEP_PREFIX" "$NC" \
                    "$CYAN" "$frame" "$NC" "$label"
                sleep 0.1
            done
        done
    ) &
    SPINNER_PID=$!
}

spinner_stop() {
    [ -n "$SPINNER_PID" ] || return 0
    kill "$SPINNER_PID" 2>/dev/null
    wait "$SPINNER_PID" 2>/dev/null
    SPINNER_PID=""
    printf '\r%s[2K%s[?25h' "$ESC" "$ESC"
}

step() {
    STEP_NUM=$((STEP_NUM + 1))
    STEP_LABEL=$1
    STEP_PREFIX="[$STEP_NUM/$STEP_TOTAL] "
    STEP_START=$(date +%s)
    if [ "$PRETTY" = 1 ]; then
        spinner_start
    else
        printf '\n[%d/%d] %s\n' "$STEP_NUM" "$STEP_TOTAL" "$STEP_LABEL"
    fi
}

step_relabel() {
    STEP_LABEL=$1
    spinner_stop
    spinner_start
}

step_line() { # symbol color detail
    spinner_stop
    elapsed=$(($(date +%s) - STEP_START))
    timing=""
    [ "$elapsed" -ge 2 ] && timing="  $(fmt_duration "$elapsed")"
    printf '  %s[%d/%d]%s %s%s%s %-30s %s%s%s%s\n' "$DIM" "$STEP_NUM" "$STEP_TOTAL" "$NC" \
        "$2" "$1" "$NC" "$STEP_LABEL" "$DIM" "$3" "$timing" "$NC"
}

ok() {
    if [ "$PRETTY" = 1 ]; then
        step_line "$SYM_OK" "$GREEN" "${1:-}"
    elif [ -n "${1:-}" ]; then
        printf '%s\n' "$1"
    fi
}

warn() {
    WARNINGS=$((WARNINGS + 1))
    if [ "$PRETTY" = 1 ]; then
        step_line "$SYM_WARN" "$YELLOW" "$1"
    else
        printf 'Warning: %s\n' "$1" >&2
    fi
}

show_log_tail() {
    [ -n "$LOG_FILE" ] && [ "$RAN_COMMANDS" = 1 ] || return 0
    printf '\n  %sLast lines of %s:%s\n' "$DIM" "$LOG_FILE" "$NC" >&2
    tail -n 15 "$LOG_FILE" | sed "s/^/  ${DIM}${BAR}${NC} /" >&2
}

fail() {
    message=$1
    shift
    if [ "$PRETTY" = 1 ]; then
        step_line "$SYM_FAIL" "$RED" ""
        printf '\n  %sError:%s %s\n' "$RED" "$NC" "$message" >&2
        for hint in "$@"; do
            printf '  %s%s%s %s\n' "$DIM" "$SYM_ARROW" "$NC" "$hint" >&2
        done
        show_log_tail
        printf '\n' >&2
    else
        printf 'Error: %s\n' "$message" >&2
        for hint in "$@"; do
            printf '%s\n' "$hint" >&2
        done
    fi
    exit "${failure_code:-1}"
}

notice() {
    title=$1
    shift
    if [ "$PRETTY" = 1 ]; then
        printf '  %s%s%s %s\n' "$YELLOW" "$SYM_WARN" "$NC" "$title"
        for detail in "$@"; do
            printf '    %s%s%s\n' "$DIM" "$detail" "$NC"
        done
    else
        printf '%s\n' "$title"
        for detail in "$@"; do
            printf '%s\n' "$detail"
        done
        printf '\n'
    fi
}

run() {
    if [ "$PRETTY" = 1 ]; then
        RAN_COMMANDS=1
        printf '\n$ %s\n' "$*" >>"$LOG_FILE"
        "$@" >>"$LOG_FILE" 2>&1
    else
        "$@"
    fi
}

run_hide_err() {
    if [ "$PRETTY" = 1 ]; then
        run "$@"
    else
        "$@" 2>/dev/null
    fi
}

with_log_stderr() {
    if [ "$PRETTY" = 1 ]; then
        "$@" 2>>"$LOG_FILE"
    else
        "$@"
    fi
}

print_header() {
    [ "$PRETTY" = 1 ] || return 0
    printf '\n  %sAether Mailer%s %s\n' "$BOLD" "$NC" "$1"
    printf '  %sFull output: %s%s\n\n' "$DIM" "$LOG_FILE" "$NC"
}

os_description() {
    os=""
    if [ -r /etc/os-release ]; then
        os=$(sed -n 's/^PRETTY_NAME=//p' /etc/os-release | tr -d '"')
    fi
    printf '%s, %s' "${os:-$(uname -s)}" "$(uname -m)"
}

docker_version() {
    docker --version 2>/dev/null | sed 's/^Docker version \([^,]*\).*/\1/'
}

# The Compose file uses the `latest` tag by default. A GitHub release lookup is
# not reliable: the tag it reports can differ from the image actually published
# under `latest`. An explicit tag still pins the deployment.
resolve_version() {
    VERSION_TAG=$(with_log_stderr detect_version)
    DOCKER_IMAGE="$(resolve_docker_image "$VERSION_TAG")"
    if [ -n "${AETHER_MAILER_VERSION:-}" ]; then
        ok "$VERSION_TAG"
    elif [ "$VERSION_TAG" = "latest" ]; then
        warn "latest (docker-compose.yml default)"
    else
        ok "$VERSION_TAG"
    fi
}

# ---------------------------------------------------------------------------
# Privilege elevation (rootless + sudo)
#
# Mirrors the server setup script: the installer can run as a non-root user that
# has passwordless sudo. `SUDO_CMD` is empty when already root and `sudo`
# otherwise, and every privileged operation (Docker, writes under /etc, service
# management) is prefixed with it. When neither root nor a passwordless sudoer
# is available, read-only detection still runs, but mutating actions fail
# closed through require_elevation.
# ---------------------------------------------------------------------------
CURRENT_USER=""
SUDO_CMD=""
ELEVATED=0

detect_elevation() {
    CURRENT_USER="$(id -un 2>/dev/null || echo "${USER:-unknown}")"
    if [ "$(id -u)" = "0" ]; then
        SUDO_CMD=""
        ELEVATED=1
        [ "$OUTPUT_JSON" = "1" ] || echo "Running as root"
    elif command -v sudo >/dev/null 2>&1 && sudo -n true 2>/dev/null; then
        SUDO_CMD="sudo"
        ELEVATED=1
        [ "$OUTPUT_JSON" = "1" ] || echo "Running as $CURRENT_USER with sudo privileges"
    else
        SUDO_CMD=""
        ELEVATED=0
        if [ "$OUTPUT_JSON" != "1" ]; then
            echo "Not running as root and passwordless sudo is unavailable." >&2
        fi
    fi
}

# Fails closed when a mutating action cannot obtain privileges.
require_elevation() {
    [ "$ELEVATED" = "1" ] && return 0
    echo "Error: root (or a non-root user with passwordless sudo) is required." >&2
    echo "Run this installer as root, or grant passwordless sudo first:" >&2
    echo "  echo '$CURRENT_USER ALL=(ALL) NOPASSWD:ALL' | sudo tee /etc/sudoers.d/$CURRENT_USER" >&2
    echo "and re-run it." >&2
    exit 1
}

# Elevates a single command when running as a non-root sudoer.
sudo_run() {
    # shellcheck disable=SC2086
    $SUDO_CMD "$@"
}


capabilities_for_product() {
    case "$1" in
        self) echo '["self.hosted","self.local-registry","self.offline"]' ;;
        cloud) echo '["cloud.control-plane","cloud.managed-services","cloud.fleet"]' ;;
        console) echo '["console.instance-management","console.fleet","console.remote-management"]' ;;
    esac
}

generate_instance_id() {
    if [ -r /proc/sys/kernel/random/uuid ]; then
        cat /proc/sys/kernel/random/uuid
    else
        openssl rand -hex 16
    fi
}

# URL-safe base64 without padding -> raw bytes on stdout.
base64url_decode() {
    local data
    data="$(cat | tr -d '\n')"
    data="$(printf '%s' "$data" | tr '_-' '/+')"
    local pad=$(( (4 - ${#data} % 4) % 4 ))
    while [ "$pad" -gt 0 ]; do
        data="${data}="
        pad=$((pad - 1))
    done
    printf '%s' "$data" | base64 -d
}

# Verifies the compact token `aether-mailer-entitlement-v1.<payload>.<signature>`
# against Aether Mailer's public key with openssl. Enables offline verification.
verify_entitlement_token() {
    local token="$1"
    local public_key="${AETHER_MAILER_ENTITLEMENT_PUBLIC_KEY_FILE:-$INSTANCE_IDENTITY_DIR/entitlement-ca.pub}"

    if [ ! -f "$public_key" ]; then
        echo "Error: Aether Mailer entitlement public key not found at $public_key" >&2
        echo "Set AETHER_MAILER_ENTITLEMENT_PUBLIC_KEY_FILE to the Aether Mailer signing public key." >&2
        return 1
    fi

    local prefix="${token%%.*}"
    local rest="${token#*.}"
    local payload="${rest%%.*}"
    local signature="${rest#*.}"

    if [ "$prefix" != "aether-mailer-entitlement-v1" ]; then
        echo "Error: unknown entitlement token version '$prefix'" >&2
        return 1
    fi
    if [ -z "$payload" ] || [ -z "$signature" ] || [ "$payload" = "$token" ]; then
        echo "Error: the entitlement token is malformed" >&2
        return 1
    fi

    local workdir
    workdir="$(mktemp -d)"
    printf '%s' "$payload" | base64url_decode > "$workdir/payload.json" 2>/dev/null || true
    printf '%s' "$signature" | base64url_decode > "$workdir/signature.bin" 2>/dev/null || true

    if [ ! -s "$workdir/payload.json" ] || [ ! -s "$workdir/signature.bin" ]; then
        rm -rf "$workdir"
        echo "Error: the entitlement token is not decodable" >&2
        return 1
    fi

    if openssl dgst -sha256 -verify "$public_key" \
        -signature "$workdir/signature.bin" "$workdir/payload.json" >/dev/null 2>&1; then
        rm -rf "$workdir"
        return 0
    fi

    rm -rf "$workdir"
    echo "Error: the entitlement signature is invalid" >&2
    return 1
}

# Bootstraps the local instance identity: key pair, local trust anchor and a
# signed instance certificate. No network access and no Aether Mailer account needed.
bootstrap_instance_identity() {
    local dir="$INSTANCE_IDENTITY_DIR"

    if ! command -v openssl >/dev/null 2>&1; then
        echo "Error: openssl is required to bootstrap the instance identity" >&2
        exit 1
    fi

    mkdir -p "$dir" || {
        echo "Error: cannot create the identity directory $dir" >&2
        exit 1
    }
    chmod 700 "$dir"

    if [ -f "$dir/instance.key" ] && [ "$FORCE_IDENTITY" != "1" ]; then
        if instance_identity_is_coherent; then
            echo "Instance identity already present and coherent at $dir, keeping it"
            return 0
        fi
        echo "Error: an instance identity exists at $dir but is incomplete or incoherent" >&2
        echo "(missing files, certificate not signed by the local CA, key/cert mismatch," >&2
        echo "or expired certificate). Refusing to overwrite it automatically: dependent" >&2
        echo "services may already trust it." >&2
        echo "Move it aside deliberately, or re-run with --force-identity to regenerate." >&2
        exit 1
    else
        local instance_id
        instance_id="$(generate_instance_id)"

        openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 \
            -out "$dir/instance.key" >/dev/null 2>&1 || {
            echo "Error: failed to generate the instance key" >&2
            exit 1
        }
        chmod 600 "$dir/instance.key"

        openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:4096 \
            -out "$dir/ca.key" >/dev/null 2>&1 || {
            echo "Error: failed to generate the local CA key" >&2
            exit 1
        }
        chmod 600 "$dir/ca.key"

        openssl req -x509 -new -key "$dir/ca.key" -sha256 -days "$CA_VALIDITY_DAYS" \
            -subj "/O=Aether Mailer/CN=Aether Mailer Local Instance Root CA" \
            -addext "basicConstraints=critical,CA:TRUE,pathlen:0" \
            -addext "keyUsage=critical,keyCertSign,cRLSign" \
            -out "$dir/ca.crt" >/dev/null 2>&1 || {
            echo "Error: failed to create the local CA certificate" >&2
            exit 1
        }
        chmod 644 "$dir/ca.crt"

        openssl req -new -key "$dir/instance.key" \
            -subj "/O=Aether Mailer/CN=aether-mailer-instance-$instance_id" \
            -out "$dir/instance.csr" >/dev/null 2>&1

        local extfile
        extfile="$(mktemp)"
        cat > "$extfile" <<EXT
basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature,keyEncipherment
extendedKeyUsage=clientAuth,serverAuth
subjectKeyIdentifier=hash
authorityKeyIdentifier=keyid,issuer
EXT

        openssl x509 -req -in "$dir/instance.csr" \
            -CA "$dir/ca.crt" -CAkey "$dir/ca.key" -CAcreateserial \
            -days "$INSTANCE_VALIDITY_DAYS" -sha256 \
            -extfile "$extfile" \
            -out "$dir/instance.crt" >/dev/null 2>&1 || {
            echo "Error: failed to sign the instance certificate" >&2
            rm -f "$extfile"
            exit 1
        }
        chmod 644 "$dir/instance.crt"
        rm -f "$dir/instance.csr" "$dir/ca.srl" "$extfile"

        local created_at
        created_at="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
        local key_fingerprint
        key_fingerprint="$(openssl pkey -in "$dir/instance.key" -pubout -outform DER 2>/dev/null \
            | openssl dgst -sha256 | sed 's/^.*= //')"

        cat > "$dir/identity.json" <<JSON
{
  "version": 1,
  "instanceId": "$instance_id",
  "product": "$AETHER_MAILER_PRODUCT",
  "capabilities": $(capabilities_for_product "$AETHER_MAILER_PRODUCT"),
  "subjectKeyFingerprint": "$key_fingerprint",
  "createdAt": "$created_at"
}
JSON
        chmod 644 "$dir/identity.json"
        echo "Instance identity created for product '$AETHER_MAILER_PRODUCT' at $dir"
    fi
}

# Development-only escape hatch: lets a protected product (cloud/console) run
# without a Aether Mailer-signed entitlement on a local dev machine. It is never a
# production downgrade: the check is ignored whenever NODE_ENV=production, so a
# leaked environment variable cannot unlock a real host. Opt in explicitly with
# AETHER_MAILER_ALLOW_UNLICENSED_DEV=1; the dev Compose service sets it automatically.
allow_unlicensed_dev() {
    case "${AETHER_MAILER_ALLOW_UNLICENSED_DEV:-}" in
        1 | true | yes) ;;
        *) return 1 ;;
    esac
    [ "${NODE_ENV:-}" != "production" ] || return 1
    return 0
}

# Persists and verifies the signed entitlement required by protected products.
bootstrap_entitlement() {
    if allow_unlicensed_dev; then
        echo "Warning: running product '$AETHER_MAILER_PRODUCT' without a signed entitlement (development only)." >&2
        return 0
    fi

    local token="${AETHER_MAILER_ENTITLEMENT:-}"

    if [ -z "$token" ] && [ -n "${AETHER_MAILER_ENTITLEMENT_FILE:-}" ]; then
        token="$(cat "$AETHER_MAILER_ENTITLEMENT_FILE" 2>/dev/null)"
    fi

    if [ -z "$token" ]; then
        echo "Error: product '$AETHER_MAILER_PRODUCT' requires a signed entitlement." >&2
        echo "Provide AETHER_MAILER_ENTITLEMENT (token) or AETHER_MAILER_ENTITLEMENT_FILE." >&2
        exit 1
    fi

    if ! verify_entitlement_token "$token"; then
        echo "Error: refusing to install a protected product without a valid entitlement." >&2
        exit 1
    fi

    printf '%s\n' "$token" > "$INSTANCE_IDENTITY_DIR/entitlement.token"
    chmod 600 "$INSTANCE_IDENTITY_DIR/entitlement.token"
    echo "Entitlement verified for product '$AETHER_MAILER_PRODUCT'"
}

bootstrap_identity() {
    bootstrap_instance_identity
    if [ "$AETHER_MAILER_PRODUCT" != "self" ]; then
        bootstrap_entitlement
    fi
}

# ---------------------------------------------------------------------------
# Dokploy detection and read-only migration assessment
#
# Everything in this section is strictly read-only: it inspects Docker state,
# known Dokploy paths and exposed ports, but never creates, updates or removes
# anything. An existing Dokploy host must never be treated as a fresh host by
# accident, so detection runs before any destructive installation step.
#
# The result mirrors the DetectedInstallation model from the migration design:
#   detected, product, version, installationType, confidence, plus evidence.
# ---------------------------------------------------------------------------
DOKPLOY_DETECTED=0
DOKPLOY_VERSION="unknown"
DOKPLOY_INSTALLATION_TYPE="unknown"
DOKPLOY_CONFIDENCE="low"
DOKPLOY_EVIDENCE=""

DOKPLOY_PROJECT_COUNT=0
DOKPLOY_APPLICATION_COUNT=0
DOKPLOY_SERVICE_COUNT=0
DOKPLOY_SERVER_COUNT=0
DOKPLOY_DOMAIN_COUNT=0
DOKPLOY_REGISTRY_COUNT=0
DOKPLOY_GIT_PROVIDER_COUNT=0
DOKPLOY_VOLUME_COUNT=0
DOKPLOY_NETWORK_COUNT=0
# Resources that are present on the host but whose Dokploy ownership could not
# be established. They are reported separately and never claimed as migratable.
DOKPLOY_UNATTRIBUTED_COUNT=0
# Attributed containers that are stopped: they cannot be reconstructed as-is.
DOKPLOY_STOPPED_COUNT=0

# Human-readable installation type, matching the installer's preflight wording.
installation_type_label() {
    case "$1" in
        swarm) echo "Docker/Swarm" ;;
        compose) echo "Docker Compose" ;;
        docker) echo "Docker" ;;
        *) echo "Unknown" ;;
    esac
}

dokploy_evidence_add() {
    [ -n "$1" ] || return 0
    if [ -n "$DOKPLOY_EVIDENCE" ]; then
        DOKPLOY_EVIDENCE="$DOKPLOY_EVIDENCE; $1"
    else
        DOKPLOY_EVIDENCE="$1"
    fi
}

json_escape() {
    printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g' | tr -d '\n\r'
}

# `id|name|image|labels` for every Docker container that looks like Dokploy.
# Aether Mailer's own containers are explicitly excluded to avoid self-detection.
dokploy_containers() {
    command -v docker >/dev/null 2>&1 || return 0
    $SUDO_CMD docker ps -a --format '{{.ID}}|{{.Names}}|{{.Image}}|{{.Labels}}' 2>/dev/null \
        | grep -i 'dokploy' | grep -vi 'aether-mailer'
}

# `name|image` for Dokploy Swarm services, if a Swarm is active.
dokploy_services() {
    command -v docker >/dev/null 2>&1 || return 0
    $SUDO_CMD docker service ls --format '{{.Name}}|{{.Image}}' 2>/dev/null \
        | grep -i 'dokploy' | grep -vi 'aether-mailer'
}

detect_dokploy_version() {
    local version image

    version="$(dokploy_containers | awk -F'|' '{print $3}' \
        | grep -oE ':[vV]?[0-9]+\.[0-9]+\.[0-9]+([.-][A-Za-z0-9]+)*' \
        | head -n1 | sed 's/^://')"

    if [ -z "$version" ]; then
        version="$(grep -rhoE 'dokploy/dokploy:[^"[:space:]]+' \
            /etc/dokploy 2>/dev/null | head -n1 | sed 's#.*:##')"
    fi

    if [ -z "$version" ]; then
        image="$(dokploy_containers | awk -F'|' '{print $3}' | head -n1)"
        if [ -n "$image" ] && command -v docker >/dev/null 2>&1; then
            version="$($SUDO_CMD docker image inspect "$image" \
                --format '{{ index .Config.Labels "org.opencontainers.image.version" }}' \
                2>/dev/null)"
        fi
    fi

    case "$version" in
        '<no value>'|'') version="" ;;
    esac
    printf '%s' "$version"
}

detect_dokploy_installation_type() {
    local swarm_state
    swarm_state="$($SUDO_CMD docker info --format '{{.Swarm.LocalNodeState}}' 2>/dev/null || true)"

    if [ "$swarm_state" = "active" ] && [ -n "$(dokploy_services)" ]; then
        echo "swarm"
        return 0
    fi
    if dokploy_containers | awk -F'|' '{print $4}' \
        | grep -qi 'com\.docker\.compose\.project'; then
        echo "compose"
        return 0
    fi
    if [ -n "$(dokploy_containers)" ]; then
        echo "docker"
        return 0
    fi
    echo "unknown"
}

# Read-only detector. Populates the DOKPLOY_* globals and never mutates state.
detect_dokploy() {
    DOKPLOY_DETECTED=0
    DOKPLOY_VERSION="unknown"
    DOKPLOY_INSTALLATION_TYPE="unknown"
    DOKPLOY_CONFIDENCE="low"
    DOKPLOY_EVIDENCE=""

    local containers services networks volumes path count

    containers="$(dokploy_containers)"
    services="$(dokploy_services)"

    if [ -n "$containers" ] || [ -n "$services" ]; then
        DOKPLOY_DETECTED=1
        DOKPLOY_CONFIDENCE="high"
        if [ -n "$containers" ]; then
            count="$(printf '%s\n' "$containers" | grep -c .)"
            dokploy_evidence_add "$count Dokploy container(s)"
        fi
        if [ -n "$services" ]; then
            count="$(printf '%s\n' "$services" | grep -c .)"
            dokploy_evidence_add "$count Dokploy Swarm service(s)"
        fi
    fi

    networks="$($SUDO_CMD docker network ls --format '{{.Name}}' 2>/dev/null \
        | grep -i 'dokploy' | grep -vi 'aether-mailer' | head -n1)"
    [ -n "$networks" ] && dokploy_evidence_add "Docker network '$networks'"

    volumes="$($SUDO_CMD docker volume ls --format '{{.Name}}' 2>/dev/null \
        | grep -i 'dokploy' | grep -vi 'aether-mailer' | head -n1)"
    [ -n "$volumes" ] && dokploy_evidence_add "Docker volume '$volumes'"

    for path in /etc/dokploy /etc/dokploy/traefik/dynamic \
        "$HOME/.dokploy" /root/.dokploy /var/lib/dokploy; do
        [ -e "$path" ] && dokploy_evidence_add "installation path '$path'"
    done

    # Containers/services are decisive. Paths, networks and volumes are weak
    # signals: they only raise a medium-confidence flag that forces the
    # installer to ask before touching the host.
    if [ "$DOKPLOY_DETECTED" != "1" ] && [ -n "$DOKPLOY_EVIDENCE" ]; then
        DOKPLOY_DETECTED=1
        DOKPLOY_CONFIDENCE="medium"
    fi

    if [ "$DOKPLOY_DETECTED" = "1" ]; then
        DOKPLOY_INSTALLATION_TYPE="$(detect_dokploy_installation_type)"
        DOKPLOY_VERSION="$(detect_dokploy_version)"
        [ -n "$DOKPLOY_VERSION" ] || DOKPLOY_VERSION="unknown"
    fi
}

# Names of Docker networks that can be attributed to Dokploy (never Aether Mailer's).
dokploy_networks() {
    command -v docker >/dev/null 2>&1 || return 0
    $SUDO_CMD docker network ls --format '{{.Name}}' 2>/dev/null \
        | grep -i 'dokploy' | grep -vi 'aether-mailer'
}

# Returns 0 only when a container is *known* to belong to Dokploy. Provenance is
# accepted from Docker metadata alone: a Dokploy network attachment or an
# explicit `com.dokploy*` label. Arbitrary containers are never attributed, so
# they can never be advertised as automatically migratable.
container_is_dokploy_attributed() {
    local networks="$1" labels="$2"
    if printf '%s' "$networks" | tr ',' '\n' \
        | grep -i 'dokploy' | grep -qvi 'aether-mailer'; then
        return 0
    fi
    if printf '%s' "$labels" | tr ',' '\n' | grep -qi 'com\.dokploy'; then
        return 0
    fi
    return 1
}

# Whether a container name belongs to Aether Mailer's own infra and must be ignored.
is_aether_mailer_infra_name() {
    case "$1" in
        aether-mailer*|aether-mailer-*) return 0 ;;
        *) return 1 ;;
    esac
}

# Extracts Host() rules from attributed Dokploy containers' Traefik labels.
dokploy_collect_domains() {
    command -v docker >/dev/null 2>&1 || return 0
    local name networks labels
    $SUDO_CMD docker ps -a --format '{{.Names}}|{{.Networks}}|{{.Labels}}' 2>/dev/null \
        | while IFS='|' read -r name networks labels; do
            is_aether_mailer_infra_name "$name" && continue
            container_is_dokploy_attributed "$networks" "$labels" || continue
            printf '%s' "$labels" | tr ',' '\n'
        done \
        | grep -oE 'Host\([`"][^`"]+[`"]\)' \
        | sed -E 's/^Host\([`"]//; s/[`"]\)$//' \
        | sort -u
}

# Read-only inventory of the observable Dokploy surface.
#
# It deliberately separates what is *known* to belong to Dokploy from what
# merely runs on the host. Only attributed resources are presented as migration
# candidates. Secrets, git-provider credentials and registry credentials are
# never collected or printed here: they belong to the migration engine.
dokploy_inventory() {
    DOKPLOY_PROJECT_COUNT=0
    DOKPLOY_APPLICATION_COUNT=0
    DOKPLOY_SERVICE_COUNT=0
    DOKPLOY_SERVER_COUNT=0
    DOKPLOY_DOMAIN_COUNT=0
    DOKPLOY_REGISTRY_COUNT=0
    DOKPLOY_GIT_PROVIDER_COUNT=0
    DOKPLOY_VOLUME_COUNT=0
    DOKPLOY_NETWORK_COUNT=0
    DOKPLOY_UNATTRIBUTED_COUNT=0
    DOKPLOY_STOPPED_COUNT=0

    command -v docker >/dev/null 2>&1 || return 0

    local name image networks labels running stopped

    # Running containers: classified by provenance.
    while IFS='|' read -r name networks labels image; do
        [ -n "$name" ] || continue
        is_aether_mailer_infra_name "$name" && continue
        case "$name" in
            *traefik*) continue ;;
        esac
        if container_is_dokploy_attributed "$networks" "$labels"; then
            DOKPLOY_APPLICATION_COUNT=$((DOKPLOY_APPLICATION_COUNT + 1))
        else
            DOKPLOY_UNATTRIBUTED_COUNT=$((DOKPLOY_UNATTRIBUTED_COUNT + 1))
        fi
    done <<EOF
$($SUDO_CMD docker ps --format '{{.Names}}|{{.Networks}}|{{.Labels}}|{{.Image}}' 2>/dev/null)
EOF

    # Stopped attributed containers cannot be reconstructed faithfully.
    while IFS='|' read -r name networks labels image; do
        [ -n "$name" ] || continue
        is_aether_mailer_infra_name "$name" && continue
        case "$name" in
            *traefik*) continue ;;
        esac
        container_is_dokploy_attributed "$networks" "$labels" \
            && DOKPLOY_STOPPED_COUNT=$((DOKPLOY_STOPPED_COUNT + 1))
    done <<EOF
$($SUDO_CMD docker ps -a --filter status=exited --filter status=created --format '{{.Names}}|{{.Networks}}|{{.Labels}}|{{.Image}}' 2>/dev/null)
EOF

    # Swarm services are only attributed when their name or image says Dokploy.
    DOKPLOY_SERVICE_COUNT="$(dokploy_services | grep -c .)"

    # Compose projects are counted only when an attributed container carries them.
    DOKPLOY_PROJECT_COUNT="$(dokploy_attributed_projects | grep -c .)"

    DOKPLOY_SERVER_COUNT="$($SUDO_CMD docker node ls --format '{{.ID}}' 2>/dev/null | grep -c .)"
    DOKPLOY_DOMAIN_COUNT="$(dokploy_collect_domains | grep -c .)"
    DOKPLOY_REGISTRY_COUNT="$($SUDO_CMD docker ps -a --format '{{.Names}}|{{.Image}}' 2>/dev/null \
        | grep -iE 'registry|harbor|nexus|artifactory' \
        | grep -vi 'aether-mailer' | grep -c .)"
    DOKPLOY_GIT_PROVIDER_COUNT=0
    DOKPLOY_VOLUME_COUNT="$($SUDO_CMD docker volume ls --format '{{.Name}}' 2>/dev/null \
        | grep -i 'dokploy' | grep -vi 'aether-mailer' | grep -c .)"
    DOKPLOY_NETWORK_COUNT="$(dokploy_networks | grep -c .)"
}

# Compose project names carried by attributed containers, unique, one per line.
dokploy_attributed_projects() {
    command -v docker >/dev/null 2>&1 || return 0
    local name networks labels project
    $SUDO_CMD docker ps -a --format '{{.Names}}|{{.Networks}}|{{.Labels}}' 2>/dev/null \
        | while IFS='|' read -r name networks labels; do
            is_aether_mailer_infra_name "$name" && continue
            container_is_dokploy_attributed "$networks" "$labels" || continue
            project="$(printf '%s' "$labels" | tr ',' '\n' \
                | grep -oE 'com\.docker\.compose\.project=[^,]+' \
                | head -n1 | cut -d= -f2)"
            [ -n "$project" ] && printf '%s\n' "$project"
        done | sort -u
}

dokploy_json() {
    if [ "$DOKPLOY_DETECTED" != "1" ]; then
        cat <<'JSON'
{
  "detected": false,
  "product": "unknown",
  "installationType": "unknown",
  "confidence": "high",
  "inventory": {
    "projects": 0,
    "applications": 0,
    "services": 0,
    "servers": 0,
    "domains": 0,
    "registries": 0,
    "gitProviders": 0,
    "volumes": 0,
    "networks": 0,
    "unattributed": 0,
    "stopped": 0
  },
  "migration": {
    "identified": 0,
    "compatible": 0,
    "automatic": 0,
    "manual": 0
  }
}
JSON
        return 0
    fi

    cat <<JSON
{
  "detected": true,
  "product": "dokploy",
  "version": "$(json_escape "$DOKPLOY_VERSION")",
  "installationType": "$(json_escape "$DOKPLOY_INSTALLATION_TYPE")",
  "confidence": "$(json_escape "$DOKPLOY_CONFIDENCE")",
  "evidence": "$(json_escape "$DOKPLOY_EVIDENCE")",
  "inventory": {
    "projects": $DOKPLOY_PROJECT_COUNT,
    "applications": $DOKPLOY_APPLICATION_COUNT,
    "services": $DOKPLOY_SERVICE_COUNT,
    "servers": $DOKPLOY_SERVER_COUNT,
    "domains": $DOKPLOY_DOMAIN_COUNT,
    "registries": $DOKPLOY_REGISTRY_COUNT,
    "gitProviders": $DOKPLOY_GIT_PROVIDER_COUNT,
    "volumes": $DOKPLOY_VOLUME_COUNT,
    "networks": $DOKPLOY_NETWORK_COUNT,
    "unattributed": $DOKPLOY_UNATTRIBUTED_COUNT,
    "stopped": $DOKPLOY_STOPPED_COUNT
  },
  "migration": {
    "identified": $((DOKPLOY_APPLICATION_COUNT + DOKPLOY_SERVICE_COUNT + DOKPLOY_STOPPED_COUNT)),
    "compatible": $DOKPLOY_APPLICATION_COUNT,
    "automatic": $DOKPLOY_APPLICATION_COUNT,
    "manual": $((DOKPLOY_GIT_PROVIDER_COUNT + DOKPLOY_REGISTRY_COUNT + DOKPLOY_DOMAIN_COUNT + DOKPLOY_STOPPED_COUNT))
  },
  "engine": {
    "name": "aether-mailer-migration-engine",
    "version": "1",
    "direction": "dokploy-to-aether-mailer"
  },
  "compatibility": {
    "automatic": $DOKPLOY_APPLICATION_COUNT,
    "actionRequired": $((DOKPLOY_GIT_PROVIDER_COUNT + DOKPLOY_REGISTRY_COUNT + DOKPLOY_DOMAIN_COUNT)),
    "blocking": 0,
    "unsupported": 0,
    "toVerify": $((DOKPLOY_UNATTRIBUTED_COUNT + DOKPLOY_STOPPED_COUNT))
  },
  "planPreview": {
    "configuration": ["create-project", "create-environment", "create-application", "recreate-network", "add-domain"],
    "data": ["restore-database-from-dump", "copy-volume"],
    "cutover": ["verify-health-and-routing", "confirm-cutover"]
  },
  "lifecycle": ["detected", "inventoried", "compatibility-reported", "planned", "plan-validated", "destination-prepared", "imported", "health-validated", "cutover-confirmed", "completed"],
  "confirmationsRequired": ["plan-validated", "destination-prepared", "cutover-confirmed"],
  "notes": "Direct internal database copy is not supported; use dump and restore with validation. Secrets are re-entered, never collected."
}
JSON
}

show_dokploy_detected() {
    echo "Checking existing installations..."
    echo "⚠ Dokploy installation detected"
    echo ""
    echo "Dokploy version: ${DOKPLOY_VERSION:-unknown}"
    echo "Installation: $(installation_type_label "$DOKPLOY_INSTALLATION_TYPE")"
    echo "Detection confidence: ${DOKPLOY_CONFIDENCE}"
    [ -n "$DOKPLOY_EVIDENCE" ] && echo "Evidence: $DOKPLOY_EVIDENCE"
    echo ""
    echo "Aether Mailer uses a common migration engine (same contracts for installer,"
    echo "CLI, API and Web UI): detection → read-only inventory → compatibility"
    echo "report → reviewable plan → explicit plan validation → destination"
    echo "preparation → configuration recreation → separate data transfer →"
    echo "health and routing checks → explicit cutover confirmation → final report."
    echo ""
    echo "No internal Dokploy database is imported directly. Configuration is"
    echo "recreated via native Aether Mailer concepts; data transfer and traffic"
    echo "cutover are separate steps with their own validations. No zero-downtime"
    echo "is promised; the Dokploy source stays available until you confirm the end."
    echo ""
}

print_dokploy_report() {
    echo ""
    echo "Dokploy migration analysis"
    echo ""
    echo "Resources identified as Dokploy (per Docker metadata):"
    printf '  %-18s %s\n' "Projects" "$DOKPLOY_PROJECT_COUNT"
    printf '  %-18s %s\n' "Applications" "$DOKPLOY_APPLICATION_COUNT"
    printf '  %-18s %s\n' "Swarm services" "$DOKPLOY_SERVICE_COUNT"
    printf '  %-18s %s\n' "Stopped containers" "$DOKPLOY_STOPPED_COUNT"
    printf '  %-18s %s\n' "Servers/nodes" "$DOKPLOY_SERVER_COUNT"
    printf '  %-18s %s\n' "Domains" "$DOKPLOY_DOMAIN_COUNT"
    printf '  %-18s %s\n' "Registries" "$DOKPLOY_REGISTRY_COUNT"
    printf '  %-18s %s\n' "Git providers" "$DOKPLOY_GIT_PROVIDER_COUNT"
    printf '  %-18s %s\n' "Volumes" "$DOKPLOY_VOLUME_COUNT"
    printf '  %-18s %s\n' "Networks" "$DOKPLOY_NETWORK_COUNT"
    echo ""
    echo "Other resources on this host (ownership NOT established):"
    printf '  %-18s %s\n' "Unattributed containers" "$DOKPLOY_UNATTRIBUTED_COUNT"
    echo ""
    echo "Positive signals:"
    echo "- A migration plan can be reconstructed from container/image and"
    echo "  network metadata. No resource is presented as migratable unless its"
    echo "  Dokploy ownership could be established."
    if [ "$DOKPLOY_UNATTRIBUTED_COUNT" -gt 0 ] 2>/dev/null; then
        echo "- $DOKPLOY_UNATTRIBUTED_COUNT unattributed container(s) exist and are"
        echo "  deliberately excluded from the migration plan."
    fi
    if [ "$DOKPLOY_STOPPED_COUNT" -gt 0 ] 2>/dev/null; then
        echo "- $DOKPLOY_STOPPED_COUNT stopped attributed container(s) cannot be"
        echo "  reconstructed automatically and need manual handling."
    fi
    echo "- This is a read-only diagnostic; no automatic migration is attempted"
    echo "  from --dry-run or --json. The migration runs with the installer."
    echo ""
    echo "Compatibility (per common engine contracts):"
    echo "  - automatic: $DOKPLOY_APPLICATION_COUNT resource(s) with validated operational equivalence"
    echo "  - action-required: $((DOKPLOY_GIT_PROVIDER_COUNT + DOKPLOY_REGISTRY_COUNT + DOKPLOY_DOMAIN_COUNT)) resource(s) need manual re-entry/verification"
    echo "  - blocking: 0 known hard blockers in this read-only view (plan validation re-checks)"
    echo "  - unsupported: deployment history is summarized, not imported"
    echo "  - to-verify: $((DOKPLOY_UNATTRIBUTED_COUNT + DOKPLOY_STOPPED_COUNT)) resource(s) with insufficient evidence"
    echo ""
    echo "Plan preview (reviewable before any mutation):"
    echo "  - configuration: recreate projects/environments/applications/networks/domains via native Aether Mailer APIs"
    echo "  - data (separate): database dump + restore with validation; volume copy with checks"
    echo "  - cutover (separate): health + routing checks, then explicit cutover confirmation"
    echo ""
    echo "Limitations / manual intervention:"
    if [ "$DOKPLOY_DOMAIN_COUNT" -gt 0 ] 2>/dev/null; then
        printf '  - %s domain(s) require DNS verification\n' "$DOKPLOY_DOMAIN_COUNT"
    fi
    if [ "$DOKPLOY_REGISTRY_COUNT" -gt 0 ] 2>/dev/null; then
        printf '  - %s registry(ies) require credentials\n' "$DOKPLOY_REGISTRY_COUNT"
    fi
    echo "  - Git providers, secrets and schedules require a Dokploy session"
    echo "  - Historical deployments are summarized, not imported"
    echo "  - Secrets are never collected, logged or stored in this report; re-enter them explicitly"
    echo "  - No zero-downtime is promised; it depends on runtime, storage and network"
    echo ""
    echo "Lifecycle: detected → inventoried → compatibility-reported → planned →"
    echo "  plan-validated → destination-prepared → imported → health-validated →"
    echo "  cutover-confirmed → completed. Each destructive step needs explicit confirmation."
    echo ""
    echo "No changes have been made to Dokploy."
}

# Persists the read-only assessment under the Aether Mailer config directory. This
# never touches the Dokploy installation itself.
write_migration_report() {
    local dir file
    dir="$AETHER_MAILER_CONFIG_DIR/migration"
    if mkdir -p "$dir" 2>/dev/null; then
        chmod "$CONFIG_DIR_MODE" "$dir" 2>/dev/null || true
        file="$dir/dokploy-$(date -u +%Y%m%dT%H%M%SZ).json"
        if dokploy_json > "$file" 2>/dev/null; then
            chmod "$CONFIG_FILE_MODE" "$file" 2>/dev/null || true
            echo "Assessment report: $file"
        else
            echo "Warning: could not write the assessment report to $file" >&2
        fi
    else
        echo "Warning: could not create the report directory $dir" >&2
    fi
}

# Prints the read-only system preflight shown before detection. Never exits:
# a missing Docker install is handled later by the fresh-install path.
check_system_preflight() {
    echo "Checking system..."

    if is_linux_like; then
        if is_wsl; then
            echo "✓ Linux (WSL)"
        else
            echo "✓ Linux"
        fi
    elif is_windows_host; then
        echo "✗ Native Windows (this is the Linux installer; use install.ps1)"
    else
        echo "✗ Linux/WSL (Aether Mailer requires Linux or WSL2 on Windows Server)"
    fi

    if command -v docker >/dev/null 2>&1; then
        echo "✓ Docker"
    else
        echo "✗ Docker (will be installed)"
    fi

    local mem_kb disk_kb
    mem_kb="$(awk '/^MemTotal:/{print $2}' /proc/meminfo 2>/dev/null)"
    disk_kb="$(df -Pk / 2>/dev/null | awk 'NR==2 {print $4}')"
    if [ -n "$mem_kb" ] && [ "$mem_kb" -ge 1048576 ] 2>/dev/null; then
        if [ -n "$disk_kb" ] && [ "$disk_kb" -ge 2097152 ] 2>/dev/null; then
            echo "✓ Required resources"
        else
            echo "⚠ Required resources (low disk space)"
        fi
    else
        echo "⚠ Required resources (low memory, 1GB+ recommended)"
    fi
    echo ""
}

# `$1` is "persist" (default) to store the report, or "dry" to only print it.
# Dry-run must never write to the host, so the report is not persisted there.
run_migration_assessment() {
    local persist="${1:-persist}"
    dokploy_inventory
    print_dokploy_report
    echo ""
    if [ "$persist" = "dry" ]; then
        echo "Dry-run: the assessment report was not written to disk."
    else
        write_migration_report
    fi
    echo ""
    echo "Read-only assessment complete. Nothing has been migrated yet."
    echo "The Aether Mailer migration engine will use this inventory to build a"
    echo "reviewable plan before any production-impacting operation."
}

# The Compose file uses `${AETHER_MAILER_VERSION:-latest}` and publishes a single
# platform image, so default to `latest` too. A GitHub release lookup is not a
# reliable substitute: the tag it reports can differ from the image actually
# published under `latest`. An explicit tag still pins the deployment.
detect_version() {
    local version="${AETHER_MAILER_VERSION:-latest}"
    case "$version" in
        *-app | *-cloud) version="${version%-*}" ;;
    esac
    printf '%s\n' "$version"
}

# Maps a release tag to the single image reference used by docker-compose.yml.
# Legacy `-app`/`-cloud` suffixes are stripped: both editions and both runtime
# roles now come from the same bare `aether-mailer` image. POSIX-safe for `curl | sh`.
resolve_docker_image() {
    local tag="$1"
    case "$AETHER_MAILER_IMAGE" in
        *@sha256:*) printf '%s\n' "$AETHER_MAILER_IMAGE"; return ;;
    esac
    case "$tag" in
        *-app | *-cloud) tag="${tag%-*}" ;;
    esac
    printf '%s:%s' "$AETHER_MAILER_IMAGE" "$tag"
}

# Function to detect if running in Proxmox LXC container
is_proxmox_lxc() {
    if [ -n "$container" ] && [ "$container" = "lxc" ]; then
        return 0
    fi
    
    if grep -q "container=lxc" /proc/1/environ 2>/dev/null; then
        return 0
    fi
    
    return 1
}
# Function to detect if running in Windows Subsystem for Linux (WSL)
is_wsl() {
    if [ -n "$WSL_DISTRO_NAME" ]; then
        return 0
    fi
    if [ -n "$WSLENV" ]; then
        return 0
    fi
    if [ -r /proc/version ] && grep -qi microsoft /proc/version 2>/dev/null; then
        return 0
    fi
    if [ -r /proc/sys/kernel/osrelease ] && grep -qi microsoft /proc/sys/kernel/osrelease 2>/dev/null; then
        return 0
    fi
    return 1
}

# Function to detect if running in a Linux-like environment (Linux or WSL)
is_linux_like() {
    case "$(uname -s)" in
        Linux) return 0 ;;
        *) 
            if is_wsl; then
                return 0
            fi
            return 1
            ;;
    esac
}

# True under a native Windows POSIX layer (Git Bash, MSYS2, Cygwin) rather than
# WSL. This script is the Linux installer only. Windows Server is covered by
# the standalone PowerShell installer (install.ps1); refuse here so a Git Bash
# user gets a clear pointer instead of a half-finished host.
is_windows_host() {
    case "$(uname -s)" in
        MINGW*|MSYS*|CYGWIN*) return 0 ;;
        *) return 1 ;;
    esac
}

# Points Windows Server administrators at install.ps1, the complete Windows
# installer. Keep the hosted URL in sync with the published install.ps1.
windows_install_hint() {
    cat >&2 <<'EOF'
Error: this is the Linux installer and does not run natively on Windows.

On Windows Server 2022/2025/2026, use the standalone PowerShell installer
(install.ps1) in an elevated PowerShell:

  irm https://aether-mailer.com/install.ps1 | iex

or, from a checkout of this repository:

  powershell -ExecutionPolicy Bypass -File .\install.ps1

install.ps1 provisions WSL2 with a Linux Docker engine and installs Aether Mailer
there. No change was made to this host.
EOF
    exit 1
}


# ---------------------------------------------------------------------------
# Host state detection: Docker Swarm and existing Aether Mailer.
#
# These functions are strictly read-only. The installer must know what already
# exists before it decides whether it is allowed to mutate the host.
# ---------------------------------------------------------------------------

# Echoes one of: none | inactive | active-manager | active-worker | active-unknown.
# `none` means Docker is unavailable (or not a Swarm); it is not an active node.
detect_swarm_state() {
    if ! command -v docker >/dev/null 2>&1; then
        echo "none"
        return 0
    fi
    local state control
    state="$($SUDO_CMD docker info --format '{{.Swarm.LocalNodeState}}' 2>/dev/null)"
    case "$state" in
        active)
            control="$($SUDO_CMD docker info --format '{{.Swarm.ControlAvailable}}' 2>/dev/null)"
            case "$control" in
                true) echo "active-manager" ;;
                false) echo "active-worker" ;;
                *) echo "active-unknown" ;;
            esac
            ;;
        inactive) echo "inactive" ;;
        "") echo "none" ;;
        *) echo "active-unknown" ;;
    esac
}

# Sets AETHER_MAILER_INSTALLED=1 when any service or container of the mirrored
# five-service topology is found. The old single-service install is detected
# too, so it can be purged instead of colliding with the new API/client roles.
AETHER_MAILER_INSTALLED=0
detect_aether_mailer_installation() {
    AETHER_MAILER_INSTALLED=0
    command -v docker >/dev/null 2>&1 || return 0
    local names
    names="$($SUDO_CMD docker service ls --format '{{.Name}}' 2>/dev/null)"
    if printf '%s\n' "$names" | grep -qE '^(aether-mailer|aether-mailer-api|aether-mailer-postgres|aether-mailer-redis)$'; then
        AETHER_MAILER_INSTALLED=1
        return 0
    fi
    names="$($SUDO_CMD docker ps -a --format '{{.Names}}' 2>/dev/null)"
    if printf '%s\n' "$names" | grep -qE '^aether-mailer([.-]|$)'; then
        AETHER_MAILER_INSTALLED=1
        return 0
    fi
    return 0
}

# Read-only inventory of every resource this installer may have created. A
# partially failed install can leave only some of them, so detection never
# relies on a single service name.
aether-mailer_docker_leftovers() {
    local name containers
    command -v docker >/dev/null 2>&1 || return 0
    for name in aether-mailer aether-mailer-api aether-mailer-postgres aether-mailer-redis; do
        if $SUDO_CMD docker service inspect "$name" >/dev/null 2>&1; then
            echo "Swarm service '$name'"
        fi
    done
    containers="$($SUDO_CMD docker ps -a --format '{{.Names}}' 2>/dev/null \
        | grep -E '^aether-mailer([.-]|$)' || true)"
    if [ -n "$containers" ]; then
        printf '%s\n' "$containers" | while IFS= read -r name; do
            echo "Container '$name'"
        done
    fi
    for name in aether-mailer_postgres_password aether-mailer_redis_password aether-mailer_auth_secret; do
        if $SUDO_CMD docker secret inspect "$name" >/dev/null 2>&1; then
            echo "Docker secret '$name'"
        fi
    done
    for name in aether-mailer aether-mailer-postgres aether-mailer-redis; do
        if $SUDO_CMD docker volume inspect "$name" >/dev/null 2>&1; then
            echo "Docker volume '$name'"
        fi
    done
    if $SUDO_CMD docker network inspect aether-mailer-network >/dev/null 2>&1; then
        echo "Overlay network 'aether-mailer-network'"
    fi
    return 0
}

aether-mailer_leftovers() {
    aether-mailer_docker_leftovers
    [ -e "$AETHER_MAILER_CONFIG_DIR" ] && echo "Config directory '$AETHER_MAILER_CONFIG_DIR'"
    return 0
}

# Destructive by design: a fresh install replaces the previous topology rather
# than trying an unsafe in-place schema migration. Only Aether Mailer-owned resources
# are removed; other Swarm services, containers and the cluster stay untouched.
purge_aether_mailer() {
    require_elevation

    local leftovers name containers waited=0 busy=0 had_stack=0
    leftovers="$(aether-mailer_leftovers)"
    if [ -z "$leftovers" ]; then
        return 0
    fi

    # Shared configuration is only discarded when a real Swarm installation is
    # being replaced. A leftover config directory alone (for example an identity
    # created by the container entrypoint) must survive a fresh host install.
    for name in aether-mailer aether-mailer-api aether-mailer-postgres aether-mailer-redis; do
        if $SUDO_CMD docker service inspect "$name" >/dev/null 2>&1; then
            had_stack=1
        fi
    done
    containers="$($SUDO_CMD docker ps -a --format '{{.Names}}' 2>/dev/null \
        | grep -E '^aether-mailer([.-]|$)' || true)"
    [ -n "$containers" ] && had_stack=1

    echo "An existing Aether Mailer installation was detected; purging it before installation:"
    printf '%s\n' "$leftovers" | sed 's/^/  - /'
    echo "This permanently deletes the Aether Mailer database volume, secrets, instance"
    echo "identity and Traefik config. Use 'update' instead to preserve data."
    echo ""

    echo "Removing Aether Mailer Swarm services..."
    for name in aether-mailer aether-mailer-api aether-mailer-postgres aether-mailer-redis; do
        if $SUDO_CMD docker service inspect "$name" >/dev/null 2>&1; then
            $SUDO_CMD docker service rm "$name" >/dev/null 2>&1 \
                || echo "Warning: could not remove service '$name'." >&2
        fi
    done

    echo "Removing Aether Mailer containers..."
    if [ -n "$containers" ]; then
        printf '%s\n' "$containers" | while IFS= read -r name; do
            [ -n "$name" ] || continue
            $SUDO_CMD docker rm -f "$name" >/dev/null 2>&1 \
                || echo "Warning: could not remove container '$name'." >&2
        done
    fi

    if [ "$had_stack" = "1" ] || [ "$REINSTALL" = "1" ]; then
        echo "Removing Aether Mailer secrets and volumes..."
        for name in aether-mailer_postgres_password aether-mailer_redis_password aether-mailer_auth_secret; do
            if $SUDO_CMD docker secret inspect "$name" >/dev/null 2>&1; then
                $SUDO_CMD docker secret rm "$name" >/dev/null 2>&1 \
                    || echo "Warning: could not remove secret '$name'." >&2
            fi
        done
        for name in aether-mailer aether-mailer-postgres aether-mailer-redis; do
            if $SUDO_CMD docker volume inspect "$name" >/dev/null 2>&1; then
                $SUDO_CMD docker volume rm "$name" >/dev/null 2>&1 \
                    || echo "Warning: could not remove volume '$name'." >&2
            fi
        done
    fi

    if [ "$had_stack" = "1" ] || [ "$REINSTALL" = "1" ]; then
        if $SUDO_CMD docker network inspect aether-mailer-network >/dev/null 2>&1; then
            if $SUDO_CMD docker network rm aether-mailer-network >/dev/null 2>&1; then
                echo "Removed network 'aether-mailer-network'."
            else
                echo "Warning: could not remove 'aether-mailer-network' (still in use); reusing it." >&2
            fi
        fi

        if [ -e "$AETHER_MAILER_CONFIG_DIR" ]; then
            $SUDO_CMD rm -rf -- "$AETHER_MAILER_CONFIG_DIR" || {
                echo "Error: could not remove $AETHER_MAILER_CONFIG_DIR." >&2
                exit 1
            }
            echo "Removed config directory $AETHER_MAILER_CONFIG_DIR"
        fi
    else
        echo "Reusing the existing config directory and overlay network."
    fi

    # Swarm task removal is asynchronous; wait so service_create cannot collide
    # with a dying task that still holds a published port.
    waited=0
    while [ "$waited" -lt 30 ]; do
        busy=0
        for name in aether-mailer aether-mailer-api aether-mailer-postgres aether-mailer-redis; do
            if $SUDO_CMD docker service inspect "$name" >/dev/null 2>&1; then
                busy=1
            fi
        done
        containers="$($SUDO_CMD docker ps -a --format '{{.Names}}' 2>/dev/null \
            | grep -E '^aether-mailer([.-]|$)' || true)"
        [ -n "$containers" ] && busy=1
        [ "$busy" = "0" ] && break
        sleep 2
        waited=$((waited + 2))
    done
    if [ "$busy" = "1" ]; then
        echo "Error: Aether Mailer services/containers are still present after the purge." >&2
        exit 1
    fi

    echo "Purge complete. Installing the Compose-mirrored topology from scratch."
}

# True when `ss` is unavailable: the port check is then inconclusive. We warn
# instead of pretending the ports are free.
port_check_available() {
    command -v ss >/dev/null 2>&1
}

# True when a TCP port is in the LISTEN state. Parses the local address column
# so IPv4 (`0.0.0.0:80`), IPv6 (`[::]:80`) and wildcard (`*:80`) forms all match.
port_is_listening() {
    local port="$1"
    # No `-H`: header rows never end in a numeric port, so they are ignored
    # while older `ss` builds without `-H` still work.
    ss -ltn 2>/dev/null | awk -v wanted="$port" '
        {
            addr = $4
            n = split(addr, parts, ":")
            if (parts[n] == wanted) { found = 1 }
        }
        END { exit found ? 0 : 1 }
    '
}

# True when an existing Aether Mailer container is publishing `port` on the host.
port_published_by_aether_mailer() {
    local port="$1"
    command -v docker >/dev/null 2>&1 || return 1
    $SUDO_CMD docker ps --format '{{.Names}} {{.Ports}}' 2>/dev/null \
        | grep -E '^aether-mailer' \
        | grep -qE "(:${port}->|:${port}/)"
}

# Prints the name of every Dokploy *management* container publishing `port`.
# Only names/images that identify Dokploy itself are selected, so a user
# application that merely sits on the Dokploy network is never matched and can
# never be stopped by the migration.
dokploy_container_port_publishers() {
    local port="$1"
    command -v docker >/dev/null 2>&1 || return 0
    local name image ports
    $SUDO_CMD docker ps --format '{{.Names}}|{{.Image}}|{{.Ports}}' 2>/dev/null \
        | while IFS='|' read -r name image ports; do
            [ -n "$name" ] || continue
            is_aether_mailer_infra_name "$name" && continue
            printf '%s' "$ports" | grep -qE "(^|[^0-9])${port}->" || continue
            printf '%s|%s' "$name" "$image" | grep -qi 'dokploy' && printf '%s\n' "$name"
        done
}

# Prints the name of every Dokploy *management* Swarm service publishing `port`.
dokploy_service_port_publishers() {
    local port="$1"
    command -v docker >/dev/null 2>&1 || return 0
    local name ports
    $SUDO_CMD docker service ls --format '{{.Name}}|{{.Ports}}' 2>/dev/null \
        | while IFS='|' read -r name ports; do
            [ -n "$name" ] || continue
            is_aether_mailer_infra_name "$name" && continue
            printf '%s' "$ports" | grep -qE "(^|[^0-9])${port}->" || continue
            printf '%s' "$name" | grep -qi 'dokploy' && printf '%s\n' "$name"
        done
}

# True when a Dokploy management container or service publishes `port`.
port_published_by_dokploy() {
    [ -n "$(dokploy_container_port_publishers "$1")" ] && return 0
    [ -n "$(dokploy_service_port_publishers "$1")" ] && return 0
    return 1
}

# Reclaims the ports Aether Mailer needs from Dokploy's own management containers and
# services. A reverse proxy or panel installed under a non-standard name is
# still recognised from its name/image and removed. Deployed applications are
# never targeted: they are neither named nor imaged after Dokploy.
reclaim_dokploy_ports() {
    command -v docker >/dev/null 2>&1 || return 0
    local port name service
    for port in "$TRAEFIK_HTTP_PORT" "$TRAEFIK_HTTPS_PORT" "$AETHER_MAILER_APP_PORT" "$AETHER_MAILER_API_PORT_VALUE"; do
        port_is_listening "$port" || continue
        while IFS= read -r service; do
            [ -n "$service" ] || continue
            echo "Reclaiming port $port from Dokploy service '$service'."
            $SUDO_CMD docker service rm "$service" >/dev/null 2>&1 || true
        done <<EOF
$(dokploy_service_port_publishers "$port")
EOF
        while IFS= read -r name; do
            [ -n "$name" ] || continue
            echo "Reclaiming port $port from Dokploy container '$name'."
            $SUDO_CMD docker rm -f "$name" >/dev/null 2>&1 || true
        done <<EOF
$(dokploy_container_port_publishers "$port")
EOF
    done
}

# Waits (bounded) for the required ports to be released after Dokploy is
# stopped: Docker keeps a published port bound for a short moment after the
# container or service that published it is removed.
wait_for_required_ports_free() {
    local timeout="${1:-30}" waited=0 port busy
    port_check_available || return 0
    while [ "$waited" -lt "$timeout" ]; do
        busy=0
        for port in "$TRAEFIK_HTTP_PORT" "$TRAEFIK_HTTPS_PORT" "$AETHER_MAILER_APP_PORT" "$AETHER_MAILER_API_PORT_VALUE" "$AETHER_MAILER_DNS_HOST_PORT" "$TRAEFIK_DASHBOARD_PORT"; do
            if port_is_listening "$port" && ! port_published_by_aether_mailer "$port"; then
                busy=1
            fi
        done
        [ "$busy" = "0" ] && return 0
        sleep 2
        waited=$((waited + 2))
    done
    return 1
}

# True when a UDP port is in use. The DNS listener is published over both TCP
# and UDP in host mode, so checking only TCP can miss an mDNS/avahi conflict.
port_is_listening_udp() {
    local port="$1"
    ss -lun 2>/dev/null | awk -v wanted="$port" '
        {
            addr = $4
            n = split(addr, parts, ":")
            if (parts[n] == wanted) { found = 1 }
        }
        END { exit found ? 0 : 1 }
    '
}

# True when `port` is occupied by systemd-resolved's DNS stub listener. This is
# read-only: the service is never stopped here. Debian/Ubuntu bind the stub to
# 127.0.0.53 (and 127.0.0.54) on port 53, which prevents Docker from binding
# 0.0.0.0:53 in host mode. Falling back to a different host port keeps the
# container port 53 and the host's own DNS resolution intact.
systemd_resolved_stub_on_port() {
    local port="$1" state
    command -v systemctl >/dev/null 2>&1 || return 1
    state="$($SUDO_CMD systemctl is-active systemd-resolved 2>/dev/null)"
    [ "$state" = "active" ] || return 1
    # Prefer explicit process ownership from ss when the runtime provides it.
    if command -v ss >/dev/null 2>&1 && ss -ltnp 2>/dev/null \
        | grep 'systemd-resolve' | grep -qE ':'"$port"'( |$)'; then
        return 0
    fi
    # Otherwise recognise the canonical Debian/Ubuntu stub configuration.
    if [ "$port" = "53" ] && grep -q '127\.0\.0\.53' /etc/resolv.conf 2>/dev/null; then
        return 0
    fi
    return 1
}

# Resolves a host-port conflict with systemd-resolved before any service is
# created. Without this, `docker service create --publish 53:53/mode=host`
# succeeds but the task loops forever with "address already in use", and the
# installer then waits through the full API timeout (300s by default) before
# reporting anything useful. Mutates only the shell variable, never the host.
resolve_dns_host_port() {
    port_check_available || return 0
    port_is_listening "$AETHER_MAILER_DNS_HOST_PORT" || return 0
    systemd_resolved_stub_on_port "$AETHER_MAILER_DNS_HOST_PORT" || return 0

    local fallback="" candidate
    # Prefer the configured fallback, then a few known-free alternatives. Check
    # both TCP and UDP so an mDNS resolver on 5353/udp is not selected.
    for candidate in "$AETHER_MAILER_DNS_FALLBACK_PORT" 5353 5354 5300 5355; do
        [ -n "$candidate" ] || continue
        [ "$candidate" = "$AETHER_MAILER_DNS_HOST_PORT" ] && continue
        if ! port_is_listening "$candidate" && ! port_is_listening_udp "$candidate"; then
            fallback="$candidate"
            break
        fi
    done
    if [ -z "$fallback" ]; then
        fail "systemd-resolved occupies DNS port $AETHER_MAILER_DNS_HOST_PORT and no fallback port is free" \
            "Set AETHER_MAILER_DNS_HOST_PORT to a free port and re-run." \
            "The stub listener can also be disabled with 'resolvectl dns-stub disable'."
    fi

    notice "Port $AETHER_MAILER_DNS_HOST_PORT is held by systemd-resolved's DNS stub." \
        "Publishing the Aether Mailer DNS listener on host port $fallback instead." \
        "The container still listens on 53; set AETHER_MAILER_DNS_HOST_PORT explicitly to override."
    AETHER_MAILER_DNS_HOST_PORT="$fallback"
}

# Snapshot task IDs before a mutating deployment operation. Used to ignore
# historical failed tasks from previous releases/attempts.
service_task_snapshot() {
    local svc="$1"
    if [ "$svc" = aether-mailer-api ] && ! service_exists "$svc"; then return 0; fi
    $SUDO_CMD docker service ps "$svc" -q --no-trunc
}

service_task_snapshot_dir() {
    local dir="$1"; shift
    mkdir -p "$dir"
    local svc
    for svc in "$@"; do
        service_task_snapshot "$svc" >"$dir/$svc.ids" || return 1
    done
}

service_task_is_historical() {
    local id="$1" snapshot_file="$2"
    [ -n "$snapshot_file" ] && [ -f "$snapshot_file" ] && grep -Fxq "$id" "$snapshot_file"
}

# Returns failing tasks for a service. When a snapshot file is provided, only
# tasks created after the snapshot (current deployment attempt) are considered.
service_task_failure() {
    local svc="$1" snapshot_file="${2:-}"
    local id state err running newest_id newest_state newest_failed
    local -a failures=()
    running="$(service_running_count "$svc")"
    running="${running:-0}"
    newest_id="" ; newest_state="" ; newest_failed=""
    while IFS='|' read -r id state err; do
        [ -n "$id" ] || continue
        if [ -z "$newest_id" ]; then
            newest_id="$id"
            newest_state="$state|$err"
            case "$state|$err" in
                *Failed*|*Rejected*|*failed*|*rejected*|*"no suitable node"*|*"address already in use"*) newest_failed="1" ;;
            esac
        fi
        if service_task_is_historical "$id" "$snapshot_file"; then
            continue
        fi
        case "$state|$err" in
            *Failed*|*Rejected*|*failed*|*rejected*|*"no suitable node"*|*"address already in use"*)
                failures+=("$state|$err")
                ;;
        esac
    done < <($SUDO_CMD docker service ps "$svc" --no-trunc \
        --format '{{.ID}}|{{.CurrentState}}|{{.Error}}' 2>/dev/null)

    if [ -n "$snapshot_file" ]; then
        printf '%s\n' "${failures[@]}"
        return 0
    fi

    # No snapshot: fail fast only when the newest task is bad (active restart
    # loop / bad deployment). Historical failed tasks are ignored once a
    # running replica exists.
    if [ "$newest_failed" = "1" ]; then
        printf '%s\n' "$newest_state"
        return 0
    fi
    if [ "$running" -gt 0 ]; then
        return 0
    fi
    printf '%s\n' "${failures[@]}"
}

service_running_count() {
    local svc="$1"
    $SUDO_CMD docker service ps "$svc" --filter desired-state=running \
        --format '{{.CurrentState}}' 2>/dev/null | grep -c '^Running' || true
}

service_expected_image() {
    local svc="$1"
    $SUDO_CMD docker service inspect "$svc" \
        --format '{{.Spec.TaskTemplate.ContainerSpec.Image}}' 2>/dev/null || true
}

service_running_images() {
    local svc="$1"
    $SUDO_CMD docker service ps "$svc" --filter desired-state=running --no-trunc \
        --format '{{.Image}}' 2>/dev/null
}

image_digest() {
    local ref="$1"
    case "$ref" in
        *@sha256:*) printf '%s\n' "${ref##*@}";;
        *) printf '%s\n' "";;
    esac
}

image_repo_tag() {
    local ref="$1"
    printf '%s\n' "${ref%@sha256:*}"
}

verify_service_image() {
    local svc="$1" expected="$2"
    local spec_image running desired digest expected_repo spec_repo running_repo running_digest ok_count
    spec_image="$(service_expected_image "$svc")"
    [ -n "$spec_image" ] || {
        echo "Error: could not inspect image for service '$svc'." >&2
        return 1
    }
    digest="$(image_digest "$expected")"
    expected_repo="$(image_repo_tag "$expected")"
    # Spec must match expected ref/repo; when digest is known, digest must match too.
    if [ -n "$digest" ]; then
        spec_repo="$(image_repo_tag "$spec_image")"
        [ "$spec_repo" = "$expected_repo" ] || {
            echo "Error: service '$svc' image '$spec_image' has unexpected repository (expected $expected_repo)." >&2
            return 1
        }
        case "$spec_image" in
            *"@$digest") : ;;
            *)
                echo "Error: service '$svc' image is '$spec_image' (expected digest $digest)." >&2
                return 1
                ;;
        esac
    else
        case "$spec_image" in
            "$expected"|"$expected@"*|"$expected_repo"|"$expected_repo@"*) : ;;
            *)
                echo "Error: service '$svc' image is '$spec_image' (expected '$expected')." >&2
                return 1
                ;;
        esac
    fi

    desired="$($SUDO_CMD docker service inspect "$svc" \
        --format '{{.Spec.Mode.Replicated.Replicas}}' 2>/dev/null)"
    [ -n "$desired" ] || desired=1
    ok_count=0
    while IFS= read -r running; do
        [ -n "$running" ] || continue
        running_digest="$(image_digest "$running")"
        running_repo="$(image_repo_tag "$running")"
        if [ -n "$digest" ]; then
            [ "$running_digest" = "$digest" ] || {
                echo "Error: service '$svc' running task image '$running' does not match expected digest $digest." >&2
                return 1
            }
            [ "$running_repo" = "$expected_repo" ] || {
                echo "Error: service '$svc' running task image '$running' has unexpected repository (expected $expected_repo)." >&2
                return 1
            }
        else
            case "$running" in
                "$expected"|"$expected@"*|"$expected_repo"|"$expected_repo@"*) : ;;
                *)
                    echo "Error: service '$svc' running task image '$running' does not match expected '$expected'." >&2
                    return 1
                    ;;
            esac
        fi
        ok_count=$((ok_count + 1))
    done < <(service_running_images "$svc")

    [ "$ok_count" -eq "${desired:-1}" ] || {
        echo "Error: service '$svc' has $ok_count verified running task(s), expected $desired." >&2
        return 1
    }
    return 0
}

# Shared diagnostic for a failed task, with a targeted hint for port conflicts.
report_service_task_failure() {
    local svc="$1" failure="$2"
    echo "Error: the '$svc' task failed to start:" >&2
    printf '%s\n' "$failure" >&2
    case "$failure" in
        *"address already in use"*)
            echo "A required host port is occupied; check $AETHER_MAILER_DNS_HOST_PORT" >&2
            echo "(on Debian/Ubuntu, systemd-resolved often holds port 53)." >&2
            ;;
    esac
}

# Fails closed if a port required by Aether Mailer is taken by a *third party*. A port
# already served by this host's own Aether Mailer installation is allowed (reinstall /
# update path). During a Dokploy migration (`$1` = 1), a port still held by a
# Dokploy management container/service is treated as reclaimable instead of
# fatal, because Aether Mailer is replacing it. Third-party services are never stopped.
assert_required_ports() {
    local reclaim_dokploy="${1:-0}"
    if ! port_check_available; then
        echo "Warning: 'ss' is not available; skipping the listening-port check." >&2
        echo "Ensure ports $TRAEFIK_HTTP_PORT, $TRAEFIK_HTTPS_PORT, $AETHER_MAILER_APP_PORT," >&2
        echo "$AETHER_MAILER_API_PORT_VALUE, $AETHER_MAILER_DNS_HOST_PORT and $TRAEFIK_DASHBOARD_PORT are free before continuing." >&2
        return 0
    fi

    local port
    for port in "$TRAEFIK_HTTP_PORT" "$TRAEFIK_HTTPS_PORT" "$AETHER_MAILER_APP_PORT" "$AETHER_MAILER_API_PORT_VALUE" "$AETHER_MAILER_DNS_HOST_PORT" "$TRAEFIK_DASHBOARD_PORT"; do
        if port_is_listening "$port"; then
            if port_published_by_aether_mailer "$port"; then
                echo "Port $port is served by the existing Aether Mailer installation (reusing it)."
                continue
            fi
            if [ "$reclaim_dokploy" = "1" ] && port_published_by_dokploy "$port"; then
                echo "Port $port is held by Dokploy and will be reclaimed during migration."
                continue
            fi
            echo "Error: port $port is already in use by another service." >&2
            echo "Aether Mailer requires ports $TRAEFIK_HTTP_PORT, $TRAEFIK_HTTPS_PORT," >&2
            echo "$AETHER_MAILER_APP_PORT, $AETHER_MAILER_API_PORT_VALUE, $AETHER_MAILER_DNS_HOST_PORT" >&2
            echo "and $TRAEFIK_DASHBOARD_PORT to be available." >&2
            if [ "$port" = "$AETHER_MAILER_DNS_HOST_PORT" ]; then
                echo "If this is systemd-resolved's stub listener, set AETHER_MAILER_DNS_HOST_PORT" >&2
                echo "to a free port (or disable the stub with 'resolvectl dns-stub disable')." >&2
            fi
            echo "Stop the service using port $port and re-run the installer." >&2
            exit 1
        fi
    done
}

# Refuses to continue when the host runs a Docker Swarm this installer did not
# create. A Swarm previously used by Aether Mailer is allowed after its resources have
# been purged; the installer never runs `docker swarm leave` automatically.
assert_swarm_safe_to_install() {
    SWARM_STATE="$(detect_swarm_state)"
    case "$SWARM_STATE" in
        active-manager|active-worker|active-unknown)
            if [ "$AETHER_MAILER_INSTALLED" = "1" ] || [ "$SWARM_OWNED_BY_AETHER_MAILER" = "1" ]; then
                return 0
            fi
            echo "Error: an active Docker Swarm was detected on this host, and it was" >&2
            echo "not created by Aether Mailer. This installer refuses to leave or modify it." >&2
            echo "" >&2
            echo "If you really intend to replace it with a fresh Aether Mailer install, run:" >&2
            echo "  docker swarm leave --force" >&2
            echo "then re-run the installer. Otherwise, keep the cluster and install" >&2
            echo "Aether Mailer on a separate host." >&2
            exit 1
            ;;
        *)
            return 0
            ;;
    esac
}

generate_random_password() {
    local password=""
    
    if command -v openssl >/dev/null 2>&1; then
        password=$(openssl rand -base64 32 | tr -d "=+/" | cut -c1-32)
    elif [ -r /dev/urandom ]; then
        password=$(tr -dc 'A-Za-z0-9' < /dev/urandom | head -c 32)
    else
        if command -v sha256sum >/dev/null 2>&1; then
            password=$(date +%s%N | sha256sum | base64 | head -c 32)
        elif command -v shasum >/dev/null 2>&1; then
            password=$(date +%s%N | shasum -a 256 | base64 | head -c 32)
        else
            password=$(echo "$(date +%s%N)-$(hostname)-$$-$RANDOM" | base64 | tr -d "=+/" | head -c 32)
        fi
    fi
    
    if [ -z "$password" ] || [ ${#password} -lt 20 ]; then
        echo "Error: Failed to generate random password" >&2
        exit 1
    fi
    
    echo "$password"
}

# --- Mutating-operation helpers --------------------------------------------
# Every function below is only called after the safety checks passed, and each
# one fails loudly instead of hiding errors behind `|| true`.

# Creates (or reuses) the private config directory with least-privilege modes.
# Existing unrelated data is never removed; only permissions are tightened.
ensure_config_dir() {
    if [ -e "$AETHER_MAILER_CONFIG_DIR" ] && [ ! -d "$AETHER_MAILER_CONFIG_DIR" ]; then
        echo "Error: $AETHER_MAILER_CONFIG_DIR exists but is not a directory." >&2
        exit 1
    fi
    $SUDO_CMD mkdir -p "$AETHER_MAILER_CONFIG_DIR" 2>/dev/null || {
        echo "Error: cannot create the config directory $AETHER_MAILER_CONFIG_DIR." >&2
        exit 1
    }

    if [ -z "$SUDO_CMD" ]; then
        # Running as root: keep the config root-owned.
        chown root:root "$AETHER_MAILER_CONFIG_DIR" 2>/dev/null || true
    else
        # Running as a non-root user with sudo: hand the config directory to the
        # invoking user so later steps and the Aether Mailer service can manage it.
        $SUDO_CMD chown -R "$CURRENT_USER" "$AETHER_MAILER_CONFIG_DIR" 2>/dev/null || true
    fi
    if [ -n "$AETHER_MAILER_CONFIG_GROUP" ]; then
        if $SUDO_CMD chgrp "$AETHER_MAILER_CONFIG_GROUP" "$AETHER_MAILER_CONFIG_DIR" 2>/dev/null; then
            :
        else
            echo "Warning: group '$AETHER_MAILER_CONFIG_GROUP' not found; keeping the default group." >&2
        fi
    fi

    $SUDO_CMD chmod "$CONFIG_DIR_MODE" "$AETHER_MAILER_CONFIG_DIR" 2>/dev/null || {
        echo "Error: cannot set permissions on $AETHER_MAILER_CONFIG_DIR." >&2
        exit 1
    }
    echo "Config directory ready: $AETHER_MAILER_CONFIG_DIR (mode $CONFIG_DIR_MODE)"
}

# True when the existing instance identity is complete and coherent: the
# certificate verifies against the local CA, its key matches the private key,
# and it is not expired. The mere presence of `instance.key` proves nothing.
instance_identity_is_coherent() {
    local dir="$INSTANCE_IDENTITY_DIR"
    [ -f "$dir/instance.key" ] || return 1
    [ -f "$dir/instance.crt" ] || return 1
    [ -f "$dir/ca.crt" ] || return 1
    command -v openssl >/dev/null 2>&1 || return 1

    openssl verify -CAfile "$dir/ca.crt" "$dir/instance.crt" >/dev/null 2>&1 || return 1
    openssl x509 -in "$dir/instance.crt" -checkend 0 -noout >/dev/null 2>&1 || return 1

    local cert_pub key_pub
    cert_pub="$(openssl x509 -in "$dir/instance.crt" -pubkey -noout 2>/dev/null \
        | openssl pkey -pubin -outform DER 2>/dev/null | openssl dgst -sha256 2>/dev/null)"
    key_pub="$(openssl pkey -in "$dir/instance.key" -pubout -outform DER 2>/dev/null \
        | openssl dgst -sha256 2>/dev/null)"
    [ -n "$cert_pub" ] && [ "$cert_pub" = "$key_pub" ] || return 1
    return 0
}

# Idempotent network creation: reuse a compatible overlay, refuse to delete or
# replace any other network that happens to share the name.
ensure_network() {
    if $SUDO_CMD docker network inspect aether-mailer-network >/dev/null 2>&1; then
        local driver
        driver="$($SUDO_CMD docker network inspect aether-mailer-network --format '{{.Driver}}' 2>/dev/null)"
        if [ "$driver" = "overlay" ]; then
            echo "Reusing the existing 'aether-mailer-network' overlay network."
            return 0
        fi
        echo "Error: a network named 'aether-mailer-network' already exists with driver '$driver'." >&2
        echo "Refusing to delete it. Handle that network deliberately, then re-run." >&2
        exit 1
    fi
    $SUDO_CMD docker network create --driver overlay --attachable aether-mailer-network >/dev/null 2>&1 || {
        echo "Error: failed to create the 'aether-mailer-network' overlay network." >&2
        exit 1
    }
    echo "Created overlay network 'aether-mailer-network'."
}

# Idempotent secret creation. RNG value is generated before the call so a
# pre-existing secret is never overwritten.
ensure_secret() {
    local name="$1"
    local value="$2"
    if $SUDO_CMD docker secret inspect "$name" >/dev/null 2>&1; then
        echo "Secret '$name' already exists; reusing it."
        return 0
    fi
    if printf '%s' "$value" | $SUDO_CMD docker secret create "$name" - >/dev/null 2>&1; then
        echo "Created Docker secret '$name'."
        return 0
    fi
    echo "Error: failed to create the required Docker secret '$name'." >&2
    echo "Ensure Docker Swarm is active and this host is a manager." >&2
    exit 1
}

service_exists() {
    $SUDO_CMD docker service inspect "$1" >/dev/null 2>&1
}

# Polls several services with ONE shared deadline. Service names are
# whitespace-separated. A service is ready when all desired replicas are
# Running and no update/rollback is in progress. Progress is printed every 15s
# so a slow pull on a small host does not look like a hang.
# Args: timeout services [snapshot_dir] [expected_image]
wait_for_services_convergence() {
    local timeout="${1:-180}" services="${2:-}" snapshot_dir="${3:-}" expected_image="${4:-}"
    local waited=0 svc update_state running desired ready failure snapshot_file image
    [ -n "$services" ] || return 0
    while [ "$waited" -lt "$timeout" ]; do
        ready=1
        for svc in $services; do
            if ! service_exists "$svc"; then
                ready=0
                continue
            fi
            snapshot_file=""
            [ -n "$snapshot_dir" ] && snapshot_file="$snapshot_dir/$svc.ids"
            failure="$(service_task_failure "$svc" "$snapshot_file")"
            if [ -n "$failure" ]; then
                report_service_task_failure "$svc" "$failure"
                return 2
            fi
            update_state="$($SUDO_CMD docker service inspect "$svc" \
                --format '{{if .UpdateStatus}}{{.UpdateStatus.State}}{{end}}' 2>/dev/null)"
            case "$update_state" in
                rollback_started|rollback_paused|rollback_completed|paused)
                    echo "Error: service '$svc' update entered state '$update_state'." >&2
                    $SUDO_CMD docker service ps "$svc" --no-trunc --format '{{.CurrentState}}|{{.Error}}' 2>/dev/null | head -n 5 >&2 || true
                    return 3
                    ;;
                updating)
                    ready=0
                    ;;
            esac
            desired="$($SUDO_CMD docker service inspect "$svc" \
                --format '{{.Spec.Mode.Replicated.Replicas}}' 2>/dev/null)"
            [ -n "$desired" ] || desired=1
            running="$(service_running_count "$svc")"
            running="${running:-0}"
            if [ "$desired" = "0" ] || [ "$running" != "$desired" ]; then
                ready=0
            fi
            if [ "$ready" = "1" ] && [ -n "$expected_image" ]; then
                if ! verify_service_image "$svc" "$expected_image"; then
                    return 4
                fi
            fi
        done
        [ "$ready" = "1" ] && return 0
        if [ "$waited" -gt 0 ] && [ $((waited % 15)) -eq 0 ]; then
            echo "  still converging after ${waited}s..."
        fi
        sleep 3
        waited=$((waited + 3))
    done
    return 1
}

# Backwards-compatible single-service wrapper (same argument order as before).
wait_for_service_convergence() {
    wait_for_services_convergence "${2:-180}" "${1:-}" "${3:-}" "${4:-}"
}

# A task being "Running" only means the container started. The API must not be
# exposed to the client before PostgreSQL/Redis accept connections and migrations
# have completed, so each dependency is probed inside its own task.
wait_for_postgres_ready() {
    local timeout="${1:-90}" waited=0 cid running
    while [ "$waited" -lt "$timeout" ]; do
        cid="$($SUDO_CMD docker ps -q \
            --filter 'label=com.docker.swarm.service.name=aether-mailer-postgres' 2>/dev/null | head -n 1)"
        if [ -z "$cid" ]; then
            cid="$($SUDO_CMD docker ps --format '{{.ID}}|{{.Names}}' 2>/dev/null \
                | awk -F'|' '$2 ~ /^aether-mailer-postgres/ {print $1; exit}')"
        fi
        if [ -n "$cid" ]; then
            if $SUDO_CMD docker exec "$cid" pg_isready -U aether-mailer -d aether-mailer >/dev/null 2>&1; then
                echo "Postgres is ready."
                return 0
            fi
        elif [ "$waited" -ge 2 ]; then
            running="$($SUDO_CMD docker service ps aether-mailer-postgres \
                --filter desired-state=running \
                --format '{{.CurrentState}}' 2>/dev/null | grep -c '^Running')"
            if [ "${running:-0}" -ge 1 ] 2>/dev/null; then
                echo "Warning: could not locate the Postgres task; using service state." >&2
                return 0
            fi
        fi
        sleep 2
        waited=$((waited + 2))
    done
    echo "Error: Postgres did not accept connections within ${timeout}s." >&2
    $SUDO_CMD docker service logs aether-mailer-postgres --tail 20 >&2 2>/dev/null || true
    return 1
}

wait_for_redis_ready() {
    local timeout="${1:-60}" waited=0 task running
    while [ "$waited" -lt "$timeout" ]; do
        task="$($SUDO_CMD docker ps -q \
            --filter 'label=com.docker.swarm.service.name=aether-mailer-redis' 2>/dev/null | head -n 1)"
        if [ -z "$task" ]; then
            task="$($SUDO_CMD docker ps --format '{{.ID}}|{{.Names}}' 2>/dev/null \
                | awk -F'|' '$2 ~ /^aether-mailer-redis/ {print $1; exit}')"
        fi
        if [ -n "$task" ]; then
            if $SUDO_CMD docker exec "$task" sh -c \
                'redis-cli --no-auth-warning -a "$(cat /run/secrets/redis_password)" ping 2>/dev/null | grep -q PONG' \
                >/dev/null 2>&1; then
                echo "Redis is ready."
                return 0
            fi
        elif [ "$waited" -ge 2 ]; then
            running="$($SUDO_CMD docker service ps aether-mailer-redis \
                --filter desired-state=running \
                --format '{{.CurrentState}}' 2>/dev/null | grep -c '^Running')"
            if [ "${running:-0}" -ge 1 ] 2>/dev/null; then
                echo "Warning: could not locate the Redis task; using service state." >&2
                return 0
            fi
        fi
        sleep 2
        waited=$((waited + 2))
    done
    echo "Error: Redis did not answer PING within ${timeout}s." >&2
    $SUDO_CMD docker service logs aether-mailer-redis --tail 20 >&2 2>/dev/null || true
    return 1
}

wait_for_api_ready() {
    local timeout="${1:-300}" snapshot_file="${2:-}" waited=0 task tasks running ready failure desired
    echo "Waiting for 'aether-mailer-api' to finish migrations and start (up to ${timeout}s)..."
    while [ "$waited" -lt "$timeout" ]; do
        tasks="$($SUDO_CMD docker ps -q \
            --filter 'label=com.docker.swarm.service.name=aether-mailer-api' 2>/dev/null)"
        running="$(service_running_count aether-mailer-api)"
        desired="$($SUDO_CMD docker service inspect aether-mailer-api --format '{{.Spec.Mode.Replicated.Replicas}}' 2>/dev/null)"

        # Fail fast on a task stuck in a restart loop (e.g. a busy host port).
        # Otherwise this waiter would burn AETHER_MAILER_API_READY_TIMEOUT (300s by
        # default) before reporting the real cause.
        failure="$(service_task_failure aether-mailer-api "$snapshot_file")"
        if [ -n "$failure" ]; then
            report_service_task_failure aether-mailer-api "$failure"
            return 2
        fi

        ready=0
        if [ -n "$tasks" ]; then
            for task in $tasks; do
                ready=0
                if $SUDO_CMD docker exec "$task" node -e \
                    "fetch('http://127.0.0.1:4000/api/health',{redirect:'error',signal:AbortSignal.timeout(3000)}).then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" \
                    >/dev/null 2>&1; then
                    ready=1
                else
                    break
                fi
            done
        elif [ "${running:-0}" -gt 0 ]; then
            if [ "$(curl -sS --max-time 3 -o /dev/null -w '%{http_code}' "http://127.0.0.1:${AETHER_MAILER_API_PORT_VALUE}/api/health")" = 200 ]; then
                ready=1
            fi
        fi
        if [ "$ready" = "1" ] && [ "$running" = "$desired" ] && [ "$running" -gt 0 ]; then
            echo "API is ready (migrations complete)."
            return 0
        fi
        if [ "$waited" -gt 0 ] && [ $((waited % 30)) -eq 0 ]; then
            echo "  API still starting/migrating after ${waited}s..."
        fi
        sleep 3
        waited=$((waited + 3))
    done
    echo "  Diagnostics: api task='${task:-none}', running replicas='${running:-0}'" >&2
    return 1
}

assert_docker_ready() {
    command -v docker >/dev/null 2>&1 || {
        echo "Error: Docker is not installed." >&2
        exit 1
    }
    if ! $SUDO_CMD docker info >/dev/null 2>&1; then
        echo "Error: the Docker daemon is not reachable." >&2
        echo "Start Docker and ensure the current account can access it, then re-run." >&2
        exit 1
    fi
}

# Starts the Traefik reverse proxy on a pinned image. There is deliberately no
# automatic fallback to another (major/minor) version: a pull failure and a
# start failure are distinguished and reported instead of silently downgrading.
ensure_traefik_container() {
    local image="$TRAEFIK_IMAGE"

    if $SUDO_CMD docker inspect aether-mailer-traefik >/dev/null 2>&1; then
        echo "Container 'aether-mailer-traefik' already exists; leaving it untouched."
        return 0
    fi

    if ! $SUDO_CMD docker image inspect "$image" >/dev/null 2>&1; then
        echo "Pulling $image..."
        if ! $SUDO_CMD docker pull "$image" >/dev/null 2>&1; then
            echo "Error: could not pull $image from the registry." >&2
            echo "This looks like a registry/network problem, not a missing version." >&2
            echo "Check connectivity/registry access and re-run." >&2
            exit 1
        fi
    fi

    if ! $SUDO_CMD docker run -d \
        --name aether-mailer-traefik \
        --restart always \
        --network aether-mailer-network \
        -v "$AETHER_MAILER_CONFIG_DIR/traefik/traefik.yml:/etc/traefik/traefik.yml" \
        -v "$AETHER_MAILER_CONFIG_DIR/traefik/dynamic:/etc/aether-mailer/traefik/dynamic" \
        -v /var/run/docker.sock:/var/run/docker.sock:ro \
        -p "$TRAEFIK_HTTP_PORT":80/tcp \
        -p "$TRAEFIK_HTTPS_PORT":443/tcp \
        -p "$TRAEFIK_HTTPS_PORT":443/udp \
        -p "$TRAEFIK_DASHBOARD_PORT":8080/tcp \
        "$image" >/dev/null 2>&1; then
        echo "Error: failed to start the Traefik container with $image." >&2
        echo "Inspect with: docker logs aether-mailer-traefik" >&2
        exit 1
    fi
    echo "Started Traefik container ($image)."
}

# ---------------------------------------------------------------------------
# Shared service creation
# ---------------------------------------------------------------------------

create_aether_mailer_postgres_service() {
    local endpoint_mode="$1"
    if service_exists aether-mailer-postgres; then
        echo "Service 'aether-mailer-postgres' already exists; leaving it untouched."
        return 0
    fi
    $SUDO_CMD docker service create \
        --name aether-mailer-postgres \
        --constraint 'node.role==manager' \
        --network aether-mailer-network \
        --env POSTGRES_USER=aether-mailer \
        --env POSTGRES_DB=aether-mailer \
        --secret source=aether-mailer_postgres_password,target=/run/secrets/postgres_password \
        --env POSTGRES_PASSWORD_FILE=/run/secrets/postgres_password \
        --mount type=volume,source=aether-mailer-postgres,target=/var/lib/postgresql/data \
        $endpoint_mode \
        postgres:16-alpine >/dev/null || {
        echo "Error: failed to create the 'aether-mailer-postgres' service." >&2
        exit 1
    }
    echo "Created service 'aether-mailer-postgres'."
}

# Cache/queue service from the canonical Compose topology. Internal only: the
# API reaches it as `aether-mailer-redis` on aether-mailer-network; no host port is exposed.
create_aether_mailer_redis_service() {
    local endpoint_mode="$1"
    if service_exists aether-mailer-redis; then
        echo "Service 'aether-mailer-redis' already exists; leaving it untouched."
        return 0
    fi
    $SUDO_CMD docker service create \
        --name aether-mailer-redis \
        --constraint 'node.role==manager' \
        --network aether-mailer-network \
        --secret source=aether-mailer_redis_password,target=/run/secrets/redis_password \
        --env REDIS_PASSWORD_FILE=/run/secrets/redis_password \
        --mount type=volume,source=aether-mailer-redis,target=/data \
        $endpoint_mode \
        redis:7-alpine \
        sh -c 'exec redis-server --appendonly yes --appendfsync everysec --requirepass "$(cat /run/secrets/redis_password)"' >/dev/null || {
        echo "Error: failed to create the 'aether-mailer-redis' service." >&2
        exit 1
    }
    echo "Created service 'aether-mailer-redis'."
}

# Both roles run the SAME image: AETHER_MAILER_ROLE selects api/client at runtime, and
# the edition is passed as environment to both (console keeps cloud behaviour).
aether-mailer_product_env() {
    local entitlement_env=""
    if [ "$AETHER_MAILER_PRODUCT" != "self" ]; then
        entitlement_env=" -e AETHER_MAILER_ENTITLEMENT_PUBLIC_KEY_FILE=/etc/aether-mailer/identity/entitlement-ca.pub"
    fi
    printf -- '-e AETHER_MAILER_PRODUCT=%s -e AETHER_MAILER_FLAVOR=%s -e IS_CLOUD=%s%s' \
        "$AETHER_MAILER_PRODUCT" "$AETHER_MAILER_FLAVOR" "$IS_CLOUD" "$entitlement_env"
}

# API role: the only service with host integrations, database/Redis credentials,
# migrations and the internal DNS listener. It mirrors the Compose `api` service.
create_aether_mailer_api_service() {
    local endpoint_mode="$1" product_env="$2" release_tag_env="$3" image="$4"
    if service_exists aether-mailer-api; then
        echo "Service 'aether-mailer-api' already exists; leaving it untouched."
        return 0
    fi
    echo "Creating service 'aether-mailer-api'..."
    $SUDO_CMD docker service create \
        --name aether-mailer-api \
        --replicas 1 \
        --network aether-mailer-network \
        --mount type=bind,source=/var/run/docker.sock,target=/var/run/docker.sock \
        --mount type=bind,source="$AETHER_MAILER_CONFIG_DIR",target=/etc/aether-mailer \
        --mount type=volume,source=aether-mailer,target=/root/.docker \
        --secret source=aether-mailer_postgres_password,target=/run/secrets/postgres_password \
        --secret source=aether-mailer_auth_secret,target=/run/secrets/aether-mailer_auth_secret \
        --secret source=aether-mailer_redis_password,target=/run/secrets/redis_password \
        --publish "published=$AETHER_MAILER_API_PORT_VALUE,target=4000,mode=host" \
        --publish "published=$AETHER_MAILER_DNS_HOST_PORT,target=53,protocol=udp,mode=host" \
        --publish "published=$AETHER_MAILER_DNS_HOST_PORT,target=53,protocol=tcp,mode=host" \
        --update-parallelism 1 \
        --update-order stop-first \
        --constraint 'node.role == manager' \
        $endpoint_mode \
        $release_tag_env \
        $product_env \
        -e AETHER_MAILER_ROLE=api \
        -e AETHER_MAILER_MODE=production \
        -e PORT=4000 \
        -e HOST=0.0.0.0 \
        -e AETHER_MAILER_RUN_MIGRATIONS=1 \
        -e AETHER_MAILER_TEMPLATES_DIR=/app/templates/blueprints \
        -e "AETHER_MAILER_PUBLIC_DNS=${AETHER_MAILER_PUBLIC_DNS:-}" \
        -e "AETHER_MAILER_PRIVATE_DNS=${AETHER_MAILER_PRIVATE_DNS:-}" \
        -e "AETHER_MAILER_DNS_UPSTREAM=${AETHER_MAILER_DNS_UPSTREAM:-1.1.1.1,8.8.8.8}" \
        -e "AETHER_MAILER_ACME_STAGING=${AETHER_MAILER_ACME_STAGING:-}" \
        -e "AETHER_MAILER_HTTP01=${AETHER_MAILER_HTTP01:-}" \
        -e "AETHER_MAILER_DNS01_HOSTS=${AETHER_MAILER_DNS01_HOSTS:-}" \
        -e "AETHER_MAILER_INGRESS_ADDRESSES=${AETHER_MAILER_INGRESS_ADDRESSES:-}" \
        -e "AETHER_MAILER_LOCAL_INGRESS_ADDRESSES=${AETHER_MAILER_LOCAL_INGRESS_ADDRESSES:-}" \
        -e "AETHER_MAILER_CUSTOM_CA_PEM=${AETHER_MAILER_CUSTOM_CA_PEM:-}" \
        -e "AETHER_MAILER_TLS_VERIFY_INTERVAL_MS=${AETHER_MAILER_TLS_VERIFY_INTERVAL_MS:-}" \
        -e "AETHER_MAILER_TLS_DEGRADED_RETRY_MS=${AETHER_MAILER_TLS_DEGRADED_RETRY_MS:-}" \
        -e "AETHER_MAILER_TRAEFIK_CONVERGE_MS=${AETHER_MAILER_TRAEFIK_CONVERGE_MS:-}" \
        -e POSTGRES_PASSWORD_FILE=/run/secrets/postgres_password \
        -e BETTER_AUTH_SECRET_FILE=/run/secrets/aether-mailer_auth_secret \
        -e "REDIS_URL=$REDIS_URL_VALUE" \
        "$image" >/dev/null || {
        echo "Error: failed to create the 'aether-mailer-api' service." >&2
        exit 1
    }
    echo "Created service 'aether-mailer-api'."
}

# Client role: no Docker socket, no migrations. It proxies /api/* to the API role
# through the reachable host address and publishes the dashboard port from
# docker-compose.yml.
create_aether_mailer_client_service() {
    local endpoint_mode="$1" product_env="$2" release_tag_env="$3" image="$4" api_internal_url="$5"
    if service_exists aether-mailer; then
        echo "Service 'aether-mailer' already exists; leaving it untouched."
        return 0
    fi
    echo "Creating service 'aether-mailer' (client)..."
    $SUDO_CMD docker service create \
        --name aether-mailer \
        --replicas 1 \
        --network aether-mailer-network \
        --secret source=aether-mailer_postgres_password,target=/run/secrets/postgres_password \
        --secret source=aether-mailer_auth_secret,target=/run/secrets/aether-mailer_auth_secret \
        --secret source=aether-mailer_redis_password,target=/run/secrets/redis_password \
        --mount type=bind,source="$AETHER_MAILER_CONFIG_DIR/api-routes-manifest.json",target=/app/.next/routes-manifest.json \
        --publish "published=$AETHER_MAILER_APP_PORT,target=3000,mode=host" \
        --update-parallelism 1 \
        --update-order stop-first \
        --constraint 'node.role == manager' \
        $endpoint_mode \
        $release_tag_env \
        $product_env \
        -e AETHER_MAILER_ROLE=client \
        -e AETHER_MAILER_MODE=production \
        -e PORT=3000 \
        -e HOST=0.0.0.0 \
        -e "API_INTERNAL_URL=$api_internal_url" \
        -e POSTGRES_PASSWORD_FILE=/run/secrets/postgres_password \
        -e BETTER_AUTH_SECRET_FILE=/run/secrets/aether-mailer_auth_secret \
        -e "REDIS_URL=$REDIS_URL_VALUE" \
        "$image" >/dev/null || {
        echo "Error: failed to create the 'aether-mailer' (client) service." >&2
        exit 1
    }
    echo "Created service 'aether-mailer' (client)."
}

# Guards the port contract against image defaults and silent env drift.
verify_aether_mailer_service_ports() {
    local endpoint_mode="${1:-}" svc port env_list ports task probe_path waited=0
    for svc in "aether-mailer:$AETHER_MAILER_APP_PORT" "aether-mailer-api:4000"; do
        port="${svc##*:}"
        svc="${svc%%:*}"
        env_list="$($SUDO_CMD docker service inspect "$svc" \
            --format '{{range .Spec.TaskTemplate.ContainerSpec.Env}}{{println .}}{{end}}' 2>/dev/null)"
        if printf '%s\n' "$env_list" | grep -q '^PORT='; then
            if ! printf '%s\n' "$env_list" | grep -qx "PORT=$port"; then
                echo "Error: service '$svc' does not declare PORT=$port." >&2
                return 1
            fi
            if ! printf '%s\n' "$env_list" | grep -qx 'HOST=0.0.0.0'; then
                echo "Error: service '$svc' does not declare HOST=0.0.0.0." >&2
                return 1
            fi
        else
            echo "Warning: could not inspect '$svc' environment; skipping env checks." >&2
        fi
        # dnsrr (Proxmox LXC) intentionally publishes nothing; the env check
        # above still guarantees the in-container port.
        if [ "$endpoint_mode" != "--endpoint-mode dnsrr" ]; then
            ports="$($SUDO_CMD docker service inspect "$svc" \
                --format '{{json .Spec.EndpointSpec.Ports}}' 2>/dev/null)"
            if printf '%s\n' "$ports" | grep -q 'TargetPort'; then
                if ! printf '%s\n' "$ports" | grep -qE "\"TargetPort\":[[:space:]]*${port}(,|})" \
                    || ! printf '%s\n' "$ports" | grep -qE "\"PublishedPort\":[[:space:]]*${port}(,|})"; then
                    echo "Error: service '$svc' does not publish ${port}->${port}." >&2
                    return 1
                fi
            else
                echo "Warning: could not inspect '$svc' ports; skipping port checks." >&2
            fi
        fi
        task="$($SUDO_CMD docker ps -q --filter "label=com.docker.swarm.service.name=$svc" 2>/dev/null \
            | head -n 1)"
        if [ -z "$task" ]; then
            # Some Swarm builds omit the label on the task container. The mock
            # test harness and restricted runtimes fall back to the service name.
            task="$($SUDO_CMD docker ps -q --filter "name=$svc" 2>/dev/null | head -n 1)"
        fi
        probe_path="/"
        [ "$svc" = "aether-mailer-api" ] && probe_path="/api/health"
        if [ -n "$task" ]; then
            waited=0
            while [ "$waited" -lt 60 ]; do
                $SUDO_CMD docker exec "$task" node -e \
                    "fetch('http://127.0.0.1:${port}${probe_path}').then(r=>process.exit(r.status<500?0:1)).catch(()=>process.exit(1))" \
                    >/dev/null 2>&1 && break
                sleep 2
                waited=$((waited + 2))
            done
            if [ "$waited" -ge 60 ]; then
                echo "Error: '$svc' is not answering on container port $port." >&2
                return 1
            fi
        fi
    done
    echo "Port contract verified: client=$AETHER_MAILER_APP_PORT, API=4000."
    return 0
}

# Pulls one image and verifies it is present locally. `force=1` is used by the
# updater: with a moving tag such as `latest`, a local copy may be stale and a
# refresh is mandatory before any service is touched.
pull_one_image() {
    local image="$1" force="${2:-0}"

    if [ -z "$image" ]; then
        echo "Error: no image reference was provided." >&2
        return 1
    fi
    if [ "$force" != "1" ] && $SUDO_CMD docker image inspect "$image" >/dev/null 2>&1; then
        echo "Image $image is already available locally."
        return 0
    fi

    echo "Pulling $image..."
    if [ -n "$SUDO_CMD" ]; then
        run sudo docker pull "$image"
    else
        run docker pull "$image"
    fi || return 1

    if ! $SUDO_CMD docker image inspect "$image" >/dev/null 2>&1; then
        echo "Error: $image was not found locally after the pull." >&2
        return 1
    fi
    return 0
}

# The application image is by far the largest (~5GB). Pull it explicitly before
# any Swarm service exists so the slow download is visible and a registry
# failure aborts before anything is deployed.
pull_aether_mailer_image() {
    local force="${1:-0}"

    if [ -z "$DOCKER_IMAGE" ]; then
        echo "Error: no Aether Mailer image was resolved." >&2
        return 1
    fi
    if [ "$force" != "1" ] &&
        ! $SUDO_CMD docker image inspect "$DOCKER_IMAGE" >/dev/null 2>&1; then
        echo "This first download is several GB and may take a few minutes."
    fi
    pull_one_image "$DOCKER_IMAGE" "$force"
}

# Support images are pulled up-front too, so `docker service create` and
# `docker run` never trigger an implicit download after deployment has started.
pull_support_images() {
    local with_traefik="${1:-0}"

    pull_one_image "$POSTGRES_IMAGE" 0 || return 1
    pull_one_image "$REDIS_IMAGE" 0 || return 1
    if [ "$with_traefik" = "1" ]; then
        pull_one_image "$TRAEFIK_IMAGE" 0 || return 1
    fi
    return 0
}

# API first: the client performs SSR queries during its first request, so it
# must not be created until migrations have completed.
start_platform_services() {
    local endpoint_mode="$1" product_env="$2" release_tag_env="$3"

    # Contract: pull everything first, deploy only afterwards. Traefik is
    # included here because it is started right after the Swarm services.
    step_relabel "Pulling the Aether Mailer image (first run can take several minutes)"
    if ! pull_aether_mailer_image; then
        echo "Error: could not pull $DOCKER_IMAGE from the registry." >&2
        echo "No service was created; check registry connectivity and re-run." >&2
        return 1
    fi
    step_relabel "Pulling PostgreSQL, Redis and Traefik images"
    if ! pull_support_images 1; then
        echo "Error: could not pull a required support image." >&2
        echo "No service was created; check registry connectivity and re-run." >&2
        return 1
    fi
    step_relabel "Starting PostgreSQL, Redis, API and client"

    create_aether_mailer_postgres_service "$endpoint_mode"
    create_aether_mailer_redis_service "$endpoint_mode"
    wait_for_postgres_ready 90 || return 1
    wait_for_redis_ready 60 || return 1

    create_aether_mailer_api_service "$endpoint_mode" "$product_env" "$release_tag_env" "$DOCKER_IMAGE"
    if ! wait_for_api_ready "$AETHER_MAILER_API_READY_TIMEOUT"; then
        echo "Error: the API did not become ready after migrations." >&2
        $SUDO_CMD docker service ps aether-mailer-api --no-trunc >&2 2>/dev/null || true
        $SUDO_CMD docker service logs aether-mailer-api --tail 100 >&2 2>/dev/null || true
        return 1
    fi
    api_internal_url="$(api_internal_url_value)"
    echo "Client API target: $api_internal_url"
    if ! write_api_routes_manifest "$api_internal_url"; then
        echo "Error: could not prepare the client API rewrite manifest." >&2
        return 1
    fi
    create_aether_mailer_client_service "$endpoint_mode" "$product_env" "$release_tag_env" "$DOCKER_IMAGE" "$api_internal_url"

    echo "Waiting for the 'aether-mailer-api' and 'aether-mailer' services to converge (up to 180s)..."
    rc=0
    wait_for_services_convergence 180 "aether-mailer-api aether-mailer" "" "$DOCKER_IMAGE" || rc=$?
    if [ "$rc" -ne 0 ]; then
        echo "Error: the API and/or client service did not converge (code $rc)." >&2
        $SUDO_CMD docker service ps aether-mailer-api --no-trunc >&2 2>/dev/null || true
        $SUDO_CMD docker service ps aether-mailer --no-trunc >&2 2>/dev/null || true
        echo "Diagnose with: docker service ps aether-mailer-api / docker service ps aether-mailer" >&2
        return "$rc"
    fi
    echo "Services 'aether-mailer-api' and 'aether-mailer' converged."
    verify_aether_mailer_service_ports "$endpoint_mode"
}

# Creates the Compose-mirrored credentials. Swarm secrets replace the .env file:
# the values are generated here and never printed.
prepare_secrets() {
    POSTGRES_PASSWORD="$(generate_random_password)"
    REDIS_PASSWORD="$(generate_random_password)"
    REDIS_URL_VALUE="redis://:${REDIS_PASSWORD}@aether-mailer-redis:6379"
    ensure_secret aether-mailer_postgres_password "$POSTGRES_PASSWORD"
    ensure_secret aether-mailer_redis_password "$REDIS_PASSWORD"
    AUTH_SECRET="$(openssl rand -hex 32)"
    ensure_secret aether-mailer_auth_secret "$AUTH_SECRET"
    echo "Secure database credentials, Redis password and auth secret stored as Docker Secrets."
}

# Migration variant: keep Dokploy's auth secret so encrypted values imported
# later stay readable. All other credentials are freshly generated.
prepare_secrets_keep_auth() {
    POSTGRES_PASSWORD="$(generate_random_password)"
    REDIS_PASSWORD="$(generate_random_password)"
    REDIS_URL_VALUE="redis://:${REDIS_PASSWORD}@aether-mailer-redis:6379"
    ensure_secret aether-mailer_postgres_password "$POSTGRES_PASSWORD"
    ensure_secret aether-mailer_redis_password "$REDIS_PASSWORD"
    if [ -n "${DOKPLOY_AUTH_SECRET:-}" ]; then
        echo "Reusing the Dokploy auth secret so imported encrypted values stay readable."
        AUTH_SECRET="$DOKPLOY_AUTH_SECRET"
    else
        AUTH_SECRET="$(openssl rand -hex 32)"
    fi
    ensure_secret aether-mailer_auth_secret "$AUTH_SECRET"
    echo "Secure database credentials, Redis password and auth secret stored as Docker Secrets."
}

# ---------------------------------------------------------------------------
# Dokploy → Aether Mailer migration via the common migration engine contracts.
#
# The installer is a thin client of the engine (same lifecycle as CLI/API/Web):
# detection → read-only inventory → compatibility report → reviewable plan →
# explicit plan validation → destination preparation → configuration recreation
# → separate data transfer → health/routing checks → explicit cutover → report.
#
# Hard rules (no exceptions):
#   - inspection is read-only; dry-run never mutates;
#   - no direct internal database copy (pg_dump restore into Aether Mailer Postgres
#     is forbidden); data moves via dump + validated restore as a separate step;
#   - no source deletion, volume deletion, DNS change or traffic cutover
#     without explicit confirmation;
#   - no silent overwrite of existing Aether Mailer resources;
#   - secrets never appear in logs, reports, CLI output or errors;
#   - configuration, data transfer and cutover are validated separately;
#   - the source stays available until explicit end-of-migration confirmation.
# `docker swarm leave` is never run automatically.
# ---------------------------------------------------------------------------

MIGRATION_ENGINE_VERSION="1"

# Appends a redacted audit line for the migration workflow. Callers must never
# pass secret values here; only counts, names and phases.
audit_migration_event() {
    local event="$1"
    local detail="${2:-}"
    local audit_dir="$AETHER_MAILER_CONFIG_DIR/migration"
    mkdir -p "$audit_dir" 2>/dev/null || return 0
    printf '%s migration=%s %s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$event" "$detail" >> "$audit_dir/audit.log" 2>/dev/null || true
}

# Requires explicit plan validation before any mutation. Non-interactive runs
# must pass -y/--yes (ASSUME_YES=1); interactive runs get a prompt.
confirm_migration_plan() {
    if [ "$ASSUME_YES" = "1" ]; then
        echo "Plan validated explicitly via --yes (non-interactive)."
        audit_migration_event "plan-validated" "via=--yes"
        return 0
    fi
    if [ ! -t 0 ]; then
        echo "Error: migration requires explicit plan validation." >&2
        echo "Re-run with --dry-run to review the plan, then re-run with -y/--yes to confirm." >&2
        echo "No change was made to this host." >&2
        exit 1
    fi
    echo ""
    echo "Review the plan above. Configuration, data transfer and traffic cutover"
    echo "are separate steps with their own validations. No zero-downtime is promised."
    printf 'Type YES to validate the plan and continue: '
    read -r answer
    if [ "$answer" != "YES" ]; then
        echo "Migration aborted: plan was not validated. No change was made." >&2
        exit 1
    fi
    audit_migration_event "plan-validated" "via=interactive"
}

# Persists the reviewable engine plan (configuration vs data vs cutover) next
# to the backup. Contains no secrets.
write_migration_plan() {
    local dir="$BACKUP_DIR"
    [ -n "$dir" ] || return 0
    cat > "$dir/migration-plan.json" 2>/dev/null <<PLAN
{
  "engine": {"name": "aether-mailer-migration-engine", "version": "$MIGRATION_ENGINE_VERSION", "direction": "dokploy-to-aether-mailer"},
  "lifecycle": ["detected", "inventoried", "compatibility-reported", "planned", "plan-validated", "destination-prepared", "imported", "health-validated", "cutover-confirmed", "completed"],
  "configuration": ["create-project", "create-environment", "create-application", "recreate-network", "add-domain"],
  "data": ["restore-database-from-dump (validated, separate)", "copy-volume (validated, separate)"],
  "cutover": ["verify-health-and-routing", "confirm-cutover-explicitly"],
  "confirmationsRequired": ["plan-validated", "destination-prepared", "cutover-confirmed"],
  "notes": "Recreate via native Aether Mailer concepts. Direct internal DB copy is not supported. Secrets are re-entered. Source preserved until explicit completion."
}
PLAN
    chmod "$CONFIG_FILE_MODE" "$dir/migration-plan.json" 2>/dev/null || true
    echo "Reviewable migration plan: $dir/migration-plan.json"
}

get_ip() {
    local ip=""
    ip=$(curl -4s --connect-timeout 5 https://ifconfig.io 2>/dev/null)
    if [ -z "$ip" ]; then
        ip=$(curl -4s --connect-timeout 5 https://icanhazip.com 2>/dev/null)
    fi
    if [ -z "$ip" ]; then
        ip=$(curl -4s --connect-timeout 5 https://ipecho.net/plain 2>/dev/null)
    fi
    if [ -z "$ip" ]; then
        ip=$(curl -6s --connect-timeout 5 https://ifconfig.io 2>/dev/null)
    fi
    if [ -z "$ip" ]; then
        ip=$(curl -6s --connect-timeout 5 https://icanhazip.com 2>/dev/null)
    fi
    if [ -z "$ip" ]; then
        ip=$(curl -6s --connect-timeout 5 https://ipecho.net/plain 2>/dev/null)
    fi
    echo "$ip"
}

get_private_ip() {
    ip -o -4 addr show scope global 2>/dev/null \
        | awk '$2 !~ /^(docker|br-|veth)/ {print $4}' \
        | cut -d/ -f1 \
        | grep -E "^(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[01])\.)" \
        | head -n1
}

format_ip_for_url() {
    local ip="$1"
    if echo "$ip" | grep -q ':'; then
        echo "[${ip}]"
    else
        echo "${ip}"
    fi
}

# The client's /api/* rewrite is baked into the image with the Compose service
# name `api`, which does not exist in a Swarm deploy. Point it at the API port
# published on the host instead (the same address used for the dashboard).
api_internal_url_value() {
    local host="${ADVERTISE_ADDR:-$(get_private_ip)}"
    [ -n "$host" ] || host="$(get_ip)"
    printf 'http://%s:%s' "$(format_ip_for_url "$host")" "$AETHER_MAILER_API_PORT_VALUE"
}

# The published image bakes the client `/api/*` rewrite at build time with the
# Compose service name `api`. Older images ignore API_INTERNAL_URL at runtime.
# Extract that manifest from the image, replace the target with the host-
# reachable API URL, and bind-mount it into the client service. Once a rebuilt
# image applies API_INTERNAL_URL itself, the mounted file stays identical.
write_api_routes_manifest() {
    local api_url="$1"
    local dest="$AETHER_MAILER_CONFIG_DIR/api-routes-manifest.json"
    local tmp="${dest}.tmp"

    if ! $SUDO_CMD docker run --rm --entrypoint cat "$DOCKER_IMAGE" \
        /app/.next/routes-manifest.json > "$dest" 2>/dev/null; then
        echo "Error: could not read the client routes manifest from $DOCKER_IMAGE." >&2
        return 1
    fi
    sed "s#http://api:4000#${api_url}#g; s#http://aether-mailer-api:4000#${api_url}#g" \
        "$dest" > "$tmp" || return 1
    mv "$tmp" "$dest" || return 1
    chmod 0644 "$dest" 2>/dev/null || true
    return 0
}

ensure_api_routes_mount() {
    local source="$AETHER_MAILER_CONFIG_DIR/api-routes-manifest.json"
    if $SUDO_CMD docker service inspect aether-mailer \
        --format '{{json .Spec.TaskTemplate.ContainerSpec.Mounts}}' 2>/dev/null \
        | grep -q '/app/.next/routes-manifest.json'; then
        return 0
    fi
    echo "Mounting the corrected client API target into the 'aether-mailer' service..."
    $SUDO_CMD docker service update \
        --mount-add "type=bind,source=${source},target=/app/.next/routes-manifest.json" \
        aether-mailer >/dev/null 2>&1 || return 1
    return 0
}

# Initializes a single-node Docker Swarm on this host. Shared by the fresh
# install path and the migration path: a host running the Compose-based Dokploy
# has no Swarm yet, and Aether Mailer cannot schedule its services without one.
initialize_swarm() {
    local advertise_addr="${ADVERTISE_ADDR:-$(get_private_ip)}"
    if [ -z "$advertise_addr" ]; then
        advertise_addr="$(get_ip)"
    fi
    if [ -z "$advertise_addr" ]; then
        echo "ERROR: We couldn't detect your server IP address." >&2
        echo "Please set the ADVERTISE_ADDR environment variable manually." >&2
        exit 1
    fi
    echo "Using advertise address: $advertise_addr"

    local swarm_init_args="${DOCKER_SWARM_INIT_ARGS:-}"
    if [ -n "$swarm_init_args" ]; then
        echo "Using custom swarm init arguments: $swarm_init_args"
        # shellcheck disable=SC2086
        $SUDO_CMD docker swarm init --advertise-addr "$advertise_addr" $swarm_init_args || {
            echo "Error: failed to initialize Docker Swarm." >&2
            exit 1
        }
    else
        $SUDO_CMD docker swarm init --advertise-addr "$advertise_addr" || {
            echo "Error: failed to initialize Docker Swarm." >&2
            exit 1
        }
    fi
    echo "Swarm initialized"
}

DOKPLOY_MIGRATABLE=0
DOKPLOY_MISSING=""
DOKPLOY_CONFIG_SOURCE="/etc/dokploy"
DOKPLOY_DB_NAME="dokploy"
DOKPLOY_DB_USER="dokploy"
DOKPLOY_NETWORK_NAME=""
DOKPLOY_POSTGRES_CONTAINER=""
DOKPLOY_AUTH_SECRET=""
DOKPLOY_AUTH_SECRET_READY=0
BACKUP_DIR=""
BACKUP_TS=""

# ID (or name) of the container running the Dokploy Postgres database.
dokploy_postgres_id() {
    local match
    match="$($SUDO_CMD docker ps -a --format '{{.ID}}|{{.Names}}' 2>/dev/null \
        | awk -F'|' '$2 ~ /dokploy-postgres/ {print $1; exit}')"
    if [ -z "$match" ]; then
        # Compose variants may name the container differently.
        match="$($SUDO_CMD docker ps -a --format '{{.ID}}|{{.Names}}|{{.Networks}}|{{.Image}}' 2>/dev/null \
            | awk -F'|' '$4 ~ /postgres/ {print $1; exit}')"
    fi
    printf '%s' "$match"
}

# Reads Dokploy's Better Auth secret from its running application container.
# Docker Swarm secrets are write-only through the API, so the value is only
# reachable from a container that has it mounted as a file. This must be called
# before Dokploy is stopped. Prints the secret, or nothing if it is unreachable.
dokploy_auth_secret_value() {
    command -v docker >/dev/null 2>&1 || return 0
    local cid value name
    cid="$($SUDO_CMD docker ps -q \
        --filter 'label=com.docker.swarm.service.name=dokploy' 2>/dev/null | head -n1)"
    if [ -z "$cid" ]; then
        cid="$($SUDO_CMD docker ps --format '{{.ID}}|{{.Names}}' 2>/dev/null \
            | awk -F'|' '$2 == "dokploy" || $2 ~ /^dokploy\.[0-9]+\./ {print $1; exit}')"
    fi
    [ -n "$cid" ] || return 0

    # Current Dokploy installs mount the secret as a file; accept the names used
    # across versions.
    for name in dokploy_auth_secret better_auth_secret auth_secret; do
        value="$($SUDO_CMD docker exec "$cid" cat "/run/secrets/$name" 2>/dev/null)"
        if [ -n "$value" ]; then
            printf '%s' "$value"
            return 0
        fi
    done

    # Older installations set BETTER_AUTH_SECRET inline instead of a Docker secret.
    value="$($SUDO_CMD docker inspect "$cid" \
        --format '{{range .Config.Env}}{{println .}}{{end}}' 2>/dev/null \
        | sed -n 's/^BETTER_AUTH_SECRET=//p' | head -n1)"
    [ -n "$value" ] || return 0
    printf '%s' "$value"
}

# Resolves the secret Dokploy used for its encrypted-at-rest columns before any
# destructive step. Docker secrets are write-only through the API, so the value
# is recovered from Dokploy's still-running container. Fails closed when the
# database holds encrypted values but the secret cannot be recovered, instead of
# silently generating a new one (which would orphan those values and make
# deployments run with an empty environment).
resolve_dokploy_auth_secret() {
    DOKPLOY_AUTH_SECRET_READY=0
    DOKPLOY_AUTH_SECRET=""

    if [ -n "${AETHER_MAILER_DOKPLOY_AUTH_SECRET:-}" ]; then
        DOKPLOY_AUTH_SECRET="$AETHER_MAILER_DOKPLOY_AUTH_SECRET"
        DOKPLOY_AUTH_SECRET_READY=1
        echo "Using the Dokploy auth secret provided via AETHER_MAILER_DOKPLOY_AUTH_SECRET."
        return 0
    fi

    DOKPLOY_AUTH_SECRET="$(dokploy_auth_secret_value)"
    if [ -n "$DOKPLOY_AUTH_SECRET" ]; then
        DOKPLOY_AUTH_SECRET_READY=1
        echo "Recovered Dokploy's auth secret from its running container."
        return 0
    fi

    local encrypted
    encrypted="$(grep -c 'enc:v1:[A-Za-z0-9+/]' "$BACKUP_DIR/database.sql" 2>/dev/null || true)"
    case "$encrypted" in
        ''|*[!0-9]*) encrypted=0 ;;
    esac
    if [ "$encrypted" -gt 0 ]; then
        cat >&2 <<'EOF'
Error: Dokploy's auth secret could not be recovered, but the Dokploy database
contains encrypted values (enc:v1:...). Importing them without the original
secret would make environment variables, registry and git credentials
unreadable, and deployments would silently run with an empty environment.

Provide the secret explicitly and re-run the migration:
  AETHER_MAILER_DOKPLOY_AUTH_SECRET=<value> sh install.sh --migrate

The value is Dokploy's BETTER_AUTH_SECRET (or its dokploy_auth_secret).
No change was made to the Dokploy installation.
EOF
        exit 1
    fi

    echo "Dokploy's auth secret is not retrievable, but the database holds no encrypted values; continuing." >&2
    DOKPLOY_AUTH_SECRET_READY=1
    return 0
}

# Read-only: determines whether the detected Dokploy runtime can be migrated.
dokploy_detect_runtime() {
    DOKPLOY_MIGRATABLE=0
    DOKPLOY_MISSING=""
    DOKPLOY_CONFIG_SOURCE="${AETHER_MAILER_DOKPLOY_CONFIG_PATH:-/etc/dokploy}"
    DOKPLOY_DB_NAME="dokploy"
    DOKPLOY_DB_USER="dokploy"
    DOKPLOY_NETWORK_NAME="$(dokploy_networks | head -n1)"
    DOKPLOY_POSTGRES_CONTAINER="$(dokploy_postgres_id)"

    local missing=""
    if [ -z "$DOKPLOY_POSTGRES_CONTAINER" ]; then
        missing="$missing
  - the Dokploy Postgres container"
    fi
    if [ ! -d "$DOKPLOY_CONFIG_SOURCE" ]; then
        missing="$missing
  - the Dokploy config directory $DOKPLOY_CONFIG_SOURCE"
    fi
    if [ -z "$DOKPLOY_NETWORK_NAME" ]; then
        missing="$missing
  - the Dokploy Docker network"
    fi

    if [ -n "$missing" ]; then
        DOKPLOY_MISSING="$missing"
        return 1
    fi
    DOKPLOY_MIGRATABLE=1
}

backup_dokploy() {
    BACKUP_TS="$(date -u +%Y%m%dT%H%M%SZ)"
    BACKUP_DIR="$AETHER_MAILER_CONFIG_DIR/backups/dokploy-$BACKUP_TS"
    mkdir -p "$BACKUP_DIR" 2>/dev/null || {
        echo "Error: cannot create the backup directory $BACKUP_DIR." >&2
        exit 1
    }
    chmod 700 "$BACKUP_DIR" 2>/dev/null || true

    echo "Backing up the Dokploy configuration..."
    if command -v tar >/dev/null 2>&1; then
        $SUDO_CMD tar -czf "$BACKUP_DIR/config.tar.gz" \
            -C "$(dirname "$DOKPLOY_CONFIG_SOURCE")" \
            "$(basename "$DOKPLOY_CONFIG_SOURCE")" 2>/dev/null || {
            echo "Error: failed to back up $DOKPLOY_CONFIG_SOURCE." >&2
            exit 1
        }
    else
        $SUDO_CMD cp -a "$DOKPLOY_CONFIG_SOURCE" "$BACKUP_DIR/config-copy" 2>/dev/null || {
            echo "Error: failed to back up $DOKPLOY_CONFIG_SOURCE." >&2
            exit 1
        }
    fi

    echo "Backing up the Dokploy database..."
    # `--no-owner` drops ownership; `--no-acl` drops GRANTs that reference the
    # Dokploy role, which would otherwise abort the import under ON_ERROR_STOP.
    if ! $SUDO_CMD docker exec "$DOKPLOY_POSTGRES_CONTAINER" pg_dump -U "$DOKPLOY_DB_USER" \
        -d "$DOKPLOY_DB_NAME" --no-owner --no-acl > "$BACKUP_DIR/database.sql" 2>/dev/null; then
        echo "Error: failed to dump the Dokploy database." >&2
        exit 1
    fi
    if [ ! -s "$BACKUP_DIR/database.sql" ]; then
        echo "Error: the Dokploy database dump is empty." >&2
        exit 1
    fi
    echo "Backups stored in: $BACKUP_DIR"
}

copy_dokploy_config() {
    if [ "$AETHER_MAILER_CONFIG_DIR" = "$DOKPLOY_CONFIG_SOURCE" ]; then
        echo "Using the Dokploy config directory in place."
        return 0
    fi
    echo "Adopting the Dokploy configuration into $AETHER_MAILER_CONFIG_DIR..."
    $SUDO_CMD cp -a "$DOKPLOY_CONFIG_SOURCE/." "$AETHER_MAILER_CONFIG_DIR/" 2>/dev/null || {
        echo "Error: could not copy $DOKPLOY_CONFIG_SOURCE into $AETHER_MAILER_CONFIG_DIR." >&2
        exit 1
    }
    # `cp -a` under sudo preserves the (root) ownership; hand the adopted files
    # to the invoking user so normalization can rewrite and re-permission them.
    $SUDO_CMD chown -R "$CURRENT_USER" "$AETHER_MAILER_CONFIG_DIR" 2>/dev/null || true
}

# The Aether Mailer application always reads its data from /etc/aether-mailer inside the
# container (the config directory is bind-mounted there). Dokploy's own Traefik
# static config references /etc/dokploy, so the adopted copy is rewritten or the
# imported routes and ACME certificates would point at a path that does not
# exist in the Aether Mailer container.
normalize_dokploy_config() {
    local dir="$AETHER_MAILER_CONFIG_DIR"
    local file

    # Every adopted *text* config file may embed absolute Dokploy paths (the
    # Traefik static config, dynamic provider files, compose definitions, ...).
    # Rewrite them all, not just traefik.yml, so nothing points at /etc/dokploy
    # which does not exist inside the Aether Mailer container. `grep -I` skips binary
    # files and the backup directory is excluded so the pristine Dokploy state
    # (database.sql, config.tar.gz) can still be restored verbatim.
    if command -v grep >/dev/null 2>&1; then
        while IFS= read -r file; do
            [ -n "$file" ] || continue
            case "$file" in
                "$dir"/backups/*) continue ;;
            esac
            if sed "s#/etc/dokploy#/etc/aether-mailer#g" "$file" > "$file.tmp" 2>/dev/null \
                && mv "$file.tmp" "$file"; then
                echo "Pointing the adopted config at /etc/aether-mailer: $file"
            else
                rm -f "$file.tmp"
                echo "Warning: could not normalize $file." >&2
            fi
        done <<EOF
$(grep -rlI --exclude-dir=backups '/etc/dokploy' "$dir" 2>/dev/null)
EOF
    fi

    # Traefik refuses to start (or silently loses certificates) when acme.json is
    # group/world readable; enforce the required mode after the copy.
    local acme="$dir/traefik/dynamic/acme.json"
    if [ -f "$acme" ]; then
        chmod 600 "$acme" 2>/dev/null || true
    fi
}

# Removes only Dokploy's own management services/containers (the panel, its
# Postgres/Redis and its Traefik). Deployed applications are never touched.
stop_dokploy_infrastructure() {
    echo "Stopping Dokploy's own management services and containers..."
    local name
    for name in dokploy dokploy-postgres dokploy-redis dokploy-traefik; do
        if $SUDO_CMD docker service inspect "$name" >/dev/null 2>&1; then
            $SUDO_CMD docker service rm "$name" >/dev/null 2>&1 || {
                echo "Error: failed to remove the Dokploy service '$name'." >&2
                exit 1
            }
            echo "Removed Dokploy service '$name'."
        fi
    done
    for name in dokploy dokploy-postgres dokploy-redis dokploy-traefik; do
        if $SUDO_CMD docker inspect "$name" >/dev/null 2>&1; then
            $SUDO_CMD docker rm -f "$name" >/dev/null 2>&1 || {
                echo "Error: failed to remove the Dokploy container '$name'." >&2
                exit 1
            }
            echo "Removed Dokploy container '$name'."
        fi
    done
}

# DEPRECATED/FORBIDDEN by the common migration engine: direct internal database
# copy from Dokploy Postgres into Aether Mailer Postgres is not supported (different
# models, unsafe ownership/ACL rewrite, silent corruption risk). The backup dump
# in $BACKUP_DIR/database.sql is kept for rollback only. Data moves afterwards
# via an explicit, validated dump-and-restore as a SEPARATE data-transfer step
# through native Aether Mailer concepts. These helpers fail closed if called.
prepare_dokploy_dump() {
    echo "Error: direct Dokploy dump preparation is forbidden by the migration engine." >&2
    echo "Use the reviewable plan ($BACKUP_DIR/migration-plan.json) and recreate via native Aether Mailer concepts." >&2
    return 1
}

restore_dokploy_database() {
    echo "Error: direct Dokploy database restore is forbidden by the migration engine." >&2
    echo "Aether Mailer starts on a fresh database; transfer data separately with validation." >&2
    return 1
}

restore_dokploy_database_legacy() {
    echo "Restoring the Dokploy database into Aether Mailer's Postgres..."
    local import_dump
    import_dump="$(prepare_dokploy_dump)"
    local psql_image="postgres:16"
    if ! $SUDO_CMD docker image inspect "$psql_image" >/dev/null 2>&1; then
        $SUDO_CMD docker pull "$psql_image" >/dev/null 2>&1 || {
            echo "Error: could not pull $psql_image to restore the database." >&2
            exit 1
        }
    fi
    # ON_ERROR_STOP makes a partially applied import fail loudly instead of
    # leaving a silently corrupted instance. stdout/stderr are captured so the
    # psql diagnostic can be surfaced.
    # shellcheck disable=SC2086
    local restore_log="$BACKUP_DIR/restore.log"
    if ! $SUDO_CMD docker run --rm -i --network aether-mailer-network \
        --env "PGPASSWORD=$POSTGRES_PASSWORD" \
        "$psql_image" \
        psql -v ON_ERROR_STOP=1 -h aether-mailer-postgres -U aether-mailer -d aether-mailer \
        < "$import_dump" > "$restore_log" 2>&1; then
        echo "Error: failed to restore the Dokploy database." >&2
        tail -n 20 "$restore_log" >&2 2>/dev/null || true
        echo "The backup is preserved at $BACKUP_DIR/database.sql." >&2
        exit 1
    fi
    echo "Database imported. Aether Mailer applies the remaining schema migrations on boot."
}

connect_dokploy_network() {
    [ -n "$DOKPLOY_NETWORK_NAME" ] || return 0
    echo "Joining $DOKPLOY_NETWORK_NAME so existing applications keep their routing..."
    local svc
    for svc in aether-mailer aether-mailer-api aether-mailer-postgres aether-mailer-redis; do
        if service_exists "$svc"; then
            $SUDO_CMD docker service update --network-add "$DOKPLOY_NETWORK_NAME" "$svc" >/dev/null 2>&1 \
                || echo "Warning: could not attach '$svc' to $DOKPLOY_NETWORK_NAME." >&2
        fi
    done
    if $SUDO_CMD docker inspect aether-mailer-traefik >/dev/null 2>&1; then
        $SUDO_CMD docker network connect "$DOKPLOY_NETWORK_NAME" aether-mailer-traefik >/dev/null 2>&1 \
            || echo "Warning: could not attach 'aether-mailer-traefik' to $DOKPLOY_NETWORK_NAME." >&2
    fi
}

# ---------------------------------------------------------------------------
# Dokploy -> Aether Mailer migration via the common migration engine contracts.
#
# Same lifecycle as the CLI/API/Web: detection -> read-only inventory ->
# compatibility report -> reviewable plan -> explicit plan validation ->
# destination preparation -> configuration recreation -> separate data transfer
# -> health/routing checks -> explicit cutover -> report. No direct internal
# database copy, no source deletion, no silent secret collection, no Swarm exit.
# ---------------------------------------------------------------------------
migrate_dokploy() {
    setup_log migrate
    print_header "migrator"
    STEP_TOTAL=12

    step "Checking the migration source and destination"
    require_elevation
    assert_docker_ready

    detect_aether_mailer_installation
    if [ "$AETHER_MAILER_INSTALLED" = "1" ]; then
        fail "an existing Aether Mailer installation was detected on this host" \
            "A migration would overwrite its data; update it instead:" \
            "  curl -fsSL https://aether-mailer.com/install.sh | sh -s -- update"
    fi

    dokploy_detect_runtime
    if [ "$DOKPLOY_MIGRATABLE" != "1" ]; then
        cat >&2 <<'EOF'
Error: Dokploy resources were detected, but this host does not expose everything
required to migrate safely. Missing:
EOF
        printf '%s\n' "$DOKPLOY_MISSING" >&2
        cat >&2 <<'EOF'

No change was made to this host. Re-run with --fresh only if you really intend
to discard Dokploy and install Aether Mailer from scratch.
EOF
        exit 1
    fi

    case "$(detect_swarm_state)" in
        active-manager | active-unknown) : ;;
        active-worker)
            fail "this host is a Docker Swarm worker node" \
                "Aether Mailer schedules its services on a manager node." \
                "Run the migration on the Dokploy manager node, or promote this node first."
            ;;
        *)
            echo "No active Docker Swarm detected; initializing one for Aether Mailer..."
            initialize_swarm
            ;;
    esac

    command -v openssl >/dev/null 2>&1 ||
        fail "openssl is required to bootstrap the instance identity"
    ok "source: Dokploy ${DOKPLOY_VERSION:-unknown} ($(installation_type_label "$DOKPLOY_INSTALLATION_TYPE"))"

    step "Starting the migration engine"
    echo "Starting the Dokploy -> Aether Mailer migration (engine v$MIGRATION_ENGINE_VERSION)"
    echo "Source config: ${DOKPLOY_CONFIG_SOURCE}; source database container: ${DOKPLOY_POSTGRES_CONTAINER}"
    echo "Phases: detected -> inventoried -> compatibility-reported -> planned ->"
    echo "  plan-validated -> destination-prepared -> imported -> health-validated ->"
    echo "  cutover-confirmed -> completed."
    echo "Configuration, data transfer and traffic cutover are separate steps."
    echo "No direct internal database copy; no zero-downtime is promised."
    audit_migration_event "migration-started" "direction=dokploy-to-aether-mailer version=${DOKPLOY_VERSION:-unknown}"
    ok "engine v$MIGRATION_ENGINE_VERSION"

    step "Backing up Dokploy"
    ensure_config_dir
    backup_dokploy
    ok "$BACKUP_DIR"

    step "Building the reviewable plan"
    dokploy_inventory
    print_dokploy_report
    write_migration_plan
    audit_migration_event "plan-built" "apps=$DOKPLOY_APPLICATION_COUNT domains=$DOKPLOY_DOMAIN_COUNT volumes=$DOKPLOY_VOLUME_COUNT"
    confirm_migration_plan
    ok "plan validated"

    step "Resolving Dokploy's auth secret"
    # Dokploy still runs here: its secret can only be read from a live task.
    # Failing closed avoids orphaning encrypted values later.
    resolve_dokploy_auth_secret
    audit_migration_event "destination-preparation-approved" "auth_secret_present=$DOKPLOY_AUTH_SECRET_READY"
    ok "auth secret ready"

    step "Preparing the destination configuration"
    copy_dokploy_config
    normalize_dokploy_config
    bootstrap_identity
    ok "config adopted from $DOKPLOY_CONFIG_SOURCE"

    step "Freeing the required ports"
    stop_dokploy_infrastructure
    reclaim_dokploy_ports
    resolve_dns_host_port
    if ! wait_for_required_ports_free 30; then
        echo "Warning: some required ports are still busy after stopping Dokploy;" >&2
        echo "continuing because they belong to the Dokploy installation being replaced." >&2
    fi
    assert_required_ports 1
    ok "ports $TRAEFIK_HTTP_PORT/$TRAEFIK_HTTPS_PORT/$AETHER_MAILER_APP_PORT/$AETHER_MAILER_API_PORT_VALUE ready"

    step "Creating the overlay network"
    ensure_network
    ok "aether-mailer-network"

    step "Generating credentials"
    prepare_secrets_keep_auth
    # Engine rule: no direct internal database copy. Aether Mailer starts fresh; data
    # is transferred later via a separate, validated dump-and-restore step.
    audit_migration_event "destination-prepared" "postgres=fresh no-direct-copy"
    ok "stored as Docker secrets"

    step "Starting the Aether Mailer services"
    VERSION_TAG="$(detect_version)"
    DOCKER_IMAGE="$(resolve_docker_image "$VERSION_TAG")"
    echo "Installing Aether Mailer version: ${VERSION_TAG} (image: ${DOCKER_IMAGE})"
    product_env="$(aether-mailer_product_env)"
    release_tag_env="-e RELEASE_TAG=$VERSION_TAG"
    endpoint_mode=""
    if is_proxmox_lxc; then
        notice "Detected a Proxmox LXC container environment!" \
            "Adding --endpoint-mode dnsrr to Docker services for LXC compatibility."
        endpoint_mode="--endpoint-mode dnsrr"
    fi
    echo "Aether Mailer Postgres started fresh (no direct Dokploy database import)."
    echo "Data transfer is a separate, validated step after configuration."
    start_platform_services "$endpoint_mode" "$product_env" "$release_tag_env" || exit 1
    ok "$VERSION_TAG"

    step "Starting Traefik and joining the Dokploy network"
    ensure_traefik_container
    connect_dokploy_network
    audit_migration_event "destination-ready" "network=$DOKPLOY_NETWORK_NAME"
    ok "routing preserved"


    public_ip="${ADVERTISE_ADDR:-$(get_ip)}"
    private_ip=$(get_private_ip)
    formatted_addr=$(format_ip_for_url "$public_ip")

    if [ "$PRETTY" = 1 ]; then
        total=$(fmt_duration $(($(date +%s) - RUN_START)))
        printf '\n'
        printf '  %s%s Migration complete — Aether Mailer destination ready%s  %stook %s%s\n\n' \
            "$GREEN$BOLD" "$SYM_OK" "$NC" "$DIM" "$total" "$NC"
        printf '    Open the dashboard   %s%s%s\n' "$BOLD$BLUE" "http://${formatted_addr:-<your-server-ip>}:${AETHER_MAILER_APP_PORT}" "$NC"
        if [ -n "$private_ip" ] && [ "$private_ip" != "$public_ip" ]; then
            printf '    On the same network  %s%s%s\n' "$BLUE" "http://${private_ip}:${AETHER_MAILER_APP_PORT}" "$NC"
        fi
        printf '\n'
        printf '    %sFull output: %s%s\n\n' "$DIM" "$LOG_FILE" "$NC"
    else
        echo ""
        printf "Migration complete! Aether Mailer is installed and the service is running.\n"
        printf "Please go to http://${formatted_addr}:${AETHER_MAILER_APP_PORT}\n"
        if [ -n "$private_ip" ] && [ "$private_ip" != "$public_ip" ]; then
            printf "If you are on the same local network, use http://${private_ip}:${AETHER_MAILER_APP_PORT}\n"
        fi
        printf "\n"
    fi

    echo "What was done (configuration only):"
    echo "  - Fresh Aether Mailer installed; Traefik routing files preserved for reference."
    echo "  - Existing applications remain reachable through the '$DOKPLOY_NETWORK_NAME'"
    echo "    overlay network until you redeploy them onto 'aether-mailer-network'."
    echo ""
    echo "What remains SEPARATE (do not cut over yet):"
    echo "  1. Recreate projects/apps/compose/databases via native Aether Mailer concepts."
    echo "  2. Transfer data explicitly (database dump + validated restore; volume copy)."
    echo "  3. Re-enter secrets/registries/git providers; let certificates re-issue."
    echo "  4. Verify health + routing, then confirm cutover explicitly."
    echo "  Plan: $BACKUP_DIR/migration-plan.json"
    echo ""
    echo "Source preserved: Dokploy management was stopped but its backup is kept in:"
    echo "  $BACKUP_DIR"
    echo "Keep Dokploy available until you confirm the end of migration."
    echo "To roll back, re-install Dokploy and restore that directory."
    echo "No zero-downtime was promised; validate before switching traffic."
    echo ""
}

# ---------------------------------------------------------------------------
# Fresh installation. Every step is idempotent where possible and fails loudly
# instead of hiding errors behind `|| true`.
# ---------------------------------------------------------------------------
install_docker_pinned() {
    curl -sSL https://get.docker.com | sh -s -- --version "$DOCKER_VERSION"
}

install_docker_latest() {
    curl -sSL https://get.docker.com | sh
}

install_aether_mailer() {
    setup_log install
    print_header "installer"
    STEP_TOTAL=10

    step "Resolving Aether Mailer version"
    resolve_version
    [ "$PRETTY" = 1 ] || echo "Installing Aether Mailer version: ${VERSION_TAG} (image: ${DOCKER_IMAGE})"

    step "Checking system requirements"
    check_system_preflight
    require_elevation
    resolve_dns_host_port
    assert_required_ports
    ok "$(os_description)"

    step "Checking Docker"
    if command -v docker >/dev/null 2>&1; then
        ok "$(docker_version) already installed"
    else
        echo "Installing Docker $DOCKER_VERSION..."
        # get.docker.com exits without installing when the pinned version is
        # missing from the distro repository; retry with the latest version.
        if ! run install_docker_pinned; then
            if [ "$PRETTY" = 1 ]; then
                echo "Docker $DOCKER_VERSION could not be installed, retrying with the latest version from the Docker repository" >>"$LOG_FILE"
                step_relabel "Installing the latest Docker"
            else
                echo "Docker $DOCKER_VERSION could not be installed, retrying with the latest version from the Docker repository"
            fi
            run install_docker_latest
        fi
        command -v docker >/dev/null 2>&1 ||
            fail "Docker installation failed" \
                "Install Docker manually (https://docs.docker.com/engine/install/) and run the installer again"
        if command -v apt-mark >/dev/null 2>&1; then
            run apt-mark hold docker-ce docker-ce-cli docker-ce-rootless-extras
        fi
        if command -v systemctl >/dev/null 2>&1; then
            $SUDO_CMD systemctl enable --now docker >/dev/null 2>&1 || true
        fi
        ok "$(docker_version) installed"
    fi
    assert_docker_ready
    command -v openssl >/dev/null 2>&1 ||
        fail "openssl is required to bootstrap the instance identity"
    ok "docker daemon and openssl available"

    step "Preparing an existing installation"
    detect_aether_mailer_installation
    docker_leftovers="$(aether-mailer_docker_leftovers)"
    if [ "$AETHER_MAILER_INSTALLED" = "1" ] || [ -n "$docker_leftovers" ] || [ "$REINSTALL" = "1" ]; then
        case "$(detect_swarm_state)" in
            active-manager | active-worker | active-unknown)
                [ -n "$docker_leftovers" ] && SWARM_OWNED_BY_AETHER_MAILER=1
                ;;
        esac
        purge_aether_mailer
        detect_aether_mailer_installation
        [ "$AETHER_MAILER_INSTALLED" != "1" ] ||
            fail "the previous Aether Mailer installation could not be fully removed"
        wait_for_required_ports_free 30 || true
    fi
    assert_swarm_safe_to_install
    ok "host is ready for a clean install"

    step "Initializing Docker Swarm"
    endpoint_mode=""
    if [ "${ENDPOINT_MODE:-}" = "dnsrr" ]; then
        notice "ENDPOINT_MODE=dnsrr set — adding --endpoint-mode dnsrr to Docker services." \
            "Use this on kernels without IPVS support (e.g. ZimaOS / Buildroot-based images)."
        endpoint_mode="--endpoint-mode dnsrr"
    elif is_proxmox_lxc; then
        notice "Detected a Proxmox LXC container environment!" \
            "Adding --endpoint-mode dnsrr to Docker services for LXC compatibility." \
            "This may affect service discovery but is required for LXC containers." \
            "Waiting for 5 seconds before continuing..."
        endpoint_mode="--endpoint-mode dnsrr"
        sleep 5
    fi
    initialize_swarm
    ok "swarm initialized"

    step "Creating the overlay network and config directory"
    ensure_network
    ensure_config_dir
    ok "aether-mailer-network + $AETHER_MAILER_CONFIG_DIR"

    step "Generating credentials and instance identity"
    bootstrap_identity
    prepare_secrets
    ok "instance identity and Docker secrets ready"

    step "Starting PostgreSQL, Redis, API and client"
    product_env="$(aether-mailer_product_env)"
    release_tag_env="-e RELEASE_TAG=$VERSION_TAG"
    start_platform_services "$endpoint_mode" "$product_env" "$release_tag_env" || exit 1
    ok "aether-mailer-postgres, aether-mailer-redis, aether-mailer-api, aether-mailer"

    step "Starting Traefik"
    ensure_traefik_container
    ok "aether-mailer-traefik ($TRAEFIK_IMAGE)"


    public_ip="${ADVERTISE_ADDR:-$(get_ip)}"
    private_ip=$(get_private_ip)
    formatted_addr=$(format_ip_for_url "$public_ip")

    if [ "$PRETTY" = 1 ]; then
        total=$(fmt_duration $(($(date +%s) - RUN_START)))
        printf '\n'
        if [ "$WARNINGS" -eq 0 ]; then
            printf '  %s%s Aether Mailer is installed and the service is running%s  %s%s, took %s%s\n' \
                "$GREEN$BOLD" "$SYM_OK" "$NC" "$DIM" "$VERSION_TAG" "$total" "$NC"
        else
            printf '  %s%s Aether Mailer is installed, with %d warning(s)%s  %s%s, took %s%s\n' \
                "$YELLOW$BOLD" "$SYM_WARN" "$WARNINGS" "$NC" "$DIM" "$VERSION_TAG" "$total" "$NC"
        fi
        printf '\n'
        printf '    Open the dashboard   %s%s%s\n' "$BOLD$BLUE" \
            "http://${formatted_addr:-<your-server-ip>}:${AETHER_MAILER_APP_PORT}" "$NC"
        if [ -n "$private_ip" ] && [ "$private_ip" != "$public_ip" ]; then
            printf '    On the same network  %s%s%s\n' "$BLUE" "http://${private_ip}:${AETHER_MAILER_APP_PORT}" "$NC"
        fi
        printf '\n'
        if [ "$WARNINGS" -gt 0 ]; then
            printf '    %sSome steps reported problems. Details are in %s%s\n' "$YELLOW" "$LOG_FILE" "$NC"
        else
            printf '    %sFull output: %s%s\n' "$DIM" "$LOG_FILE" "$NC"
        fi
        printf '\n'
    else
        echo ""
        printf "Congratulations, Aether Mailer is installed and the service is running!\n"
        printf "Please go to http://${formatted_addr}:${AETHER_MAILER_APP_PORT}\n"
        if [ -n "$private_ip" ] && [ "$private_ip" != "$public_ip" ]; then
            printf "If you are on the same local network, use http://${private_ip}:${AETHER_MAILER_APP_PORT}\n"
        fi
        printf "\n"
    fi
}

# In-place update of an existing install. No data is deleted: an older
# single-service topology is upgraded to the Compose-mirrored services and both
# application roles are refreshed from the same image.
update_aether_mailer() {
    local failure_code=1
    setup_log update
    print_header "updater"
    STEP_TOTAL=5

    step "Resolving Aether Mailer version"
    require_elevation
    assert_docker_ready
    ensure_config_dir
    detect_aether_mailer_installation
    if [ "$AETHER_MAILER_INSTALLED" != "1" ] || ! service_exists aether-mailer; then
        fail "no supported Aether Mailer Swarm installation was found on this host" \
            "Run the installer without 'update' to install it first."
    fi
    VERSION_TAG="$(detect_version)"
    DOCKER_IMAGE="$(resolve_docker_image "$VERSION_TAG")"
    echo "Preparing to update Aether Mailer to version: ${VERSION_TAG} (image: ${DOCKER_IMAGE})"
    echo "Existing service configuration, secrets, volumes and mounts are preserved."
    ok "$VERSION_TAG"

    step "Pulling $DOCKER_IMAGE"
    # Force the refresh: `latest` may already exist locally but be outdated.
    if ! pull_aether_mailer_image 1; then
        fail "could not pull ${DOCKER_IMAGE}" \
            "Nothing was changed; the running version is untouched." \
            "Check the version tag and registry connectivity, then retry."
    fi
    # Missing services may be recreated below; their images must be present
    # before that happens, never fetched implicitly by `docker service create`.
    if ! pull_support_images 0; then
        fail "could not pull a required support image" \
            "Nothing was changed; the running version is untouched." \
            "Check registry connectivity, then retry."
    fi
    ok "image available locally"

    step "Preparing the Compose-mirrored topology"
    product_env="$(aether-mailer_product_env)"
    release_tag_env="-e RELEASE_TAG=$VERSION_TAG"
    endpoint_mode=""
    if $SUDO_CMD docker service inspect aether-mailer \
        --format '{{json .Spec.EndpointSpec.Mode}}' 2>/dev/null | grep -q DNSRR; then
        endpoint_mode="--endpoint-mode dnsrr"
    fi
    api_internal_url="$(api_internal_url_value)"
    echo "Client API target: $api_internal_url"
    if ! write_api_routes_manifest "$api_internal_url"; then
        fail "could not prepare the client API rewrite manifest" \
            "Nothing was changed; the running version is untouched." \
            "Check that $DOCKER_IMAGE is available locally, then retry."
    fi
    update_snapshot_dir="$(mktemp -d "${TMPDIR:-/tmp}/aether-mailer-update.XXXXXX")" || fail "cannot create task snapshot directory"
    cleanup_update_snapshot(){ [ -n "${update_snapshot_dir:-}" ] && rm -rf "$update_snapshot_dir"; }
    trap 'cleanup_update_snapshot; on_exit' EXIT
    service_task_snapshot_dir "$update_snapshot_dir" aether-mailer-api aether-mailer || fail "cannot snapshot Swarm tasks"
    if ! ensure_api_routes_mount; then
        fail "could not attach the corrected client API manifest" \
            "Check 'docker service inspect aether-mailer' and retry."
    fi

    if ! $SUDO_CMD docker secret inspect aether-mailer_redis_password >/dev/null 2>&1; then
        REDIS_PASSWORD="$(generate_random_password)"
        ensure_secret aether-mailer_redis_password "$REDIS_PASSWORD"
        REDIS_URL_VALUE="redis://:${REDIS_PASSWORD}@aether-mailer-redis:6379"
    else
        REDIS_URL_VALUE="$($SUDO_CMD docker service inspect aether-mailer \
            --format '{{range .Spec.TaskTemplate.ContainerSpec.Env}}{{println .}}{{end}}' 2>/dev/null \
            | sed -n 's/^REDIS_URL=//p' | head -n 1)"
    fi
    if ! service_exists aether-mailer-postgres; then
        if ! $SUDO_CMD docker secret inspect aether-mailer_postgres_password >/dev/null 2>&1; then
            ensure_secret aether-mailer_postgres_password "$(generate_random_password)"
        fi
        create_aether_mailer_postgres_service "$endpoint_mode"
    fi
    if ! service_exists aether-mailer-redis; then
        create_aether_mailer_redis_service "$endpoint_mode"
    fi
    if [ -z "$REDIS_URL_VALUE" ]; then
        # Swarm secrets are write-only through the API: recover the password
        # from a running task so both roles receive the same REDIS_URL.
        redis_task="$($SUDO_CMD docker ps -q \
            --filter 'label=com.docker.swarm.service.name=aether-mailer-redis' 2>/dev/null | head -n 1)"
        if [ -n "$redis_task" ]; then
            redis_password="$($SUDO_CMD docker exec "$redis_task" cat /run/secrets/redis_password 2>/dev/null \
                | tr -d '\n\r')"
            [ -n "$redis_password" ] &&
                REDIS_URL_VALUE="redis://:${redis_password}@aether-mailer-redis:6379"
        fi
    fi

    if ! service_exists aether-mailer-api; then
        echo "Creating the 'aether-mailer-api' role (same image, AETHER_MAILER_ROLE=api)..."
        if [ -z "$REDIS_URL_VALUE" ]; then
            REDIS_URL_VALUE="redis://:$(generate_random_password)@aether-mailer-redis:6379"
        fi
        create_aether_mailer_api_service "$endpoint_mode" "$product_env" "$release_tag_env" "$DOCKER_IMAGE"
        $SUDO_CMD docker service update \
            --env-add AETHER_MAILER_ROLE=client \
            --env-add "API_INTERNAL_URL=$api_internal_url" \
            aether-mailer >/dev/null 2>&1 || true
    else
        wait_for_postgres_ready 90 || exit 1
        wait_for_redis_ready 60 || exit 1
    fi

    # Reassert role ports: older installs inherited PORT=4000 for both roles.
    $SUDO_CMD docker service update --env-add PORT=4000 --env-add HOST=0.0.0.0 \
        --env-add AETHER_MAILER_MODE=production aether-mailer-api >/dev/null 2>&1 || true
    $SUDO_CMD docker service update --env-add PORT=3000 --env-add HOST=0.0.0.0 \
        --env-add AETHER_MAILER_MODE=production aether-mailer >/dev/null 2>&1 || true
    # Reassert the host-reachable API target on existing client services too.
    $SUDO_CMD docker service update \
        --env-add "API_INTERNAL_URL=$api_internal_url" aether-mailer >/dev/null 2>&1 || true
    # Propagate adaptive DNS / ACME settings only when the operator supplied
    # them. Empty values are never reasserted so an admin-tuned service spec
    # survives upgrades.
    for dns_env_name in AETHER_MAILER_PUBLIC_DNS AETHER_MAILER_PRIVATE_DNS AETHER_MAILER_DNS_UPSTREAM \
        AETHER_MAILER_ACME_STAGING AETHER_MAILER_HTTP01 AETHER_MAILER_DNS01_HOSTS \
        AETHER_MAILER_INGRESS_ADDRESSES AETHER_MAILER_LOCAL_INGRESS_ADDRESSES AETHER_MAILER_CUSTOM_CA_PEM \
        AETHER_MAILER_TLS_VERIFY_INTERVAL_MS AETHER_MAILER_TLS_DEGRADED_RETRY_MS AETHER_MAILER_TRAEFIK_CONVERGE_MS; do
        eval "dns_env_value=\${$dns_env_name-}"
        [ -n "$dns_env_value" ] || continue
        $SUDO_CMD docker service update --env-add "$dns_env_name=$dns_env_value" \
            aether-mailer-api >/dev/null 2>&1 || true
    done
    ok "roles and secrets ready"

    step "Updating the services"
    expected_image_ref="$DOCKER_IMAGE"
    # Preserve the selected tag for version detection. Never substitute an
    # unrelated RepoDigest or a local image ID for a registry manifest.
    case "$DOCKER_IMAGE" in
        *@sha256:*) ;;
        *)
            image_repo="$DOCKER_IMAGE"
            case "${DOCKER_IMAGE##*/}" in *:*) image_repo="${DOCKER_IMAGE%:*}" ;; esac
            repo_digests="$($SUDO_CMD docker image inspect "$DOCKER_IMAGE" --format '{{range .RepoDigests}}{{println .}}{{end}}' 2>/dev/null || true)"
            resolved_digest="$(printf '%s\n' "$repo_digests" | awk -v repo="$image_repo" 'index($0, repo "@sha256:") == 1 {print; exit}')"
            if [ -n "$resolved_digest" ]; then
                expected_image_ref="$DOCKER_IMAGE@${resolved_digest##*@}"
            fi
            ;;
    esac
    redis_env_arg=""
    [ -n "$REDIS_URL_VALUE" ] && redis_env_arg="--env-add=REDIS_URL=$REDIS_URL_VALUE"
    for svc in aether-mailer-api aether-mailer; do
        if ! $SUDO_CMD docker service update \
            --image "$expected_image_ref" \
            --env-add "RELEASE_TAG=$VERSION_TAG" \
            $redis_env_arg \
            "$svc" >/dev/null 2>&1; then
            rm -rf "$update_snapshot_dir"
            trap on_exit EXIT
            fail "updating service '$svc' failed" \
                "Recover with: docker service rollback $svc"
        fi
    done
    ok "aether-mailer-api and aether-mailer updated"

    step "Waiting for convergence"
    echo "Waiting for the 'aether-mailer-api' and 'aether-mailer' services to converge (up to 180s)..."
    rc=0
    wait_for_services_convergence 180 "aether-mailer-api aether-mailer" "$update_snapshot_dir" "$expected_image_ref" || rc=$?
    if [ "$rc" -ne 0 ]; then
        $SUDO_CMD docker service ps aether-mailer-api --no-trunc >&2 2>/dev/null || true
        $SUDO_CMD docker service ps aether-mailer --no-trunc >&2 2>/dev/null || true
        rm -rf "$update_snapshot_dir"
        trap on_exit EXIT
        failure_code="$rc"
        case "$rc" in
            2) fail "a service task created by this update failed" \
                "Recovery: docker service rollback aether-mailer-api / docker service rollback aether-mailer" ;;
            3) fail "a service update rolled back or paused during convergence" \
                "Recovery: docker service rollback aether-mailer-api / docker service rollback aether-mailer" ;;
            4) fail "services converged but are not running the expected image ($expected_image_ref)" \
                "Check 'docker service inspect aether-mailer-api --pretty' and 'docker service inspect aether-mailer --pretty'" ;;
            *) fail "the update did not converge to a running state within 180s" \
                "Recovery: docker service rollback aether-mailer-api / docker service rollback aether-mailer" \
                "Note: an image rollback does not undo database schema migrations;" \
                "check the release notes if the new version changed the schema." ;;
        esac
    fi
    rc=0
    wait_for_api_ready "$AETHER_MAILER_API_READY_TIMEOUT" "$update_snapshot_dir/aether-mailer-api.ids" || rc=$?
    if [ "$rc" -ne 0 ]; then
        rm -rf "$update_snapshot_dir"
        trap on_exit EXIT
        exit "$rc"
    fi
    rm -rf "$update_snapshot_dir"
    trap on_exit EXIT
    verify_aether_mailer_service_ports "$endpoint_mode" || exit 1
    ok "services converged"

    if [ "$PRETTY" = 1 ]; then
        total=$(fmt_duration $(($(date +%s) - RUN_START)))
        printf '\n'
        if [ "$WARNINGS" -eq 0 ]; then
            printf '  %s%s Aether Mailer has been updated to %s%s  %stook %s%s\n\n' \
                "$GREEN$BOLD" "$SYM_OK" "$VERSION_TAG" "$NC" "$DIM" "$total" "$NC"
        else
            printf '  %s%s Aether Mailer has been updated to %s, with %d warning(s)%s\n\n' \
                "$YELLOW$BOLD" "$SYM_WARN" "$VERSION_TAG" "$WARNINGS" "$NC"
        fi
        printf '    %sFull output: %s%s\n\n' "$DIM" "$LOG_FILE" "$NC"
    else
        echo "Aether Mailer has been updated to version: ${VERSION_TAG}"
    fi
}

# ---------------------------------------------------------------------------
# Main. Detection is read-only and runs before any mutation, including the root
# check: a Dokploy host must never be treated as a fresh host by accident.
# ---------------------------------------------------------------------------
main() {
    if is_windows_host; then
        windows_install_hint
    fi
    detect_elevation

    if [ "$(uname)" = "Darwin" ]; then
        fail "this script must be run on Linux" "Windows Server uses the standalone install.ps1."
    fi
    if [ -f /.dockerenv ]; then
        fail "this script must be run on Linux" \
            "It looks like this is running inside a Docker container."
    fi

    if [ "$ACTION" = "update" ]; then
        update_aether_mailer
        exit 0
    fi

    if command -v docker >/dev/null 2>&1; then
        detect_dokploy
    else
        DOKPLOY_DETECTED=0
    fi

    if [ "$OUTPUT_JSON" = "1" ]; then
        if [ "$DOKPLOY_DETECTED" = "1" ]; then
            dokploy_inventory
        fi
        dokploy_json
        exit 0
    fi

    if [ "$DOKPLOY_DETECTED" = "1" ]; then
        if [ "$DRY_RUN" = "1" ]; then
            run_migration_assessment dry
            exit 0
        fi
        show_dokploy_detected
        if [ "$MIGRATION_REQUESTED" != "-1" ]; then
            migrate_dokploy
            exit 0
        fi
        echo "Fresh installation explicitly requested (--fresh)."
        echo "Dokploy will not be modified by this installer."
        echo ""
    else
        echo "No supported existing installation detected."
        if [ "$MIGRATION_REQUESTED" = "1" ]; then
            fail "--migrate was requested but no Dokploy installation was detected"
        fi
        if [ "$DRY_RUN" = "1" ]; then
            echo "Dry-run: preflight complete, no changes were made."
            exit 0
        fi
    fi

    install_aether_mailer
}

# When sourced (AETHER_MAILER_SOURCE_ONLY=1) only the definitions above are used.
if [ "${AETHER_MAILER_SOURCE_ONLY:-0}" != "1" ]; then
    main
fi
