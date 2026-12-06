# Bloxchain feedback (pointer)

The canonical file is the repo-root `FEEDBACK.md` (the prize requires that location): [`../../../FEEDBACK.md`](../../../FEEDBACK.md). It has 16 items with BaseScan evidence, "What worked well" and "Asks".

Top 3 items:
1. **Pre-signed lockdown (item 11):** the docs and SDK README say a request-and-approve signature carries `txId == txCounter`. In `@bloxchain/contracts` 2.0.0 it carries `txId = 0`, so it is bound to the owner nonce and the deadline. [Mined `InvalidNonce`](https://sepolia.basescan.org/tx/0xaeeb55989f1d46fb176f6528838c1b86638fa4699f067652d8fe4c8faf3897db).
2. **Gating by target and selector only (item 2):** `USDC.transfer` to anyone is one rule; routine and withdrawal cannot be told apart. We bound loss with a small float.
3. **Strict simulation hides reverts (item 3):** a rejected action gets no BaseScan link unless `simulationMode: 'skip'` is set. [NoPermission](https://sepolia.basescan.org/tx/0x5b0c735eaee2b4425f0b328baff1df8a1645f4c90dd27beaf3ac483953baaa76), [TargetNotWhitelisted](https://sepolia.basescan.org/tx/0x22deabd582cdb24d01dcd7b85ce2224972d27d15d6caf7a27d52dd84c3a36cb7).

Also: the drill fired the lockdown and the attacker bot got `NoPermission` and `TargetNotWhitelisted` again ([c](https://sepolia.basescan.org/tx/0x2806e9e5898494d5f426505d6ab8e3dba48a66676a968f42fcffe76081ee2afd), [d](https://sepolia.basescan.org/tx/0x9cc67a2d11150ef706e6dabb9f4b928e82772a6d13fccc945a2e2532855284a4)).

Form: Bloxchain Builder Feedback Form ⬜ to complete (https://forms.gle/DKkTisEkeEeh7nay7)
