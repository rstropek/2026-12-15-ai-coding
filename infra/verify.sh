#!/usr/bin/env bash
# Checks every VM in $RESOURCE_GROUP (or only the VMs given as arguments):
# cloud-init finished, tool versions (node, git, gh, claude, codex, copilot, pi, opencode, sbx, uv, ...),
# bubblewrap sandbox, KVM for Docker Sandboxes, PostgreSQL, services, ~/workshop (builds), ports, HTTPS certificate.
# Waits for cloud-init to finish if it is still running.
# Each line is OK, WARN (nice-to-have) or FAIL.
#
#   ./verify.sh                  # all VMs
#   ./verify.sh vm-aicoding-00   # only this VM
set -euo pipefail
cd "$(dirname "$0")"
source ./config.sh

if (($# > 0)); then
  VMS="$*"
else
  VMS=$(az vm list -g "$RESOURCE_GROUP" --query "[].name" -o tsv | sort)
fi
[[ -z "$VMS" ]] && { echo "No VMs in $RESOURCE_GROUP"; exit 1; }

# Executed as root via run-command. The user-level checks go into a temp script
# that runs as the admin user (avoids sudo -i quoting issues).
read -r -d '' REMOTE <<'EOF' || true
U="__ADMIN_USER__"
cloud-init status --wait >/dev/null 2>&1 || true
echo "cloud-init: $(cloud-init status | tail -1)"
if [ -f /opt/workshop/READY ]; then echo "OK   READY marker"; else echo "FAIL READY marker missing (see /var/log/workshop-setup.log)"; fi
cat >/tmp/ws-check.sh <<'INNER'
cd "$HOME"
# Only what PAM gives every SSH session (also non-login, non-interactive shells): /etc/environment
set -a; . /etc/environment; set +a
ok()   { echo "OK   $*"; }
warn() { echo "WARN $*"; }
bad()  { echo "FAIL $*"; }
chk() { # label command...
  local label="$1" out; shift
  if out=$("$@" 2>&1); then ok "$label: $(head -1 <<<"$out")"; else bad "$label: $(head -1 <<<"$out")"; fi
}
chk "node"        node -v
chk "npm"         npm -v
chk "git"         git --version
chk "gh"          gh --version
chk "claude"      claude --version
chk "codex"       codex --version
chk "copilot"     copilot --version
chk "opencode"    opencode --version
chk "pi"          pi --version
chk "uv"          uv --version
chk "python"      bash -c 'python --version && python -c "import venv, ensurepip"'
chk "code-server" code-server --version
chk "jq/rg/tmux"  bash -c 'jq --version && rg --version | head -1 && tmux -V'
chk "socat"       bash -c 'socat -V | grep -m1 "socat version"'
chk "bubblewrap (bwrap --ro-bind / / --unshare-net -- true)" bwrap --ro-bind / / --unshare-net -- true
chk "bubblewrap with /proc and /dev" bwrap --ro-bind / / --proc /proc --dev /dev --unshare-net -- true
# Docker Sandboxes (nice-to-have, hence WARN). Uses the real group membership of a fresh session.
if out=$(sbx version 2>&1); then ok "sbx: $(head -1 <<<"$out")"; else warn "sbx: $(head -1 <<<"$out")"; fi
[ -r /dev/kvm ] && [ -w /dev/kvm ] && ok "/dev/kvm usable (nested virtualization)" || warn "/dev/kvm not usable: sbx cannot start sandboxes"
[ "$(psql -h localhost -tAc 'select 1' 2>&1)" = 1 ] && ok "postgresql: login via ~/.pgpass, $(psql --version)" || bad "postgresql: login failed"
command -v claude-via-mitmproxy.sh >/dev/null && chk "mitmweb" mitmweb --version || bad "claude-via-mitmproxy.sh missing"
PW=$(ls -d "$HOME"/.cache/ms-playwright/chromium* 2>/dev/null | xargs -r -n1 basename | tr '\n' ' ')
CHROME=$(find "$HOME/.cache/ms-playwright" -type f \( -name chrome-headless-shell -o -name headless_shell \) 2>/dev/null | head -1)
if [ -n "$CHROME" ] && "$CHROME" --no-sandbox --dump-dom 'data:text/html,<p>hi</p>' 2>/dev/null | grep -q '<p>hi</p>'; then
  ok "playwright chromium renders a page: $PW"
else
  bad "playwright chromium missing or not starting: $PW"
fi
if cd "$HOME/workshop" 2>/dev/null; then
  ok "~/workshop: next $(node -p 'require("next/package.json").version' 2>&1 | tail -1), $(git rev-list --count HEAD) commit(s)"
  # Build a throwaway copy, so that a running 'next dev' and its .next folder stay untouched
  B=$(mktemp -d); cp -a "$HOME/workshop" "$B/" && cd "$B/workshop" && rm -rf .next
  if out=$(NEXT_TELEMETRY_DISABLED=1 npm run build 2>&1); then
    ok "~/workshop builds"
  else
    bad "~/workshop build failed: $(tail -3 <<<"$out" | tr '\n' ' ')"
  fi
  cd "$HOME"; rm -rf "$B"
else
  bad "~/workshop missing"
fi
INNER
chmod 755 /tmp/ws-check.sh
cd /tmp && sudo -u "$U" -H bash /tmp/ws-check.sh
rm -f /tmp/ws-check.sh
for s in "code-server@$U" caddy postgresql; do
  [ "$(systemctl is-active "$s")" = active ] && echo "OK   service $s" || echo "FAIL service $s: $(systemctl is-active "$s")"
done
ss -ltn 'sport = :80' | tail -n +2 | grep -q . && echo "WARN port 80 in use" || echo "OK   port 80 free"
sudo -u "$U" sudo -n true 2>/dev/null && echo "OK   passwordless sudo for $U" || echo "WARN no passwordless sudo for $U"
EOF
REMOTE="${REMOTE//__ADMIN_USER__/$ADMIN_USER}"

OUT=$(mktemp -d)
trap 'rm -rf "$OUT"' EXIT
for vm in $VMS; do
  (
    fqdn=$(az network public-ip show -g "$RESOURCE_GROUP" -n "$vm-pip" --query dnsSettings.fqdn -o tsv 2>/dev/null || true)
    {
      echo "=== $vm ($fqdn)"
      az vm run-command invoke -g "$RESOURCE_GROUP" -n "$vm" --command-id RunShellScript \
        --scripts "$REMOTE" --query "value[0].message" -o tsv 2>&1 \
        | sed -e '/^Enable succeeded/d' -e '/^\[stdout\]/d' -e '/^\[stderr\]/d' -e '/^$/d' -e 's/^/  /'
      for p in 22 5432; do
        if timeout 5 bash -c "</dev/tcp/$fqdn/$p" 2>/dev/null; then echo "  OK   port $p reachable"; else echo "  FAIL port $p NOT reachable"; fi
      done
      # code-server via Caddy with a publicly trusted certificate (no -k!)
      code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 "https://$fqdn/healthz" || true)
      [[ "$code" == 200 ]] && echo "  OK   code-server https://$fqdn (200)" || echo "  FAIL code-server https://$fqdn ($code; 000 = TLS/connection failed)"
      for p in 8443 8081; do
        code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 "https://$fqdn:$p/" || true)
        case "$code" in
          000) echo "  FAIL https://$fqdn:$p (TLS/connection failed)" ;;
          502) echo "  OK   https://$fqdn:$p (502: certificate ok, nothing running behind it yet)" ;;
          *)   echo "  OK   https://$fqdn:$p ($code)" ;;
        esac
      done
    } >"$OUT/$vm.txt"
  ) &
done
wait
cat "$OUT"/*.txt

echo
BAD=$(grep -l -E "^  (FAIL|cloud-init: status: (error|running))" "$OUT"/*.txt | xargs -r -n1 basename | sed 's/\.txt$//' || true)
WARNS=$(cat "$OUT"/*.txt | grep -c "^  WARN" || true)
if [[ -n "$BAD" ]]; then
  echo "FAIL on: $BAD"; exit 1
fi
echo "All $(wc -w <<<"$VMS") VMs ready ($WARNS warning(s))."
