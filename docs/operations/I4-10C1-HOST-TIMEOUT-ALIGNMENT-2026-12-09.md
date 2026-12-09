# I4.10C.1 — Production host timeout alignment (vm100)

**Date:** 9 December 2026 (Asia/Kuala_Lumpur)  
**Host:** vividworks-vm100 — `https://api.vividworks.my`  
**Apply method:** Privileged-user execution of `~/i4-10c1-apply-host-timeouts.sh` on vm100  
**Final verdict:** **PASS**

---

## 1. Objective

Align vm100 PHP-FPM and nginx limits with the approved I4.10B matrix so production can sustain a future **360 s** Laravel client ceiling toward W1’s **270 s** OpenRouter node (forwarding remains **off** until Gate 2).

---

## 2. Applied targets (verified)

| Layer | Target | On-disk / effective evidence |
|-------|--------|------------------------------|
| Laravel `VIVIDAI_DESIGN_AGENT_TIMEOUT` | **360** | `.env` key present; `DesignAgentHttpLimits::timeoutSeconds()` → **360** |
| PHP-FPM `max_execution_time` | **540** | `/etc/php/8.4/fpm/conf.d/99-vividworks-long-running.ini`; `/usr/sbin/php-fpm8.4 -i` → **540** |
| PHP-FPM `request_terminate_timeout` | **630** | Active line in `/etc/php/8.4/fpm/pool.d/www.conf` |
| nginx `fastcgi_read_timeout` | **720s** | Inside `location ~ \.php$` in `/etc/nginx/sites-available/vividworks-api` |

---

## 3. Nginx PHP location (observed)

```nginx
    location ~ \.php$ {
        fastcgi_read_timeout 720s;

        include snippets/fastcgi-php.conf;
        fastcgi_pass unix:/run/php/php8.4-fpm.sock;
    }
```

---

## 4. Validation

| Check | Result |
|-------|--------|
| Privileged-user run of `php-fpm8.4 -t` | **Passed** (per owner apply log; authoritative for syntax) |
| Privileged-user run of `nginx -t` | **Passed** (per owner apply log) |
| Services | **php8.4-fpm** and **nginx** reloaded after validation |
| `GET https://api.vividworks.my/api/health` | **HTTP 200**, `ok: true` |

### Deploy-user re-verification (read-only)

Deploy SSH user re-checked on-disk settings and FPM SAPI `max_execution_time` (**540**). Privileged re-runs of `nginx -t` and a clean FPM `-t` from the deploy account were **not** possible (sudo password required; FPM `-t` hit `/var/log/php8.4-fpm.log` permission denied). **Privileged-user validation above is authoritative.**

---

## 5. Backup and apply log

| Item | Detail |
|------|--------|
| Privileged-user backup location | Retained in the restricted execution record; timestamp: **host-timeout-20261208T224754Z** |
| Apply completion | Owner reported apply log ends with **`DONE`** |

**Qualification — script warning:** The apply script checks for the prior Gate 1 backup at deploy-user path `~/backups/vividworks-production/pre-i4-10c-gate1-20261208T160616Z`. Privileged-user execution logged that this path was **missing** from the script’s perspective (expected prior I4.10C backup). This does **not** prove Gate 1 backups were absent on vm100 (deploy-user home may differ from the privileged account's home-directory perspective). Operators should confirm both:

- Deploy-user Gate 1 tree backup (`laravel-tree.tgz`, `.env`, nginx/php snapshots).
- Privileged-user host-timeout backup for rollback of `/etc` changes.

**Qualification — access:** Deploy user cannot list the privileged-user backup directory (permission denied). The privileged account retains rollback artifacts.

---

## 6. W1 / Gate boundaries (unchanged)

| Item | State after I4.10C.1 |
|------|----------------------|
| `VIVIDAI_DESIGN_AGENT_URL` | **EMPTY** |
| `VIVIDAI_DESIGN_AGENT_HEADER` | **EMPTY** |
| `VIVIDAI_DESIGN_AGENT_TOKEN` | **EMPTY** |
| `isForwardingEnabled()` | **false** |
| Bound stub | `UnknownDesignInvokeStub` |
| W2 | **Inactive** |
| Gate 2 / Gate 3 | **Not executed** |

---

## 7. Scope attestation

Documentation and read-only verification only in agent follow-up. No production forwarding configuration, no W1/OpenRouter invocation, no W2 activation, no Gate 2/3.