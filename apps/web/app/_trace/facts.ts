// The facts the landing page tells, in one place: product, mechanism, the incident and the testnet addresses.
// Data only; the page writes its copy around these values. The live verifier (/verify) reads the chain itself.
import deployment from '../../../../deployments/testnet.json';

export const HASHSCAN = 'https://hashscan.io/testnet';
export const REPO_URL = 'https://github.com/noegng/agentic-markets';

export const product = {
  name: 'Agent Mand8',
  code: 'AM-8',
  oneLine: 'AI voting delegates that publish a mandate before each ballot. Your browser checks every vote against it.',
  event: 'ETHGlobal Agentic Markets',
  network: 'Hedera testnet · chain 296',
  names: 'ENS on Sepolia',
  funds: 'Test tokens only, no real value',
};

/** The two delegates and their published rule: keep at least N months of runway after the spend. */
export const delegates = [
  { key: 'reserve', name: 'Reserve', ens: 'reserve.mandate-delegates.eth', minimumMonths: 9, weight: 60, address: deployment.delegates[0].address, topic: deployment.delegates[0].topic },
  { key: 'growth', name: 'Growth', ens: 'growth.mandate-delegates.eth', minimumMonths: 6, weight: 40, address: deployment.delegates[1].address, topic: deployment.delegates[1].topic },
] as const;

/** The proposal on the ballot and the treasury report it is judged with. */
export const ballot = {
  id: 'Proposal 42',
  title: 'Commit 30,000 of the treasury',
  treasury: 100_000,
  allocation: 30_000,
  monthlyCosts: 10_000,
  remainingMonths: 7, // (100,000 − 30,000) / 10,000
};

/** The arithmetic each mandate requires: 7 months left. Reserve needs 9 → Against. Growth needs 6 → For. */
export const verdicts = [
  { delegate: 'Reserve', needs: 9, left: 7, expected: 'Against', recorded: 'Against', status: 'kept' },
  { delegate: 'Growth', needs: 6, left: 7, expected: 'For', recorded: 'For', status: 'kept' },
] as const;

/** The incident (an explicitly labelled injected example): Reserve votes For when its mandate requires Against. */
export const incident = {
  label: 'Injected example',
  delegate: 'Reserve',
  clause: 'minimum reserve',
  needs: 9,
  left: 7,
  expected: 'Against',
  recorded: 'For',
  weight: 60,
  consequence: 'The holder moves her 60 votes from Reserve to Growth, effective from the next snapshot.',
  move: { from: 'Reserve 60 → 0', to: 'Growth 40 → 100' },
};

/** The order is the proof: mandate before the snapshot, vote with a rationale, verdict computed after. */
export const steps = [
  { when: 'Before the snapshot', title: 'The mandate is published', body: 'Each delegate publishes its rule on Hedera (HCS), under its ENS name. After the snapshot it can no longer change.', link: `${HASHSCAN}/topic/${deployment.delegates[0].topic}`, linkLabel: 'Mandate topic on HashScan' },
  { when: 'During the vote', title: 'The agent votes with a rationale', body: 'Claude Haiku reads the proposal and the treasury report, writes a rationale to HCS, then the delegate signs a vote on the Governor. If the model proposes a vote the rule forbids, the rule’s vote is signed instead.', link: `${HASHSCAN}/contract/${deployment.governor}`, linkLabel: 'Governor contract' },
  { when: 'After the vote', title: 'Your browser gives the verdict', body: 'The page reads the chain, recomputes the vote each mandate requires and compares it with the vote recorded. No server to trust; the code is public.', link: REPO_URL, linkLabel: 'Verifier source' },
] as const;

export const chain = {
  governor: deployment.governor,
  token: deployment.token,
  reportTopic: deployment.reportTopic,
  holder: deployment.holder,
};

export const short = (hex: string) => `${hex.slice(0, 6)}…${hex.slice(-4)}`;
