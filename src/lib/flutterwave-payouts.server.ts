// Server-only Flutterwave transfer client for automated talent payouts.
//
// Key: FLW_PAYOUT_SECRET_KEY (Bill enters it himself in the project secrets; no agent
// handles it). It is separate from FLUTTERWAVE_SECRET_KEY used by card checkouts, so
// payouts can run on a test key while checkouts stay live.
//
// Flutterwave only accepts transfer calls from whitelisted fixed IP addresses. Our web
// host has none, so calls can go through a small relay on a fixed-address server:
// FLW_RELAY_URL (https://.../flw) + FLW_RELAY_TOKEN. The relay holds no Flutterwave key;
// it forwards the request as is. Without FLW_RELAY_URL, calls go straight to Flutterwave.
import { keyMode } from "@/lib/payout-gates";

const API = "https://api.flutterwave.com/v3";

export class FlutterwaveError extends Error {
  constructor(message: string, readonly status: number, readonly body: unknown) {
    super(message);
  }
}

export function payoutKey(): { key: string; mode: "test" | "live" } | null {
  const key = (process.env["FLW_PAYOUT_SECRET_KEY"] ?? "").trim();
  return key ? { key, mode: keyMode(key) } : null;
}

type FlwBody<T> = { status?: string; message?: string; data?: T; meta?: { page_info?: { total_pages?: number } } };

async function flw<T>(method: "GET" | "POST", path: string, body?: Record<string, unknown>): Promise<FlwBody<T>> {
  const k = payoutKey();
  if (!k) throw new FlutterwaveError("FLW_PAYOUT_SECRET_KEY is not set", 0, null);
  const relay = (process.env["FLW_RELAY_URL"] ?? "").trim().replace(/\/+$/, "");
  const url = relay ? `${relay}${path}` : `${API}${path}`;
  const headers: Record<string, string> = { Authorization: `Bearer ${k.key}`, Accept: "application/json" };
  if (body) headers["Content-Type"] = "application/json";
  if (relay) headers["x-relay-token"] = (process.env["FLW_RELAY_TOKEN"] ?? "").trim();
  const res = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const json = (await res.json().catch(() => null)) as FlwBody<T> | null;
  if (!res.ok || !json || json.status !== "success") {
    throw new FlutterwaveError(json?.message || `Flutterwave ${path} failed (HTTP ${res.status})`, res.status, json);
  }
  return json;
}

export type Bank = { code: string; name: string };

export async function listBanks(): Promise<Bank[]> {
  const r = await flw<{ code: string; name: string }[]>("GET", "/banks/NG");
  return (r.data ?? []).map((b) => ({ code: String(b.code), name: String(b.name) })).sort((a, b) => a.name.localeCompare(b.name));
}

/** The account holder's name as the bank has it. */
export async function resolveAccount(bankCode: string, accountNumber: string): Promise<string> {
  const r = await flw<{ account_name: string }>("POST", "/accounts/resolve", { account_number: accountNumber, account_bank: bankCode });
  const name = String(r.data?.account_name ?? "").trim();
  if (!name) throw new FlutterwaveError("The bank returned no account name", 200, r);
  return name;
}

export async function walletBalance(): Promise<number> {
  const r = await flw<{ available_balance: number }>("GET", "/balances/NGN");
  return Number(r.data?.available_balance ?? 0);
}

export async function transferFee(amount: number): Promise<number> {
  const r = await flw<{ fee: number }[] | { fee: number }>("GET", `/transfers/fee?amount=${encodeURIComponent(amount)}&currency=NGN&type=account`);
  const d = Array.isArray(r.data) ? r.data[0] : r.data;
  const fee = Number(d?.fee);
  if (!Number.isFinite(fee)) throw new FlutterwaveError("No fee in Flutterwave's reply", 200, r);
  return fee;
}

export type Transfer = {
  id: number;
  reference: string;
  status: string; // NEW | PENDING | SUCCESSFUL | FAILED
  amount: number;
  fee: number;
  complete_message?: string;
  created_at?: string;
  full_name?: string;
  narration?: string;
};

/**
 * Sends exactly `amount` to the account. The fee is charged to our wallet on top
 * (debit_currency NGN), so the talent receives the full amount.
 */
export async function createTransfer(t: { bankCode: string; accountNumber: string; amount: number; reference: string; narration: string }): Promise<Transfer> {
  const r = await flw<Transfer>("POST", "/transfers", {
    account_bank: t.bankCode,
    account_number: t.accountNumber,
    amount: t.amount,
    currency: "NGN",
    debit_currency: "NGN",
    reference: t.reference,
    narration: t.narration.slice(0, 80),
  });
  if (!r.data?.id) throw new FlutterwaveError("Flutterwave queued no transfer", 200, r);
  return r.data;
}

export async function getTransfer(id: number): Promise<Transfer> {
  const r = await flw<Transfer>("GET", `/transfers/${id}`);
  if (!r.data) throw new FlutterwaveError("Transfer not found", 404, r);
  return r.data;
}

/** Transfers created between two dates (YYYY-MM-DD), every page. */
export async function listTransfers(from: string, to: string): Promise<Transfer[]> {
  const out: Transfer[] = [];
  for (let page = 1; page <= 20; page++) {
    const r = await flw<Transfer[]>("GET", `/transfers?from=${from}&to=${to}&page=${page}`);
    out.push(...(r.data ?? []));
    const pages = r.meta?.page_info?.total_pages ?? 1;
    if (page >= pages || !(r.data ?? []).length) break;
  }
  return out;
}
