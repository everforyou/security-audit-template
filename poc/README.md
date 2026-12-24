# Isolated reproductions

Keep each hypothesis's code and static reproduction instructions in `poc/H-###/`. Use descriptive filenames for separate cases; use synthetic fixtures where possible. Put helpers shared by hypotheses in this target's `poc/shared/` directory and reference them instead of duplicating code. Keep generated output in that attempt's evidence run folder, never beside or over the PoC source.

For a new hypothesis, copy `POC_README_TEMPLATE.md` to `poc/H-###/README.md` and adapt it. Put each separate case in its own clearly named file or test, while keeping shared synthetic fixtures in that hypothesis folder.

Each `poc/H-###/README.md` should document:

- Linked hypothesis ID and a short purpose statement.
- Required target version, setup, dependencies, and test identities by role (never credentials).
- Coverage-plan case IDs, conditions covered, and expected result for each.
- A copyable invocation using placeholders or named environment variables for secrets; never put secret values in documentation.
- Synthetic fixture setup and cleanup/rollback steps.
- Known limitations and the `SCOPE.md` authorization record ID used. For production reads or remote active tests, identify the exact permission row and its asset, methods/actions, identity, data boundary, provider terms/limits, and stop conditions. No redundant per-case user approval is needed once that permission is verified.

Create each run record with `scripts/new-evidence-run.sh H-###` before the attempt. Record the exact invocation, tested version, observed result, and tool/runtime versions in its new `evidence/H-###/runs/<UTC-run-id>/manifest.yaml`. The PoC README describes how to run it; the manifest is the canonical record of what happened in a specific run. The helper only prepares a local folder and never executes tests.

For any PoC that can send network traffic, require the target to match the in-scope target and cite the applicable `SCOPE.md` authorization record. Do not make a reusable harness default to an arbitrary host or scan target. Local-only PoCs should not make implicit network requests; document and disable or mock remote dependencies unless the exact remote activity is permitted. Production reads require an explicit record for the exact address/resource, query method, identity, retained data, and provider/rate limit. Permission to read public state is not permission to actively probe a production target or RPC provider.

## Recommended local testing techniques (AUTH-002)

Go beyond a single happy-path exploit script so bugs are not missed:

- **Static and taint analysis:** Linters, AST queries, compiler warnings, and manual source-to-sink tracing.
- **Dynamic unit/integration harnesses:** Clean-state tests with explicit control cases proving the target code ran.
- **Property-based & stateful invariant fuzzing:** Multi-transaction/multi-request sequences testing core invariants.
- **Boundary, encoding & duplicate testing:** Zero/max, overflow, rounding, normalization, and replay inputs.
- **Concurrency & failure injection:** Parallel calls, out-of-order messages, retries, timeouts, and partial rollbacks.
- **Differential & upgrade testing:** Comparing old/new versions, roles, and feature flags.
- **Multi-step exploit chains:** Combining subtle bugs across components to test end-to-end impact.
- **Synthetic local mocks:** Stand in faithfully for excluded or third-party dependencies so local testing never stalls.
