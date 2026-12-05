#!/usr/bin/env bash
# Run on vividworks-vm100 as: sudo bash ~/vividworks-centralpg-phase4h-pending/install-wireguard.sh
# (Copy kept in repo for review; hub pending bundle may lag this file.)
set -euo pipefail
if [ "$(id -u)" -ne 0 ]; then
  echo "This script must run under sudo: sudo bash $0" >&2 # pragma: allowlist secret
  exit 1
fi
SRC_DIR="$(getent passwd "${SUDO_USER:-$USER}" | cut -d: -f6)/vividworks-centralpg-phase4h-pending"
CONF_SRC="${SRC_DIR}/wg0.conf.pending"
test -f "$CONF_SRC"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq wireguard
install -m 600 "$CONF_SRC" /etc/wireguard/wg0.conf
# resolvconf/openresolv is not installed on vm100; DNS= in wg-quick breaks the unit.
sed -i '/^DNS/d' /etc/wireguard/wg0.conf
systemctl enable --now wg-quick@wg0
sleep 2
if ! wg show wg0 2>/dev/null | grep -q 'latest handshake'; then
  echo "WireGuard handshake not established — check hub peer and endpoint." >&2
  wg show wg0 || true
  exit 1
fi
# ICMP to the hub WG IP is often dropped; PostgreSQL TCP is the acceptance check.
if timeout 5 bash -c 'echo >/dev/tcp/10.77.0.1/5432'; then
  echo "tcp_10.77.0.1_5432_ok"
else
  echo "TCP to 10.77.0.1:5432 failed — on the hub, ensure route 10.77.0.3 dev wg0 and pg_hba production line is above the catch-all reject." >&2
  exit 1
fi
ping -c 3 10.77.0.1 >/dev/null 2>&1 && echo "ping_ok (optional)" || echo "ping_failed (expected OK — use psql smoke below)"
wg show wg0
echo "wireguard_install_ok"