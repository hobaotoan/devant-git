#!/usr/bin/env python3
"""
sync-jira-tests.py — Detect Jira story description changes and surface a
per-spec update plan.

This script does NOT edit any test files. It only:
  1. Polls Jira for DT-* issues updated since a given date.
  2. Pulls each issue's changelog and finds description-field edits.
  3. Diffs old vs new description text.
  4. Matches the story (DT-N) to its Playwright spec (dt-N-*.spec.ts).
  5. Prints a structured plan to stdout and optionally posts it as a
     comment on the Jira story for a human to review.

Usage:
  python3 scripts/sync-jira-tests.py --since 2026-04-01
  python3 scripts/sync-jira-tests.py --since 2026-04-01 --post-comment
  python3 scripts/sync-jira-tests.py --issue DT-5

Env (loaded from env.jira at repo root):
  JIRA_BASE_URL, JIRA_EMAIL, JIRA_API_TOKEN, JIRA_PROJECT_KEY
"""

from __future__ import annotations

import argparse
import difflib
import json
import os
import re
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

try:
    import requests
except ImportError:
    sys.stderr.write("Missing dependency: pip install requests\n")
    sys.exit(2)


REPO_ROOT = Path(__file__).resolve().parent.parent
ENV_PATH = REPO_ROOT / "env.jira"
TESTS_DIR = REPO_ROOT / "tests"


def load_env(path: Path) -> dict[str, str]:
    env: dict[str, str] = {}
    for line in path.read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        env[k.strip()] = v.strip()
    return env


def jira_get(session: requests.Session, base: str, path: str, **params) -> Any:
    r = session.get(
        f"{base}{path}",
        params=params or None,
        headers={"Accept": "application/json"},
        timeout=60,
    )
    r.raise_for_status()
    return r.json()


def fetch_candidate_issues(
    session: requests.Session,
    base: str,
    project: str,
    since: str | None,
    issue_key: str | None,
) -> list[str]:
    """Return a list of issue keys to inspect."""
    if issue_key:
        return [issue_key]
    jql_parts = [f"project = {project}"]
    if since:
        jql_parts.append(f'updated >= "{since}"')
    jql = " AND ".join(jql_parts)
    data = jira_get(
        session,
        base,
        "/rest/api/3/search/jql",
        jql=jql,
        fields="summary",
        maxResults=200,
    )
    return [i["key"] for i in data.get("issues", [])]


def fetch_issue_with_changelog(
    session: requests.Session, base: str, key: str
) -> dict[str, Any]:
    return jira_get(
        session,
        base,
        f"/rest/api/3/issue/{key}",
        expand="changelog",
        fields="summary,description",
    )


def description_changes(issue: dict[str, Any]) -> list[dict[str, str]]:
    """Return description changelog entries, oldest-first."""
    out: list[dict[str, str]] = []
    histories = issue.get("changelog", {}).get("histories", []) or []
    for h in histories:
        for item in h.get("items", []):
            if item.get("field") == "description":
                out.append(
                    {
                        "created": h.get("created", ""),
                        "author": h.get("author", {}).get("displayName", "?"),
                        "from": item.get("fromString") or "",
                        "to": item.get("toString") or "",
                    }
                )
    out.sort(key=lambda x: x["created"])
    return out


def find_spec_file(issue_key: str) -> Path | None:
    """Map DT-N to tests/**/dt-N-*.spec.ts."""
    m = re.match(r"[A-Z]+-(\d+)$", issue_key)
    if not m:
        return None
    n = m.group(1)
    matches = list(TESTS_DIR.rglob(f"dt-{n}-*.spec.ts"))
    return matches[0] if matches else None


def extract_test_titles(spec_path: Path) -> list[str]:
    """Pull `test('title ...', ...)` titles from a spec file."""
    titles: list[str] = []
    text = spec_path.read_text()
    # handles test('...') and test("...") and test.skip/only
    for m in re.finditer(
        r"""test(?:\.(?:skip|only|fixme))?\(\s*(['"`])(.+?)\1""",
        text,
        flags=re.DOTALL,
    ):
        titles.append(m.group(2).strip())
    return titles


def unified_diff(old: str, new: str) -> str:
    return "\n".join(
        difflib.unified_diff(
            old.splitlines(),
            new.splitlines(),
            lineterm="",
            fromfile="description (before)",
            tofile="description (after)",
            n=2,
        )
    )


def build_plan(
    issue_key: str,
    issue: dict[str, Any],
    changes: list[dict[str, str]],
) -> dict[str, Any]:
    summary = issue["fields"].get("summary", "")
    spec_path = find_spec_file(issue_key)
    titles = extract_test_titles(spec_path) if spec_path else []
    latest = changes[-1]
    return {
        "issue": issue_key,
        "summary": summary,
        "last_edited": latest["created"],
        "last_editor": latest["author"],
        "spec_file": str(spec_path.relative_to(REPO_ROOT)) if spec_path else None,
        "existing_tests": titles,
        "diff": unified_diff(latest["from"], latest["to"]),
        "all_history_count": len(changes),
    }


