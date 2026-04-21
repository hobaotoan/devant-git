# scripts/

## sync-jira-tests.py

Detects Jira story description changes and surfaces a per-spec update plan.
**Does not edit test files** — humans still decide what to change.

### What it does

1. Polls Jira for `DT-*` issues updated since a given date (default: 7 days).
2. Reads each issue's changelog and finds `description` field edits.
3. Diffs the old vs new description text.
4. Matches the story (`DT-N`) to its Playwright spec (`tests/**/dt-N-*.spec.ts`).
5. Prints a plan to stdout and optionally posts it as a Jira comment.

### Usage

```bash
# All DT-* issues updated in the last 7 days
python3 scripts/sync-jira-tests.py

# Since a specific date
python3 scripts/sync-jira-tests.py --since 2026-04-01

# A single issue
python3 scripts/sync-jira-tests.py --issue DT-5

# Post the plan as a Jira comment (human reviews before editing tests)
python3 scripts/sync-jira-tests.py --since 2026-04-01 --post-comment

# Machine-readable output
python3 scripts/sync-jira-tests.py --issue DT-5 --json
```

### Requirements

- Python 3.9+
- `pip install requests`
- `env.jira` at repo root with: `JIRA_BASE_URL`, `JIRA_EMAIL`, `JIRA_API_TOKEN`, `JIRA_PROJECT_KEY`

### Review checklist emitted per story

| Category | Meaning |
|---|---|
| **UPDATE** | Existing test's assertion/data contradicts the new description |
| **REVISE** | Test flow no longer matches new acceptance criteria |
| **ADD** | New requirement has no existing test coverage |
| **REMOVE** | Test covers behavior deleted from the description |
| **RETAG** | `@priority` / `@type` should change |

### Non-goals (intentionally)

- No automatic edits to `.spec.ts` files.
- No LLM calls — the diff is deterministic; classification is for humans.
- No CI integration yet — run it manually or wire it up later.
