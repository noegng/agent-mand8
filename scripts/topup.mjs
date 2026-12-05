// Tops up both delegates with test HBAR from the demo holder (docs/operations.md, recovery). Hedera testnet only.
//
//   node --env-file=/path/to/.env topup.mjs [hbar per delegate, default 25]
//
// The .env must hold the demo holder's key (checked against deployments/testnet.json). A vote costs about 0.15 HBAR;
// the backend pauses the agents below AM_MIN_DELEGATE_HBAR (2) and resumes them within a minute of a top-up.
import { TransferTransaction, Hbar } from "@hashgraph/sdk";
import { accountId, ecdsaKey, hederaClient, loadJson, DEPLOYMENT_FILE } from "./lib.mjs";

const amount = Number(process.argv[2] ?? 25);
if (!(amount > 0 && amount <= 100)) throw new Error("amount per delegate must be between 0 and 100 HBAR");
const d = await loadJson(DEPLOYMENT_FILE, null);
if (process.env.HEDERA_EVM_ADDRESS?.toLowerCase() !== d.holder) throw new Error("the .env account is not the demo holder of deployments/testnet.json");

const from = await accountId(process.env.HEDERA_EVM_ADDRESS);
const client = hederaClient(from, ecdsaKey(process.env.HEDERA_PRIVATE_KEY));
const tx = new TransferTransaction().addHbarTransfer(from, new Hbar(-amount * d.delegates.length));
for (const delegate of d.delegates) tx.addHbarTransfer(delegate.accountId, new Hbar(amount));
const response = await tx.execute(client);
const receipt = await response.getReceipt(client);
console.log(receipt.status.toString(), `https://hashscan.io/testnet/transaction/${response.transactionId.toString()}`,
  d.delegates.map(x => `${x.name} ${x.accountId} +${amount} HBAR`).join(", "));
client.close();
