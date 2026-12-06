import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { getSupabase } from "@/integrations/supabase/lazy";
import { GoogleAuthButton } from "@/components/Auth/GoogleAuthButton";

function friendlyAuthError(error: unknown): string {
  const msg = error instanceof Error ? error.message : "";
  if (/ID and password|Too many tries|doesn't look like/i.test(msg)) return msg;
  if (/invalid login credentials/i.test(msg)) return "That email and password don't match. Check them and try again.";
  if (/email not confirmed/i.test(msg)) return "Please confirm your email first. Check your inbox for the link we sent.";
  if (/network|fetch/i.test(msg)) return "We couldn't reach the server. Check your connection and try again.";
  return msg || "Invalid email or password.";
}

interface LoginFormProps {
  onSuccess: () => void;
  onForgotPassword: () => void;
}

export const LoginForm = ({ onSuccess, onForgotPassword }: LoginFormProps) => {
  const [email, setEmail] = useState("");
  // Bill 6 Dec 2026: Talent ID, Faculty ID or Business ID works in place of the email.
  const [useId, setUseId] = useState(false);
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim() || !password.trim()) {
      toast({
        title: "Missing Credentials",
        description: useId ? "Please enter your ID and password." : "Please enter your email and password.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      const supabase = await getSupabase();
      if (useId) {
        const res = await fetch("/api/public/id-sign-in", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ id: email.trim(), password }),
        });
        const body = (await res.json().catch(() => ({}))) as { error?: string; access_token?: string; refresh_token?: string };
        if (!res.ok || !body.access_token || !body.refresh_token) throw new Error(body.error || "That ID and password don't match.");
        const { error } = await supabase.auth.setSession({ access_token: body.access_token, refresh_token: body.refresh_token });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: password,
        });
        if (error) throw error;
      }

      toast({
        title: "Welcome Back!",
        description: "You've been signed in successfully.",
      });

      onSuccess();
    } catch (error) {
      console.error("Login error:", error);
      toast({
        title: "Login Failed",
        description: friendlyAuthError(error),
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-4">
    <GoogleAuthButton label="Continue with Google" onSuccess={onSuccess} />

    <div className="flex items-center gap-3">
      <span className="h-px flex-1 bg-border" />
      <span className="text-xs uppercase tracking-wide text-muted-foreground">or</span>
      <span className="h-px flex-1 bg-border" />
    </div>

    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <Label htmlFor="login-email">{useId ? "Talent, Faculty or Business ID" : "Email"}</Label>
          <button
            type="button"
            onClick={() => { setUseId((v) => !v); setEmail(""); }}
            className="inline-flex min-h-11 items-center text-xs font-medium text-link hover:underline"
          >
            {useId ? "Use email instead" : "Use your ID instead"}
          </button>
        </div>
        <Input
          id="login-email"
          type={useId ? "text" : "email"}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={useId ? "e.g. TF1A2B3C4D" : "john@example.com"}
          autoComplete={useId ? "username" : "email"}
          autoCapitalize={useId ? "characters" : undefined}
          className="h-11"
        />
      </div>

      <div>
        <Label htmlFor="login-password" className="mb-1.5 block">Password</Label>
        <Input
          id="login-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
          autoComplete="current-password"
          className="h-11"
        />
      </div>

      <div className="text-right">
        <button
          type="button"
          onClick={onForgotPassword}
          className="inline-flex min-h-11 items-center text-sm font-medium text-link hover:underline"
        >
          Forgot your password?
        </button>
      </div>

      <Button type="submit" className="h-11 w-full text-base" disabled={isLoading} aria-busy={isLoading}>
        {isLoading ? "Signing In..." : "Sign In"}
      </Button>
    </form>
    </div>
  );
};
