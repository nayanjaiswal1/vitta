---
description: Stop the local FMS dev stack — kill background dev servers and shut down docker services.
---

Tear the local FMS development stack down.

1. Check the BashOutput / background-shells list and kill any running backend (`start:dev`) or frontend (`vite`/`dev`) processes you started this session.
2. Run `docker-compose down` to stop postgres, redis, and other services.
3. Confirm with `docker-compose ps` — should show nothing running.

Do NOT pass `-v` to `docker-compose down` (that wipes volumes). If the user wants to nuke data, they'll say so.
