#!/usr/bin/env bash
# ══════════════════════════════════════════════════════════════════════════════
# scripts/deploy-k3s.sh — Deploy FMS to a k3s box over SSH.
#
# Usage: scripts/deploy-k3s.sh <user@host> [domain]
#   user@host   SSH target. Reuses whatever k3s/Traefik-Gateway/cert-manager
#               setup already exists on the cluster.
#   domain      Hostname the app is served on. Defaults to the target's own
#               mDNS name (fms.<remote-hostname>.local) — stays correct even
#               if the box's IP changes later.
#
# Images build HERE (wherever this script runs), not on the target: the
# target's network turned out to be too unreliable to sustain `npm ci` +
# webpack/vite builds without timing out. Only two things cross the network
# now — the built image layers (a `docker save | ssh ... k3s ctr images
# import`, far shorter-lived than a source-tree transfer + remote build) and
# the small k8s/ manifest directory. No registry involved: importing directly
# into containerd's local store means the runtime image pull is a cache hit,
# nothing to push anywhere.
#
# Requires Docker running locally, targeting linux/amd64 (k3s node's arch —
# `docker version --format '{{.Server.Os}}/{{.Server.Arch}}'` to check).
#
# Safe to re-run — every step is idempotent.
# ══════════════════════════════════════════════════════════════════════════════
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
cd "$PROJECT_ROOT"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

info()    { echo -e "${BLUE}[INFO]${NC}  $*"; }
success() { echo -e "${GREEN}[OK]${NC}    $*"; }
warn()    { echo -e "${YELLOW}[WARN]${NC}  $*"; }
error()   { echo -e "${RED}[ERROR]${NC} $*" >&2; exit 1; }

TARGET="${1:-}"
[[ -n "$TARGET" ]] || error "Usage: $0 <user@host> [domain]"
DOMAIN="${2:-}"

[[ -f k8s/secrets.env ]] || error "k8s/secrets.env not found."
grep -qE "change_me" k8s/secrets.env && error "Refusing to deploy: k8s/secrets.env still has change_me placeholder values."
command -v docker &>/dev/null || error "docker is not installed locally."

ssh_target() {
  local attempt rc
  for attempt in 1 2 3 4 5; do
    ssh -o BatchMode=yes -o ConnectTimeout=10 -o ServerAliveInterval=15 -o ServerAliveCountMax=4 -o TCPKeepAlive=yes "$TARGET" "$@"
    rc=$?
    [[ $rc -ne 255 ]] && return $rc
    [[ $attempt -lt 5 ]] && sleep 3
  done
  return 255
}

# ─── 1. SSH key auth ──────────────────────────────────────────────────────────
info "Checking SSH key auth to ${TARGET}..."
ssh_target true 2>/dev/null || error "Passwordless SSH to ${TARGET} isn't set up. Run: ssh-copy-id ${TARGET}"
success "SSH key auth works."

# ─── 2. Build images locally ──────────────────────────────────────────────────
info "Building backend locally (backend/Dockerfile.k3s)..."
docker build -t fms-backend:local -f backend/Dockerfile.k3s . # root context — see Dockerfile.k3s's own comment
info "Building frontend locally (frontend/Dockerfile.prod)..."
docker build -t fms-frontend:local -f frontend/Dockerfile.prod frontend/
success "Images built locally."

# ─── 3. Push (save|import over SSH) — no registry ────────────────────────────
push_image() {
  local image="$1" attempt ok=false
  for attempt in 1 2 3; do
    if docker save "$image" | ssh -o BatchMode=yes -o ConnectTimeout=10 -o ServerAliveInterval=15 -o ServerAliveCountMax=4 -o TCPKeepAlive=yes \
        "$TARGET" "sudo k3s ctr images import -"; then
      ok=true
      break
    fi
    warn "Import of ${image} attempt ${attempt}/3 failed — retrying..."
    sleep 3
  done
  [[ "$ok" == true ]] || error "Failed to import ${image} into ${TARGET}'s containerd after 3 attempts."
}
info "Importing images into ${TARGET}'s k3s containerd..."
push_image fms-backend:local
push_image fms-frontend:local
success "Images imported."

