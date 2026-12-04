import "./lib/error-capture";
import { workerCtx } from "./lib/worker-ctx";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { foreignCountry, nigerianState } from "./lib/visitor-state";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

// Visitor's Nigerian state for the homepage hero line, from Cloudflare's IP lookup.
// Answered here, before the app, so it costs no SSR work and is never cached.
function visitorStateResponse(request: Request): Response {
  const cf = (request as Request & { cf?: { country?: unknown; region?: unknown } }).cf;
  const h = request.headers;
  // request.cf is not always passed through by the host, so fall back to the
  // geolocation headers Cloudflare (and some hosts) add to proxied requests.
  const country = cf?.country ?? h.get("cf-ipcountry") ?? h.get("x-vercel-ip-country") ?? h.get("x-country-code") ?? undefined;
  const region = cf?.region ?? h.get("cf-region") ?? h.get("x-vercel-ip-country-region-name") ?? h.get("x-region") ?? undefined;
  const body: Record<string, unknown> = {
    state: nigerianState(country, region),
    country: foreignCountry(country),
    cc: typeof country === "string" ? country : null,
  };
  // ?debug=1 lists which location-related header names arrived (names only, no values).
  if (new URL(request.url).searchParams.get("debug") === "1") {
    body.cf = Boolean(cf);
    body.headers = [...h.keys()].filter((k) => /country|region|city|geo|^cf-|location|lat|lon/i.test(k));
  }
  return new Response(JSON.stringify(body), {
    headers: { "content-type": "application/json", "cache-control": "private, no-store" },
  });
}

// work.techfaculty.ng is Tech Faculty Work at the root: "/" serves the /work app (the router's
// rewrite keeps the address bar on "/"), and "/work" or any other page on that address goes to
// "/". Sign-in, APIs and static files pass through.
const WORK_PASS = /^\/(work\.webmanifest|work-sw\.js|work-icons\/|login|reset-password|api\/|lovable|assets\/|_)/;
function workHost(request: Request): Response | Request | null {
  const url = new URL(request.url);
  if (!url.hostname.startsWith("work.")) return null;
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  const path = url.pathname;
  if (path === "/") {
    const inner = new URL(url);
    inner.pathname = "/work";
    return new Request(inner.toString(), request);
  }
  if (WORK_PASS.test(path) || (path !== "/work" && /\.[a-z0-9]{2,11}$/i.test(path))) return null;
  const to = new URL("/", url);
  if (path === "/work" || path === "/work/") to.search = url.search;
  return new Response(null, { status: 302, headers: { Location: to.toString(), "Cache-Control": "no-store" } });
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    if (new URL(request.url).pathname === "/api/public/visitor-state") {
      return visitorStateResponse(request);
    }
    const toWork = workHost(request);
    if (toWork instanceof Response) return toWork;
    if (toWork) request = toWork;
    try {
      const handler = await getServerEntry();
      const response = await workerCtx.run(ctx as { waitUntil?: (p: Promise<unknown>) => void }, () =>
        handler.fetch(request, env, ctx),
      );
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
