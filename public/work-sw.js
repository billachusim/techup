// Tech Faculty Work service worker (scope /work, or / on work.techfaculty.ng): shows push notifications and opens the right
// chat when one is tapped. Pushes come from Firebase Cloud Messaging (the same sender as the
// Tech Faculty app). It does not cache pages, so the app is always the live version.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);

// On work.techfaculty.ng the app lives at "/"; on techfaculty.ng it is "/work".
const BASE = self.location.hostname.startsWith("work.") ? "/" : "/work";
const isAppPath = (p) =>
  BASE === "/" ? p === "/" || p.startsWith("/work") : p.startsWith("/work");

// "/chat/<conv>?thread=<root>" (the app's links) -> "<BASE>?c=<conv>&t=<root>"
function workUrl(link) {
  if (!link) return BASE;
  const m = String(link).match(
    /\/chat\/([0-9a-f-]{36})(?:\?thread=([0-9a-f-]{36}))?/i,
  );
  if (m) return BASE + "?c=" + m[1] + (m[2] ? "&t=" + m[2] : "");
  const s = String(link);
  return s.startsWith("/work") ? BASE + s.slice(5).replace(/^\//, "") : BASE;
}

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch (e) {
    payload = {
      notification: {
        title: "Tech Faculty Work",
        body: event.data ? event.data.text() : "",
      },
    };
  }
  const n = payload.notification || {};
  const data = payload.data || {};
  const title = n.title || data.title || "Tech Faculty Work";
  const link = workUrl(
    data.link || (payload.fcmOptions && payload.fcmOptions.link),
  );
  event.waitUntil(
    self.registration.showNotification(title, {
      body: n.body || data.body || "",
      icon: "/work-icons/icon-192.png",
      badge: "/work-icons/icon-192.png",
      tag: link,
      renotify: true,
      data: { link },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const link =
    (event.notification.data && event.notification.data.link) || BASE;
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((list) => {
        for (const c of list) {
          if (isAppPath(new URL(c.url).pathname) && "focus" in c) {
            c.navigate(link);
            return c.focus();
          }
        }
        return self.clients.openWindow(link);
      }),
  );
});
