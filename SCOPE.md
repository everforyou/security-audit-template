# Engagement scope and authorization record

Complete this file for **one target**. It is the only source of truth for target identity, applicable rules, exclusions, remote permissions, operational limits, and user-granted exceptions. Keep the source and date for every permission claim. A blank, `TODO`, inferred, or stale entry is not authorization.

## Engagement and authoritative sources

- Target owner / project: TODO
- Engagement type (public bounty / client audit / own project / other): TODO
- Official program, written agreement, or owner authorization: TODO
- Scope, rules, platform, disclosure, and resource URLs: TODO
- Sources checked and date/time (UTC): TODO
- Rules version, update date, commit, or saved snapshot: TODO
- Submission channel, proof requirements, and report format: TODO
- Confidentiality, embargo, and disclosure conditions: TODO
- Severity rubric and eligible impacts: TODO
- Program-known issues, prior audits, and duplicate/root-sharing rules: TODO
- Scope record status (`verified`, `partial`, or `pending`): TODO

Recheck sources before remote testing and before report submission. Record material changes below; keep old entries so a later reviewer can see what permission applied to each attempt.

## Exact target identity and eligibility

- In-scope project, product, repository, package, service, or asset family: TODO
- Exact repository/source/artifact and full commit, version, digest, or build ID: TODO
- Exact deployment identities (domain, IP, chain ID, contract address, account, environment, or resource ID): TODO / not applicable
- Target-controlled components and interfaces: TODO
- Dependencies and third-party components: TODO
- Security boundaries and protected assets: TODO
- Intended attacker capabilities and trust assumptions: TODO
- Eligible impacts and severity mapping: TODO
- Proof of concept required and accepted environments: TODO
- Assets or findings whose eligibility is uncertain: TODO; keep eligibility pending

Authorization and bounty eligibility are separate decisions. A user may authorize a read or local test without making an asset bounty-eligible. A listed asset or public address does not, by itself, authorize every method, environment, identity, or data query. Do not infer target ownership or scope from a third-party integration, address label, credential, or deployment coincidence.

## Exclusions and stop conditions

- Explicitly excluded assets, roles, methods, impacts, token/configuration classes, and report roots: TODO
- Known accepted risks, public issues, and program-withheld roots: TODO
- Testing restrictions (for example deployed-code, oracle, third-party, denial-of-service, or account limits): TODO / none only after checking
- Stop conditions, cleanup/rollback expectations, and incident contact: TODO
- Data that must not be accessed or retained: TODO

Apply each restriction at its full stated breadth. If one activity is excluded or ambiguous, hold that activity only and continue independent source review, local work, and other permitted cases. Do not reinterpret a prohibition as permission because the same behavior can be reproduced in a fork.

## Authorization model

The workspace owner gives standing approval to conduct the audit **within the permissions recorded here and the target program's or engagement's rules**. This avoids redundant per-case prompts after a permission is established. It does not grant access to a third-party target, override a program rule, authorize production mutation, or make a target eligible for a bounty.

Use the broadest testing scope that the controlling sources actually authorize. Do not add narrower limits of your own. Equally, do not fill gaps by inference: name the asset, activity, identity, data boundary, and operational limit needed for that activity. A credential is not permission. A permission for one asset or method does not extend to a related contract, service, provider, or endpoint.

Use these status values in the activity matrix:

- `allowed` — the controlling source positively permits the named activity under recorded conditions.
- `conditional` — allowed only after the listed condition is met; do not act before then.
- `pending` — permission, identity, limit, or rule is unresolved; do not perform that activity yet.
- `prohibited` — the controlling source excludes the activity or this template forbids it.
- `not applicable` — explain why the activity does not apply to this target.

### Activity authorization matrix

Give each permission a stable record ID (`AUTH-001`, `AUTH-002`, ...). Runs must cite the relevant ID. Add a separate row when the asset, environment, identity, method, data, or limit differs.

