/**
 * Side-hustle recruiting (Bill, 25 Nov 2026): side hustlers earn ₦1,000 for
 * every 10 real people who create a talent profile and name them in the
 * "Who invited you?" field. No personal links. A signup counts when it has a
 * phone number not already used by an earlier profile, at least one skill, and
 * the inviter is not the person themself. Pay sits inside the ₦5k weekly cap.
 */
export const INVITE_BATCH = 10;
export const INVITE_BATCH_PAY_NGN = 1_000;

type InviteRow = {
  id: string;
  full_name: string;
  phone: string | null;
  skills: string[] | null;
  invited_by: string | null;
  created_at: string;
};

export type InviteTallyRow = { inviter: string; count: number; payNGN: number; names: string[] };

/** Last 10 digits, so 0803…, +234803… and 234803… match. */
export const phoneKey = (p: string | null | undefined) => (p ?? "").replace(/\D/g, "").slice(-10);

const inviterKey = (v: string) => {
  const digits = phoneKey(v);
  return digits.length === 10 ? digits : v.trim().toLowerCase().replace(/\s+/g, " ");
};

export function inviteTally(talents: InviteRow[], since: Date): InviteTallyRow[] {
  const firstByPhone = new Map<string, string>();
  for (const t of [...talents].sort((a, b) => a.created_at.localeCompare(b.created_at))) {
    const k = phoneKey(t.phone);
    if (k.length === 10 && !firstByPhone.has(k)) firstByPhone.set(k, t.id);
  }
  const groups = new Map<string, InviteTallyRow>();
  for (const t of talents) {
    const inviter = t.invited_by?.trim();
    if (!inviter || new Date(t.created_at) < since) continue;
    const k = phoneKey(t.phone);
    if (k.length !== 10 || firstByPhone.get(k) !== t.id) continue;
    if (!t.skills?.length) continue;
    const key = inviterKey(inviter);
    if (key === k || key === t.full_name.trim().toLowerCase()) continue;
    const g = groups.get(key) ?? { inviter, count: 0, payNGN: 0, names: [] };
    g.count++;
    g.names.push(t.full_name);
    g.payNGN = Math.floor(g.count / INVITE_BATCH) * INVITE_BATCH_PAY_NGN;
    groups.set(key, g);
  }
  return [...groups.values()].sort((a, b) => b.count - a.count);
}
