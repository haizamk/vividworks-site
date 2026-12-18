#!/usr/bin/env bash
# Read-only production smoke helpers (no credentials). See production smoke checklist doc.
set -euo pipefail
exec ./scripts/gosme-g1-5-production-precheck.sh