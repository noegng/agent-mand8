import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const backend = process.env.AM_BACKEND_URL ?? "https://backend-production-242101ba.up.railway.app";
const ballot = z.object({
  proposalId: z.string().regex(/^\d+$/),
  snapshotSeconds: z.string().regex(/^\d+$/),
  voteEnd: z.string().regex(/^\d+$/),
  tx: z.string().regex(/^0x[0-9a-f]{64}$/i),
});
const status = z.object({
  agents: z.enum(["running", "stopped"]),
  governor: z.string(),
  hbar: z.number().nullable(),
  lastBallot: ballot.extend({ openedAt: z.number() }).nullable(),
});

function result(data, isError = false) {
  return { isError, structuredContent: data, content: [{ type: "text", text: JSON.stringify(data) }] };
}

export function createServer(request = fetch) {
  const server = new McpServer({ name: "agentic-markets", version: "0.1.0" });
  async function call(path, method, schema) {
    try {
      const response = await request(new URL(path, backend), {
        method, redirect: "error", signal: AbortSignal.timeout(method === "POST" ? 150_000 : 15_000),
      });
      if (response.status === 429) {
        const { retryAfterSeconds } = await response.json();
        return result({ error: "Backend busy or ballot cooldown active.", retryAfterSeconds }, true);
      }
      if (!response.ok) throw new Error(`Backend HTTP ${response.status}`);
      return result(schema.parse(await response.json()));
    } catch (error) {
      const hint = method === "POST" ? " Outcome unknown. Check get_status before attempting another ballot." : "";
      return result({ error: `Could not confirm the backend response. ${error.message}.${hint}` }, true);
    }
  }

  server.registerTool("get_status", {
    description: "Read the Hedera testnet delegate service status and most recent demo proposal.",
    inputSchema: z.strictObject({}), annotations: { readOnlyHint: true },
  }, () => call("/api/status", "GET", status));
  server.registerTool("open_demo_ballot", {
    description: "Open one Hedera testnet proposal to commit 30,000 of 100,000 demo tokens. Returns the proposal ID and creation transaction. The delegates vote independently.",
    inputSchema: z.strictObject({}), annotations: { readOnlyHint: false, idempotentHint: false },
  }, () => call("/api/ballots", "POST", ballot));
  return server;
}

if (import.meta.main) await createServer().connect(new StdioServerTransport());
