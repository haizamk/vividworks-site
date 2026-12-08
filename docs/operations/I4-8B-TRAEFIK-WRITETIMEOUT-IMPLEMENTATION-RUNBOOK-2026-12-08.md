# I4.8B — Traefik `writeTimeout=810` implementation runbook

**Status:** Preparation only (read-only audit baselines in I4.8A).  
**Do not execute** mutating steps until the owner grants explicit **I4.8 implementation** authorization.

| Item | Value |
|------|--------|
| VPS | `51.79.159.241` |
| Compose project | `coolify-proxy` |
| Working directory | `/data/coolify/proxy` |
| Compose file | `/data/coolify/proxy/docker-compose.yml` |
| Traefik service (Compose) | `traefik` |
| Traefik container | `coolify-proxy` |
| Traefik version (observed I4.8A) | `traefik:v3.7` → **3.7.17** |
| Owner target | HTTP + HTTPS entrypoint `writeTimeout` = **810s** |

**Exact additions (two CLI flags only):**

```text
--entryPoints.http.transport.respondingTimeouts.writeTimeout=810
--entryPoints.https.transport.respondingTimeouts.writeTimeout=810
```

**Insertion point:** immediately after `'--entrypoints.https.http3'` in the `traefik` service `command:` list.

---

## Operator access

From a machine with preview VPS secrets (e.g. Cursor Cloud Agent):

```bash
cd /path/to/vividworks-site
export VIVIDPREVIEW_SSH_USER='…'   # match preview-deploy.yml
export VIVIDPREVIEW_SSH_KEY='…'
bash .github/scripts/ssh-preview-vps.sh '<remote command>'
```

On the VPS directly (as user with `sudo`):

```bash
cd /data/coolify/proxy
sudo docker compose …
```

---

## Phase A — Pre-maintenance checks (read-only)

Run all commands below **before** any backup or edit. If any **stop condition** triggers, halt and escalate.

### A.1 VPS and Compose identity

```bash
hostname
whoami
test "$(curl -sS ifconfig.me 2>/dev/null || echo unknown)" = "51.79.159.241" && echo "egress_ip_ok" || echo "VERIFY_VPS_IP_MANUALLY"
cd /data/coolify/proxy && pwd && sudo docker compose ls | grep -F coolify-proxy
sudo docker compose -f /data/coolify/proxy/docker-compose.yml config --services
```

**Expect:** hostname `vps-eaf0f2c8` (or successor); project `coolify-proxy`; service list includes `traefik`, `traefik-logrotate`.

### A.2 Traefik health and version

```bash
sudo docker ps --filter name=^coolify-proxy$ --format 'name={{.Names}} status={{.Status}}'
sudo docker inspect coolify-proxy --format 'health={{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}} restart_count={{.RestartCount}}'
sudo docker exec coolify-proxy traefik version
```

**Expect:** status **Up** and **(healthy)**; `Version: 3.7.x`; restart_count low.

### A.3 Compose vs runtime arguments match

```bash
sudo docker inspect coolify-proxy --format '{{json .Config.Cmd}}' | python3 -m json.tool | tee /tmp/traefik-cmd-before.json
sudo grep -A200 'command:' /data/coolify/proxy/docker-compose.yml | head -40
```

**Expect:** runtime `Cmd` matches compose `command:` (31 flags at I4.8A baseline). **Stop** if they differ before editing compose.

### A.4 `writeTimeout` unset (baseline)

```bash
sudo grep -E 'writeTimeout|respondingTimeouts' /data/coolify/proxy/docker-compose.yml /data/coolify/proxy/dynamic/* 2>/dev/null || echo "no_writeTimeout_configured"
sudo docker inspect coolify-proxy --format '{{json .Config.Cmd}}' | grep -F writeTimeout || echo "runtime_writeTimeout_absent"
```

**Expect:** no `writeTimeout` in files or runtime → effective Traefik default **`writeTimeout=0`** (no write timeout) on `http` and `https` entrypoints.

### A.5 Application hostnames (public HTTPS)

Run from operator workstation or VPS:

```bash
check() { curl -sS -o /dev/null -w "%{http_code} $1\n" --max-time 20 "$1"; }
check https://api-staging.vividworks.my/api/health
check https://preview.vividworks.my/
check https://vividworks.my/
check https://api-platform-staging.vividworks.my/api/health
check https://freshmarket.my/
check https://www.freshmarket.my/
check https://pos.freshmarket.my/
check https://coolify.vividworks.my/
```

