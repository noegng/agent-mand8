// Point d'entrée du back (Dev A, Railway) : docs/interfaces.md, « Agents (Dev B → back) ».
//
//   import { startDelegates } from "../../agent/src/main.ts";
//   const agents = startDelegates({ governor, reportTopic, delegates: [{ name, accountId, privateKey, topic }] });
//   ...
//   await agents.stop();
//
// Surveille le Governor (mirror, environ toutes les 10 s) et fait voter chaque délégué une fois par
// scrutin ouvert. Redémarrable à tout moment : les scrutins encore ouverts sont repris, et runDelegate
// ne vote jamais deux fois (hasVoted) ni ne republie une justification. Dépendances : npm ci --prefix apps/agent.

import { createScheduler } from "./scheduler.ts";
import { voteOn, type AgentsConfig, type DelegateConfig } from "./delegate.ts";
import { openProposals, proposalState, type CreatedProposal } from "./adapters/governor.ts";

export type { AgentsConfig, DelegateConfig };

export type AgentsOptions = {
  /** Délai entre deux passages, en millisecondes (10 s par défaut). */
  intervalMs?: number;
  log?: (message: string) => void;
};

export function startDelegates(config: AgentsConfig, options: AgentsOptions = {}): { stop(): Promise<void> } {
  const intervalMs = options.intervalMs ?? 10_000;
  const log = options.log ?? ((m: string) => console.log(`[agents] ${m}`));

  const scheduler = createScheduler<DelegateConfig, CreatedProposal>(config.delegates, {
    now: () => Math.floor(Date.now() / 1000),
    name: (d) => d.name,
    openBallots: (now) => openProposals(config.governor, now, config.beneficiaries?.map(a => a.toLowerCase())),
    state: (id) => proposalState(config.governor, id),
    vote: (d, proposal) => voteOn(config, d, proposal),
    log,
  });

  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  // setTimeout enchaîné plutôt que setInterval : le passage suivant part après la fin du précédent.
  const loop = async () => {
    await scheduler.tick();
    if (!stopped) timer = setTimeout(loop, intervalMs);
  };
  log(`démarrés : ${config.delegates.map(d => d.name).join(", ")} sur ${config.governor}, passage toutes les ${intervalMs / 1000} s`);
  void loop();

  return {
    async stop() {
      stopped = true;
      clearTimeout(timer);
      await scheduler.idle();
      log("arrêtés");
    },
  };
}
