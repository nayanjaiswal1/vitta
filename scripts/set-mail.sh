#!/usr/bin/env bash
# Turns on Vitta's email (password reset, verification) in production, or changes the account it uses.
#   ./scripts/set-mail.sh you@gmail.com      # asks for the app password without showing it
# Gmail needs an app password: Google Account > Security > 2-Step Verification > App passwords.
# Other providers: MAIL_HOST=smtp.example.com MAIL_PORT=587 ./scripts/set-mail.sh user@example.com
# Stored only in the cluster secret fms-mail, which deploys leave alone.
set -euo pipefail

HOST="${DEPLOY_HOST:-nayan@ideapad}"
USER_EMAIL="${1:?Usage: ./scripts/set-mail.sh you@gmail.com}"
read -rsp "App password for $USER_EMAIL: " PASS; echo
PASS="${PASS// /}" # Google shows it in groups of four
[ -n "$PASS" ] || { echo "No password entered, nothing changed" >&2; exit 1; }

# Over stdin, so the password never appears in a process list or shell history.
printf 'MAIL_HOST=%s\nMAIL_PORT=%s\nMAIL_USER=%s\nMAIL_FROM=Vitta <%s>\nMAIL_PASSWORD=%s\n' \
    "${MAIL_HOST:-smtp.gmail.com}" "${MAIL_PORT:-587}" "$USER_EMAIL" "$USER_EMAIL" "$PASS" |
    ssh "$HOST" 'set -euo pipefail; export KUBECONFIG="$HOME/.kube/config"
        kubectl -n fms create secret generic fms-mail --from-env-file=/dev/stdin --dry-run=client -o yaml |
            kubectl apply -f - >/dev/null'

ssh "$HOST" 'bash -s' <<'REMOTE'
set -euo pipefail
export KUBECONFIG="$HOME/.kube/config"
kubectl -n fms rollout restart deploy/backend >/dev/null
kubectl -n fms rollout status deploy/backend --timeout=10m
kubectl -n fms exec deploy/backend -c backend -- node -e '
const e = process.env;
require("nodemailer").createTransport({ host: e.MAIL_HOST, port: +e.MAIL_PORT, secure: +e.MAIL_PORT === 465,
  auth: { user: e.MAIL_USER, pass: e.MAIL_PASSWORD } }).verify()
  .then(() => console.log("Email is on: the mail server accepted the login."),
        (x) => { console.error("The mail server refused the login: " + x.message); process.exit(1); });'
REMOTE
