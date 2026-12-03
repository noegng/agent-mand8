# Frictions avec les outils Hedera / ENS (pour le feedback DX)

Une ligne par friction : date, outil, ce qui a coincé, contournement.

- 2026-12-03, Hedera testnet : le precheck de Hashio réserve gas limit × 1 750 gwei. Un compte à 10 HBAR (faucet) ne peut pas déployer un Governor OpenZeppelin, qui demande 9,3 HBAR réservés. Contournement : recharger le compte à environ 40 HBAR.
- 2026-12-03, mirror node : `/contracts/{id}/results/logs?topic0=…` répond 400 sans plage `timestamp`. Contournement : lire tous les logs du contrat et filtrer localement (acceptable pour un Governor de démo).
- 2026-12-03, RPC public Sepolia (publicnode) : un nœud en retard renvoie null juste après une écriture ENS. Contournement : relire après quelques secondes.
- 2026-12-03, docs ENSv2 : la page eth-registrar liste les adresses USDC et DAI du mainnet, alors que la page de déploiement Sepolia indique MockUSDC. Le registrar Sepolia accepte MockUSDC et le USDC Circle Sepolia (vérifié par `getRegisterPrice`).
