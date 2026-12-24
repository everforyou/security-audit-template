# [Target name] — local-first security audit

A **one-target** security audit workspace for a researcher or AI assistant. The Markdown/YAML scaffold stays usable on its own with no template-wide runtime, and also includes an optional browser-based workspace (`server.ts` and `src/`) on port 3000 for managing scope authorization, hypotheses, immutable evidence runs, findings, and reports. It is not a remote scanner or a remote-testing authorization.

## Target metadata

- Project / vendor: TODO
- Initial and latest program launch/update: TODO / TODO
- Bounty range and official policy: TODO
- Source, exact commit/version, deployment/chain (if relevant): TODO
- Technology and runtime: TODO
- Authorization / engagement: TODO (details in [SCOPE.md](SCOPE.md))
- Researcher: TODO
- Template origin tag or commit: TODO

## Local quickstart

1. Complete [SCOPE.md](SCOPE.md) from current authoritative sources. Record eligible assets/impacts separately from activity permissions. Workspace-owner approval covers isolated local work within program rules; a production read requires an exact asset/method/identity/data/rate-limit record, and remote active testing requires authorization for the exact target and activity. **No production writes or real-fund movement.**
2. Place the authorized source checkout or test artifact in target/ (ignored by Git). Pin and record the **exact** upstream commit/release, dependencies, compiler/runtime, and any deployment-specific configuration. Do not modify the baseline; create exploratory code under poc/ or scripts/.
3. Optionally copy .env.example to .env and set only the required credentials/endpoints. .env is ignored. Never commit or echo secrets to evidence.
4. Write the real commands below, run a local baseline, and map the attack surface in [research/architecture.md](research/architecture.md).
5. Record code-grounded H-### candidates in [research/hypotheses.md](research/hypotheses.md). Use **one dossier per candidate** in research/hypotheses/H-###.md, with its tests in poc/H-###/ and immutable run records in evidence/H-###/runs/.
6. Before any remote query or test, confirm its authorization record ID in SCOPE.md. Open [AGENTS.md](AGENTS.md), SCOPE.md, and the short [research/STATUS.md](research/STATUS.md) at each investigation session. Load only the active candidate and relevant references; update STATUS.md and append to SESSION_LOG.md at the end.

## Commands (fill from the actual target)

~~~sh
# Fetch/pin target: TODO
# Setup/install: TODO
# Build: TODO
# Baseline tests: TODO
# Local reproduction: TODO
# Optional: scripts/new-evidence-run.sh H-001
~~~

The evidence-run helper only creates a unique local manifest folder; it **does not execute a PoC** or contact an external target. See [evidence/README.md](evidence/README.md).

## Optional web workspace

To browse and edit `SCOPE.md`, `research/STATUS.md`, hypotheses (pre-populated with `C-01`–`C-07` coverage plans), findings, submission templates, and workspace files in a browser—and prepare timestamped evidence manifests via `scripts/new-evidence-run.sh`:

~~~sh
npm install
npm run dev    # Starts the local workspace on http://localhost:3000
npm run build  # Builds production frontend assets
~~~

Under `AUTH-002` in [SCOPE.md](SCOPE.md), all eight non-destructive local testing techniques (static/dataflow review, unit/integration harnesses, boundary/encoding/duplicate inputs, property-based/stateful invariant fuzzing, concurrency/ordering/failure injection, differential/lifecycle testing, synthetic multi-step exploit chains, and synthetic mock fallbacks) are enabled by default for exact in-scope target source. Production writes, real-fund movement, unauthorized third-party testing, and unapproved production queries remain strictly gated.

## Where information lives

| Path | Purpose |
| --- | --- |
| AGENTS.md | Short AI entrypoint and work loop |
| SCOPE.md | One canonical policy, exact target identity, authorization matrix, per-activity limits, and append-only scope changes |
| research/STATUS.md | Small current checkpoint for fast resume |
| research/architecture.md | Attack-surface inventory and invariants |
| research/hypotheses.md | Compact permanent-ID queue and current dispositions |
| research/hypotheses/H-###.md | One detailed candidate, coverage plan, attempts and evidence links |
| research/known-issues.md | Program exclusions, previous work, incident research and duplicate review |
| research/SESSION_LOG.md | Concise per-audit chronological log, not the template's development log |
| poc/H-###/ | Static source, fixtures and instructions for candidate reproduction |
| evidence/H-###/runs/ | Sanitized immutable evidence records |
| findings/ and reports/ | Confirmed dossiers, permanent finding register and private report templates |
| scripts/ | Optional local-only helper scripts |
| target/ | Ignored upstream checkout; never commit secrets or third-party source inadvertently |

Keep target audit workspaces private unless publication is authorized. Do not copy confidential work between engagements.

## Template provenance

The root [VERSION](VERSION) and [CHANGELOG.md](CHANGELOG.md) describe the reusable template, not the target. Use immutable vMAJOR.MINOR.PATCH tags for published template snapshots and record the source tag/commit when creating an audit workspace. Version 0 minor releases may reorganize the scaffold; do not auto-migrate an existing engagement or renumber its hypothesis/finding IDs. Earlier single-file hypothesis records can remain in older target workspaces until deliberately migrated.
