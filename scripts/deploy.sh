#!/usr/bin/env bash
# Manual production deploy (there is no CI/CD deploy). Run from a machine with SSH access to the k3s box:
#   ./scripts/deploy.sh            # deploys origin/main
#   ./scripts/deploy.sh <commit>   # deploys that commit
# Sends the source, builds both images on the box, imports them into k3s, backs up the database, runs helm.
# Release values and secrets already in the cluster are reused, so none are needed here.
# The frontend build needs the read-only kit key (KIT_DEPLOY_KEY_FILE, default ~/.ssh/kit_deploy_key).
# It runs detached on the box, so a dropped connection (or Ctrl-C) here does not stop it.
# A failed rollout is rolled back. Manual undo: ssh to the box, then `helm -n fms rollback fms`.
set -euo pipefail
cd "$(dirname "$0")/.."

HOST="${DEPLOY_HOST:-nayan@ideapad}"
KEY="${KIT_DEPLOY_KEY_FILE:-$HOME/.ssh/kit_deploy_key}"
[ -f "$KEY" ] || { echo "Kit deploy key not found: $KEY" >&2; exit 1; }

git fetch -q origin main
SHA="$(git rev-parse --verify "${1:-origin/main}^{commit}")"
TAG="${SHA:0:8}"
echo "Deploying $(git log -1 --format='%h %s' "$SHA") to $HOST"

DIR="$(ssh "$HOST" 'mktemp -d /tmp/fms-deploy.XXXXXX')"
trap 'ssh "$HOST" "rm -rf $DIR"' EXIT
git archive "$SHA" | ssh "$HOST" "mkdir $DIR/src && tar -x -C $DIR/src"
ssh "$HOST" "umask 077; cat > $DIR/src/.kit_key" < "$KEY"

ssh "$HOST" "cat > $DIR/run.sh" <<'REMOTE'
set -euo pipefail
cd "$DIR"
export KUBECONFIG="$HOME/.kube/config" DOCKER_BUILDKIT=1
k() { kubectl -n fms "$@"; }

# Finished layers are cached, so a retry after a network drop only repeats the failed step.
build() { for i in 1 2 3; do docker build -q "$@" . && return 0; echo "build attempt $i failed"; done; return 1; }
build -t "fms-backend:$TAG" -f backend/Dockerfile.k3s
build -t "fms-frontend:$TAG" -f frontend/Dockerfile.prod --secret id=kit_deploy_key,src=.kit_key
rm -f .kit_key

# Load the whole app from the new image before touching production: the backend uses Recreate, so a
# build that crashes on import would mean downtime.
docker run --rm --network none -e ENCRYPTION_KEY=0123456789abcdef0123456789abcdef "fms-backend:$TAG" \
    node -e "require('./dist/backend/src/app.module'); process.exit(0)" >/dev/null

for img in "fms-backend:$TAG" "fms-frontend:$TAG"; do
    docker save "$img" | sudo -n k3s ctr images import - >/dev/null
    # Pinned: under disk pressure the kubelet deletes images no pod uses yet, and there is no registry to pull from.
    sudo -n k3s ctr images label "docker.io/library/$img" io.cri-containerd.pinned=pinned >/dev/null
done

job="pre-deploy-$TAG-$(date +%H%M%S)"
k create job "$job" --from=cronjob/postgres-backup
k wait --for=condition=complete "job/$job" --timeout=5m

# No --wait: the backup PVC binds only on first use. No --atomic: see docs/architecture.md.
helm upgrade fms deploy/helm/fms -n fms --reset-then-reuse-values --set images.tag="$TAG" --timeout 30m >/dev/null
if ! k rollout status deploy/backend --timeout=10m || ! k rollout status deploy/frontend --timeout=5m; then
    k get pods | grep -v Completed
    for c in migrate backend; do k logs deploy/backend -c "$c" --tail=60 || true; done
    echo "Rollout failed, rolling back to the previous release (database backup: job $job)" >&2
    helm -n fms rollback fms && k rollout status deploy/backend --timeout=5m
    exit 1
fi
[ "$(k get deploy backend -o jsonpath='{.spec.template.spec.containers[0].image}')" = "fms-backend:$TAG" ] ||
    { echo "Another release replaced $TAG during the rollout" >&2; exit 1; }
helm test fms -n fms --timeout 3m | grep -E 'Phase|STATUS'

# Unpin and drop older builds; the previous one stays in Docker for a quick look back.
sudo -n k3s ctr images ls -q | grep -E '^docker.io/library/fms-(backend|frontend):' | grep -v ":$TAG\$" |
    while read -r ref; do sudo -n k3s ctr images label "$ref" io.cri-containerd.pinned= >/dev/null || true; done
for r in fms-backend fms-frontend; do
    docker images "$r" --format '{{.Tag}}' | tail -n +3 | xargs -r -I{} docker rmi "$r:{}" >/dev/null || true
done
echo "Deployed $TAG"
REMOTE

# From here the box owns the deploy; its files are removed only once it has finished.
trap - EXIT
ssh "$HOST" "cd $DIR; DIR=$DIR/src TAG=$TAG setsid nohup sh -c \
    'flock -n -E 75 /tmp/fms-deploy.lock bash run.sh > log 2>&1; echo \$? > exit' < /dev/null > /dev/null 2>&1 &" || true
echo "Running on $HOST, log: $DIR/log"
rc=
for _ in $(seq 240); do
    sleep 10
    rc="$(ssh "$HOST" "cat $DIR/exit 2>/dev/null" || true)"
    [ -z "$rc" ] || break
done
[ -n "$rc" ] || { echo "Not finished after 40 minutes, see $DIR/log on $HOST" >&2; exit 1; }
ssh "$HOST" "cat $DIR/log && rm -rf $DIR" || true
[ "$rc" != 75 ] || echo "Another deploy is already running" >&2
exit "$rc"
