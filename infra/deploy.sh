#!/usr/bin/env bash
# Creates the workshop VMs (participants + 1 trainer VM) in $RESOURCE_GROUP.
#
#   ./deploy.sh                 # 18 participants -> 19 VMs (vm-aicoding-00 = trainer)
#   ./deploy.sh -n 0            # trainer VM only (test deployment)
#   ./deploy.sh -n 18 -y        # no confirmation prompt
#   ./deploy.sh -r credentials/params-<ts>.json
#                               # repair/re-run with the SAME secrets, e.g. after deleting a
#                               # broken VM with `az vm delete -g rg-ai-coding-workshop -n vm-aicoding-03 --yes`
#   ./deploy.sh -r credentials/params-<ts>.json -n 18
#                               # grow: keep the existing VMs and their secrets (e.g. the tested
#                               # trainer VM), add VMs up to 18 participants with new secrets
#
# Options: -n <participants>  -l <location>  -s <vm size>  -r <params file>  -y (yes)
# Further overrides via env vars, see config.sh.
#
# Result (git-ignored, chmod 600):
#   credentials/credentials-<ts>.{csv,md}  SSH/PG credentials + German handout
#   credentials/params-<ts>.json           deployment parameters incl. all secrets (needed for -r)
#
# VMs that fail OS provisioning (rare transient Azure error) are deleted and re-created
# automatically (up to 2 retries) with the same secrets.
# A fresh run (without -r) generates new secrets; customData cannot change on existing VMs,
# so run destroy.sh first if VMs from an earlier run still exist (or use -r).
# The same applies to cloud-init.yaml: if it changed since an existing VM was deployed,
# delete that VM first (az vm delete ...), then re-run with -r.
set -euo pipefail
cd "$(dirname "$0")"
source ./config.sh

ASSUME_YES=false
REUSE_PARAMS=""
N_GIVEN=false
while getopts "n:l:s:r:yh" opt; do
  case $opt in
    n) PARTICIPANTS="$OPTARG"; N_GIVEN=true ;;
    l) LOCATION="$OPTARG" ;;
    s) VM_SIZE="$OPTARG" ;;
    r) REUSE_PARAMS="$OPTARG" ;;
    y) ASSUME_YES=true ;;
    *) sed -n '2,26p' "$0"; exit 1 ;;
  esac
done

log() { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }
die() { printf '\033[1;31mERROR: %s\033[0m\n' "$*" >&2; exit 1; }

command -v az >/dev/null || die "Azure CLI (az) not found"
command -v jq >/dev/null || die "jq not found"

# Random string from a charset. '|| true' masks tr's SIGPIPE (exit 141) once head
# has enough bytes; with pipefail + set -e that would otherwise abort the script.
randstr() { { LC_ALL=C tr -dc "$1" </dev/urandom || true; } | head -c "$2"; }
# Readable but compliant (upper, lower, digit, special): e.g. KXPmqrt-4827
gen_pw() {
  echo "$(randstr 'ABCDEFGHJKLMNPQRSTUVWXYZ' 3)$(randstr 'abcdefghijkmnpqrstuvwxyz' 4)-$(randstr '23456789' 4)"
}

GROW_FROM=0
if [[ -n "$REUSE_PARAMS" ]]; then
  [[ -f "$REUSE_PARAMS" ]] || die "Params file $REUSE_PARAMS not found"
  P() { jq -r ".parameters.$1.value" "$REUSE_PARAMS"; }
  OLD_COUNT=$(P vmCount); LOCATION=$(P location); NAME_PREFIX=$(P namePrefix)
  VM_SIZE=$(P vmSize); ADMIN_USER=$(P adminUsername)
  VM_COUNT=$OLD_COUNT
  if $N_GIVEN; then
    (( PARTICIPANTS + 1 >= OLD_COUNT )) || die "-n $PARTICIPANTS would remove VMs; delete them with destroy.sh or az vm delete instead"
    VM_COUNT=$((PARTICIPANTS + 1))
    (( VM_COUNT > OLD_COUNT )) && GROW_FROM=$OLD_COUNT
  fi
  PARTICIPANTS=$((VM_COUNT - 1))
else
  VM_COUNT=$((PARTICIPANTS + 1))
fi

log "Azure context"
az account show --query "{subscription:name, id:id, user:user.name}" -o table \
  || die "Not logged in. Run: az login"

