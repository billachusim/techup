import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { getSupabase } from "@/integrations/supabase/lazy";
import { GoogleAuthButton } from "@/components/Auth/GoogleAuthButton";

function friendlyAuthError(error: unknown): string {
  const msg = error instanceof Error ? error.message : "";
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
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim() || !password.trim()) {
      toast({
        title: "Missing Credentials",
        description: "Please enter your email and password.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      const supabase = await getSupabase();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password,
      });

      if (error) throw error;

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
        <Label htmlFor="login-email" className="mb-1.5 block">Email</Label>
        <Input
          id="login-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="john@example.com"
          autoComplete="email"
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
