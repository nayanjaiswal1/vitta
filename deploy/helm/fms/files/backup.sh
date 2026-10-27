#!/bin/sh
# Nightly dump to the backup PVC, keeping the newest $KEEP. Written to .tmp first so a failed run never replaces a good backup.
set -eu
f=/backup/fms-$(date +%Y%m%d-%H%M%S).dump
pg_dump -Fc -f "$f.tmp"
pg_restore -l "$f.tmp" >/dev/null
mv "$f.tmp" "$f"
ls -1t /backup/fms-*.dump | tail -n +$((KEEP + 1)) | xargs -r rm -f
echo "backup ok: $f"
