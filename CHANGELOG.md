# Changelog

Record notable changes to the reusable template. Target-specific audit results belong in that audit workspace's session log and findings, not here.

## 0.4.0 — 2026-12-24

### Added
- Add a lightweight React, TypeScript, and Express workspace (`server.ts` and `src/`) for viewing and editing `SCOPE.md`, `research/STATUS.md`, hypotheses, findings, submission templates, and workspace files directly in the browser on port 3000.
- Add safe API support for preparing timestamped evidence runs via `scripts/new-evidence-run.sh` while locking finalized manifests against modification.
- Add a canonical **Maximum-depth local testing techniques** catalog in `SCOPE.md` and surface enabled `AUTH-002` testing modes on the Checkpoint and Scope views.
- Add a local testing methods checklist to `poc/POC_README_TEMPLATE.md` and recommended local testing techniques to `poc/README.md`.

### Changed
- Enable full-spectrum non-destructive local testing by default under `AUTH-002` in `SCOPE.md` and `AGENTS.md` (static/taint analysis, unit/integration harnesses, boundary/encoding/duplicate inputs, property-based and stateful invariant fuzzing, concurrency/ordering/failure injection, differential/lifecycle testing, synthetic multi-step exploit chains, and synthetic mock fallbacks) while keeping production writes, real-fund movement, unauthorized third-party testing, and unapproved production queries gated.
- Pre-populate `research/hypotheses/HYPOTHESIS_TEMPLATE.md` with structured coverage dimensions `C-01` through `C-07` so every new candidate starts with a full-breadth test plan.
- Update `research/architecture.md` to emphasize full-path attack-surface inventorying and immediate local mock fallbacks when external dependencies are restricted.

## 0.3.0 — 2026-11-17

### Changed
- Restructure `SCOPE.md` around a per-activity authorization matrix with stable `AUTH-###` records for source research, local tests/forks, remote non-production tests, production reads, and production writes.
- Require production read grants to identify exact assets, methods, caller identity, data boundary/retention, provider terms, rate/volume limits, and stop conditions; public visibility or generic read-only status no longer implies permission.
- Separate target/bounty eligibility from permission to perform an activity; clarify that user approval, credentials, related deployments, and third-party labels do not expand target scope.
- Clarify that deployed-code, oracle, or third-party testing exclusions still apply when reproducing through a local fork.
- Add append-only scope-change records and make unresolved authorization block only the affected activity.
- Align `AGENTS.md`, `README.md`, PoC guidance, architecture notes, and evidence manifests with the scope authorization model; each run now cites its authorization record and exact limits.

## 0.2.0 — 2026-11-12

### Changed
- Local-first audit architecture: use a short AGENTS.md entrypoint and load only the active candidate's files instead of the full investigation history.
- Introduce research/STATUS.md as the compact cross-session resume checkpoint; reset the reusable research/SESSION_LOG.md to an empty target-audit log, with previous template history retained in Git.
- Split the unbounded research/hypotheses.md document into a compact permanent-ID index plus one dossier per candidate under research/hypotheses/H-###.md.
- Simplify README and retain a dependency-free, script-assisted local workflow without mandatory CI or template-wide tooling.
- Update links in architecture, known issues, PoC and finding/report templates to the per-candidate layout.
- Explicitly preserve standing user audit approval, target-specific remote testing rights, and the production-write prohibition.
- Clarify standing user approval for all otherwise-permitted AI audit work: no redundant per-case permission prompts for source research, public-state reads, local forks, fuzzing, or permitted remote tests.
- Clarify that shared remote testnets/staging require the target owner's program/engagement grant; the template cannot authorize third-party access, and uncertainty about remote testing never blocks meaningful isolated local work.
- Allow ordinary published public-chain read-only queries within provider terms without a blanket written-production-read requirement; continue prohibiting production writes, live-state changes, and real-fund movements.
- Allow broad reproduction by default in isolated local environments and on non-production deployments of the in-scope target, including RPC-backed forks, public/shared target testnets, and test/staging deployments; permit state changes, synthetic role tests, fuzzing, and exploit chains, subject to explicit program limits and provider terms.
- Keep production writes prohibited and production reads separately authorized; require separate authorization only when testing a third-party service or asset itself.
- Replace the per-activity testing authorization matrix with a concise scope record for target identity, explicit program exclusions, special limits, and stop conditions; remove per-method and per-case permission gates.
- Remove the arbitrary three-hypothesis cap; require a code-grounded attack-surface queue and a case-by-case validation coverage plan before closure.
- Add linked program-eligibility and public/local duplicate screening so confirmed behavior is not mistaken for bounty-eligible novelty.
- Clarify that `.env` supports credentials and endpoints for the whole audit workflow, including research services and audit tools as well as target test identities.
- Separate bounty eligibility from novelty/duplicate status and replace ambiguous case `pass`/`fail` labels with evidence-oriented dispositions; require every inventoried attack surface to map to a hypothesis or a documented no-candidate rationale.

## 0.1.0 — 2026-10-15

### Added
- Initial semantic version and immutable tag-based distribution guidance.
- Per-activity scope permissions, hypothesis closure requirements, PoC and evidence-run templates, and a helper for preparing run manifests.
- Blockchain-specific research guidance for recent comparable fund-loss incidents.
- Finding author tracking and a submission report template with source-code context in the root-cause section.
- Production read-only scope capture and an explicit prohibition on production writes and persistent state changes.
