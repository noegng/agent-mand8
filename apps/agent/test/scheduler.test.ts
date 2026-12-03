import { test } from "node:test";
import assert from "node:assert/strict";
import { createScheduler, type Ballot, type SchedulerPorts } from "../src/scheduler.ts";

const NOW = 1_800_000_000;
const ballot = (proposalId: string, voteEnd = NOW + 1_800): Ballot => ({ proposalId, voteEnd: String(voteEnd) });

/** Faux ports : scrutins et états modifiables entre deux passages, votes enregistrés. */
function fakes(initial: { ballots: Ballot[]; states?: Record<string, string> }) {
  const world = { ballots: initial.ballots, states: initial.states ?? {}, failures: new Map<string, number>() };
  const votes: string[] = [];
  let running = 0, maxRunning = 0;
  const ports: SchedulerPorts<string> = {
    now: () => NOW,
    name: (d) => d,
    openBallots: async () => world.ballots, // non filtré : le filtre de fenêtre est celui de l'ordonnanceur
    state: async (id) => world.states[id] ?? "Active",
    vote: async (delegate, b) => {
      running++; maxRunning = Math.max(maxRunning, running);
      await new Promise(r => setTimeout(r, 5));
      running--;
      const key = `${delegate}:${b.proposalId}`;
      const left = world.failures.get(key) ?? 0;
      if (left > 0) { world.failures.set(key, left - 1); throw new Error("mirror indisponible"); }
      votes.push(key);
      return { status: "voted" };
    },
    log: () => {},
  };
  return { world, votes, ports, maxRunning: () => maxRunning };
}

test("chaque délégué vote une seule fois par scrutin, même sur plusieurs passages", async () => {
  const f = fakes({ ballots: [ballot("1"), ballot("2")] });
  const scheduler = createScheduler(["reserve", "growth"], f.ports);
  await scheduler.tick();
  await scheduler.tick();
  assert.deepEqual(f.votes.sort(), ["growth:1", "growth:2", "reserve:1", "reserve:2"]);
});

test("un scrutin encore en attente n'est voté qu'une fois ouvert", async () => {
  const f = fakes({ ballots: [ballot("1")], states: { "1": "Pending" } });
  const scheduler = createScheduler(["reserve"], f.ports);
  await scheduler.tick();
  assert.deepEqual(f.votes, []);
  f.world.states["1"] = "Active";
  await scheduler.tick();
  assert.deepEqual(f.votes, ["reserve:1"]);
});

test("un échec est retenté au passage suivant, puis le scrutin n'est plus rejoué", async () => {
  const f = fakes({ ballots: [ballot("1")] });
  f.world.failures.set("reserve:1", 1);
  const scheduler = createScheduler(["reserve"], f.ports);
  await scheduler.tick();
  assert.deepEqual(f.votes, []);
  await scheduler.tick();
  await scheduler.tick();
  assert.deepEqual(f.votes, ["reserve:1"]);
});

test("un scrutin clos (rejeté, exécuté…) n'est pas voté", async () => {
  const f = fakes({ ballots: [ballot("1")], states: { "1": "Defeated" } });
  await createScheduler(["reserve"], f.ports).tick();
  assert.deepEqual(f.votes, []);
});

test("un scrutin dont la fenêtre de vote est passée n'est pas voté", async () => {
  const f = fakes({ ballots: [ballot("1", NOW - 1)] });
  await createScheduler(["reserve"], f.ports).tick();
  assert.deepEqual(f.votes, []);
});

test("deux passages simultanés ne lancent pas deux fois le même vote", async () => {
  const f = fakes({ ballots: [ballot("1")] });
  const scheduler = createScheduler(["reserve"], f.ports);
  await Promise.all([scheduler.tick(), scheduler.tick()]);
  assert.deepEqual(f.votes, ["reserve:1"]);
});

test("un délégué vote ses scrutins l'un après l'autre (un seul compte, une seule nonce)", async () => {
  const f = fakes({ ballots: [ballot("1"), ballot("2"), ballot("3")] });
  await createScheduler(["reserve"], f.ports).tick();
  assert.equal(f.votes.length, 3);
  assert.equal(f.maxRunning(), 1);
});

test("une erreur de lecture des scrutins n'arrête pas l'ordonnanceur", async () => {
  const f = fakes({ ballots: [ballot("1")] });
  const original = f.ports.openBallots;
  let calls = 0;
  f.ports.openBallots = async (now) => { if (calls++ === 0) throw new Error("mirror HTTP 503"); return original(now); };
  const scheduler = createScheduler(["reserve"], f.ports);
  await scheduler.tick();
  await scheduler.tick();
  assert.deepEqual(f.votes, ["reserve:1"]);
});

test("idle attend la fin du passage en cours", async () => {
  const f = fakes({ ballots: [ballot("1")] });
  const scheduler = createScheduler(["reserve"], f.ports);
  void scheduler.tick();
  await scheduler.idle();
  assert.deepEqual(f.votes, ["reserve:1"]);
});

test("les journaux nomment le délégué par son nom, jamais par son objet (qui porte la clé)", async () => {
  const f = fakes({ ballots: [ballot("1")] });
  const lines: string[] = [];
  const secret = { name: "reserve", privateKey: "0xSECRET" };
  const scheduler = createScheduler([secret], {
    ...f.ports, name: (d) => d.name, log: (m) => lines.push(m),
    vote: async () => { throw new Error("Hashio HTTP 502"); },
  });
  await scheduler.tick();
  assert.ok(lines.some(l => l.includes("reserve") && l.includes("Hashio HTTP 502")), lines.join("\n"));
  assert.ok(lines.every(l => !l.includes("SECRET")));
});
