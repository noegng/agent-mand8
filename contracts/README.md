# Contracts (Dev A)

`src/Mandates.sol` contains two contracts:
- `MandateToken`: ERC20Votes without decimals, with a clock in seconds;
- `MandateGovernor`: OpenZeppelin 5.0.2, voting delay and period set at deployment, symbolic quorum.

The same token carries the holders' votes (60 and 40) and the treasury held by the Governor (100,000). Only the vote matters for the demo; executing the allocation is out of scope.

```sh
git clone --depth 1 --branch v5.0.2 https://github.com/OpenZeppelin/openzeppelin-contracts lib/openzeppelin-contracts
forge test -vv
```

The test reuses the `spikes/a-governor` spike:
- two delegates vote in opposite directions with 60 and 40 votes;
- a redelegation after the snapshot does not change the first ballot;
- the second ballot gives 100 votes to the new delegate.

Deployment and bootstrap on Hedera testnet go through `scripts/`.