| ID | Activity and environment | Status | Exact asset, version, and endpoint | Allowed methods/actions and identity | Data boundary, rate/volume limits, stop/cleanup | Controlling source and checked date |
| --- | --- | --- | --- | --- | --- | --- |
| AUTH-001 | Public program/source/document research | `allowed` for publicly available material under applicable site/service terms; no active probing | TODO | Read named public materials, advisories, CVEs, prior audits, and comparable incidents | Do not collect private/user data; respect provider/site limits | Official source URLs and checked date: TODO |
| AUTH-002 | Full-spectrum offline source review, builds, and isolated local tests | `allowed` — workspace-owner standing approval covers all local non-destructive testing techniques on the exact in-scope target source/artifact unless program rules explicitly exclude a code path or method | TODO | Static/taint analysis, unit/integration, property-based & stateful invariant fuzzing, symbolic execution, differential/mutation tests, boundary/encoding/duplicate inputs, concurrency/race/ordering tests, synthetic multi-step exploit chains; synthetic roles/assets only | Isolated local execution; no external requests unless separately listed; mock excluded dependencies; no production state change | Workspace-owner standing approval plus current program rules: TODO |
| AUTH-003 | Local fork, emulator, or local network backed by a remote data provider | `conditional` — once program rules for deployed code/oracles/third-party deps and provider terms are confirmed, run full local fuzzing, state overrides, invariant tests, and multi-step chains with no per-case prompts | TODO | Full local fork/simulator methods and synthetic local identities; fall back to local mocks for any excluded dependency | Provider/rate/block/data limits and cleanup: TODO | Program source and provider terms checked: TODO |
| AUTH-004 | Target-operated public/shared testnet or staging | `conditional` — once verified in-scope under current program/engagement rules, use the **full authorized testing breadth** (functional, edge-case, multi-role, fuzzing, synthetic chains) without redundant per-test grants | TODO | Record all permitted methods/actions and test identities: TODO | Record explicit program limits, data boundary, cleanup: TODO | TODO |
| AUTH-005 | Production read-only queries | **pending until the read grant below is complete** | TODO | TODO | TODO | TODO |
| AUTH-006 | Active security testing/probing of production, including non-mutating probes, fuzzing, or exploit sequences | **pending unless the controlling program and written target-owner authorization name the exact activity** | TODO | TODO | TODO | TODO |
| AUTH-007 | Production writes, transactions, real-fund movement, or persistent state changes | **prohibited** | Any production target | None | Never perform | This template and engagement rules |
| AUTH-008 | Active testing of third-party services/contracts/assets | **pending unless separately authorized** | TODO | TODO | TODO | Separate owner/program authorization required |

### Maximum-depth local testing techniques (enabled under AUTH-002)

Unless explicitly excluded by the target's controlling program rules, apply **every relevant technique** locally against unmodified baseline source in `target/` (using synthetic identities/assets and mocks for restricted external dependencies):

- **Static and dataflow review:** Entry points, caller authorization, trust boundaries, tainted sinks, parsers, cryptography, deserialization, and configuration defaults.
- **Unit and integration harnesses:** Direct reproduction of target code paths with positive and negative control cases proving harness reachability.
- **Boundary, encoding, and duplicate inputs:** Empty, zero, max/min, overflow/underflow, rounding, Unicode/normalization, path/URL parsing, and duplicate/replayed identifiers.
- **Property-based and stateful invariant fuzzing:** Long-sequence randomized state transitions checking conservation, access-control, monotonicity, and isolation invariants.
- **Concurrency, ordering, and failure injection:** Reentrancy, race conditions, out-of-order delivery, retries, timeouts, partial writes, and rollback behavior.
- **Differential and lifecycle testing:** Comparing behavior across roles, configurations, upgrades, initialization states, feature flags, and compiler/dependency versions.
- **Multi-step exploit chains:** Combining low-severity behaviors, cross-component state leaks, or ordering flaws into realistic end-to-end security-boundary violations.
- **Synthetic mock fallbacks:** When a deployed dependency, oracle, or third-party service cannot be called directly, reproduce the target's handling locally with faithful synthetic mocks.