# ─── 4. Transfer just the k8s/ manifests ─────────────────────────────────────
info "Transferring k8s/ to ${TARGET}:~/fms/k8s..."
TRANSFER_OK=false
for attempt in 1 2 3; do
  if tar -czf - -C "$PROJECT_ROOT" k8s \
      | ssh -o BatchMode=yes -o ConnectTimeout=10 -o ServerAliveInterval=15 -o ServerAliveCountMax=4 -o TCPKeepAlive=yes \
        "$TARGET" "mkdir -p ~/fms && rm -rf ~/fms/k8s && tar -xzf - -C ~/fms"; then
    TRANSFER_OK=true
    break
  fi
  warn "Manifest transfer attempt ${attempt}/3 failed — retrying..."
  sleep 3
done
[[ "$TRANSFER_OK" == true ]] || error "Manifest transfer to ${TARGET} failed after 3 attempts."
success "Manifests transferred."

# ─── 5. Point manifests at the resolved domain ───────────────────────────────
if [[ -z "$DOMAIN" ]]; then
  if ! ssh_target "systemctl is-active --quiet avahi-daemon" 2>/dev/null; then
    error "avahi-daemon isn't running on ${TARGET} — can't derive a stable mDNS domain. Pass one explicitly: $0 ${TARGET} <domain>"
  fi
  REMOTE_HOSTNAME="$(ssh_target hostname)"
  [[ -n "$REMOTE_HOSTNAME" ]] || error "Couldn't read ${TARGET}'s hostname."
  DOMAIN="fms.${REMOTE_HOSTNAME}.local"
  info "No domain given — using ${TARGET}'s mDNS name: ${DOMAIN}"
fi
info "Pointing the manifests at ${DOMAIN}..."
ssh_target "cd ~/fms && sed -i 's/FMS_DOMAIN_PLACEHOLDER/${DOMAIN}/g' k8s/configmap.yaml k8s/gateway.yaml k8s/httproute.yaml"
success "Manifests target ${DOMAIN}."

# ─── 6. Apply (Job deleted first — immutable, kustomize can't update it) ────
info "Applying k8s manifests..."
ssh_target "KUBECONFIG=\$HOME/.kube/config kubectl delete job fms-migrate -n fms --ignore-not-found" 2>/dev/null || true
ssh_target "KUBECONFIG=\$HOME/.kube/config kubectl apply -k ~/fms/k8s"
success "Manifests applied."

# ─── 7. Wait for migrate, then rollouts ──────────────────────────────────────
info "Waiting for migration Job..."
ssh_target "KUBECONFIG=\$HOME/.kube/config kubectl wait --for=condition=complete job/fms-migrate -n fms --timeout=180s" \
  || { ssh_target "KUBECONFIG=\$HOME/.kube/config kubectl logs -n fms job/fms-migrate --tail=50" || true; error "Migration Job did not complete — see logs above."; }
success "Migration complete."

info "Waiting for rollouts..."
for deploy in redis backend frontend; do
  ssh_target "KUBECONFIG=\$HOME/.kube/config kubectl rollout status deployment/${deploy} -n fms --timeout=120s" \
    || warn "${deploy} rollout did not complete in time — check: kubectl get pods -n fms"
done

echo ""
echo -e "${GREEN}══════════════════════════════════════════════${NC}"
echo -e "${GREEN}  FMS deployed to ${TARGET}${NC}"
echo -e "${GREEN}══════════════════════════════════════════════${NC}"
echo ""
echo "  App: https://${DOMAIN} (accept the self-signed cert warning)"
echo "  Redeploy after code changes: $0 ${TARGET} ${DOMAIN}"
echo ""
