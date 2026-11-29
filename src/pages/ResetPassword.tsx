import { useEffect, useState } from "react";
import { Link, useNavigate } from "@/lib/router-compat";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getSupabase } from "@/integrations/supabase/lazy";

type State = "checking" | "ready" | "invalid" | "done";

const ResetPassword = () => {
  const navigate = useNavigate();
  const [state, setState] = useState<State>("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    let unsub: (() => void) | undefined;
    (async () => {
      const supabase = await getSupabase();
      const { data } = supabase.auth.onAuthStateChange((event, session) => {
        if (cancelled) return;
        if (event === "PASSWORD_RECOVERY" || (session && event === "SIGNED_IN")) setState("ready");
      });
      unsub = () => data.subscription.unsubscribe();
      const { data: s } = await supabase.auth.getSession();
      if (cancelled) return;
      if (s.session) setState("ready");
      else {
        // Give the recovery link a moment to sign the visitor in.
        setTimeout(() => !cancelled && setState((cur) => (cur === "checking" ? "invalid" : cur)), 4000);
      }
    })().catch(() => !cancelled && setState("invalid"));
    return () => {
      cancelled = true;
      unsub?.();
    };
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) return setError("Use at least 8 characters.");
    if (password !== confirm) return setError("The two passwords don't match.");
    setSaving(true);
    try {
      const supabase = await getSupabase();
      const { error: err } = await supabase.auth.updateUser({ password });
      if (err) {
        setError(
          /same|different/i.test(err.message)
            ? "Please choose a password different from your old one."
            : /weak|pwned|leaked/i.test(err.message)
              ? "That password is too easy to guess. Please choose a stronger one."
              : "We couldn't update your password. Please request a new link and try again.",
        );
        return;
      }
      setState("done");
      setTimeout(() => navigate("/dashboard", { replace: true }), 1500);
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="flex min-h-dvh items-center justify-center bg-muted/40 px-4 py-12 sm:py-16">
      <div className="w-full max-w-md">
        <div className="space-y-6 rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <div className="space-y-2 text-center">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Set a new password</h1>
            <p className="text-sm text-muted-foreground">Choose a new password for your Tech Faculty account.</p>
          </div>

          {state === "checking" && (
            <p role="status" className="text-center text-sm text-muted-foreground">Checking your reset link…</p>
          )}

          {state === "invalid" && (
            <div role="alert" className="space-y-4 text-center">
              <p className="text-sm text-foreground">This reset link is invalid or has expired. Please request a new one.</p>
              <Button asChild className="h-11 w-full">
                <Link to="/login">Back to sign in</Link>
              </Button>
            </div>
          )}

          {state === "done" && (
            <p role="status" className="rounded-xl border border-border bg-muted/50 p-4 text-center text-sm text-foreground">
              Your password has been updated. Taking you to your dashboard…
            </p>
          )}

          {state === "ready" && (
            <form onSubmit={submit} className="space-y-4">
              <div>
                <Label htmlFor="new-password" className="mb-1.5 block">New password</Label>
                <Input id="new-password" type="password" className="h-11" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" placeholder="At least 8 characters" />
              </div>
              <div>
                <Label htmlFor="confirm-password" className="mb-1.5 block">Confirm new password</Label>
                <Input id="confirm-password" type="password" className="h-11" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" aria-invalid={!!error} aria-describedby={error ? "reset-error" : undefined} />
              </div>
              {error && <p id="reset-error" role="alert" className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="h-11 w-full text-base" disabled={saving} aria-busy={saving}>
                {saving ? "Saving..." : "Save new password"}
              </Button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
};

export default ResetPassword;
