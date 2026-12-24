# Architecture and attack surface

- Target version / commit: TODO
- Entry points and externally reachable interfaces: TODO
- Data flow and sensitive assets: TODO
- Identity, authentication, authorization, and privileged roles: TODO
- Trust boundaries and external dependencies: TODO
- Security invariants / expected properties: TODO
- Actual build and test workflow: TODO

## Attack-surface and test-condition inventory

Inventory material components and reachable operations before finalizing the hypothesis queue. Link each item to source/configuration and at least one permanent H-### dossier in research/hypotheses/, or document why inspection found no concrete security hypothesis for it. Do not leave material components unreviewed; record each remaining gap with its next action.

| Component / operation | Entry point and attacker-controlled inputs | Roles and trust boundary | Sensitive asset / invariant | Relevant state, configuration, or version conditions | Available test environments and exact setup | Candidate IDs / open gap |
|---|---|---|---|---|---|---|
| TODO | TODO | TODO | TODO | TODO | TODO | TODO |

Inventory every reachable code path, parser, state transition, privilege transition, external call, upgrade/init hook, and potential cross-component chain. Consider all applicable local builds/tests, static/taint analysis, unit/integration harnesses, property-based & stateful invariant fuzzing, differential tests, concurrency/failure injection, emulators, offline or RPC-backed forks, private/shared target testnets, and staging deployments. The workspace owner grants standing approval (`AUTH-002`) for **all non-destructive local testing techniques** on the exact in-scope target source, subject to program exclusions. An RPC-backed fork also depends on provider terms and the program's rules for deployed code, oracles, and third-party dependencies; if a dependency is excluded, immediately stand in with a synthetic local mock so testing never stalls. Production reads require a completed exact-query permission record in `SCOPE.md`. Use remote shared testnet/staging only when the current program or engagement permits that asset and activity, then use the full authorized breadth without redundant per-case prompts.
