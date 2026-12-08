#!/usr/bin/env python3
"""I3 staging B1-B6 HTTP acceptance (api-staging.vividworks.my)."""
from __future__ import annotations

import json
import shlex
import subprocess
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone

BASE = "https://api-staging.vividworks.my"
PASS = "I3Accept-Test-Password-1!"
SSH = "/agent/repos/vividworks-site/.github/scripts/ssh-preview-vps.sh"


def http(
    method: str,
    path: str,
    *,
    token: str | None = None,
    callback_token: str | None = None,
    body: dict | None = None,
) -> tuple[int, dict | str]:
    data = None
    headers = {
        "Accept": "application/json",
        "User-Agent": "vividworks-i3-acceptance/1.0 (+https://vividworks.my)",
    }
    if body is not None:
        data = json.dumps(body).encode()
        headers["Content-Type"] = "application/json"
    if token:
        headers["Authorization"] = f"Bearer {token}"
    if callback_token is not None:
        headers["X-VividAI-Callback-Token"] = callback_token
    req = urllib.request.Request(f"{BASE}{path}", data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            raw = resp.read().decode()
            try:
                return resp.status, json.loads(raw)
            except json.JSONDecodeError:
                return resp.status, raw
    except urllib.error.HTTPError as e:
        raw = e.read().decode()
        try:
            return e.code, json.loads(raw)
        except json.JSONDecodeError:
            return e.code, raw


def payload(project_id: str, request_id: str) -> dict:
    return {
        "project_id": project_id,
        "request_id": request_id,
        "page_count": 1,
        "package": "free",
        "design_mode": "from_scratch",
        "language": "ms",
        "business": {"name": "Kedai", "category": "retail", "description": "I3 acceptance."},
    }


def verify_email(email: str) -> None:
    email_sql = email.replace("\\", "\\\\").replace("'", "\\'")
    execute = (
        "Illuminate\\\\Support\\\\Facades\\\\DB::table('users')"
        f"->where('email', '{email_sql}')"
        ".update(['email_verified_at' => now()]);"
    )
    cmd = (
        "CID=$(sudo docker ps -q -f 'name=cuasxybecmgbxocno5unto0x-' | head -1); "
        f"sudo docker exec \"$CID\" php artisan tinker --execute={shlex.quote(execute)}"
    )
    subprocess.run([SSH, cmd], check=True, capture_output=True, text=True)


def callback_secret() -> str:
    cmd = (
        "CID=$(sudo docker ps -q -f 'name=cuasxybecmgbxocno5unto0x-' | head -1); "
        "sudo docker exec \"$CID\" php artisan tinker --execute=\"echo config('services.vividai.callback_token');\""
    )
    out = subprocess.run([SSH, cmd], check=True, capture_output=True, text=True)
    return out.stdout.strip().splitlines()[-1]


def main() -> int:
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    email_a = f"i3-py-{stamp}@test.vividworks.invalid"
    email_b = f"i3-py-b-{stamp}@test.vividworks.invalid"
    results: dict = {"run_utc": stamp, "commit": "0701c68", "http": {}, "pass": {}}

    c, _ = http("POST", "/api/ai/design-generations", body=payload("orphan-b1", f"req-b1-{stamp}"))
    results["http"]["B1"] = c
    results["pass"]["B1"] = c == 401

    http(
        "POST",
        "/api/register",
        body={
            "name": "I3 A",
            "email": email_a,
            "password": PASS,
            "password_confirmation": PASS,
        },
    )
    status_la, login_a = http("POST", "/api/login", body={"email": email_a, "password": PASS})
    if status_la != 200 or not isinstance(login_a, dict) or "token" not in login_a:
        raise RuntimeError(f"login A failed: status={status_la} body={login_a}")
    token_a = login_a["token"]

    c, _ = http(
        "POST",
        "/api/ai/design-generations",
        token=token_a,
        body=payload("orphan-b2", f"req-b2-{stamp}"),
    )
    results["http"]["B2"] = c
    results["pass"]["B2"] = c == 403

    verify_email(email_a)
    c, _ = http(
        "POST",
        "/api/ai/design-generations",
        token=token_a,
        body=payload("orphan-b3", f"req-b3-{stamp}"),
    )
    results["http"]["B3"] = c
    results["pass"]["B3"] = c == 403

    http("POST", "/api/onboarding", token=token_a, body={})
    _, proj_a = http("POST", "/api/projects", token=token_a, body={"display_name": "I3 own"})
    project_a = proj_a["project_id"] if isinstance(proj_a, dict) else ""

    http(
        "POST",
        "/api/register",
        body={
            "name": "I3 B",
            "email": email_b,
            "password": PASS,
            "password_confirmation": PASS,
        },
    )
    _, login_b = http("POST", "/api/login", body={"email": email_b, "password": PASS})
    token_b = login_b["token"] if isinstance(login_b, dict) else ""
    verify_email(email_b)
    http("POST", "/api/onboarding", token=token_b, body={})
    _, proj_b = http("POST", "/api/projects", token=token_b, body={"display_name": "I3 foreign"})
    project_b = proj_b["project_id"] if isinstance(proj_b, dict) else ""

    c, _ = http(
        "POST",
        "/api/ai/design-generations",
        token=token_a,
        body=payload(project_b, f"req-b4-{stamp}"),
    )
    results["http"]["B4"] = c
    results["pass"]["B4"] = c == 403

    c, body5 = http(
        "POST",
        "/api/ai/design-generations",
        token=token_a,
        body=payload(project_a, f"req-b5-{stamp}"),
    )
    results["http"]["B5"] = c
    results["pass"]["B5"] = c in (200, 202)
    results["sample_b5"] = body5 if isinstance(body5, dict) else str(body5)[:300]

    c6a, _ = http("POST", "/api/ai/design-callback", body={})
    c6b, _ = http("POST", "/api/ai/design-callback", callback_token="wrong", body={})
    secret = callback_secret()
    c6c, _ = http("POST", "/api/ai/design-callback", callback_token=secret, body={})
    results["http"]["B6_no_token"] = c6a
    results["http"]["B6_wrong_secret"] = c6b
    results["http"]["B6_valid_secret"] = c6c
    results["pass"]["B6"] = c6a == 401 and c6b == 401 and c6c != 401

    out_path = "/opt/cursor/artifacts/i3-staging-acceptance/i3-b1-b6-results.json"
    with open(out_path, "w") as f:
        json.dump(results, f, indent=2)
    print(json.dumps(results, indent=2))
    return 0 if all(results["pass"].values()) else 1


if __name__ == "__main__":
    sys.exit(main())