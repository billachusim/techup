import { useEffect, useState } from "react";
import { useSearchParams, Link } from "@/lib/router-compat";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import SocialTasks from "@/components/SocialTasks";
import { CheckCircle, LayoutDashboard, ArrowRight, Loader2, Clock, XCircle } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getSupabase } from "@/integrations/supabase/lazy";
import { trackPurchase } from "@/lib/analytics";

type PaymentState = "checking" | "active" | "pending" | "failed";

// Flutterwave's webhook can land a few seconds after the redirect, so a
// payment that isn't confirmed yet is checked again a few times.
const RETRIES = 5;
const RETRY_MS = 3000;

const PaymentSuccess = () => {
  const [searchParams] = useSearchParams();
  const facultyId = searchParams.get("faculty_id") || "";
  const plan = searchParams.get("plan") || "";
  const txRef = searchParams.get("tx_ref") || "";
  const redirectStatus = searchParams.get("status") || "";
  const [state, setState] = useState<PaymentState>(
    !txRef || redirectStatus === "cancelled" || redirectStatus === "failed" ? "failed" : "checking",
  );

  useEffect(() => {
    if (state !== "checking") return;
    let cancelled = false;
    (async () => {
      const supabase = await getSupabase();
      for (let attempt = 0; attempt < RETRIES && !cancelled; attempt++) {
        const { data } = await supabase.functions.invoke("verify-payment", { body: { txRef } });
        const status = data?.status;
        if (status === "active" || status === "failed" || status === "not_found") {
          if (!cancelled) setState(status === "active" ? "active" : "failed");
          return;
        }
        await new Promise((r) => setTimeout(r, RETRY_MS));
      }
      if (!cancelled) setState("pending");
    })();
    return () => { cancelled = true; };
  }, [state, txRef]);

  useEffect(() => {
    if (state === "active" && txRef) trackPurchase(txRef, plan);
  }, [state, txRef, plan]);

  const heading = {
    checking: "Confirming your payment…",
    active: "Payment Successful! 🎉",
    pending: "Payment is still processing",
    failed: "Payment not completed",
  }[state];
  const subheading = {
    checking: "This takes a few seconds. Please keep this page open.",
    active: "Your enrollment has been confirmed and activated.",
    pending: "We haven't received confirmation from the payment provider yet. Your plan activates automatically once it arrives. Check your dashboard in a few minutes.",
    failed: "We couldn't confirm a payment for this enrollment, so it hasn't been activated. If you were charged, message us on WhatsApp with your reference below.",
  }[state];
  const StatusIcon = { checking: Loader2, active: CheckCircle, pending: Clock, failed: XCircle }[state];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="pt-24 pb-16 px-4">
        <div className="container mx-auto max-w-lg">
          <Card className="rounded-2xl border border-border shadow-sm">
            <CardContent className="space-y-6 p-6 text-center sm:p-8">
              <div className="flex justify-center">
                <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
                  <StatusIcon aria-hidden="true" className={`w-10 h-10 text-link ${state === "checking" ? "animate-spin" : ""}`} />
                </div>
              </div>

              <div className="space-y-2" role="status" aria-live="polite">
                <h1 className="text-2xl md:text-3xl font-bold">{heading}</h1>
                <p className="text-muted-foreground">{subheading}</p>
              </div>

              {facultyId && (
                <div className="rounded-xl border border-border bg-muted/50 p-4">
                  <p className="text-sm text-muted-foreground">Your Faculty ID</p>
                  <p className="text-xl font-bold text-link">{facultyId}</p>
                </div>
              )}

              {plan && (
                <div className="rounded-xl border border-border bg-muted/50 p-4">
                  <p className="text-sm text-muted-foreground">Enrolled Plan</p>
                  <p className="text-lg font-semibold">{plan}</p>
                </div>
              )}

              {state !== "active" && txRef && (
                <p className="text-xs text-muted-foreground break-all">Payment reference: {txRef}</p>
              )}

              {state === "active" && (
              <div className="space-y-3 text-left text-sm text-muted-foreground bg-muted/50 rounded-lg p-4">
                <p className="font-semibold text-foreground">What's Next?</p>
                <ul className="space-y-2">
                  <li>✅ Your enrollment is now <span className="font-semibold text-link">active</span></li>
                  <li>📧 You'll receive a confirmation email shortly</li>
                  <li>💬 Join your cohort's WhatsApp group from your dashboard</li>
                  <li>📚 Start accessing your courses immediately</li>
                </ul>
              </div>
              )}

              {state === "active" && <SocialTasks audience="student" showReview={false} />}

              <div className="flex flex-col sm:flex-row gap-3">
                <Button asChild className="h-11 flex-1 gap-2">
                  <Link to="/dashboard">
                    <LayoutDashboard size={18} aria-hidden="true" />
                    Go to Dashboard
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-11 flex-1 gap-2">
                  <Link to="/">
                    Home <ArrowRight size={18} aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default PaymentSuccess;