# ---------------------------------------------------------------- quota check
log "Checking SKU availability and quota for $VM_COUNT x $VM_SIZE in $LOCATION"
SKU_JSON=$(az vm list-skus -l "$LOCATION" --size "$VM_SIZE" --resource-type virtualMachines -o json \
  --query "[?name=='$VM_SIZE'] | [0].{family:family, vcpus: capabilities[?name=='vCPUs'].value | [0], restrictions: length(restrictions)}")
[[ "$SKU_JSON" == "null" || -z "$SKU_JSON" ]] && die "VM size $VM_SIZE not offered in $LOCATION"
[[ $(jq -r .restrictions <<<"$SKU_JSON") != "0" ]] && die "VM size $VM_SIZE is restricted for this subscription in $LOCATION"
FAMILY=$(jq -r .family <<<"$SKU_JSON")
VCPUS=$(jq -r .vcpus <<<"$SKU_JSON")

# VMs/IPs that already exist in the RG don't need additional quota
EXISTING_VMS=0
if [[ $(az group exists -n "$RESOURCE_GROUP") == "true" ]]; then
  EXISTING_VMS=$(az vm list -g "$RESOURCE_GROUP" --query "length(@)" -o tsv)
fi
NEW_VMS=$((VM_COUNT > EXISTING_VMS ? VM_COUNT - EXISTING_VMS : 0))
NEEDED=$((NEW_VMS * VCPUS))

check_quota() { # name-value  needed  label  json
  local cur lim
  cur=$(jq -r --arg n "$1" '.[] | select(.name.value==$n) | .currentValue' <<<"$4")
  lim=$(jq -r --arg n "$1" '.[] | select(.name.value==$n) | .limit' <<<"$4")
  [[ -z "$cur" ]] && die "Quota '$1' not found"
  printf '  %-40s used %4s / limit %4s, need +%s\n' "$3" "$cur" "$lim" "$2"
  (( cur + $2 <= lim )) || die "Not enough quota for $3. Request an increase in the portal (Quotas) or choose another size/region."
}
VM_USAGE=$(az vm list-usage -l "$LOCATION" -o json)
NET_USAGE=$(az network list-usages -l "$LOCATION" -o json)
check_quota cores "$NEEDED" "Total regional vCPUs" "$VM_USAGE"
check_quota "$FAMILY" "$NEEDED" "$FAMILY vCPUs" "$VM_USAGE"
check_quota PublicIPAddresses "$NEW_VMS" "Public IP addresses" "$NET_USAGE"
check_quota IPv4StandardSkuPublicIpAddresses "$NEW_VMS" "Standard IPv4 public IPs" "$NET_USAGE"

echo
echo "  Resource group : $RESOURCE_GROUP ($LOCATION)"
TN_RANGE=$( ((PARTICIPANTS > 0)) && printf ', 01..%02d = participants' "$PARTICIPANTS" || true)
echo "  VMs            : $VM_COUNT (vm-$NAME_PREFIX-00 = trainer$TN_RANGE), $EXISTING_VMS already exist"
echo "  Size           : $VM_SIZE ($VCPUS vCPUs each)"
echo "  Admin user     : $ADMIN_USER"
if [[ -z "$REUSE_PARAMS" ]]; then
  echo "  Secrets        : newly generated"
elif ((GROW_FROM > 0)); then
  echo "  Secrets        : from $REUSE_PARAMS for VMs 00..$(printf %02d $((GROW_FROM - 1))), new for the rest"
else
  echo "  Secrets        : $REUSE_PARAMS"
fi
if ! $ASSUME_YES; then
  read -r -p "Proceed? [y/N] " a; [[ "$a" =~ ^[yY]$ ]] || exit 1
fi

# ---------------------------------------------------------------- resource group
if [[ $(az group exists -n "$RESOURCE_GROUP") == "false" ]]; then
  log "Creating resource group $RESOURCE_GROUP"
  az group create -n "$RESOURCE_GROUP" -l "$LOCATION" -o none
fi

# ---------------------------------------------------------------- secrets / params file
mkdir -p credentials
chmod 700 credentials
TS=$(date +%Y%m%d-%H%M%S)
if [[ -n "$REUSE_PARAMS" ]] && ((GROW_FROM == 0)); then
  PARAM_FILE="$REUSE_PARAMS"
