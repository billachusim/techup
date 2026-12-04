import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Landmark, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getMyPayoutAccount, listPayoutBanks, saveMyPayoutAccount } from "@/lib/payouts.functions";

type Mine = Awaited<ReturnType<typeof getMyPayoutAccount>>;

/**
 * Talent > Earnings: where Friday pay goes (Bill, 4 Dec 2026). The bank's name for
 * the account is checked through Flutterwave and must match the talent (or, for a
 * minor, the guardian). A new or changed account is capped at N5,000 in its first week.
 */
export default function PayoutAccountCard() {
  const getMine = useServerFn(getMyPayoutAccount);
  const getBanks = useServerFn(listPayoutBanks);
  const save = useServerFn(saveMyPayoutAccount);
  const [mine, setMine] = useState<Mine | null>(null);
  const [editing, setEditing] = useState(false);
  const [banks, setBanks] = useState<{ code: string; name: string }[] | null>(null);
  const [banksError, setBanksError] = useState(false);
  const [bankCode, setBankCode] = useState("");
  const [bankFilter, setBankFilter] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [holder, setHolder] = useState<"self" | "guardian">("self");
  const [guardianName, setGuardianName] = useState("");
  const [guardianWhatsapp, setGuardianWhatsapp] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getMine().then(setMine).catch(() => setMine({ hasProfile: false, account: null }));
  }, [getMine]);

  useEffect(() => {
    if (!editing || banks) return;
    getBanks().then(setBanks).catch(() => setBanksError(true));
  }, [editing, banks, getBanks]);

  const shown = useMemo(() => {
    const f = bankFilter.trim().toLowerCase();
    return (banks ?? []).filter((b) => !f || b.name.toLowerCase().includes(f)).slice(0, 300);
  }, [banks, bankFilter]);

  if (!mine?.hasProfile) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const bank = banks?.find((b) => b.code === bankCode);
    if (!bank) {
      toast.error("Choose your bank");
      return;
    }
    if (!/^\d{10}$/.test(accountNumber)) {
      toast.error("Account number must be 10 digits");
      return;
    }
    setSaving(true);
    try {
      const r = await save({ data: { bankCode, bankName: bank.name, accountNumber, holder, guardianName: guardianName || undefined, guardianWhatsapp: guardianWhatsapp || undefined } });
      toast.success(r.unchanged ? "No change" : r.accountName ? `Saved. The bank says this account is "${r.accountName}".` : "Saved. We'll confirm the account name with the bank before Friday.");
      setEditing(false);
      setMine(await getMine());
    } catch (err) {
      toast.error((err as Error).message);
    }
    setSaving(false);
  };

  const a = mine.account;
  return (
    <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-3">
      <div className="flex items-start gap-3">
        <Landmark className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">Payout account</h2>
          {a ? (
            <p className="text-sm text-muted-foreground break-words">
              {a.bankName} ending {a.last4}
              {a.accountName ? ` · ${a.accountName}` : " · name check pending"}
              {a.holder === "guardian" ? ` · guardian's account (${a.guardianName})` : ""}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">Add the account your approved pay should go to. Friday pay is sent here automatically, in full: we cover the transfer fees.</p>
          )}
        </div>
        {!editing && (
          <Button size="sm" variant="outline" onClick={() => setEditing(true)}>{a ? "Change" : "Add account"}</Button>
        )}
      </div>

      {editing && (
        <form onSubmit={submit} className="space-y-3">
          {banksError ? (
            <p className="text-sm text-muted-foreground">We couldn't load the bank list right now. Please try again later.</p>
          ) : !banks ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <>
              <div className="space-y-1">
                <Label htmlFor="pa-bank-filter">Bank</Label>
                <Input id="pa-bank-filter" placeholder="Type to find your bank (e.g. OPay, Access)" value={bankFilter} onChange={(e) => setBankFilter(e.target.value)} />
                <select
                  aria-label="Bank"
                  className="mt-1 h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={bankCode}
                  onChange={(e) => setBankCode(e.target.value)}
                >
                  <option value="">Choose your bank</option>
                  {shown.map((b) => <option key={`${b.code}-${b.name}`} value={b.code}>{b.name}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="pa-number">Account number</Label>
                <Input id="pa-number" inputMode="numeric" maxLength={10} value={accountNumber} onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, "").slice(0, 10))} placeholder="10 digits" />
              </div>
              <fieldset className="space-y-1">
                <legend className="text-sm font-medium">Whose account is this?</legend>
                <label className="flex items-center gap-2 text-sm"><input type="radio" checked={holder === "self"} onChange={() => setHolder("self")} /> Mine (in my own name)</label>
                <label className="flex items-center gap-2 text-sm"><input type="radio" checked={holder === "guardian"} onChange={() => setHolder("guardian")} /> My parent or guardian's (I'm under 18)</label>
              </fieldset>
              {holder === "guardian" && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="pa-gname">Guardian's full name (as on the account)</Label>
                    <Input id="pa-gname" value={guardianName} onChange={(e) => setGuardianName(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="pa-gphone">Guardian's WhatsApp number</Label>
                    <Input id="pa-gphone" inputMode="tel" value={guardianWhatsapp} onChange={(e) => setGuardianWhatsapp(e.target.value)} placeholder="0803 000 0000" />
                  </div>
                </div>
              )}
              <p className="text-xs text-muted-foreground">
                The bank's name for this account must match your name (or your guardian's). A new or changed account can receive up to ₦5,000 in its first week; the rest follows the next Friday.
              </p>
              <div className="flex gap-2">
                <Button type="submit" disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save account</Button>
                <Button type="button" variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
              </div>
            </>
          )}
        </form>
      )}
    </div>
  );
}
