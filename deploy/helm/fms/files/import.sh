#!/bin/sh
# Backend init container: wait for Postgres, then copy Neon -> here exactly once.
# Neon is only ever read. The restore is one transaction, so the target is
# either complete or untouched; per-table row counts are compared afterwards.
set -eu

until pg_isready -q; do echo "waiting for postgres"; sleep 2; done

if [ "$(psql -Atc "select to_regclass('public.typeorm_migrations') is not null")" = t ]; then
  echo "target already populated - skipping import"
  exit 0
fi
[ -n "${NEON_DATABASE_URL:-}" ] || { echo "empty database and no NEON_DATABASE_URL: refusing to start on a blank schema" >&2; exit 1; }

W=/work
echo "dumping Neon"
pg_dump "$NEON_DATABASE_URL" -Fc --no-owner --no-acl -f $W/neon.dump

# Neon-only extensions (e.g. neon) don't exist locally; skip just those.
pg_restore -l $W/neon.dump >$W/all.list
psql -Atc "select name from pg_available_extensions" >$W/avail
awk 'NR==FNR{a[$1]=1;next} /^;/{print;next}
     /EXTENSION/{n=$0; sub(/.*EXTENSION (- )?/,"",n); split(n,p," "); if(!(p[1] in a)) next} {print}' \
  $W/avail $W/all.list >$W/use.list

echo "restoring"
pg_restore --single-transaction --exit-on-error --no-owner --no-acl -L $W/use.list -d "$PGDATABASE" $W/neon.dump

COUNTS="select 'select '||quote_literal(relname)||', count(*) from public.'||quote_ident(relname) from pg_class
        where relkind='r' and relnamespace='public'::regnamespace order by relname"
counts() { psql "$@" -Atc "$COUNTS" | paste -sd' ' | sed 's/ select / union all select /g' | psql "$@" -At | sort; }
counts "$NEON_DATABASE_URL" >$W/src.counts
counts >$W/dst.counts
if ! diff $W/src.counts $W/dst.counts; then
  echo "row counts differ (Neon changed mid-copy?) - resetting target so the next start re-imports" >&2
  psql -q -c "drop schema public cascade; create schema public"
  exit 1
fi
echo "import verified: $(wc -l <$W/dst.counts) tables match"
