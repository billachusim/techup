#!/usr/bin/env bash
# Run as root on the Hetzner server. Installs Node + Caddy, the relay as a systemd
# service, and Caddy on :8443 for pay-relay.techfaculty.ng. Prints the token once.
set -euo pipefail
command -v node >/dev/null || { curl -fsSL https://deb.nodesource.com/setup_22.x | bash -; apt-get install -y nodejs; }
command -v caddy >/dev/null || { apt-get install -y debian-keyring debian-archive-keyring apt-transport-https curl;
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg;
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list;
  apt-get update; apt-get install -y caddy; }
install -d -m 750 /opt/flw-relay
install -m 640 relay.mjs /opt/flw-relay/relay.mjs
if [ ! -f /opt/flw-relay/env ]; then
  echo "RELAY_TOKEN=$(openssl rand -hex 32)" > /opt/flw-relay/env; chmod 600 /opt/flw-relay/env
  echo "New relay token (put it in the site secret FLW_RELAY_TOKEN):"; cat /opt/flw-relay/env
fi
id flwrelay >/dev/null 2>&1 || useradd --system --no-create-home flwrelay
chown -R flwrelay /opt/flw-relay
cat > /etc/systemd/system/flw-relay.service <<'UNIT'
[Unit]
Description=Flutterwave payout relay
After=network-online.target
[Service]
User=flwrelay
EnvironmentFile=/opt/flw-relay/env
ExecStart=/usr/bin/node /opt/flw-relay/relay.mjs
Restart=always
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
[Install]
WantedBy=multi-user.target
UNIT
grep -q "pay-relay.techfaculty.ng" /etc/caddy/Caddyfile 2>/dev/null || cat >> /etc/caddy/Caddyfile <<'CADDY'

pay-relay.techfaculty.ng:8443 {
	reverse_proxy 127.0.0.1:8787
}
CADDY
systemctl daemon-reload
systemctl enable --now flw-relay
systemctl reload caddy || systemctl restart caddy
ufw status >/dev/null 2>&1 && ufw allow 8443/tcp || true
echo "Relay up. Test: curl https://pay-relay.techfaculty.ng:8443/flw/health"
