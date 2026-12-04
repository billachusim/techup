# Flutterwave relay (fixed IP for payouts)

Flutterwave accepts transfer API calls only from whitelisted IPs. The website has no
fixed outbound IP, so `src/lib/flutterwave-payouts.server.ts` sends Flutterwave calls
through this relay when `FLW_RELAY_URL` is set.

- Host: Hetzner `tf-logs` (5.222.6.43), already rented for the security logs.
- `relay.mjs` listens on 127.0.0.1:8787; Caddy serves it at
  `https://pay-relay.techfaculty.ng:8443/flw` with a Let's Encrypt certificate.
- Holds no Flutterwave key. Checks `x-relay-token` (`FLW_RELAY_TOKEN` on the site,
  `RELAY_TOKEN` here) and forwards only the payout endpoints in `ALLOWED`.
- Whitelist 5.222.6.43 in Flutterwave (Settings > Whitelisted IP addresses; needs
  Bill's one-time code).

Site secrets: `FLW_RELAY_URL=https://pay-relay.techfaculty.ng:8443/flw`,
`FLW_RELAY_TOKEN=<same token>`. Setup: `setup.sh` (run as root on the server).
