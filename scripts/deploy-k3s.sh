#!/usr/bin/env bash
# ══════════════════════════════════════════════════════════════════════════════
# scripts/deploy-k3s.sh — Deploy FMS to a k3s box over SSH.
#
# Usage: scripts/deploy-k3s.sh <user@host> [domain]
#   user@host   SSH target. Reuses whatever k3s/Traefik-Gateway/cert-manager
#               setup already exists on the cluster (this script installs
#               none of that — see a sibling project's setup-k3s-local.sh if
#               the cluster doesn't have it yet).
#   domain      Hostname the app is served on. Defaults to the target's own
#               mDNS name (fms.<remote-hostname>.local) — stays correct even
#               if the box's IP changes later, since mDNS (Avahi) always
#               answers with whatever the box's current IP actually is.
#
# What this does:
#   1. Verify SSH key auth works.
#   2. Transfer the working tree to ~/fms on the target.
#   3. Build backend (backend/Dockerfile.k3s) and frontend
#      (frontend/Dockerfile.prod) images, import into k3s's containerd —
#      no registry involved.
#   4. Point k8s/configmap.yaml, gateway.yaml, httproute.yaml at the resolved
#      domain (remote copy only; FMS_DOMAIN_PLACEHOLDER stays generic in git).
#   5. Delete the previous migrate Job (Jobs are immutable — kustomize can't
#      update one in place) and apply the manifests.
#   6. Wait for the migrate Job to complete, then for backend/frontend/redis
#      rollouts.
#
# Safe to re-run — every step is idempotent. Re-run any time to redeploy
# after code changes.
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

[[ -f k8s/secrets.env ]] || error "k8s/secrets.env not found. Copy k8s/secret.example.yaml's keys into k8s/secrets.env (KEY=value per line) first."
grep -qE "change_me" k8s/secrets.env && error "Refusing to deploy: k8s/secrets.env still has change_me placeholder values."

# Retries only on 255 (ssh's own connection-level failure — resolution blip,
# refused, reset — never returned by the remote command itself).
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

# ─── 2. Transfer the working tree ────────────────────────────────────────────
info "Transferring ${PROJECT_ROOT} to ${TARGET}:~/fms..."
TRANSFER_OK=false
for attempt in 1 2 3; do
  if tar -czf - --exclude=node_modules --exclude=dist --exclude=.git --exclude=uploads --exclude=logs \
      -C "$(dirname "$PROJECT_ROOT")" "$(basename "$PROJECT_ROOT")" \
      | ssh -o BatchMode=yes -o ConnectTimeout=10 -o ServerAliveInterval=15 -o ServerAliveCountMax=4 -o TCPKeepAlive=yes \
        "$TARGET" "rm -rf ~/fms && tar -xzf - -C ~/ && mv \"\$HOME/$(basename "$PROJECT_ROOT")\" ~/fms"; then
    TRANSFER_OK=true
    break
  fi
  warn "Transfer attempt ${attempt}/3 failed (likely a dropped connection mid-stream) — retrying..."
  sleep 3
done
[[ "$TRANSFER_OK" == true ]] || error "Transfer to ${TARGET} failed after 3 attempts."
REMOTE_COUNT="$(ssh_target "find ~/fms -type f | wc -l")"
success "Transferred (${REMOTE_COUNT} files on target)."

# ─── 3. Build + import images ────────────────────────────────────────────────
info "Building backend (backend/Dockerfile.k3s)..."
ssh_target "cd ~/fms && docker build -t fms-backend:local -f backend/Dockerfile.k3s backend/"
info "Building frontend (frontend/Dockerfile.prod)..."
ssh_target "cd ~/fms && docker build -t fms-frontend:local -f frontend/Dockerfile.prod frontend/"
info "Importing images into k3s's containerd..."
ssh_target "docker save fms-backend:local | sudo k3s ctr images import -"
ssh_target "docker save fms-frontend:local | sudo k3s ctr images import -"
success "Images built and imported."

# ─── 4. Point manifests at the resolved domain ───────────────────────────────
if [[ -z "$DOMAIN" ]]; then
  if ! ssh_target "systemctl is-active --quiet avahi-daemon" 2>/dev/null; then
    error "avahi-daemon isn't running on ${TARGET} — can't derive a stable mDNS domain. Pass one explicitly: $0 ${TARGET} <domain>"
  fi
  REMOTE_HOSTNAME="$(ssh_target hostname)"
  [[ -n "$REMOTE_HOSTNAME" ]] || error "Couldn't read ${TARGET}'s hostname."
  DOMAIN="fms.${REMOTE_HOSTNAME}.local"
  info "No domain given — using ${TARGET}'s mDNS name: ${DOMAIN}"
fi
info "Pointing the manifests at ${DOMAIN} (remote copy only)..."
ssh_target "cd ~/fms && sed -i 's/FMS_DOMAIN_PLACEHOLDER/${DOMAIN}/g' k8s/configmap.yaml k8s/gateway.yaml k8s/httproute.yaml"
success "Manifests target ${DOMAIN}."

# ─── 5. Apply (Job deleted first — immutable, kustomize can't update it) ────
info "Applying k8s manifests..."
ssh_target "KUBECONFIG=\$HOME/.kube/config kubectl delete job fms-migrate -n fms --ignore-not-found" 2>/dev/null || true
ssh_target "KUBECONFIG=\$HOME/.kube/config kubectl apply -k ~/fms/k8s"
success "Manifests applied."

# ─── 6. Wait for migrate, then rollouts ──────────────────────────────────────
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
