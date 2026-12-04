import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { fileURLToPath } from "node:url";
import { createServer } from "./server.mjs";

const client = new Client({ name: "rehearsal", version: "1" });
const processTransport = new StdioClientTransport({
  command: process.execPath, args: [fileURLToPath(new URL("./server.mjs", import.meta.url))],
});
await client.connect(processTransport);
try {
  assert.deepEqual((await client.listTools()).tools.map(t => t.name).sort(), ["get_status", "open_demo_ballot"]);
} finally { await client.close(); }

const proposal = { proposalId: "123", snapshotSeconds: "100", voteEnd: "200", tx: "0x" + "ab".repeat(32) };
const calls = [];
const replies = [
  Response.json({ agents: "running", governor: "fixture", lastBallot: null, hbar: 1 }),
  Response.json(proposal, { status: 201 }),
  Response.json({ retryAfterSeconds: 37 }, { status: 429 }),
  new Response(null, { status: 502 }),
];
const server = createServer((url, options) => {
  calls.push([options.method, url.pathname]);
  return replies.shift();
});
const rehearsal = new Client({ name: "fixture-client", version: "1" });
const [caller, receiver] = InMemoryTransport.createLinkedPair();
await server.connect(receiver);
await rehearsal.connect(caller);
try {
  const invoke = (name, args = {}) => rehearsal.callTool({ name, arguments: args });
  assert.equal((await invoke("get_status")).structuredContent.agents, "running");
  assert.equal((await invoke("open_demo_ballot", { amount: 1 })).isError, true);
  assert.deepEqual((await invoke("open_demo_ballot")).structuredContent, proposal);
  const cooldown = await invoke("open_demo_ballot");
  assert.equal(cooldown.isError, true);
  assert.equal(cooldown.structuredContent.retryAfterSeconds, 37);
  const uncertain = await invoke("open_demo_ballot");
  assert.equal(uncertain.isError, true);
  assert.match(uncertain.structuredContent.error, /Outcome unknown/);
  assert.deepEqual(calls, [["GET", "/api/status"], ...Array(3).fill(["POST", "/api/ballots"])]);
  console.log("OK: stdio discovery, status, argument validation, ballot receipt, cooldown and uncertain outcome (fixture).");
} finally { await rehearsal.close(); await server.close(); }
