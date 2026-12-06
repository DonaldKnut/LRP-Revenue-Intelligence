#!/usr/bin/env python3
"""Smoke-test guest analytics enrichment (links + tax guidance)."""

from __future__ import annotations

import json
import sys
import urllib.error
import urllib.request

BASE = "http://localhost:3000/api/v1/analytics/guest-query"


def post(question: str) -> dict:
    req = urllib.request.Request(
        BASE,
        data=json.dumps({"question": question}).encode("utf-8"),
        headers={"Content-Type": "application/json", "Accept": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=30) as res:
        return json.loads(res.read().decode("utf-8"))


def main() -> int:
    cases = [
        ("tax rates in Lagos", "clarification", True),
        ("show me my records", "clarification", True),
        ("Summarize total revenue for the last 30 days", "result", False),
    ]
    failed = 0
    for question, expect_kind, expect_links in cases:
        try:
            data = post(question)
        except urllib.error.URLError as exc:
            print(f"FAIL {question!r}: API unreachable ({exc})")
            return 1
        kind = data.get("kind")
        links = data.get("links") or []
        ok_kind = kind == expect_kind
        ok_links = (len(links) > 0) if expect_links else True
        status = "OK" if ok_kind and ok_links else "FAIL"
        if status == "FAIL":
            failed += 1
        print(
            f"{status} q={question!r} kind={kind} links={len(links)} "
            f"requiresAuth={data.get('requiresAuth')} "
            f"suggestions={len(data.get('suggestions') or [])}"
        )
        if links:
            print("  ->", ", ".join(f"{l.get('label')} ({l.get('href')})" for l in links))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