### Local source work and forks

- Isolated local testing may proceed against the exact in-scope target source or authorized artifact when the current engagement rules do not exclude it. Use synthetic identities/assets, keep the upstream baseline unchanged under `target/`, and put experiments under `poc/` or `scripts/`.
- Record whether the local case uses source built locally, deployed runtime bytecode, or a fork of live state. A rule prohibiting deployed-code, oracle, or third-party testing applies to the fork too unless the rule explicitly says otherwise. A local harness must not silently make a prohibited dependency the test target; use local mocks where needed.
- RPC-backed forks still use an external provider. Record its terms, applicable method/rate limits, block/tag, and any data retained. Do not probe or stress the provider.
- If the source/artifact or environment is missing, mark only that case pending/blocked and continue other authorized work.

### Production read-only authorization — complete for every grant

Production reads are **not authorized by general audit approval alone**. Before each class of production query, record a grant in the matrix and complete the relevant details here. Use exact values; “public state,” “read-only,” or “all getters” is not sufficiently specific.

- Authorization record ID: TODO
- Grantor and written authorization reference/date: TODO
- Chain, domain, provider, or production environment: TODO
- Exact target addresses/resources and why each is in scope for this read: TODO
- Exact RPC methods, contract functions/signatures, event names/topics, storage slots, and block/tag/range: TODO
- Caller/from identity and role (use anonymous/zero address where appropriate): TODO
- Exact fields to retain and fields to discard: TODO
- Explicitly prohibited data (balances, positions, histories, private/customer records, prices, quotes, or other): TODO
- Provider terms URL and published per-method request/rate/concurrency/range limits: TODO
- Planned request count/rate and stop condition if a limit/error is reached: TODO
- Source and date establishing target identity and applicable scope: TODO

Query only the named assets and methods. Do not add a second method to discover a first method's result unless that method is separately listed. Do not retain real user data. If the provider publishes no applicable rate limit or its terms are unclear, hold reads through that provider until a compliant source or clarified limit is recorded.

This read grant does not authorize active security probing, fuzzing, exploit simulation, transaction submission, state overrides, or calls to third-party/oracle contracts unless a separate activity record expressly permits them and the current program allows them.

### Remote non-production authorization — complete for every environment

- Authorization record ID: TODO
- Current program rule or written target-owner grant permitting active tests: TODO
- Exact testnet/staging/shared target, chain/domain, version, and setup: TODO
- Permitted methods, test actions, roles, accounts, and synthetic-data boundaries: TODO
- Request/gas/volume limits, concurrency, schedule, and provider terms: TODO
- State reset, cleanup/rollback, stop conditions, and incident contact: TODO
- Explicitly excluded routes, providers, third-party systems, or user data: TODO

Confirm that a remote testnet or staging environment is the exact in-scope target and that the current rules permit the activity. Apply the full scope the program allows; do not require an extra per-test or per-method grant when the current program already authorizes it. A shared service or third-party asset outside that target scope still needs its own explicit authorization. Once the scope is confirmed and recorded, proceed within it without asking for approval for each test case.

### User-granted exceptions and scope changes

Record each later user grant or scope change as an append-only entry. A grant must name the exact target/asset, activity/methods, identity, data boundary, environment, limits, duration or query count, and any provider terms needed. Do not silently replace an older grant. User authorization cannot override a bounty exclusion, third-party boundary, provider terms, or the production-write prohibition.

| Date/time UTC | Grantor/source | Exact asset and activity | Identity and data boundary | Limits/expiry | Added record ID | Effect on prior record |
| --- | --- | --- | --- | --- | --- | --- |
| TODO | TODO | TODO | TODO | TODO | TODO | TODO |

## Prior work and session references

- Relevant audits, advisories, comparable incidents, and source/date: TODO
- Existing issue tracker, mitigations, and program known issues: TODO
- Current audit checkpoint: [research/STATUS.md](research/STATUS.md)
- Historical audit sessions: [research/SESSION_LOG.md](research/SESSION_LOG.md)
