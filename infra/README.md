# Workshop VMs

Creates one Ubuntu 24.04 VM per participant (+1 trainer VM `vm-aicoding-00`) in `rg-ai-coding-workshop`
for the AI coding workshop on 15 December 2026.

| File | Purpose |
|---|---|
| `config.sh` | Defaults (RG, region `swedencentral`, `Standard_E2s_v5`, user `dev`, 18 participants). Each can be overridden via env var. |
| `main.bicep` | VNet + NSG (ports 22, 80, 443, 8443, 8081, 8080, 18888, 5432) + N VMs via AVM `avm/res/compute/virtual-machine`, each with a public IP + DNS name. |
| `cloud-init.yaml` | Installs the tooling (see below) and creates the empty Next.js app `~/workshop`. |
| `files/claude-via-mitmproxy.sh` | mitmproxy demo script, embedded into customData by `main.bicep`. |
| `deploy.sh` | Quota check, create RG, generate passwords, roll out the deployment stack (with retry), write credentials + German handout. |
| `verify.sh` | Checks per VM (OK / WARN / FAIL): cloud-init finished, tool versions, sandbox, KVM, PostgreSQL, Playwright, `~/workshop` builds, ports, HTTPS certificate. |
| `destroy.sh` | Deletes all resources in the RG (the RG itself is kept, empty). |

## Workflow: test VM first, then grow

```bash
az login                                               # pick the right subscription: az account set -s <id>
cd infra
./deploy.sh -n 0 -y                                    # trainer VM only
./verify.sh                                            # waits until cloud-init has finished
./deploy.sh -r credentials/params-<ts>.json -n 18 -y   # keeps vm-aicoding-00 and its passwords, adds 01..18
./verify.sh
```

Growing writes a new params file; use that one for later `-r` runs. It only works if `cloud-init.yaml` did not
change since VM 00 was deployed, because Azure cannot change `customData` of an existing VM. Otherwise delete VM 00
first (`az vm delete -g rg-ai-coding-workshop -n vm-aicoding-00 --yes`); it is recreated with the same hostname and passwords.

Files in `infra/credentials/` (git-ignored, `chmod 600`):

- `credentials-<ts>.md` / `.csv`: SSH and PostgreSQL credentials per VM, plus the German handout
- `params-<ts>.json`: all deployment parameters incl. passwords (for repairs and growing)

`deploy.sh` rolls out in batches of 7 VMs (`BATCH_SIZE`), one deployment stack per batch, because a single deployment
with 19 VMs fails with `DeploymentSizeExceeded`. `destroy.sh` deletes all of them.

### Rebuild a single VM (e.g. a participant broke it)

```bash
az vm delete -g rg-ai-coding-workshop -n vm-aicoding-03 --yes
./deploy.sh -r credentials/params-<ts>.json -y         # same credentials as before
```

## VM size

`Standard_E2s_v5`: 2 vCPUs, 16 GB, Intel with nested virtualization. 19 VMs need 38 of the 65 regional vCPUs in
`swedencentral` (4 vCPUs each would not fit). 16 GB instead of 8 GB because every Docker sandbox is a microVM that takes
50% of the host RAM by default.

## On every VM

- **Agents** (all without auth, see the handout for signing in): Claude Code (native installer), Codex CLI (`@openai/codex`),
  GitHub Copilot CLI (`@github/copilot`), pi (`@earendil-works/pi-coding-agent`), opencode (install script from opencode.ai).
  Always the latest version at deployment time.
- **`~/workshop`**: empty Next.js app (`NEXT_VERSION` in `cloud-init.yaml`; TypeScript, Tailwind, Biome, App Router, `src/`),
  own git repo with one commit. The only addition to the `create-next-app` output is `allowedDevOrigins`, so that
  `npm run dev` works via `https://<host>:8443` (Caddy → `localhost:3000`).
- **Docker Sandboxes** (`sbx`, package `docker-sbx` from Docker's apt repo, no Docker Engine), user `dev` is in group `kvm`.
  Needs a Docker account (`sbx login`, device code, works over SSH). Tested on 15 Dec 2026 with sbx 0.56.0: claude, codex,
  copilot, opencode and the pi kit (`docker.io/sbx/pi`) start; Docker works inside; `balanced` policy blocks unknown hosts.
  The claude and shell images contain no Node.js; `--kit docker.io/sbx/playwright:latest` adds it (~2 min on creation).
  Commands are in the handout.
- **PostgreSQL**, reachable from the internet: `postgres://dev:<PG password>@<host>:5432/dev` (superuser role `dev`).
  On the VM, `psql` works without a password (`~/.pgpass`).
- **Playwright** Chromium + system libraries (`PLAYWRIGHT_VERSION` in `cloud-init.yaml`; use the same `@playwright/test` version
  in projects, or run `npx playwright install chromium`, no sudo needed).
- **mitmproxy** + `claude-via-mitmproxy.sh`; its mitmweb UI is published at `https://<host>:8081` (random token per run).
- Node.js LTS via nvm, GitHub CLI, Python 3 + `uv`, build-essential, git, jq, ripgrep, tmux, …
- **Sandbox:** bubblewrap + socat and an AppArmor fix for Claude Code's own sandbox (`/etc/apparmor.d/bwrap`).
- **code-server** (VS Code in the browser) at `https://<host>` if SSH is blocked. Password = SSH password.
- Caddy gets a Let's Encrypt certificate for 443/8443/8081 via 443 only, so port 80 stays free.
- `PATH` is set globally in `/etc/environment`, so agents, hooks and `ssh host node ...` find everything without `~/.bashrc`.
- Setup log: `/var/log/workshop-setup.log`; marker `/opt/workshop/READY`.

## Notes

- **Secrets in customData:** PG and code-server (= SSH) passwords are visible to anyone who can read the RG's
  deployment history. Acceptable for the training scenario.
- **Let's Encrypt:** max. 5 certificates per identical hostname per week, so don't rebuild the same VM more than ~4× per week.
- **Sign-ins:** attendees' agent credentials end up on VMs run by the trainer. The handout asks them to sign out at the end;
  run `./destroy.sh` right after the workshop.
