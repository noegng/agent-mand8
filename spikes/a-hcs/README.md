# HCS measurement on Hedera testnet

From this folder, run `npm ci`, then `node --env-file=/path/to/.env probe.mjs` with Node 22+. The local file provides HEDERA_EVM_ADDRESS and HEDERA_PRIVATE_KEY for an ECDSA account funded with test HBAR. Each run creates a topic and sends a distinct message.

The program prints the transaction IDs and checks the exact content at the confirmed sequence number. The displayed delay starts when the consensus receipt arrives and ends when the mirror node returns the message. Record the HashScan links of the confirmed transactions in docs/PROOF.md.
