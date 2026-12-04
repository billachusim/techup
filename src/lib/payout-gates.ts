/**
 * Automated Friday talent payouts (Bill, 4 Dec 2026): the fraud gates.
 *
 * Pure and unit tested (tests/talent/payout-gates.test.ts). The run code in
 * talent-payouts-run.server.ts loads the facts and calls `gateRun`; nothing here
 * talks to the database or Flutterwave. Gates follow the Fraud thread design
 * (/mnt/project-files/finance/payout-automation-design.md):
 *  - only the locked "OK to pay" rows are ever looked at;
 *  - a payee with no checked payout account waits (rolls to next week);
 *  - name match on the account name Flutterwave resolved: 2+ tokens pass, 1 token
 *    waits for an HR check, 0 tokens is blocked. Minors: the guardian's name;
 *  - one account on 2+ talent pauses all of them, except a registered guardian
 *    for at most 2 minors;
 *  - an account new or changed in the last 7 days is capped at N5,000 that week;
 *    more than 2 bank changes in 30 days pauses the payee (Fraud log row);
 *  - more than 5 first-time accounts in one run go to the GM before release;
 *  - weekly tier caps per payee across all their rows (Trial 5k, Contractor 20k,
 *    Pro 50k);
 *  - a request already paid in an earlier run is never paid again;
 *  - an open Fraud log entry pauses the payee.
 * Talents always receive the full approved amount: fees are paid by Tech Faculty
 * on top (see `requiredBalance`).
 */

export type Gate = "ok" | "check" | "blocked" | "wait";

export type PayoutAccountFacts = {
  id: string;
  bankCode: string;
  accountNumber: string;
  /** Name Flutterwave returned for the account. */
  accountName: string | null;
  holder: "self" | "guardian";
  guardianName?: string | null;
  guardianWhatsapp?: string | null;
  /** When this account became the talent's active account (ISO). */
  activeSince: string;
  /** How many times the talent's account changed in the last 30 days (new rows after the first). */
  changesLast30Days: number;
  /** True when no earlier run ever paid this account. */
  firstTime: boolean;
};

export type PayeeFacts = {
  talentProfileId: string;
  fullName: string;
  ladderStep: string | null;
  account: PayoutAccountFacts | null;
  /** Open Fraud log entry for this payee (from the sheet). */
  fraudOpen?: boolean;
  /** HR/GM wrote "cleared" in the sheet for this payee's CHECK items. */
  cleared?: boolean;
};

export type RunItemFacts = {
  id: string;
  prId: string;
  talentProfileId: string | null;
  amount: number;
  /** PR ids paid (or sent) in any earlier run. */
  alreadyPaid?: boolean;
};

export type ItemVerdict = { id: string; gate: Gate; reasons: string[] };

export const NEW_ACCOUNT_CAP = 5_000;
export const NEW_ACCOUNT_DAYS = 7;
export const MAX_BANK_CHANGES_30D = 2;
export const MAX_FIRST_TIMERS_PER_RUN = 5;
export const MAX_MINORS_PER_GUARDIAN = 2;

/** Weekly cash-out caps by Talent Ladder step. Expert and Specialist have none. */
export function weeklyCap(step: string | null | undefined): number | null {
  switch ((step ?? "trial").trim().toLowerCase()) {
    case "contractor":
      return 20_000;
    case "pro":
      return 50_000;
    case "expert":
    case "specialist":
      return null;
    default:
      return 5_000;
  }
}

const TITLES = new Set(["mr", "mrs", "miss", "ms", "dr", "chief", "engr", "pastor", "sir", "madam", "prince", "princess"]);