def plan_to_text(plan: dict[str, Any]) -> str:
    lines: list[str] = []
    lines.append(f"# {plan['issue']} — {plan['summary']}")
    lines.append("")
    lines.append(f"Last edited: {plan['last_edited']} by {plan['last_editor']}")
    lines.append(f"Description edits in history: {plan['all_history_count']}")
    lines.append(f"Matched spec: {plan['spec_file'] or '(none found)'}")
    lines.append("")
    lines.append("## Existing tests in spec")
    if plan["existing_tests"]:
        for t in plan["existing_tests"]:
            lines.append(f"  - {t}")
    else:
        lines.append("  (none)")
    lines.append("")
    lines.append("## Description diff (latest edit)")
    lines.append("```diff")
    lines.append(plan["diff"] or "(no textual change)")
    lines.append("```")
    lines.append("")
    lines.append("## Suggested review checklist")
    lines.append(
        "  - UPDATE: any existing test whose assertion text / data contradicts the new description."
    )
    lines.append(
        "  - REVISE: any test whose flow no longer matches the new acceptance criteria."
    )
    lines.append(
        "  - ADD:    any new requirement in the diff with no existing test coverage."
    )
    lines.append(
        "  - REMOVE: any test covering behavior that was deleted from the description."
    )
    lines.append(
        "  - RETAG:  update @priority / @type if the story's importance changed."
    )
    return "\n".join(lines)


def plan_to_adf(plan: dict[str, Any]) -> dict[str, Any]:
    """Convert plan to Jira ADF for comment posting."""
    content: list[dict[str, Any]] = []

    def para(text: str) -> dict[str, Any]:
        return {"type": "paragraph", "content": [{"type": "text", "text": text}]}

    def heading(level: int, text: str) -> dict[str, Any]:
        return {
            "type": "heading",
            "attrs": {"level": level},
            "content": [{"type": "text", "text": text}],
        }

    def code_block(text: str, lang: str = "diff") -> dict[str, Any]:
        return {
            "type": "codeBlock",
            "attrs": {"language": lang},
            "content": [{"type": "text", "text": text or "(no textual change)"}],
        }

    def bullets(items: list[str]) -> dict[str, Any]:
        return {
            "type": "bulletList",
            "content": [
                {"type": "listItem", "content": [para(i)]} for i in items
            ],
        }

    content.append(heading(3, "Test-Sync Review: description changed"))
    content.append(
        para(
            f"Last edit: {plan['last_edited']} by {plan['last_editor']}. "
            f"Matched spec: {plan['spec_file'] or '(none)'}."
        )
    )
    if plan["existing_tests"]:
        content.append(heading(4, "Existing tests"))
        content.append(bullets(plan["existing_tests"]))
    content.append(heading(4, "Description diff"))
    content.append(code_block(plan["diff"]))
    content.append(heading(4, "Review checklist"))
    content.append(
        bullets(
            [
                "UPDATE: assertion text or data contradicts the new description.",
                "REVISE: test flow no longer matches new acceptance criteria.",
                "ADD: new requirement has no existing test coverage.",
                "REMOVE: test covers behavior deleted from the description.",
                "RETAG: @priority or @type should change.",
            ]
        )
    )
    return {"type": "doc", "version": 1, "content": content}


def post_comment(
    session: requests.Session, base: str, issue_key: str, adf: dict[str, Any]
) -> str:
    r = session.post(
        f"{base}/rest/api/3/issue/{issue_key}/comment",
        headers={"Content-Type": "application/json"},
        json={"body": adf},
        timeout=60,
    )
    r.raise_for_status()
    return r.json()["id"]


def parse_args(argv: list[str]) -> argparse.Namespace:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument(
        "--since",
        default=None,
        help="ISO date (YYYY-MM-DD). Defaults to 7 days ago.",
    )
    p.add_argument(
        "--issue",
        default=None,
        help="Inspect a single issue key (e.g. DT-5). Overrides --since.",
    )
    p.add_argument(
        "--post-comment",
        action="store_true",
        help="Post the plan as a Jira comment on the story.",
    )
    p.add_argument(
        "--json",
        action="store_true",
        help="Emit machine-readable JSON instead of text.",
    )
    return p.parse_args(argv)


def main(argv: list[str]) -> int:
    args = parse_args(argv)

    if not ENV_PATH.exists():
        print(f"Missing {ENV_PATH}", file=sys.stderr)
        return 2
    env = load_env(ENV_PATH)
    missing = [
        k
        for k in ("JIRA_BASE_URL", "JIRA_EMAIL", "JIRA_API_TOKEN", "JIRA_PROJECT_KEY")
        if k not in env
    ]
    if missing:
        print(f"env.jira missing keys: {missing}", file=sys.stderr)
        return 2

    base = env["JIRA_BASE_URL"].rstrip("/")
    project = env["JIRA_PROJECT_KEY"]
    since = args.since
    if not since and not args.issue:
        since = (datetime.now(timezone.utc) - timedelta(days=7)).strftime("%Y-%m-%d")

    session = requests.Session()
    session.auth = (env["JIRA_EMAIL"], env["JIRA_API_TOKEN"])

    keys = fetch_candidate_issues(session, base, project, since, args.issue)
    if not keys:
        print(f"No issues matched (since={since}, issue={args.issue}).")
        return 0

    plans: list[dict[str, Any]] = []
    for key in keys:
        issue = fetch_issue_with_changelog(session, base, key)
        changes = description_changes(issue)
        if not changes:
            continue
        plans.append(build_plan(key, issue, changes))

    if args.json:
        print(json.dumps(plans, indent=2))
    else:
        if not plans:
            print(f"No description changes found in {len(keys)} issue(s).")
        for plan in plans:
            print(plan_to_text(plan))
            print("\n" + "-" * 72 + "\n")

    if args.post_comment:
        for plan in plans:
            cid = post_comment(session, base, plan["issue"], plan_to_adf(plan))
            print(f"posted comment on {plan['issue']} (id={cid})", file=sys.stderr)

    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
