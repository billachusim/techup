import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { LayoutDashboard } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { getSupabase } from "@/integrations/supabase/lazy";
import { useUser } from "@/contexts/UserContext";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SignupForm } from "@/components/Auth/SignupForm";
import { LoginForm } from "@/components/Auth/LoginForm";
import { Link } from "@/lib/router-compat";

const GetStarted = () => {
  // Most visitors here are new (rep links, "Sign Up Free"), so Sign Up is the default tab.
  const [activeTab, setActiveTab] = useState<"login" | "signup">("signup");
  const [showForgotPasswordDialog, setShowForgotPasswordDialog] = useState(false);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState("");
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const { toast } = useToast();
  const { isLoggedIn, userData, logout } = useUser();

  // Rep links (/r/CODE) and "Sign Up Free" land on /#get-started: bring the form into view.
  useEffect(() => {
    if (typeof window === "undefined" || window.location.hash !== "#get-started") return;
    const t = window.setTimeout(() => document.getElementById("get-started")?.scrollIntoView({ behavior: "smooth" }), 300);
    return () => window.clearTimeout(t);
  }, []);

  const handleSignupSuccess = () => {
    setActiveTab("login");
  };

  const handleForgotPasswordSubmit = async () => {
    if (!forgotPasswordEmail.trim()) {
      toast({ title: "Email Required", description: "Please enter your email address.", variant: "destructive" });
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(forgotPasswordEmail)) {
      toast({ title: "Invalid Email", description: "Please enter a valid email address.", variant: "destructive" });
      return;
    }
    setIsResettingPassword(true);
    try {
      const supabase = await getSupabase();
      const { error } = await supabase.auth.resetPasswordForEmail(forgotPasswordEmail.trim(), {
        redirectTo: `${window.location.origin}/`,
      });
      if (error) throw error;
      toast({ title: "Password Reset Email Sent", description: "Check your email for a password reset link." });
      setShowForgotPasswordDialog(false);
      setForgotPasswordEmail("");
    } catch (error) {
      toast({ title: "Reset Failed", description: (error instanceof Error && error.message) || "Unable to send password reset email.", variant: "destructive" });
    } finally {
      setIsResettingPassword(false);
    }
  };

  return (
    <section id="get-started" className="border-t border-border bg-accent/5 px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
      <div className="mx-auto w-full max-w-6xl">
        {isLoggedIn ? (
          <div className="text-center space-y-6">
            <h2 className="mb-4 text-2xl font-bold tracking-tight sm:text-3xl">
              Welcome Back, {userData?.name}!
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Head to your dashboard to track progress, view upcoming classes, and access your certificates.
            </p>
            <Link to="/dashboard">
              <Button size="lg" className="h-12 w-full gap-2 bg-gradient-green sm:w-auto hover:opacity-90">
                <LayoutDashboard size={20} />
                Go to Dashboard
              </Button>
            </Link>
          </div>
        ) : (
          <>
            <div className="mx-auto mb-8 max-w-2xl text-center sm:mb-10">
              <h2 className="mb-4 text-2xl font-bold tracking-tight sm:text-3xl">
                Join the{" "}
                <span className="bg-gradient-to-r from-primary via-[hsl(170,100%,47%)] to-[hsl(180,100%,45%)] bg-clip-text text-transparent">
                  Faculty
                </span>
              </h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Create your account to access courses, track your progress, join communities, and start your tech career journey. Already a member? Log in below.
              </p>
            </div>

            <Card className="mx-auto max-w-2xl rounded-3xl border-border bg-card shadow-sm">
              <CardContent className="p-4 sm:p-8">
                <Tabs value={activeTab} onValueChange={(val) => setActiveTab(val as "login" | "signup")} className="w-full">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="login">Login</TabsTrigger>
                    <TabsTrigger value="signup">Sign Up</TabsTrigger>
                  </TabsList>
                  <TabsContent value="login" className="mt-6">
                    <LoginForm
                      onSuccess={() => {
                        toast({ title: "Welcome Back!", description: "You've been logged in successfully." });
                      }}
                      onForgotPassword={() => setShowForgotPasswordDialog(true)}
                    />
                  </TabsContent>
                  <TabsContent value="signup" className="mt-6">
                    <SignupForm onSuccess={handleSignupSuccess} />
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </>
        )}

        {/* Forgot Password Dialog */}
        <Dialog open={showForgotPasswordDialog} onOpenChange={setShowForgotPasswordDialog}>
          <DialogContent className="sm:max-w-[450px]">
            <DialogHeader>
              <DialogTitle>Reset Your Password</DialogTitle>
              <DialogDescription>
                Enter your email address and we'll send you a link to reset your password.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="forgot-password-email">Email Address</Label>
                <Input
                  id="forgot-password-email"
                  type="email"
                  placeholder="your.email@example.com"
                  value={forgotPasswordEmail}
                  onChange={(e) => setForgotPasswordEmail(e.target.value)}
                  maxLength={255}
                />
              </div>
              <Button
                onClick={handleForgotPasswordSubmit}
                className="w-full bg-gradient-green text-background hover:opacity-90"
                size="lg"
                disabled={isResettingPassword}
              >
                {isResettingPassword ? "Sending..." : "Send Reset Link"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </section>
  );
};

export default GetStarted;
