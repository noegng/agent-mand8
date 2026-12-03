// Ordonnanceur des délégués : à chaque passage, repère les scrutins ouverts et fait voter chaque délégué
// une fois par scrutin. Pur (ports injectés) : testé en CI. Le câblage réseau est dans main.ts.
//
// Garanties :
// - un passage à la fois (un second appel pendant un passage attend le même) ;
// - pour un délégué, ses scrutins sont votés l'un après l'autre (un seul compte, une seule nonce) ;
// - un échec est journalisé et retenté au passage suivant : runDelegate est idempotent, rien n'est doublé ;
// - un scrutin clos (ni Pending ni Active) ou hors de sa fenêtre de vote est ignoré.

export type Ballot = { proposalId: string; voteEnd: string };

export type SchedulerPorts<D, B extends Ballot = Ballot> = {
  now(): number;
  /** Nom affichable du délégué : les journaux ne sérialisent jamais l'objet, qui porte la clé privée. */
  name(delegate: D): string;
  openBallots(now: number): Promise<B[]>;
  state(proposalId: string): Promise<string>;
  vote(delegate: D, ballot: B): Promise<{ status: string }>;
  log(message: string): void;
};

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));
const short = (id: string) => (id.length > 12 ? `${id.slice(0, 6)}…${id.slice(-4)}` : id);

export function createScheduler<D, B extends Ballot = Ballot>(delegates: D[], ports: SchedulerPorts<D, B>) {
  const done = new Set<string>();   // `${index du délégué}:${proposalId}` : voté, déjà voté ou sans mandat
  const closed = new Set<string>(); // scrutins clos : plus jamais interrogés
  let current: Promise<void> | null = null;
  const key = (i: number, b: Ballot) => `${i}:${b.proposalId}`;

  async function pass(): Promise<void> {
    const now = ports.now();
    let ballots: B[];
    try {
      ballots = await ports.openBallots(now);
    } catch (e) {
      ports.log(`lecture des scrutins impossible, nouvel essai au prochain passage : ${message(e)}`);
      return;
    }

    const active: B[] = [];
    for (const b of ballots) {
      if (closed.has(b.proposalId) || BigInt(b.voteEnd) <= BigInt(now)) continue;
      if (delegates.every((_, i) => done.has(key(i, b)))) continue;
      try {
        const state = await ports.state(b.proposalId);
        if (state === "Active") active.push(b);
        else if (state !== "Pending") closed.add(b.proposalId);
      } catch (e) {
        ports.log(`état du scrutin ${short(b.proposalId)} illisible : ${message(e)}`);
      }
    }
    active.sort((a, b) => (BigInt(a.voteEnd) < BigInt(b.voteEnd) ? -1 : 1));

    await Promise.all(delegates.map(async (delegate, i) => {
      for (const b of active) {
        if (done.has(key(i, b))) continue;
        try {
          const result = await ports.vote(delegate, b);
          done.add(key(i, b));
          ports.log(`${ports.name(delegate)} sur ${short(b.proposalId)} : ${result.status}`);
        } catch (e) {
          ports.log(`${ports.name(delegate)} sur ${short(b.proposalId)} : échec, nouvel essai au prochain passage (${message(e)})`);
        }
      }
    }));
  }

  return {
    tick(): Promise<void> {
      current ??= pass().finally(() => { current = null; });
      return current;
    },
    idle(): Promise<void> {
      return current ?? Promise.resolve();
    },
  };
}
