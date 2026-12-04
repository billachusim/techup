// Fixed-address relay for Flutterwave transfer calls (Bill, 4 Dec 2026).
//
// Flutterwave only accepts transfer API calls from whitelisted IP addresses, and the
// website host has no fixed address. This relay runs on our Hetzner server
// (tf-logs, 5.222.6.43) and forwards a short allowlist of Flutterwave v3 calls.
// It stores no Flutterwave key: the website sends its own Authorization header, and
// the relay only checks the shared relay token. No dependencies; Node 18+.
//
//   RELAY_TOKEN=... PORT=8787 node relay.mjs        (Caddy terminates TLS in front)
import http from "node:http";
import crypto from "node:crypto";

const TOKEN = process.env.RELAY_TOKEN || "";
const PORT = Number(process.env.PORT || 8787);
if (TOKEN.length < 32) throw new Error("RELAY_TOKEN must be at least 32 characters");

const ALLOWED = [
  ["GET", /^\/banks\/NG$/],
  ["POST", /^\/accounts\/resolve$/],
  ["GET", /^\/balances\/NGN$/],
  ["GET", /^\/transfers\/fee\?[A-Za-z0-9=&._-]+$/],
  ["POST", /^\/transfers$/],
  ["GET", /^\/transfers\/\d+$/],
  ["GET", /^\/transfers\?[A-Za-z0-9=&._-]+$/],
];

const same = (a, b) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

http
  .createServer(async (req, res) => {
    const send = (code, body) => {
      res.writeHead(code, { "Content-Type": "application/json" });
      res.end(typeof body === "string" ? body : JSON.stringify(body));
    };
    try {
      const path = (req.url || "").replace(/^\/flw/, "");
      if (req.method === "GET" && path === "/health") return send(200, { ok: true });
      if (!same(String(req.headers["x-relay-token"] || ""), TOKEN)) return send(401, { status: "error", message: "relay: not allowed" });
      if (!ALLOWED.some(([m, re]) => m === req.method && re.test(path))) return send(403, { status: "error", message: "relay: path not allowed" });
      const auth = String(req.headers.authorization || "");
      if (!/^Bearer FLWSECK/.test(auth)) return send(401, { status: "error", message: "relay: no Flutterwave key" });
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const body = chunks.length ? Buffer.concat(chunks) : undefined;
      if (body && body.length > 20_000) return send(413, { status: "error", message: "relay: body too large" });
      const up = await fetch(`https://api.flutterwave.com/v3${path}`, {
        method: req.method,
        headers: { Authorization: auth, Accept: "application/json", ...(body ? { "Content-Type": "application/json" } : {}) },
        body,
      });
      const text = await up.text();
      console.log(new Date().toISOString(), req.method, path.split("?")[0], up.status);
      send(up.status, text);
    } catch (e) {
      console.error(new Date().toISOString(), "relay error", e?.message);
      send(502, { status: "error", message: "relay: upstream error" });
    }
  })
  .listen(PORT, "127.0.0.1", () => console.log(`flw relay on 127.0.0.1:${PORT}`));
