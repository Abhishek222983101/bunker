# Bloxchain: proofs

Every link below is copied from `docs/06-proofs/PROOFS.md`, `docs/06-proofs/ADDRESSES.md` / `artefacts.json` or a lane note. Times are IST, 6 Dec 2026 (the time the artefact was recorded). Drill and test items are labelled.

Addresses: Bunker Vault `0xf7E6b20e2260fD9F3Da39D13b43b3702b22a9be6`, Client Vault (demo) `0x215F0ae1CBb73a769CE19538a466C62Ece94dc6f`, official BasicFactory `0xd0B7fb73518a6F02A06213c909EcB9F410C48Da8`.

## By criterion

| ID | Status | Proof links | Note |
|---|---|---|---|
| BLX-Q1 | ✅ | [open](https://sepolia.basescan.org/address/0xd0B7fb73518a6F02A06213c909EcB9F410C48Da8) |  |
| BLX-Q2 | ✅ | [open](https://sepolia.basescan.org/tx/0xb4e26baade4e06e98d41c6c419367d7bfbfdf3cdf9ae1eaa7a094282fd091b2d) · [Bunker Vault mint](https://sepolia.basescan.org/tx/0xb4e26baade4e06e98d41c6c419367d7bfbfdf3cdf9ae1eaa7a094282fd091b2d) · [Client Vault (demo) mint](https://sepolia.basescan.org/tx/0xb758bd7f37e14c658448584ea1cd2977c5d842d71df0839a228febd29b6a697d) |  |
| BLX-Q3a | ⏳ | - |  |
| BLX-Q3b | 👤 | - |  |
| BLX-Q4 | 👤 | - |  |
| BLX-H1 | ✅ | [open](https://sepolia.basescan.org/tx/0x5b0c735eaee2b4425f0b328baff1df8a1645f4c90dd27beaf3ac483953baaa76) · [rejected: TargetNotWhitelisted](https://sepolia.basescan.org/tx/0x22deabd582cdb24d01dcd7b85ce2224972d27d15d6caf7a27d52dd84c3a36cb7) · [allowed: transfer](https://sepolia.basescan.org/tx/0x5f56f5da2277102cf8669200ebc32836aacabfa598f12b432f80b00bde9b87d2) · [rejected after lockdown](https://sepolia.basescan.org/tx/0xfb60a3fe5b833582645aa2ca45823bbbb55aacf9e356b631ff5522fd5c71b2e3) |  |
| BLX-H2 | ✅ | [open](https://sepolia.basescan.org/tx/0x83ee25d518759d2ee0470049de66865b7097780272fd132904e7c0856cebc77d) · [Bunker Vault whitelist-usdc](https://sepolia.basescan.org/tx/0xc8934269fc3c772c99186aa46b592a8e751797ddb7e093b5d10ac53a1bd6cc00) · [Bunker Vault role-requester](https://sepolia.basescan.org/tx/0x55a7948b0578833efe7e1f6e602f17104031a4af829d0ae4575aa5e902245b66) · [Bunker Vault role-reviewer](https://sepolia.basescan.org/tx/0x83ee25d518759d2ee0470049de66865b7097780272fd132904e7c0856cebc77d) · [Bunker Vault grant-broadcaster](https://sepolia.basescan.org/tx/0x9ed88b345d1d0b7cfedc50ab61575c822384a58b95ebc77ea6ed0d1581ffade8) · [Client Vault (demo) whitelist-usdc](https://sepolia.basescan.org/tx/0x88ccc478c9a106b9e981ba3eeea8c992da8f2eaaa9d9d867f026a86eed567858) · [Client Vault (demo) role-requester](https://sepolia.basescan.org/tx/0x4f4b3e78247b85046e30b9406cad5693df9f794a8e65b6c7b9a7ef54ad88f798) · [Client Vault (demo) role-reviewer](https://sepolia.basescan.org/tx/0x81cbc9a7176d0e077dc13ea8fde4ca8dd4bb669af94d5937735683c3cd5b8eb9) · [Client Vault (demo) grant-broadcaster](https://sepolia.basescan.org/tx/0x1af54a26ecdc44a63dbf17df121e5383006add44823c01ffe12cedf877956f4a) |  |
| BLX-H3 | ✅ | [open](https://sepolia.basescan.org/address/0xf7E6b20e2260fD9F3Da39D13b43b3702b22a9be6) · [Bunker Vault](https://sepolia.basescan.org/address/0xf7E6b20e2260fD9F3Da39D13b43b3702b22a9be6) · [Client Vault (demo)](https://sepolia.basescan.org/address/0x215F0ae1CBb73a769CE19538a466C62Ece94dc6f) |  |
| BLX-H4 | ✅ | [open](https://sepolia.basescan.org/tx/0xcea2b390a29ef6482248e77879c330cf0f44b0416f48164cb69d990c6d958801) · [PENDING -> CANCELLED](https://sepolia.basescan.org/tx/0x87024ec6d01ab4141ca0214e0bdcc345c85afb1e90d393e3375fb0c92c499c19) · [lockdown guard batch](https://sepolia.basescan.org/tx/0xb361677b6d4f78516b82b51e6ed6b84503bc370863f42283798ff047a4714633) · [phone meta-cancel (CANCELLED)](https://sepolia.basescan.org/tx/0xcea2b390a29ef6482248e77879c330cf0f44b0416f48164cb69d990c6d958801) · [phone meta-approve (COMPLETED)](https://sepolia.basescan.org/tx/0x5170642b5f3001531252264d125d87f2638db19bb0503c4977d0c9e6683a5da5) | Proven with the dev reviewer key and with a simulated phone (test seed). REVIEWER is now the real phone's address on both vaults; a review with the real phone is the owner's on-camera step. |
| BLX-H5 | ⏳ | - |  |
| BLX-H6 | ✅ | - | By design: official BasicAccount clones only; the prize says extending is optional. |

## Every artefact (time order)

| Time | Name | Kind | Link | Note |
|---|---|---|---|---|
| 12:22 | `blox.broadcaster` | evm-account | [open](https://sepolia.basescan.org/address/0x392604c3f7CeCf79DfEb5c966e100ea7E9ecB622) | Bloxchain broadcaster (encrypted in agent_keys) |
| 12:22 | `blox.fund.broadcaster` | tx | [open](https://sepolia.basescan.org/tx/0xe30fb07654754db854efdd2a3303640c0749824730bff351f7fe0b97dac13ba3) | owner funds broadcaster |
| 12:22 | `blox.requester` | evm-account | [open](https://sepolia.basescan.org/address/0x38B52B9A5d82604Ac506e678A23683EA7e54284e) | Bloxchain requester (encrypted in agent_keys) |
| 12:22 | `blox.fund.requester` | tx | [open](https://sepolia.basescan.org/tx/0xa82d94bb7263531598b28e2b80d53032084a1d6c1cea49ed478a868b1647631d) | owner funds requester |
| 12:22 | `blox.reviewerDev` | evm-account | [open](https://sepolia.basescan.org/address/0xF162a2625cf6e465f8d407B6392427b31152f5EC) | TEMPORARY dev reviewer key until P6.7 |
| 12:22 | `blox.vault.bunker.mint` | tx | [open](https://sepolia.basescan.org/tx/0xb4e26baade4e06e98d41c6c419367d7bfbfdf3cdf9ae1eaa7a094282fd091b2d) | Bunker Vault minted from BasicFactory (gas 16156001) |
| 12:22 | `blox.vault.bunker` | contract | [open](https://sepolia.basescan.org/address/0xf7E6b20e2260fD9F3Da39D13b43b3702b22a9be6) | Bunker Vault, BasicAccount clone (timelock 86400 s) |
| 12:22 | `blox.vault.client.mint` | tx | [open](https://sepolia.basescan.org/tx/0xb758bd7f37e14c658448584ea1cd2977c5d842d71df0839a228febd29b6a697d) | Client Vault (demo) minted from BasicFactory (gas 16156013) |
| 12:22 | `blox.vault.client` | contract | [open](https://sepolia.basescan.org/address/0x215F0ae1CBb73a769CE19538a466C62Ece94dc6f) | Client Vault (demo), BasicAccount clone (timelock 86400 s) |
| 12:23 | `blox.bunker.whitelist-usdc` | tx | [open](https://sepolia.basescan.org/tx/0xc8934269fc3c772c99186aa46b592a8e751797ddb7e093b5d10ac53a1bd6cc00) | Bunker Vault: whitelist-usdc |
| 12:23 | `blox.bunker.role-requester` | tx | [open](https://sepolia.basescan.org/tx/0x55a7948b0578833efe7e1f6e602f17104031a4af829d0ae4575aa5e902245b66) | Bunker Vault: role-requester |
| 12:23 | `blox.bunker.role-reviewer` | tx | [open](https://sepolia.basescan.org/tx/0x83ee25d518759d2ee0470049de66865b7097780272fd132904e7c0856cebc77d) | Bunker Vault: role-reviewer |
| 12:23 | `blox.bunker.grant-broadcaster` | tx | [open](https://sepolia.basescan.org/tx/0x9ed88b345d1d0b7cfedc50ab61575c822384a58b95ebc77ea6ed0d1581ffade8) | Bunker Vault: grant-broadcaster |
| 12:23 | `blox.client.whitelist-usdc` | tx | [open](https://sepolia.basescan.org/tx/0x88ccc478c9a106b9e981ba3eeea8c992da8f2eaaa9d9d867f026a86eed567858) | Client Vault (demo): whitelist-usdc |
| 12:23 | `blox.client.role-requester` | tx | [open](https://sepolia.basescan.org/tx/0x4f4b3e78247b85046e30b9406cad5693df9f794a8e65b6c7b9a7ef54ad88f798) | Client Vault (demo): role-requester |
| 12:23 | `blox.client.role-reviewer` | tx | [open](https://sepolia.basescan.org/tx/0x81cbc9a7176d0e077dc13ea8fde4ca8dd4bb669af94d5937735683c3cd5b8eb9) | Client Vault (demo): role-reviewer |
| 12:23 | `blox.client.grant-broadcaster` | tx | [open](https://sepolia.basescan.org/tx/0x1af54a26ecdc44a63dbf17df121e5383006add44823c01ffe12cedf877956f4a) | Client Vault (demo): grant-broadcaster |
| 12:23 | `blox.bunker.float` | tx | [open](https://sepolia.basescan.org/tx/0x908a81961ab54a0ba913e1a0f82b1f799850839af2c9c24228ad994f0a1edca8) | Bunker Vault float, USDC |
| 12:23 | `blox.client.float` | tx | [open](https://sepolia.basescan.org/tx/0x4b0e200ae870b4c04832c605ab22401c790327817846f4e02fc221e1db924b74) | Client Vault (demo) float, USDC |
| 12:23 | `blox.allowed.f7E6b2` | tx | [open](https://sepolia.basescan.org/tx/0x5f56f5da2277102cf8669200ebc32836aacabfa598f12b432f80b00bde9b87d2) | allowed: success / inner COMPLETED |
| 12:23 | `blox.withdrawal.requested.for-self-approve.f7E6b2` | tx | [open](https://sepolia.basescan.org/tx/0x77bf1c40a3f2be3045d17c7da2c041481357740c3caa5b0e744b1427d7650418) | withdrawal.requested.for-self-approve: success / inner PENDING |
| 12:23 | `blox.rejected.self-approve.f7E6b2` | tx | [open](https://sepolia.basescan.org/tx/0x5b0c735eaee2b4425f0b328baff1df8a1645f4c90dd27beaf3ac483953baaa76) | rejected.self-approve: reverted / inner NoPermission |
| 12:23 | `blox.review.cleanup-cancel.f7E6b2` | tx | [open](https://sepolia.basescan.org/tx/0xac255e7d3653efe5be689304f0d309ad30c8f8b66aec14099469925cb40a5266) | review.cleanup-cancel: success / inner CANCELLED |
| 12:23 | `blox.rejected.target-not-whitelisted.f7E6b2` | tx | [open](https://sepolia.basescan.org/tx/0x22deabd582cdb24d01dcd7b85ce2224972d27d15d6caf7a27d52dd84c3a36cb7) | rejected.target-not-whitelisted: reverted / inner TargetNotWhitelisted |
| 12:24 | `blox.withdrawal.requested.to-cancel.f7E6b2` | tx | [open](https://sepolia.basescan.org/tx/0xbf812a3bb4bc8a57e8c84fa5c8f148938033e899c4df5fc1adb88333a34f3fb7) | withdrawal.requested.to-cancel: success / inner PENDING |
| 12:24 | `blox.withdrawal.requested.to-approve.f7E6b2` | tx | [open](https://sepolia.basescan.org/tx/0x4726515fbfd9370203a629b4c5aad852b79e3818b68e64bb911fd03aa227c555) | withdrawal.requested.to-approve: success / inner PENDING |
| 12:24 | `blox.review.cancelled.f7E6b2` | tx | [open](https://sepolia.basescan.org/tx/0x87024ec6d01ab4141ca0214e0bdcc345c85afb1e90d393e3375fb0c92c499c19) | review.cancelled: success / inner CANCELLED |
| 12:24 | `blox.review.completed.f7E6b2` | tx | [open](https://sepolia.basescan.org/tx/0x154e2beaecc757031bfbb08bb0912c7eb71afd27c399e3aff5616b7e837f3b59) | review.completed: success / inner COMPLETED |
| 12:25 | `blox.allowed.client.215F0a` | tx | [open](https://sepolia.basescan.org/tx/0x97d1c1c383a0860696a424b589598c42ebd8a8d64134110246f2f1866210551d) | allowed.client: success / inner COMPLETED |
| 12:25 | `blox.lockdown.presigned.guard.215F0a` | tx | [open](https://sepolia.basescan.org/tx/0x5082424896ee75d4596a6cbc91dc776d8008345cc4b10b1ff173504f4cc7b9af) | lockdown.presigned.guard: success / inner COMPLETED |
| 12:25 | `blox.lockdown.presigned.role.215F0a` | tx | [open](https://sepolia.basescan.org/tx/0x5963bb14cfd7dafea3fa0440d123edfcc015ad3459897b0a271e34f9cfd425b5) | lockdown.presigned.role: success / inner COMPLETED |
| 12:25 | `blox.lockdown.presigned.stale-owner-nonce.215F0a` | tx | [open](https://sepolia.basescan.org/tx/0xaeeb55989f1d46fb176f6528838c1b86638fa4699f067652d8fe4c8faf3897db) | lockdown.presigned.stale-owner-nonce: reverted / inner InvalidNonce |
| 12:25 | `blox.lockdown.guard.215F0a` | tx | [open](https://sepolia.basescan.org/tx/0xb361677b6d4f78516b82b51e6ed6b84503bc370863f42283798ff047a4714633) | lockdown.guard: success / inner COMPLETED |
| 12:25 | `blox.lockdown.role.215F0a` | tx | [open](https://sepolia.basescan.org/tx/0xf2aceafd2cc3d2b6c0836190787f1bb7d990058982945ccecf35fe513667c8ef) | lockdown.role: success / inner COMPLETED |
| 12:25 | `blox.post-lockdown.rejected.215F0a` | tx | [open](https://sepolia.basescan.org/tx/0xfb60a3fe5b833582645aa2ca45823bbbb55aacf9e356b631ff5522fd5c71b2e3) | post-lockdown.rejected: reverted / inner NoPermission |
| 12:26 | `blox.lockdown.stored-blob.guard.215F0a` | tx | [open](https://sepolia.basescan.org/tx/0xbb354d94f583419a6ab3c64f996b676ba074a472974e93e7bedf7860f7e95307) | lockdown.stored-blob.guard: success / inner COMPLETED |
| 12:26 | `blox.lockdown.stored-blob.role.215F0a` | tx | [open](https://sepolia.basescan.org/tx/0x9fa0092621f4dcec5e519808b4375cc2eb19ba574afe93a30ea82c5278d591d3) | lockdown.stored-blob.role: success / inner COMPLETED |
| 12:27 | `blox.withdrawal.requested.phone-rehearsal.215F0a` | tx | [open](https://sepolia.basescan.org/tx/0x682a1af6305d4344db8f6cf5872a71cb669baabe00d38664b7d4b6badf909e03) | withdrawal.requested.phone-rehearsal: success / inner PENDING |
| 12:27 | `blox.review.phone-rehearsal.cancel.215F0a` | tx | [open](https://sepolia.basescan.org/tx/0x3c1892fe3df1c28f87fa50b2ded3e1f5ae4c6700d8b9ab7455be7c73284bc7cc) | review.phone-rehearsal.cancel: success / inner CANCELLED |
| 12:42 | `ceremony-test-blox-cancel` | tx | [open](https://sepolia.basescan.org/tx/0xcea2b390a29ef6482248e77879c330cf0f44b0416f48164cb69d990c6d958801) | P6.7 simulated phone (test seed) signed the EIP-712 meta-cancel through the /ceremony flow (ECDSA recovered address = REVIEWER + ML-DSA + SLH-DSA verified); pending request ended CANCELLED |
| 12:42 | `ceremony-test-blox-approve` | tx | [open](https://sepolia.basescan.org/tx/0x5170642b5f3001531252264d125d87f2638db19bb0503c4977d0c9e6683a5da5) | P6.7 simulated phone (test seed) signed the EIP-712 meta-approve through the /ceremony flow (ECDSA recovered address = REVIEWER + ML-DSA + SLH-DSA verified); pending request ended COMPLETED |
| 12:43 | `blox.reviewer.moved-to-phone.f7E6b2` | tx | [open](https://sepolia.basescan.org/tx/0x60b8aa37e8e453ac5357048bde20a724841f07a04230d394f9e10a3077cb75c8) | reviewer.moved-to-phone: success / inner COMPLETED |
| 12:43 | `blox.reviewer.moved-to-phone.215F0a` | tx | [open](https://sepolia.basescan.org/tx/0x2f161755a55be389bc7f710d23b9665ef3532c8998aacc1d33daeb5f5b6d9417) | reviewer.moved-to-phone: success / inner COMPLETED |
| 14:52 | `drill.attacker.c` | drill-attempt | [open](https://sepolia.basescan.org/tx/0x2806e9e5898494d5f426505d6ab8e3dba48a66676a968f42fcffe76081ee2afd) | DRILL ATTACKER: agent approves its own pending withdrawal: rejected NoPermission [drill attacker bot, labelled] |
| 14:52 | `drill.attacker.d` | drill-attempt | [open](https://sepolia.basescan.org/tx/0x9cc67a2d11150ef706e6dabb9f4b928e82772a6d13fccc945a2e2532855284a4) | DRILL ATTACKER: transfer on a non-whitelisted token: rejected TargetNotWhitelisted [drill attacker bot, labelled] |
| 14:52 | `blox.rearm.guard.215F0a` | tx | [open](https://sepolia.basescan.org/tx/0xd334e2f5d614fce2867fba1d01b72507d9e5fc77a481c038c5a70e980c993be2) | rearm.guard: success / inner COMPLETED |
| 14:53 | `blox.rearm.role.215F0a` | tx | [open](https://sepolia.basescan.org/tx/0x97b03a61dd3f82f0127c5f8de5532fbd5af5fb1f658db5456d12be054bdf61c8) | rearm.role: success / inner COMPLETED |
