# Testnet scripts (Dev A)

Hedera testnet and Sepolia only. The `.env` (outside git) provides `HEDERA_PRIVATE_KEY` and `HEDERA_EVM_ADDRESS`, a funded ECDSA test account (about 30 HBAR for a full bootstrap).

```sh
npm ci && (cd ../contracts && forge build)
node --env-file=/path/to/.env bootstrap.mjs   # accounts, token, Governor, topics, mandates, report, delegations
node --env-file=/path/to/.env ens.mjs         # ENS names of the delegates (Sepolia), from the deployment
node --env-file=/path/to/.env propose.mjs     # opens a ballot: commit 30,000 of 100,000
node propose.mjs --as holder2 [amount]        # same, proposed by the second holder (key from state/testnet.json, no .env)
node --env-file=/path/to/.env smoke-vote.mjs reserve <proposalId> [--diverge]   # smoke vote without a model
node --env-file=/path/to/.env delegate.mjs <reserve|growth>   # the holder moves her 60 votes
```

- `bootstrap.mjs` can be rerun: each successful step is recorded in `state/testnet.json` and skipped afterwards. That file holds the generated keys of the delegates and of the second holder. It is ignored by git; never share it. To start from scratch, move it elsewhere.
- The script writes `deployments/testnet.json`, which only holds public addresses: token, Governor, delegates, topics and ENS names. The verifier and the web app read it.
- `ens.mjs` rewrites, on the resolver of `mandate-delegates.eth`:
  - for each delegate: its Hedera address (coinType `0x80000128`), its `agent-context` and its `hedera-mandate-topic`;
  - on the parent name: `hedera-governor`, `hedera-report-topic` and `hedera-beneficiaries` (the only address allowed to receive a treasury transfer).

  It then reads everything back through the Universal Resolver.

- `smoke-vote.mjs` replaces the agent for tests: `packages/mandate` decides, the rationale is published on the delegate's topic, then `castVoteWithReason` cites it. With `--diverge`, the script votes against the rule and the explanation starts with "INJECTED DIVERGENT EXAMPLE".
- **Demo starting state**: the holder delegates to Reserve. After rehearsing scene 5, return to this state with `delegate.mjs reserve`.
- `smoke-vote.mjs` waits for the ballot to open (end of the voting delay) and reuses a rationale already published for that ballot instead of publishing a second one.
- HCS messages over 1,024 bytes are split into chunks. The readers (`scripts/lib.mjs`, the verifier) reassemble them by `initial_transaction_id`; the reference is the first chunk's sequence number.
