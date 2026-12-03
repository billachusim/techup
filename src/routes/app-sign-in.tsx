import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/seo";

// Google / Apple sign-in for the Tech Faculty mobile app (Bill, 4 Dec 2026).
// The app opens /~oauth/initiate in a private sign-in sheet with redirect_uri set to this page.
// The same Lovable Cloud login the website uses signs the person in here, and this page hands the
// session back to the app through its own link scheme only (never another site). The website
// session is cleared from this browser straight after, so nothing lingers.
const APP_CALLBACK = "ng.techfaculty.app://auth";

export const Route = createFileRoute("/app-sign-in")({
  head: () =>
    pageHead({
      title: "Signing you in",
      description: "Finishing sign-in for the Tech Faculty app.",
      path: "/app-sign-in",
      noindex: true,
    }),
  component: AppSignIn,
});

function AppSignIn() {
  const [message, setMessage] = useState("Signing you in to the Tech Faculty app...");

  useEffect(() => {
    let done = false;
    const params = new URLSearchParams(window.location.search);
    const appState = (params.get("s") ?? "").replace(/[^a-zA-Z0-9]/g, "").slice(0, 64);
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const failure = hash.get("error_description") ?? params.get("error_description") ?? params.get("error");

    const finish = async () => {
      if (done) return;
      if (failure) {
        done = true;
        setMessage("Sign-in was cancelled. You can close this and try again in the app.");
        window.location.replace(`${APP_CALLBACK}#error=${encodeURIComponent(failure)}&s=${appState}`);
        return;
      }
      // The login hands tokens back in the address; the site's client may already have read them.
      let refresh = hash.get("refresh_token");
      if (!refresh) {
        const { data } = await supabase.auth.getSession();
        refresh = data.session?.refresh_token ?? null;
      }
      if (!refresh || done) return;
      done = true;
      const back = `${APP_CALLBACK}#refresh_token=${encodeURIComponent(refresh)}&s=${appState}`;
      // Forget the website copy of this session in the sign-in sheet. signOut() would also end it
      // on the server, which would log the app out, so only the stored copy is removed.
      try {
        Object.keys(window.localStorage).filter((k) => k.startsWith("sb-")).forEach((k) => window.localStorage.removeItem(k));
      } catch {
        /* storage blocked: the private sign-in sheet is discarded anyway */
      }
      setMessage("Done. Returning to the app...");
      window.location.replace(back);
    };

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) void finish();
    });
    void finish();
    const timer = window.setTimeout(() => {
      if (!done) setMessage("This is taking longer than usual. Close this and try again in the app.");
    }, 15000);
    return () => {
      sub.subscription.unsubscribe();
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <main className="flex min-h-[60vh] items-center justify-center px-4 text-center">
      <p className="text-lg text-muted-foreground">{message}</p>
    </main>
  );
}