else
  SSH_PW=(); PG_PW=()
  if ((GROW_FROM > 0)); then
    mapfile -t SSH_PW < <(jq -r '.parameters.adminPasswords.value.values[]' "$REUSE_PARAMS")
    mapfile -t PG_PW < <(jq -r '.parameters.pgPasswords.value.values[]' "$REUSE_PARAMS")
  fi
  for ((i = ${#SSH_PW[@]}; i < VM_COUNT; i++)); do
    SSH_PW+=("$(gen_pw)")
    PG_PW+=("$(gen_pw)")
  done
  toarr() { printf '%s\n' "$@" | jq -R . | jq -s .; }

  PARAM_FILE="credentials/params-$TS.json"
  (umask 077; jq -n \
    --argjson vmCount "$VM_COUNT" \
    --arg location "$LOCATION" \
    --arg namePrefix "$NAME_PREFIX" \
    --arg vmSize "$VM_SIZE" \
    --arg adminUsername "$ADMIN_USER" \
    --argjson sshPw "$(toarr "${SSH_PW[@]}")" \
    --argjson pgPw "$(toarr "${PG_PW[@]}")" \
    '{
      "$schema": "https://schema.management.azure.com/schemas/2019-04-01/deploymentParameters.json#",
      contentVersion: "1.0.0.0",
      parameters: {
        vmCount: {value: $vmCount},
        location: {value: $location},
        namePrefix: {value: $namePrefix},
        vmSize: {value: $vmSize},
        adminUsername: {value: $adminUsername},
        adminPasswords: {value: {values: $sshPw}},
        pgPasswords: {value: {values: $pgPw}}
      }
    }' >"$PARAM_FILE")
  ((GROW_FROM > 0)) && echo "  New params file (use this one for later -r runs): $PARAM_FILE"
fi

# ---------------------------------------------------------------- deploy (with retry)
# In batches of $BATCH_SIZE VMs, one stack each: a single deployment with 19 VMs fails with
# DeploymentSizeExceeded. The first batch also creates the network, so it runs first; the others run in parallel.
stack_name() { (($1 == 0)) && echo "$STACK_NAME" || echo "$STACK_NAME-$(printf %02d "$1")"; }
deploy_batch() { # index of the first VM
  local count=$((VM_COUNT - $1 < BATCH_SIZE ? VM_COUNT - $1 : BATCH_SIZE))
  az stack group create \
    --name "$(stack_name "$1")" \
    --resource-group "$RESOURCE_GROUP" \
    --template-file main.bicep \
    --parameters "@$PARAM_FILE" --parameters "vmStart=$1" "vmBatchCount=$count" \
    --action-on-unmanage deleteAll \
    --deny-settings-mode none \
    --description "AI coding workshop VMs" \
    --yes -o none
}
MAX_ATTEMPTS=3
TODO=()
for ((s = 0; s < VM_COUNT; s += BATCH_SIZE)); do TODO+=("$s"); done
for ((attempt = 1; ; attempt++)); do
  log "Deploying batches starting at VM ${TODO[*]} (max. $BATCH_SIZE VMs each), attempt $attempt/$MAX_ATTEMPTS (takes ~5 minutes)"
  FAILED_BATCHES=()
  if [[ ${TODO[0]} == 0 ]]; then
    deploy_batch 0 || FAILED_BATCHES+=(0)
    TODO=("${TODO[@]:1}")
  fi
  PIDS=()
  for s in "${TODO[@]}"; do deploy_batch "$s" & PIDS+=("$!"); done
  for k in "${!PIDS[@]}"; do wait "${PIDS[$k]}" || FAILED_BATCHES+=("${TODO[$k]}"); done
  ((${#FAILED_BATCHES[@]} == 0)) && break
  FAILED=$(az vm list -g "$RESOURCE_GROUP" --query "[?provisioningState=='Failed'].name" -o tsv)
  if [[ -z "$FAILED" || $attempt -ge $MAX_ATTEMPTS ]]; then
    die "Deployment failed (see error above). Fix the cause, then re-run: ./deploy.sh -r $PARAM_FILE"
  fi
  log "VMs failed to provision (transient Azure error): $(echo $FAILED). Deleting and retrying"
  for vm in $FAILED; do az vm delete -g "$RESOURCE_GROUP" -n "$vm" --yes -o none & done
  wait
  TODO=("${FAILED_BATCHES[@]}")
done

# ---------------------------------------------------------------- credentials
log "Collecting public IPs / host names"
PIPS=$(az network public-ip list -g "$RESOURCE_GROUP" -o json \
  --query "[].{name:name, ip:ipAddress, fqdn:dnsSettings.fqdn}")
pv() { jq -r "$1" "$PARAM_FILE"; }

CSV="credentials/credentials-$TS.csv"
MD="credentials/credentials-$TS.md"
(umask 077; : >"$CSV"; : >"$MD")
echo "vm,role,username,password,host,ip,ssh,pg_user,pg_password,pg_url,code_server_url,app_url" >"$CSV"
{
  echo "# Workshop-VMs ($TS)"
  echo
  echo "| VM | Rolle | SSH-User | SSH-Passwort | Host | IP | PG-User | PG-Passwort |"
  echo "|---|---|---|---|---|---|---|---|"
} >"$MD"
for ((i = 0; i < VM_COUNT; i++)); do
  n=$(printf %02d "$i")
  vm="vm-$NAME_PREFIX-$n"
  role=$([[ $i -eq 0 ]] && echo "Trainer" || echo "TN $n")
  fqdn=$(jq -r --arg p "$vm-pip" '.[] | select(.name==$p) | .fqdn' <<<"$PIPS")
  ip=$(jq -r --arg p "$vm-pip" '.[] | select(.name==$p) | .ip' <<<"$PIPS")
  sshpw=$(pv ".parameters.adminPasswords.value.values[$i]")
  pgpw=$(pv ".parameters.pgPasswords.value.values[$i]")
  pgurl="postgres://$ADMIN_USER:$pgpw@$fqdn:5432/$ADMIN_USER"
  echo "$vm,$role,$ADMIN_USER,$sshpw,$fqdn,$ip,ssh $ADMIN_USER@$fqdn,$ADMIN_USER,$pgpw,$pgurl,https://$fqdn,https://$fqdn:8443" >>"$CSV"
  echo "| $vm | $role | \`$ADMIN_USER\` | \`$sshpw\` | \`$fqdn\` | $ip | \`$ADMIN_USER\` | \`$pgpw\` |" >>"$MD"
done
cat >>"$MD" <<EOF

Jede VM gehört einer Person und wird direkt nach dem Workshop gelöscht. Auf der VM ist alles
vorbereitet: Node.js, Git, GitHub CLI, Claude Code, Codex CLI, GitHub Copilot CLI, pi, opencode,
Docker Sandboxes (\`sbx\`), PostgreSQL, Playwright Chromium, Python + uv, mitmproxy.

- **Dein Projekt:** \`~/workshop\`, eine leere Next.js-App (TypeScript, Tailwind, Biome) als eigenes Git-Repo.
- **App im Browser:** \`cd ~/workshop && npm run dev\`, dann \`https://<host>:8443\` öffnen (→ \`localhost:3000\` auf der VM).
- **PostgreSQL** (DB \`$ADMIN_USER\`): \`postgres://$ADMIN_USER:<PG-Passwort>@<host>:5432/$ADMIN_USER\`; auf der VM selbst Host \`localhost\`,
  \`psql\` funktioniert dort ohne Passwort (~/.pgpass).

## Verbinden

**A) VS Code mit Remote-SSH (empfohlen)**

1. In deinem lokalen VS Code die Extension **Remote - SSH** (\`ms-vscode-remote.remote-ssh\`) installieren.
2. \`F1\` → **Remote-SSH: Connect to Host…** → \`$ADMIN_USER@<host>\` eingeben, Plattform **Linux** wählen, SSH-Passwort eingeben.
3. **File → Open Folder** → \`/home/$ADMIN_USER/workshop\`.
4. Tipp: Mit \`ssh-copy-id $ADMIN_USER@<host>\` entfällt die Passwort-Eingabe.

**B) Terminal:** \`ssh $ADMIN_USER@<host>\`, dann SSH-Passwort eingeben.

**C) Browser (falls SSH im Firmennetz blockiert ist):** \`https://<host>\` öffnet VS Code im Browser (code-server) inkl. Terminal.
Passwort = SSH-Passwort.

## Agents anmelden

Auf der VM öffnet sich kein Browser. Jedes Tool zeigt eine URL an: Diese im **lokalen** Browser öffnen,
dort anmelden und bei Bedarf einen Code eingeben bzw. zurück ins Terminal kopieren. Du brauchst nur die Agents,
für die du ein Abo hast.

- **Claude Code:** \`claude auth login\` (oder einfach \`claude\` starten).
  Die Login-URL wird angezeigt (Taste \`c\` kopiert sie). Nach der Anmeldung zeigt der Browser einen Code,
  den du im Terminal bei *Paste code here if prompted* einfügst. Braucht Claude Pro/Max/Team/Enterprise oder ein Console-Konto.
  Abmelden: \`claude auth logout\`.
- **Codex CLI:** \`codex login --device-auth\`, URL öffnen, Einmal-Code eingeben.
  Der Device-Code-Login muss vorher in den ChatGPT-Sicherheitseinstellungen aktiviert sein (bei Workspaces durch den Admin).
  Alternativen: API-Key mit \`printenv OPENAI_API_KEY | codex login --with-api-key\`, oder lokal
  \`ssh -L 1455:localhost:1455 $ADMIN_USER@<host>\` verbinden und dort \`codex login\` ausführen.
  Abmelden: \`codex logout\`.
- **GitHub Copilot CLI:** \`copilot login\` (oder \`/login\` in \`copilot\`), dann \`https://github.com/login/device\`
  öffnen und den Code eingeben. Die Frage, ob das Token als Klartext in \`~/.copilot/config.json\` gespeichert werden darf,
  mit Ja beantworten (die VM hat keinen Schlüsselbund). Braucht ein Copilot-Abo; bei Copilot Business/Enterprise
  kann die Firma die CLI per Richtlinie abgeschaltet haben.
  Abmelden: \`/logout\`, danach unter GitHub → Settings → Applications → Authorized OAuth Apps **GitHub Copilot CLI** widerrufen.
- **pi:** \`pi\` starten, \`/login\` eingeben und Anbieter wählen (Abo oder API-Key), Modell mit \`/model\`. Abmelden: \`/logout\`.
- **opencode:** \`opencode auth login\` (oder \`/connect\` in \`opencode\`), Anbieter wählen:
  *GitHub Copilot* (Device-Code wie oben), *Claude Agent* (nutzt den Claude-Code-Login, also zuerst \`claude auth login\`),
  *OpenAI* (Sign in with ChatGPT) oder ein Anbieter mit API-Key. Abmelden: \`opencode auth logout\`.
- **GitHub CLI (optional, z. B. für Pull Requests):** \`gh auth login\` → GitHub.com → HTTPS → *Login with a web browser*,
  Code unter \`https://github.com/login/device\` eingeben. Abmelden: \`gh auth logout\`.

## Docker Sandboxes (sbx)

Startet einen Agent in einer eigenen microVM, die nur den aktuellen Ordner sieht und nur erlaubte Hosts erreicht. Braucht ein (kostenloses) Docker-Konto.

1. Einmalig: \`sbx login\` (Link im lokalen Browser öffnen, Code bestätigen), dann \`sbx policy init balanced\`.
2. \`cd ~/workshop && sbx run claude\` (ebenso \`codex\`, \`copilot\`, \`opencode\`; pi: \`sbx run docker.io/sbx/pi:latest\`).
   Der Login des Agents auf der VM gilt nicht in der Sandbox, dort neu anmelden (Claude: \`/login\`).
3. Die Claude-Sandbox enthält kein Node.js. Mit Node.js, Playwright und Port für die App (erster Start ca. 2 Minuten):
   \`sbx run --name web --publish 3000:3000 claude . --kit docker.io/sbx/playwright:latest\`,
   in der Sandbox \`npm run dev -- -H 0.0.0.0\`, dann \`https://<host>:8443\`. Vorher einen Dev-Server auf der VM beenden (gleicher Port).
4. Nützlich: \`sbx ls\`, \`sbx exec -it <name> bash\`, \`sbx policy log\`, \`sbx policy allow network <host>\`, \`sbx rm <name>\`. Abmelden: \`sbx logout\`.
   Eine Sandbox belegt bis zu 8 GB RAM, für mehrere gleichzeitig \`-m 4g\` verwenden.

**Wichtig:** Deine Zugangsdaten liegen während des Workshops auf einer VM, die der Trainer betreibt. Wenn deine Firma das
nicht erlaubt, nutze einen privaten Account oder frag nach einem Workshop-API-Key. Am Ende des Tages bitte bei allen Tools
abmelden; alle VMs werden direkt nach dem Workshop gelöscht.

## Sonstiges

- Offene Ports: 22 (SSH), 443 (code-server), 8443 (→ localhost:3000), 8081 (mitmweb), 5432 (PostgreSQL); 80, 8080 und 18888 frei für Experimente (80 nur mit \`sudo\`).
- **mitmproxy-Demo:** \`claude-via-mitmproxy.sh "Hi"\` (vorher bei Claude Code anmelden) zeigt den API-Verkehr unter der ausgegebenen URL \`https://<host>:8081/?token=...\`.
- \`sudo\` funktioniert ohne Passwort. Die VM gehört dir: Hier darfst du auch \`--dangerously-skip-permissions\` und die Sandbox ausprobieren.
EOF

log "Done. Credentials:"
cut -d, -f1-5 "$CSV" | column -t -s,
echo
echo "Files: infra/$CSV, infra/$MD (params incl. secrets: infra/$PARAM_FILE)"
echo "cloud-init installs the tooling in the background (~10-15 min after the VMs are up)."
echo "Check readiness with: ./verify.sh"
