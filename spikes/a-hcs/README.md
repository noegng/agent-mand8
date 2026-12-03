# Mesure HCS sur Hedera testnet

Depuis ce dossier, lancer `npm ci`, puis `node --env-file=/chemin/vers/.env probe.mjs` avec Node 22+. Le fichier local fournit HEDERA_EVM_ADDRESS et HEDERA_PRIVATE_KEY pour un compte ECDSA alimenté en HBAR de test. Chaque lancement crée un topic et envoie un message distinct.

Le programme affiche les identifiants des transactions et vérifie le contenu exact à la séquence confirmée. Le délai affiché commence à la réception du reçu de consensus et se termine à la lecture par le mirror node. Reporter les liens HashScan des transactions confirmées dans docs/PROOF.md.