/** Name tokens: lower case letters only, 2+ letters, titles dropped. */
export function nameTokens(name: string | null | undefined): string[] {
  return (name ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .split(/[^a-z]+/)
    .filter((t) => t.length >= 2 && !TITLES.has(t));
}

/** How many distinct tokens of `expected` appear in the resolved account name. */
export function nameMatchCount(expected: string | null | undefined, resolved: string | null | undefined): number {
  const have = new Set(nameTokens(resolved));
  return new Set(nameTokens(expected).filter((t) => have.has(t))).size;
}

export const accountKey = (bankCode: string, accountNumber: string) =>
  `${bankCode.trim()}:${accountNumber.replace(/\D/g, "")}`;

const daysBetween = (fromIso: string, now: Date) => (now.getTime() - new Date(fromIso).getTime()) / 86_400_000;

/**
 * Gates for one run. `payees` holds every talent with an item in the run, and
 * `sharedAccounts` maps an account key to the active talent on it (all talent,
 * not only this run's) so shared accounts are caught even across weeks.
 */
export function gateRun(
  items: RunItemFacts[],
  payees: Map<string, PayeeFacts>,
  sharedAccounts: Map<string, { talentProfileId: string; holder: "self" | "guardian"; guardianWhatsapp?: string | null }[]>,
  now: Date = new Date(),
): ItemVerdict[] {
  const verdicts = new Map<string, ItemVerdict>();
  const set = (id: string, gate: Gate, reason: string) => {
    const v = verdicts.get(id) ?? { id, gate: "ok", reasons: [] };
    v.reasons.push(reason);
    // Worst gate wins: blocked > check > wait > ok.
    const rank: Record<Gate, number> = { ok: 0, wait: 1, check: 2, blocked: 3 };
    if (rank[gate] > rank[v.gate]) v.gate = gate;
    verdicts.set(id, v);
  };
  for (const it of items) verdicts.set(it.id, { id: it.id, gate: "ok", reasons: [] });

  // Per-item checks.
  for (const it of items) {
    if (!(it.amount > 0)) set(it.id, "blocked", "amount is not a positive number");
    if (it.alreadyPaid) set(it.id, "blocked", "already paid in an earlier run");
    if (!it.talentProfileId) set(it.id, "wait", "no website talent profile matches the email/phone in column O");
  }

  // Per-payee checks.
  const byPayee = new Map<string, RunItemFacts[]>();
  for (const it of items) {
    if (!it.talentProfileId) continue;
    const list = byPayee.get(it.talentProfileId) ?? [];
    list.push(it);
    byPayee.set(it.talentProfileId, list);
  }

  const firstTimers: string[] = [];
  const capFor = new Map<string, { cap: number | null; why: string }>();

  for (const [tid, list] of byPayee) {
    const p = payees.get(tid);
    const all = (gate: Gate, why: string) => list.forEach((it) => set(it.id, gate, why));
    if (!p) {
      all("wait", "talent profile not found");
      continue;
    }
    if (p.fraudOpen) all("blocked", "open Fraud log entry");
    const a = p.account;
    if (!a) {
      all("wait", "no payout account on the dashboard yet");
      continue;
    }
    if (!a.accountName) {
      all("wait", "account name not checked with the bank yet");
      continue;
    }

    // Name match (guardian's name for a minor paid into an adult's account).
    if (a.holder === "guardian") {
      if (!a.guardianName?.trim() || (a.guardianWhatsapp ?? "").replace(/\D/g, "").length < 10) {
        all("blocked", "guardian account needs the guardian's name and WhatsApp number");
      }
    }
    const expected = a.holder === "guardian" ? a.guardianName : p.fullName;
    const hits = nameMatchCount(expected, a.accountName);
    if (hits === 0) all("blocked", `account name "${a.accountName}" does not match ${a.holder === "guardian" ? "the guardian" : "the talent"}`);
    else if (hits === 1 && !p.cleared) all("check", `account name "${a.accountName}" matches only one name: HR to check`);

    // Shared accounts.
    const sharers = sharedAccounts.get(accountKey(a.bankCode, a.accountNumber)) ?? [];
    const others = sharers.filter((s) => s.talentProfileId !== tid);
    if (others.length) {
      const guardianOk =
        a.holder === "guardian" &&
        sharers.length <= MAX_MINORS_PER_GUARDIAN &&
        sharers.every((s) => s.holder === "guardian" && phoneTail(s.guardianWhatsapp) === phoneTail(a.guardianWhatsapp));
      if (!guardianOk && !p.cleared) all("check", `same account as ${others.length} other talent: HR to check`);
    }

    // Changed accounts.
    if (a.changesLast30Days > MAX_BANK_CHANGES_30D) all("check", `${a.changesLast30Days} bank changes in 30 days: paused, Fraud log`);
    const isNew = daysBetween(a.activeSince, now) < NEW_ACCOUNT_DAYS;
    if (a.firstTime) firstTimers.push(tid);

    // Weekly cap: tier cap, and N5,000 for a new or changed account.
    const tierCap = weeklyCap(p.ladderStep);
    let cap = tierCap;
    let why = `${p.ladderStep || "Trial"} weekly cap`;
    if (isNew && (cap === null || cap > NEW_ACCOUNT_CAP)) {
      cap = NEW_ACCOUNT_CAP;
      why = "new or changed account: N5,000 cap this week";
    }
    capFor.set(tid, { cap, why });
  }

  // More than 5 first-time accounts in one run: the GM releases them.
  if (firstTimers.length > MAX_FIRST_TIMERS_PER_RUN) {
    for (const tid of firstTimers) {
      if (payees.get(tid)?.cleared) continue;
      for (const it of byPayee.get(tid) ?? []) set(it.id, "check", `${firstTimers.length} first-time accounts this run: GM to release`);
    }
  }

  // Caps last, over the items still payable, smallest request first so more rows pay.
  for (const [tid, list] of byPayee) {
    const c = capFor.get(tid);
    if (!c || c.cap === null) continue;
    let used = 0;
    const payable = list.filter((it) => verdicts.get(it.id)?.gate === "ok").sort((x, y) => x.amount - y.amount || x.prId.localeCompare(y.prId));
    for (const it of payable) {
      if (used + it.amount <= c.cap) used += it.amount;
      else set(it.id, "wait", `${c.why} (N${c.cap.toLocaleString("en-NG")}): rolls to next week`);
    }
  }

  return items.map((it) => verdicts.get(it.id)!);
}

const phoneTail = (v: string | null | undefined) => (v ?? "").replace(/\D/g, "").slice(-10);

/**
 * Wallet money needed for the payable items: every approved amount in full plus
 * every Flutterwave fee (fees come out of our wallet, never out of the talent's pay).
 * A higher balance never blocks; only a shortfall holds the run.
 */
export function requiredBalance(lines: { amount: number; fee: number }[]): { total: number; fees: number; required: number } {
  const total = round2(lines.reduce((s, l) => s + l.amount, 0));
  const fees = round2(lines.reduce((s, l) => s + l.fee, 0));
  return { total, fees, required: round2(total + fees) };
}

/**
 * Fallback fee when Flutterwave's fee lookup fails: N10 up to N5,000, N25 up to
 * N50,000, N50 above, plus 7.5% VAT, rounded up. Only used to size the wallet check.
 */
export function estimateFee(amount: number): number {
  const base = amount <= 5_000 ? 10 : amount <= 50_000 ? 25 : 50;
  return Math.ceil(base * 1.075 * 100) / 100;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Transfer reference: request + run, so a retry can never pay the same row twice. */
export function transferReference(prId: string, runId: string): string {
  return `${prId}_${runId}`.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 100);
}

/** Pay runs are RUN-YYYY-MM-DD (optionally -B for a second run that day). */
export function parseRunId(runId: string): { payDate: string } | null {
  const m = /^RUN-(\d{4}-\d{2}-\d{2})(-[A-Z])?$/.exec(runId.trim());
  return m ? { payDate: m[1] } : null;
}

/** Sending opens at 10:00 WAT (09:00 UTC) on the run's pay date. */
export function sendWindowOpen(payDate: string, now: Date = new Date()): boolean {
  return now.getTime() >= new Date(`${payDate}T09:00:00Z`).getTime();
}

/** Flutterwave test keys start FLWSECK_TEST; anything else is a live key. */
export const keyMode = (secretKey: string): "test" | "live" => (/^FLWSECK_TEST/i.test(secretKey.trim()) ? "test" : "live");
