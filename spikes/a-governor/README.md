# Dev A spike — weight at snapshot and vote receipt

With Foundry, Solidity 0.8.24 and OpenZeppelin Contracts 5.0.2, from this folder:

```sh
git clone --depth 1 --branch v5.0.2 https://github.com/OpenZeppelin/openzeppelin-contracts lib/openzeppelin-contracts
forge test --root . -vv
```

The test deploys the token and the Governor locally. The two delegates keep 60 and 40 votes on the first ballot, even if the holder of the 60 votes changes delegate after the snapshot and before the votes. The second ballot gives 100 votes to the new delegate. The assertions cover the emitter of the VoteCast log, the voter, the proposal ID, the support, the weight, the reason and hasVoted.

This prototype uses a clock in seconds to make matching with HCS easier. HCS has nanosecond precision. The convention for a mandate published during the snapshot second was later fixed in `docs/interfaces.md` (strictly before the snapshot second). The proposal is only used to test the vote; its execution and the treasury funding are outside the scenario.

## Network run (Hedera testnet)

From this folder, compile with the Forge command above, then run `npm ci`. With a funded **test** account and its local HEDERA_PRIVATE_KEY / HEDERA_EVM_ADDRESS file, run `node --env-file=/path/to/.env testnet.mjs`. One run deploys two fresh contracts and sends three transactions (delegation, proposal and vote). It prints the links before waiting for the receipts. The final check compares the VoteCast read back from the mirror with the five expected fields.

If only the read-back failed, run `node mirror-vote.mjs GOVERNOR_ADDRESS VOTE_TX_HASH` to find the vote already sent. The full runner creates a new experiment on every invocation.