**Expect (I4.8A baseline):**

| URL | Acceptable code |
|-----|-----------------|
| `api-staging` `/api/health` | **200** |
| `preview` `/` | **200** |
| `vividworks.my` `/` | **200** |
| `api-platform-staging` `/api/health` | **200** (top-level `/` may be **404** — not a proxy failure) |
| `freshmarket.my` `/` | **200** |
| `www.freshmarket.my` `/` | **301** redirect acceptable |
| `pos.freshmarket.my` `/` | **200** |
| `coolify.vividworks.my` `/` | **200** (login page HTML) |

**Stop condition:** widespread **5xx** or TLS failures on multiple hosts before change.

### A.6 Coolify UI (smoke, no secrets)

```bash
curl -sS -o /dev/null -w "coolify_https=%{http_code}\n" --max-time 20 https://coolify.vividworks.my/
```

**Expect:** **200**. Operator should manually confirm login page renders (Phase G).

### A.7 Docker daemon and resources

```bash
sudo docker info --format 'docker_ok={{.ServerVersion}}'
df -h /
free -h
sudo docker system df
```

**Expect (I4.8A):** disk **&lt;80%** on `/`; several GB memory **available**.

### A.8 Pre-change snapshot (record in ticket)

Record UTC/MYT timestamp, Traefik image id, `git` N/A for proxy compose, and Phase A.5 HTTP codes for rollback comparison.

---

## Phase B — Backup (authorized operator only; not run during I4.8B prep)

**When:** immediately before editing `docker-compose.yml`.

```bash
cd /data/coolify/proxy
TS="$(date -u +%Y-%m-%d_%H-%M-%S)_I4.8-pre-writetimeout-810"
BACKUP="/data/coolify/proxy/backups/docker-compose.${TS}.yml"
sudo cp -a /data/coolify/proxy/docker-compose.yml "${BACKUP}"
sudo sha256sum /data/coolify/proxy/docker-compose.yml "${BACKUP}"
```

**Expect:** both SHA256 lines **identical**.

Optional metadata:

```bash
sudo stat /data/coolify/proxy/docker-compose.yml "${BACKUP}"
```

**Do not** delete prior backups in `backups/`.

---

## Phase C — Compose edit (authorized operator only)

**Minimal change:** add **only** these two lines after `'--entrypoints.https.http3'`:

```yaml
      - '--entryPoints.http.transport.respondingTimeouts.writeTimeout=810'
      - '--entryPoints.https.transport.respondingTimeouts.writeTimeout=810'
```

### Unified diff

```diff
--- a/data/coolify/proxy/docker-compose.yml
+++ b/data/coolify/proxy/docker-compose.yml
@@ -33,6 +33,8 @@
       - '--entrypoints.https.http.encodequerysemicolons=true'
       - '--entryPoints.https.http2.maxConcurrentStreams=250'
       - '--entrypoints.https.http3'
+      - '--entryPoints.http.transport.respondingTimeouts.writeTimeout=810'
+      - '--entryPoints.https.transport.respondingTimeouts.writeTimeout=810'
       - '--providers.file.directory=/traefik/dynamic/'
       - '--providers.file.watch=true'
```

**Editor note:** parent directory is `0700` owned by UID `9999`; use `sudo` to edit (e.g. `sudo nano` / `sudo vim`).

---

## Phase D — Pre-recreate validation (read-only parse)

After edit, **before** `up -d`:

```bash
cd /data/coolify/proxy
sudo docker compose -f /data/coolify/proxy/docker-compose.yml config --quiet && echo "compose_config_ok"

sudo docker compose -f /data/coolify/proxy/docker-compose.yml config \
  | sed -n '/services:/,/traefik-logrotate:/p' \
  | grep -E 'entryPoints\.(http|https)\.transport\.respondingTimeouts\.writeTimeout=810'

COUNT=$(sudo docker compose -f /data/coolify/proxy/docker-compose.yml config 2>/dev/null \
  | grep -c 'writeTimeout=810' || true)
test "$COUNT" -eq 2 && echo "writeTimeout_flag_count_ok" || echo "STOP: expected exactly 2 writeTimeout flags, got $COUNT"

sudo docker compose -f /data/coolify/proxy/docker-compose.yml config \
  | grep -F '--entrypoints.https.http3' && echo "http3_preserved"
sudo docker compose -f /data/coolify/proxy/docker-compose.yml config \
  | grep -F '--providers.docker=true' && echo "docker_provider_preserved"
```

