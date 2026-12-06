// SPDX-License-Identifier: MPL-2.0
pragma solidity 0.8.35;

import "@bloxchain/contracts/account/BasicAccount.sol";
import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";

/**
 * @title BunkerAccount
 * @dev Extends the official BasicAccount (inherited, not forked) with two things the vault was missing:
 *  1. ERC-1271 `isValidSignature`, valid when the hash is signed by the account OWNER. ENSIP-28 account
 *     consent needs this for contract accounts (FEEDBACK item 9).
 *  2. `pqCommitment`: a bytes32 commitment to the owner's post-quantum public keys
 *     (sha256(pk_ml_dsa_65 || pk_slh_dsa_128s), the same value Bunker publishes as ENS `pq.key`).
 *
 * Deployment: BasicAccount's constructor disables initializers, so this contract is a CLONE SOURCE, exactly
 * like BasicAccount. Deploy it once, give it to the official `BasicFactory(implementation)` constructor, then
 * `cloneBlox(owner, broadcaster, recovery, timelock)`; the factory initialises the clone.
 *
 * pqCommitment rules (tighten-only, as far as a single-owner contract can be):
 *  - only the current OWNER can set it (msg.sender == owner());
 *  - it can never be cleared to zero, so a commitment, once made, cannot be loosened away;
 *  - every change emits `PqCommitmentSet(old, new)` so a watcher sees a rotation.
 * Limit: this is a direct owner-only path, so it skips the Bloxchain timelock. Routing it through the
 * governed meta-tx path would need a registered function schema (not done here).
 */
contract BunkerAccount is BasicAccount {
    /// @dev ERC-1271 magic value, bytes4(keccak256("isValidSignature(bytes32,bytes)")).
    bytes4 private constant ERC1271_MAGIC = 0x1626ba7e;
    bytes4 private constant ERC1271_FAIL = 0xffffffff;

    /// @notice Commitment to the owner's post-quantum public keys (zero until set).
    bytes32 public pqCommitment;

    /// @notice Emitted when the owner sets or rotates the commitment.
    event PqCommitmentSet(bytes32 indexed previous, bytes32 indexed current, address indexed by);

    error NotOwner(address caller);
    error ZeroCommitment();

    /// @notice ERC-1271: returns 0x1626ba7e when `signature` is the owner's ECDSA signature over `hash`.
    function isValidSignature(bytes32 hash, bytes calldata signature) external view returns (bytes4) {
        (address signer, ECDSA.RecoverError err, ) = ECDSA.tryRecover(hash, signature);
        if (err == ECDSA.RecoverError.NoError && signer != address(0) && signer == owner()) {
            return ERC1271_MAGIC;
        }
        return ERC1271_FAIL;
    }

    /// @notice Owner-only. Sets or rotates the PQ commitment; zero is rejected.
    function setPqCommitment(bytes32 commitment) external {
        if (msg.sender != owner()) revert NotOwner(msg.sender);
        if (commitment == bytes32(0)) revert ZeroCommitment();
        emit PqCommitmentSet(pqCommitment, commitment, msg.sender);
        pqCommitment = commitment;
    }
}
