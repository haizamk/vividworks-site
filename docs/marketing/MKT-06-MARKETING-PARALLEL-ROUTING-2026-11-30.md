# MKT-06 — Parallel routing (marketing prod)

**Tarikh:** 30 November 2026  
**Keputusan:** Ikut cadangan agent post MKT-05 — dual URL **build sama** dalam satu container; QA **tag berbeza** = trek berasingan (container kedua, masa hadapan).

---

## Masalah

MKT-03: setiap `docker run` set **satu** `Host()` pada label Traefik. Deploy candidate sahaja menukar router ke sslip.io → apex 503 (dimensi MKT-05).

---

## Penyelesaian fasa 1 (dilaksana)

| Konteks | Traefik rule | Container |
|---------|----------------|-----------|
| Deploy apex (`vividworks.my`, `approved-by-owner`) | `Host(vividworks.my) \|\| Host(marketing-prod-candidate.…sslip.io)` | `vividworks-prod-site` (satu image) |
| Deploy candidate sahaja (workflow) | `Host(candidate sahaja)` | sama; **bukan** untuk “apex live + tag lama pada candidate” |

Implementasi: `traefik_router_rule()` dalam `deploy/production/vividworks-prod-deploy.sh`.

**Selepas merge:** tag production baharu (contoh `marketing-prod/v2026.11.30.1`) + GHA apex deploy supaya VPS dapat label baharu.

---

## Fasa 2 (belum — bila perlu QA tag berbeza)

- Container `vividworks-prod-candidate-site` (atau setara), volume inquiries **berasingan**, deploy script / workflow input `target=apex|candidate`.
- Jangan over-engineer sebelum kerap uji pre-release pada candidate.

---

## Rujukan ChatGPT / Guru

Jika trade-off atau Coolify/Traefik tidak selari, dokumentasi + log GHA/SSH boleh dibawa ke ChatGPT untuk semakan kedua (handoff: [MKT-04-GURU-AUDIT-HANDOFF](./MKT-04-GURU-AUDIT-HANDOFF-2026-11-29.md) §9).

---

## Rujukan

- [MKT-05-OPS-RUN-2026-11-30.md](./MKT-05-OPS-RUN-2026-11-30.md)
- `deploy/production/README.md`