**Stop conditions:** `config` fails; `writeTimeout` not exactly **twice**; any existing flag missing.

Confirm **only** `traefik` service command changed:

```bash
sudo docker compose -f /data/coolify/proxy/docker-compose.yml config --services
# traefik-logrotate must be unchanged (separate service)
```

---

## Phase E — Controlled recreate (authorized operator only)

**Maintenance:** expect **brief interruption** (typically **5–30s**, up to ~1–2 min) on **all** HTTP/HTTPS traffic through this proxy while `coolify-proxy` restarts. Schedule low-traffic MYT window; notify stakeholders for marketing, Freshmarket, POS, APIs, Coolify.

**Recreate Traefik only:**

```bash
cd /data/coolify/proxy
# Record start time (UTC + MYT) in change ticket
sudo docker compose -f /data/coolify/proxy/docker-compose.yml up -d --force-recreate traefik
```

**Do not run:**

```bash
# WRONG — do not use without scope review:
# sudo docker compose up -d --force-recreate
# sudo docker restart coolify-proxy-logrotate
# sudo docker restart coolify-proxy-error-pages
```

Wait for health:

```bash
for i in $(seq 1 30); do
  H=$(sudo docker inspect coolify-proxy --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}running{{end}}' 2>/dev/null || echo missing)
  echo "attempt=$i health=$H"
  test "$H" = healthy && break
  sleep 2
done
```

**Rollback decision point:** if not **healthy** within ~60s, proceed to **Phase H**.

---

## Phase F — Post-change verification

### F.1 Container and ping

```bash
sudo docker ps --filter name=^coolify-proxy$ --format '{{.Names}} {{.Status}}'
curl -sS -o /dev/null -w "ping=%{http_code}\n" http://127.0.0.1/ping
```

**Expect:** **healthy**, ping **200**.

### F.2 Runtime flags (effective configuration)

Traefik dashboard API is not insecure; verify via container command:

```bash
sudo docker inspect coolify-proxy --format '{{json .Config.Cmd}}' | python3 -m json.tool | tee /tmp/traefik-cmd-after.json

grep -F 'entryPoints.http.transport.respondingTimeouts.writeTimeout=810' /tmp/traefik-cmd-after.json
grep -F 'entryPoints.https.transport.respondingTimeouts.writeTimeout=810' /tmp/traefik-cmd-after.json
```

**Expect:** each flag **exactly once** → effective **810s** `writeTimeout` on **http** and **https** entrypoints.

### F.3 Logs

```bash
sudo docker logs coolify-proxy --since 10m 2>&1 | grep -iE 'error|fatal' | tail -20 || echo "no_error_lines"
```

### F.4 Application hostnames (same as Phase A.5)

Re-run all `curl` checks from A.5. Compare codes to pre-change snapshot.

### F.5 Optional direct HTTP redirect smoke

```bash
curl -sS -o /dev/null -w "%{http_code}\n" -H 'Host: api-staging.vividworks.my' http://51.79.159.241/
```

**Expect:** **302** to HTTPS (unchanged behavior).

---

## Phase G — Coolify UI and WebSocket (manual operator)

1. Open **https://coolify.vividworks.my** in a browser (incognito acceptable).
2. Confirm **login page** renders (no blank page, no certificate error).
3. Sign in with operator credentials (**do not** record password, cookies, or tokens in tickets).
4. Confirm **dashboard** loads (projects/servers visible).
5. Open browser devtools → **Network** → filter **WS**; navigate to a screen that uses live updates (e.g. deployment log or terminal if used).
6. Confirm WebSocket stays **connected** (no rapid reconnect loop).
7. Watch for **502/504** on HTTP or WS for **2–3 minutes**.

**Rollback triggers:** persistent 502/504, dashboard unreachable, or WebSockets fail immediately after recreate.

---

## Phase H — Rollback (separate authorization)

**When:** Phase E/F/G failure per triggers below.

### H.1 Restore compose from backup

```bash
cd /data/coolify/proxy
# Set BACKUP to the timestamped file from Phase B
BACKUP="/data/coolify/proxy/backups/docker-compose.YYYY-MM-DD_HH-MM-SS_I4.8-pre-writetimeout-810.yml"
sudo cp -a "${BACKUP}" /data/coolify/proxy/docker-compose.yml
sudo sha256sum "${BACKUP}" /data/coolify/proxy/docker-compose.yml
```

**Expect:** hashes **match**.

### H.2 Validate restored file

