// Point d'entrée navigateur du vérificateur (docs/interfaces.md, « Déploiement »). Sans Node ni serveur :
// le navigateur du visiteur lit lui-même ENS (Sepolia), HCS et le Governor (mirror Hedera), puis recalcule les verdicts.
//
//   import { loadDirectory, loadVerdicts, loadMandates } from ".../apps/verifier/src/browser.ts";
//
// Erreurs : BadRequest (identifiants invalides), NotFound (Governor ou proposition inconnus),
// SourceUnavailable (mirror ou RPC indisponible : proposer de réessayer), dont DirectoryIncomplete (annuaire ENS
// incomplet : même traitement, le message nomme l'enregistrement manquant).
export {
  configure, loadDirectory, loadVerdicts, loadMandates, BadRequest, NotFound, SourceUnavailable, DirectoryIncomplete,
  DEFAULT_PARENT, DEFAULT_LABELS,
  type Directory, type Delegate, type DelegateVerdict, type DelegateMandate,
} from "./api.ts";
