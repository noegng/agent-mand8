# Friction with Hedera / ENS tooling (for DX feedback)

One line per friction: date, tool, what got stuck, workaround.

- 2026-12-03, Hedera testnet: Hashio's precheck reserves gas limit × 1,750 gwei. An account with 10 HBAR (faucet) cannot deploy an OpenZeppelin Governor, which needs 9.3 HBAR reserved. Workaround: top the account up to about 40 HBAR.
- 2026-12-03, mirror node: `/contracts/{id}/results/logs?topic0=…` returns 400 without a `timestamp` range. Workaround: read all the contract's logs and filter locally (acceptable for a demo Governor).
- 2026-12-03, public Sepolia RPC (publicnode): a lagging node returns null right after an ENS write. Workaround: read again after a few seconds.
- 2026-12-03, ENSv2 docs: the eth-registrar page lists the mainnet USDC and DAI addresses, while the Sepolia deployments page lists MockUSDC. The Sepolia registrar accepts MockUSDC and Circle's Sepolia USDC (checked with `getRegisterPrice`).
- 2026-12-04, HCS: messages over 1,024 bytes are split into chunks, and the mirror node returns each chunk separately (`chunk_info`). Readers must reassemble them by `initial_transaction_id`.