```bash
sudo docker compose -f /data/coolify/proxy/docker-compose.yml config --quiet
sudo docker compose -f /data/coolify/proxy/docker-compose.yml config | grep writeTimeout && echo "STOP: writeTimeout still present" || echo "writeTimeout_absent_ok"
```

### H.3 Recreate Traefik only (if rollback authorized)

```bash
cd /data/coolify/proxy
sudo docker compose -f /data/coolify/proxy/docker-compose.yml up -d --force-recreate traefik
```

### H.4 Verify rollback

```bash
curl -sS -o /dev/null -w "ping=%{http_code}\n" http://127.0.0.1/ping
sudo docker inspect coolify-proxy --format '{{json .Config.Cmd}}' | grep writeTimeout && echo "FAIL" || echo "runtime_writeTimeout_absent_ok"
```

Re-run Phase A.5 hostname curls.

### Rollback triggers

- Traefik not **healthy** after recreate.
- Local **`/ping` ≠ 200**.
- **Multiple** application hostnames fail HTTPS or return new **5xx** vs baseline.
- **Coolify UI** or **WebSocket** unavailable **>5 minutes** post-change.
- **TLS/ACME** or routing errors clearly tied to proxy recreate time.
- Unexpected Traefik **fatal** errors referencing `respondingTimeouts` or entrypoints.

---

## Maintenance window recommendation (MYT)

| Phase | Suggested timing | Notes |
|-------|------------------|--------|
| Pre-change snapshot (A) | **T−15 min** | Record HTTP codes, Traefik health |
| Backup + edit + validate (B–D) | **T0** | ~10–15 min, no user-facing restart yet |
| Recreate Traefik (E) | **T+15 min** | **Short global blip** on :80/:443 |
| Post checks (F) | **T+16 to T+25 min** | Automated curls |
| Coolify UI/WS (G) | **T+20 to T+35 min** | Manual |
| Rollback decision | **By T+40 min** | If unhealthy or multi-site failure |

**Suggested wall-clock window:** **30–45 minutes MYT** in a **low-traffic** period (e.g. weekday **01:00–02:00 MYT** or weekend morning), avoiding marketing campaigns and POS peak hours.

Document in the change ticket:

- Pre-change health table (A.5)
- **Start** (backup/edit), **recreate** (E), **recovery** (F ping 200), **sign-off** times (UTC + MYT)

---

## Global blast radius

Both **`http`** and **`https`** entrypoints on **51.79.159.241** are **shared**. Setting `writeTimeout=810` is **global**, not staging-specific.

**Affected (non-exhaustive):**

- VividWorks marketing production (`vividworks.my`)
- VividWorks preview (`preview.vividworks.my`)
- VividWorks staging API (`api-staging.vividworks.my`)
- Platform staging API (`api-platform-staging.vividworks.my`)
- Freshmarket website (`freshmarket.my`, `www.freshmarket.my`)
- Freshmarket POS (`pos.freshmarket.my`)
- Coolify UI + WebSockets (`coolify.vividworks.my`)
- Any other router on these entrypoints (sslip.io app URLs, etc.)

**Semantics:** Baseline **writeTimeout=0** (unlimited). After change, Traefik **caps response write duration at 810s** for all clients on these entrypoints. This supports I4.7’s **360s** Laravel client ceiling with margin; it does **not** change nginx/FPM inside app containers.

---

## Technical caveats

1. **Only `writeTimeout` is in scope** — `readTimeout`, `idleTimeout`, and app-side nginx/FPM limits remain as deployed (I4.7 staging: 720/630/540/360).
2. **`docker compose config`** on the VPS requires **`sudo`** because `/data/coolify/proxy` permissions are restricted.
3. **Do not** edit `/data/coolify/proxy/dynamic/coolify.yaml` (Coolify-managed).
4. **W1/W2/OpenRouter** — out of scope; no workflow invocations during I4.8.
5. Traefik **3.7.17** CLI flag spelling must match exactly (`entryPoints` camelCase as in owner spec).
6. **api-platform-staging** top-level `/` **404** with **/api/health 200** is normal; do not treat as Traefik regression.

---

## I4.8B preparation attestation

- **No** live files edited on `51.79.159.241`.
- **No** backups created, **no** compose changes, **no** container restarts/recreates during runbook preparation.
- Baseline facts from **I4.8A** read-only audit (2026-12-08).

**Final status:** **READY FOR OWNER AUTHORIZATION** (implement I4.8 using this runbook after explicit go-ahead).
