// Client du back Railway (Dev A, apps/backend) : docs/interfaces.md, « Back Railway (Dev A → web) ».
// Le navigateur n'a aucune clé : il demande au back d'ouvrir un scrutin ou de déplacer les voix de la détentrice.
import deployment from '../../../deployments/testnet.json';

export const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL?.replace(/\/$/, '') ?? null;

export type OpenedBallot = { proposalId: string; snapshotSeconds: string; voteEnd: string; tx: string };
export type Status = { agents: 'running' | 'stopped'; lastBallot: (OpenedBallot & { openedAt: number }) | null; hbar: number | null };
export type Reply<T> = { ok: true; data: T } | { ok: false; error: string; retryAfterSeconds?: number };

async function call<T>(path: string, init?: RequestInit): Promise<Reply<T>> {
  if (!BACKEND_URL) return { ok: false, error: 'back non configuré (NEXT_PUBLIC_BACKEND_URL)' };
  try {
    const res = await fetch(`${BACKEND_URL}${path}`, {
      ...init,
      headers: init?.body ? { 'content-type': 'application/json' } : undefined,
      signal: AbortSignal.timeout(150_000), // une transaction Hedera peut prendre jusqu'à 2 min côté back
    });
    const body = await res.json().catch(() => ({}));
    if (res.ok) return { ok: true, data: body as T };
    if (res.status === 429) return { ok: false, error: 'trop tôt', retryAfterSeconds: Number(body.retryAfterSeconds) || 60 };
    return { ok: false, error: typeof body.error === 'string' ? body.error : `erreur ${res.status}` };
  } catch {
    return { ok: false, error: 'back injoignable, réessayer' };
  }
}

export const getStatus = () => call<Status>('/api/status');
export const openBallot = () => call<OpenedBallot>('/api/ballots', { method: 'POST' });
export const delegateTo = (to: string) =>
  call<{ tx: string; to: string; effectiveFrom: string }>('/api/delegation', { method: 'POST', body: JSON.stringify({ to }) });

/** Délégué actuel de la détentrice : token.delegates(holder), lu sur Hashio (JSON-RPC public, sans clé). */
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
