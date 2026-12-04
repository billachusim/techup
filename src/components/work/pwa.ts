// Home-screen install and push notifications for Tech Faculty Work.
//
// Pushes go out through the same Firebase sender as the Tech Faculty app (app_push_outbox ->
// pushRelay -> FCM), so a browser only needs an FCM token saved in app_device_tokens with
// platform 'web'. Firebase's web SDK is loaded from Google's CDN only when someone turns
// notifications on, so it adds nothing to the page until then.
import { getSupabase } from "@/integrations/supabase/lazy";
import { FIREBASE_WEB, FIREBASE_VAPID_KEY } from "./firebase-config";
import { onWorkHost } from "./host";

const SW_URL = "/work-sw.js";
const SCOPE = onWorkHost() ? "/" : "/work";
const FB = "https://www.gstatic.com/firebasejs/11.10.0";
const TOKEN_KEY = "tfwork.push";

export function registerWorkServiceWorker() {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator))
    return;
  navigator.serviceWorker
    .register(SW_URL, { scope: SCOPE })
    .catch(() => undefined);
}

const isIOS = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const standalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

export const pushSupported = () =>
  typeof window !== "undefined" &&
  "serviceWorker" in navigator &&
  ("Notification" in window || isIOS());

/** "on" | "denied" | "install" (iPhone, not added to Home Screen yet) | "off" */
export function pushState(): "on" | "denied" | "install" | "off" {
  if (typeof window === "undefined") return "off";
  if (isIOS() && !standalone()) return "install";
  if (!("Notification" in window)) return "off";
  if (Notification.permission === "denied") return "denied";
  try {
    if (
      Notification.permission === "granted" &&
      localStorage.getItem(TOKEN_KEY)
    )
      return "on";
  } catch {
    /* storage blocked */
  }
  return "off";
}

/** Asks for permission, gets an FCM token and saves it. Returns a short message for a toast. */
export async function enablePush(): Promise<string> {
  if (isIOS() && !standalone())
    return "On iPhone, add Tech Faculty Work to your Home Screen first, open it from there, then turn on notifications.";
  if (!("Notification" in window) || !("serviceWorker" in navigator))
    return "This browser can't show notifications.";
  const permission = await Notification.requestPermission();
  if (permission !== "granted")
    return "Notifications are blocked. Allow them in your browser settings.";
  if (!FIREBASE_WEB)
    return "Notifications are allowed. They will start arriving once our team finishes setting them up.";
  try {
    const reg =
      (await navigator.serviceWorker.getRegistration(SCOPE)) ??
      (await navigator.serviceWorker.register(SW_URL, { scope: SCOPE }));
    await navigator.serviceWorker.ready;
    const app = await import(/* @vite-ignore */ `${FB}/firebase-app.js`);
    const msg = await import(/* @vite-ignore */ `${FB}/firebase-messaging.js`);
    const fb = app.getApps().length
      ? app.getApp()
      : app.initializeApp(FIREBASE_WEB);
    const token: string = await msg.getToken(msg.getMessaging(fb), {
      serviceWorkerRegistration: reg,
      ...(FIREBASE_VAPID_KEY ? { vapidKey: FIREBASE_VAPID_KEY } : {}),
    });
    if (!token) return "Couldn't turn on notifications. Please try again.";
    const sb = await getSupabase();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- app_* tables newer than generated types
    const { error } = await (sb as unknown as { from: (t: string) => any })
      .from("app_device_tokens")
      .upsert({
        token,
        platform: "web",
        last_seen_at: new Date().toISOString(),
      });
    if (error) return "Couldn't save this device. Please try again.";
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {
      /* storage blocked */
    }
    return "Notifications are on for this device.";
  } catch {
    return "Couldn't turn on notifications. Please try again.";
  }
}

/** Call before signing out so this browser stops getting that account's alerts. */
export async function disablePush() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;
    const sb = await getSupabase();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- app_* tables newer than generated types
    await (sb as unknown as { from: (t: string) => any })
      .from("app_device_tokens")
      .delete()
      .eq("token", token);
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* best effort */
  }
}

/**
 * iPhone Home Screen app fix. With the translucent status bar, iOS sometimes reports the
 * viewport shorter than the screen by the status-bar height, which left a white strip under
 * the tab bar. When that happens we size the app to the full screen ourselves (keyboard
 * open: back to the normal layout).
 */
export function fitStandaloneViewport(): () => void {
  if (typeof window === "undefined" || !isIOS() || !standalone())
    return () => undefined;
  const root = document.documentElement;
  const fit = () => {
    const vv = window.visualViewport;
    const ih = window.innerHeight;
    const portrait = window.matchMedia("(orientation: portrait)").matches;
    const sh = portrait
      ? Math.max(screen.width, screen.height)
      : Math.min(screen.width, screen.height);
    const keyboard = !!vv && vv.height < ih - 120;
    const gap = sh - ih;
    if (!keyboard && gap > 0 && gap < 140) {
      root.style.setProperty("--tfw-h", `${sh}px`);
      root.classList.add("tfw-fit");
    } else {
      root.style.removeProperty("--tfw-h");
      root.classList.remove("tfw-fit");
    }
  };
  fit();
  window.addEventListener("resize", fit);
  window.addEventListener("orientationchange", fit);
  window.visualViewport?.addEventListener("resize", fit);
  return () => {
    window.removeEventListener("resize", fit);
    window.removeEventListener("orientationchange", fit);
    window.visualViewport?.removeEventListener("resize", fit);
    root.style.removeProperty("--tfw-h");
    root.classList.remove("tfw-fit");
  };
}
