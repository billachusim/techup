import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getSupabase } from "@/integrations/supabase/lazy";

const RESET_REDIRECT = "https://techfaculty.ng/reset-password";

/** Asks for an email and sends a reset link. Always shows the same message so it never reveals who has an account. */
export const ForgotPasswordForm = ({ onBack }: { onBack: () => void }) => {
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    setSending(true);
    try {
      const supabase = await getSupabase();
      const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: RESET_REDIRECT });
      if (err && (err.status === 429 || /rate limit/i.test(err.message))) {
        setError("Too many requests right now. Please wait a few minutes and try again.");
        return;
      }
      setSent(true);
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      {sent ? (
        <div role="status" className="rounded-xl border border-border bg-muted/50 p-4 text-sm text-foreground">
          If that email is registered, we sent a link to reset your password. Check your inbox and spam folder.
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <p className="text-sm text-muted-foreground">Enter your email and we'll send you a link to set a new password.</p>
          <div>
            <Label htmlFor="forgot-email" className="mb-1.5 block">Email</Label>
            <Input
              id="forgot-email"
              type="email"
              className="h-11"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="john@example.com"
              autoComplete="email"
              aria-invalid={!!error}
              aria-describedby={error ? "forgot-error" : undefined}
            />
          </div>
          {error && <p id="forgot-error" role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="h-11 w-full text-base" disabled={sending} aria-busy={sending}>
            {sending ? "Sending..." : "Send reset link"}
          </Button>
        </form>
      )}
      <div className="text-center">
        <button type="button" onClick={onBack} className="inline-flex min-h-11 items-center text-sm font-medium text-link hover:underline">
          ← Back to sign in
        </button>
      </div>
    </div>
  );
};
