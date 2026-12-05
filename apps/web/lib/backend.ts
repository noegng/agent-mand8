// Client for the Railway backend (Dev A, apps/backend): docs/interfaces.md, "Railway backend (Dev A → web)".
// The browser holds no key: it asks the backend to open a ballot or to move the demo holder's votes.
import deployment from '../../../deployments/testnet.json';

export const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL?.replace(/\/$/, '') ?? null;

export type OpenedBallot = { proposalId: string; snapshotSeconds: string; voteEnd: string; tx: string };
export type LastBallot = OpenedBallot & { openedAt: number };
/** `paused`: why the agents are stopped (budget floor or operator), shown as is; null while they may run. */
export type Status = { agents: 'running' | 'stopped'; paused?: string | null; lastBallot: LastBallot | null; hbar: number | null };
/**
 * A refused call. `retryAfterSeconds` and `lastBallot` come with a 429 (cooldown: every visitor shares the ballot
 * already open), `paused` with a 503 (agents paused or holder below its HBAR floor). `error` is shown to the visitor.
 */
export type Refusal = { ok: false; error: string; retryAfterSeconds?: number; lastBallot?: LastBallot | null; paused?: boolean };
export type Reply<T> = { ok: true; data: T } | Refusal;

async function call<T>(path: string, init?: RequestInit): Promise<Reply<T>> {
  if (!BACKEND_URL) return { ok: false, error: 'backend not configured (NEXT_PUBLIC_BACKEND_URL)' };
  try {
    const res = await fetch(`${BACKEND_URL}${path}`, {
      ...init,
      headers: init?.body ? { 'content-type': 'application/json' } : undefined,
      signal: AbortSignal.timeout(150_000), // a Hedera transaction can take up to 2 min on the backend
    });
    const body = await res.json().catch(() => ({}));
    if (res.ok) return { ok: true, data: body as T };
    if (res.status === 429)
      return { ok: false, error: 'too early', retryAfterSeconds: Number(body.retryAfterSeconds) || 60, lastBallot: body.lastBallot ?? null };
    // 503 reasons are written in English for visitors; other failures carry internal wording, so they get a plain one.
    if (res.status === 503 && typeof body.error === 'string') return { ok: false, error: body.error, paused: true };
    return { ok: false, error: `the backend could not complete it (HTTP ${res.status})` };
  } catch {
    return { ok: false, error: 'backend unreachable, please retry' };
  }
}

export const getStatus = () => call<Status>('/api/status');
export const openBallot = () => call<OpenedBallot>('/api/ballots', { method: 'POST' });
export const delegateTo = (to: string) =>
  call<{ tx: string; to: string; effectiveFrom: string }>('/api/delegation', { method: 'POST', body: JSON.stringify({ to }) });

/** The demo holder's current delegate: token.delegates(holder), read on Hashio (public JSON-RPC, no key). */
export async function currentDelegate(): Promise<string | null> {
  const data = `0x587cde1e${deployment.holder.slice(2).padStart(64, '0')}`; // delegates(address)
  try {
    const res = await fetch('https://testnet.hashio.io/api', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_call', params: [{ to: deployment.token, data }, 'latest'] }),
      signal: AbortSignal.timeout(10_000),
    });
    const { result } = await res.json();
    return typeof result === 'string' && result.length >= 66 ? `0x${result.slice(-40)}`.toLowerCase() : null;
  } catch {
    return null;
  }
}

export const HASHSCAN_TX = (hash: string) => `https://hashscan.io/testnet/transaction/${hash}`;
