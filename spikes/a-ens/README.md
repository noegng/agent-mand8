# Dev A spike: ENS names for the delegates (ENSv2, Sepolia)

The script registers a parent name `<label>.eth` on ENSv2 Sepolia. Fees (8 MockUSDC per year) are paid in MockUSDC, which anyone can mint. The name's resolver is a Permissioned Resolver deployed by the VerifiableFactory.

Two delegates are published as subnames: `reserve.<label>.eth` and `growth.<label>.eth`. The parent's resolver holds their records, resolved through ENSIP-10:
- the EVM address for Hedera testnet (ENSIP-11 coinType `0x80000128`, chain 296);
- the Ethereum address (coinType 60);
- `agent-context` (ENSIP-26, draft);
- `hedera-mandate-topic`, the HCS topic of the mandates.

Reading goes through viem's Universal Resolver, with no hard-coded address on the read side.

```sh
npm ci
DRY=1 node --env-file=/path/to/.env register.mjs mandate-delegates   # simulation, no ETH
node --env-file=/path/to/.env register.mjs mandate-delegates         # writes to Sepolia
```

The account needs a little Sepolia ETH for gas. It sends 7 transactions: resolver, mint, approve, commit, register (60 s after the commit), then a multicall of 8 records. `read.mjs <label>` checks, read-only, the availability, price and resolution of a test name.

Sources: docs.ens.domains/ensv2 (tutorial-app-developers, subnames, eth-registrar, permissioned-resolver, verifiable-factory), /learn/deployments (Sepolia addresses), /ensip/11, /ensip/26.
