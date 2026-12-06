import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "@/lib/router-compat";
import { LoginForm } from "@/components/Auth/LoginForm";
import { SignupForm } from "@/components/Auth/SignupForm";
import { ForgotPasswordForm } from "@/components/Auth/ForgotPasswordForm";

function sanitizeNext(next: string | null): string {
  if (!next) return "/";
  if (!next.startsWith("/") || next.startsWith("//")) return "/";
  return next;
}

const Login = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = sanitizeNext(params.get("next"));
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");

  const goNext = () => navigate(next, { replace: true });
  // TF Work is sign-in only: new people make their account and talent profile on the website first,
  // then the profile page sends them back to TF Work.
  const fromWork = next === "/work" || next.startsWith("/work?") || next.startsWith("/work/");
  const onWorkHost = typeof window !== "undefined" && window.location.hostname.startsWith("work.");
  const talentJoin = `${onWorkHost ? "https://techfaculty.ng" : ""}/login?next=${encodeURIComponent("/talent/profile?next=/work")}`;

  return (
    <main className="flex min-h-dvh items-center justify-center bg-muted/40 px-4 py-12 sm:py-16">
      <div className="w-full max-w-md">
        <div className="space-y-6 rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <div className="space-y-2 text-center">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {mode === "login" ? "Sign in to Tech Faculty" : mode === "forgot" ? "Reset your password" : "Create your Tech Faculty account"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {mode === "forgot" ? "We'll email you a secure link." : mode === "login" ? "Access your dashboard, courses, and integrations." : "Join to enroll in courses and connect AI clients."}
            </p>
          </div>

          {mode === "login" ? (
            <LoginForm onSuccess={goNext} onForgotPassword={() => setMode("forgot")} />
          ) : mode === "forgot" ? (
            <ForgotPasswordForm onBack={() => setMode("login")} />
          ) : (
            <SignupForm onSuccess={goNext} />
          )}

          {mode !== "forgot" && <div className="border-t border-border pt-4 text-center text-sm text-muted-foreground">
            {mode === "login" && fromWork ? (
              <>
                New to Tech Faculty?{" "}
                <a href={talentJoin} className="inline-flex min-h-11 items-center font-medium text-link hover:underline">
                  Join as a talent
                </a>
                <span className="block text-xs">Create your account and talent profile first, then you'll come back here.</span>
              </>
            ) : mode === "login" ? (
              <>
                New here?{" "}
                <button type="button" className="inline-flex min-h-11 items-center font-medium text-link hover:underline" onClick={() => setMode("signup")}>
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button type="button" className="inline-flex min-h-11 items-center font-medium text-link hover:underline" onClick={() => setMode("login")}>
                  Sign in
                </button>
              </>
            )}
          </div>}
        </div>

        <div className="mt-4 text-center text-sm text-muted-foreground">
          <Link to="/" className="inline-flex min-h-11 items-center hover:underline">← Back to home</Link>
        </div>
      </div>
    </main>
  );
};

export default Login;