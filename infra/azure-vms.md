# Workshop-VMs

Jede VM gehört einer Person und wird direkt nach dem Workshop gelöscht. Auf der VM ist alles
vorbereitet: Node.js, Git, GitHub CLI, Claude Code, Codex CLI, GitHub Copilot CLI, pi, opencode,
Docker Sandboxes (`sbx`), PostgreSQL, Playwright Chromium, Python + uv, mitmproxy.

- **Dein Projekt:** `~/workshop`, eine leere Next.js-App (TypeScript, Tailwind, Biome) als eigenes Git-Repo.
- **App im Browser:** `cd ~/workshop && npm run dev`, dann `https://<host>:8443` öffnen (→ `localhost:3000` auf der VM).
- **PostgreSQL** (DB `dev`): `postgres://dev:<PG-Passwort>@<host>:5432/dev`; auf der VM selbst Host `localhost`,
  `psql` funktioniert dort ohne Passwort (~/.pgpass).

## Verbinden

**A) VS Code mit Remote-SSH (empfohlen)**

1. In deinem lokalen VS Code die Extension **Remote - SSH** (`ms-vscode-remote.remote-ssh`) installieren.
2. `F1` → **Remote-SSH: Connect to Host…** → `dev@<host>` eingeben, Plattform **Linux** wählen, SSH-Passwort eingeben.
3. **File → Open Folder** → `/home/dev/workshop`.
4. Tipp: Mit `ssh-copy-id dev@<host>` entfällt die Passwort-Eingabe.

**B) Terminal:** `ssh dev@<host>`, dann SSH-Passwort eingeben.

**C) Browser (falls SSH im Firmennetz blockiert ist):** `https://<host>` öffnet VS Code im Browser (code-server) inkl. Terminal.
Passwort = SSH-Passwort.

## Agents anmelden

Auf der VM öffnet sich kein Browser. Jedes Tool zeigt eine URL an: Diese im **lokalen** Browser öffnen,
dort anmelden und bei Bedarf einen Code eingeben bzw. zurück ins Terminal kopieren. Du brauchst nur die Agents,
für die du ein Abo hast.

- **Claude Code:** `claude auth login` (oder einfach `claude` starten).
  Die Login-URL wird angezeigt (Taste `c` kopiert sie). Nach der Anmeldung zeigt der Browser einen Code,
  den du im Terminal bei *Paste code here if prompted* einfügst. Braucht Claude Pro/Max/Team/Enterprise oder ein Console-Konto.
  Abmelden: `claude auth logout`.
- **Codex CLI:** `codex login --device-auth`, URL öffnen, Einmal-Code eingeben.
  Der Device-Code-Login muss vorher in den ChatGPT-Sicherheitseinstellungen aktiviert sein (bei Workspaces durch den Admin).
  Alternativen: API-Key mit `printenv OPENAI_API_KEY | codex login --with-api-key`, oder lokal
  `ssh -L 1455:localhost:1455 dev@<host>` verbinden und dort `codex login` ausführen.
  Abmelden: `codex logout`.
- **GitHub Copilot CLI:** `copilot login` (oder `/login` in `copilot`), dann `https://github.com/login/device`
  öffnen und den Code eingeben. Die Frage, ob das Token als Klartext in `~/.copilot/config.json` gespeichert werden darf,
  mit Ja beantworten (die VM hat keinen Schlüsselbund). Braucht ein Copilot-Abo; bei Copilot Business/Enterprise
  kann die Firma die CLI per Richtlinie abgeschaltet haben.
  Abmelden: `/logout`, danach unter GitHub → Settings → Applications → Authorized OAuth Apps **GitHub Copilot CLI** widerrufen.
- **pi:** `pi` starten, `/login` eingeben und Anbieter wählen (Abo oder API-Key), Modell mit `/model`. Abmelden: `/logout`.
- **opencode:** `opencode auth login` (oder `/connect` in `opencode`), Anbieter wählen:
  *GitHub Copilot* (Device-Code wie oben), *Claude Agent* (nutzt den Claude-Code-Login, also zuerst `claude auth login`),
  *OpenAI* (Sign in with ChatGPT) oder ein Anbieter mit API-Key. Abmelden: `opencode auth logout`.
- **GitHub CLI (optional, z. B. für Pull Requests):** `gh auth login` → GitHub.com → HTTPS → *Login with a web browser*,
  Code unter `https://github.com/login/device` eingeben. Abmelden: `gh auth logout`.

## Docker Sandboxes (sbx)

Startet einen Agent in einer eigenen microVM, die nur den aktuellen Ordner sieht und nur erlaubte Hosts erreicht. Braucht ein (kostenloses) Docker-Konto.

1. Einmalig: `sbx login` (Link im lokalen Browser öffnen, Code bestätigen), dann `sbx policy init balanced`.
2. `cd ~/workshop && sbx run claude` (ebenso `codex`, `copilot`, `opencode`; pi: `sbx run docker.io/sbx/pi:latest`).
   Der Login des Agents auf der VM gilt nicht in der Sandbox, dort neu anmelden (Claude: `/login`).
3. Die Claude-Sandbox enthält kein Node.js. Mit Node.js, Playwright und Port für die App (erster Start ca. 2 Minuten):
   `sbx run --name web --publish 3000:3000 claude . --kit docker.io/sbx/playwright:latest`,
   in der Sandbox `npm run dev -- -H 0.0.0.0`, dann `https://<host>:8443`. Vorher einen Dev-Server auf der VM beenden (gleicher Port).
4. Nützlich: `sbx ls`, `sbx exec -it <name> bash`, `sbx policy log`, `sbx policy allow network <host>`, `sbx rm <name>`. Abmelden: `sbx logout`.
   Eine Sandbox belegt bis zu 8 GB RAM, für mehrere gleichzeitig `-m 4g` verwenden.

**Wichtig:** Deine Zugangsdaten liegen während des Workshops auf einer VM, die der Trainer betreibt. Wenn deine Firma das
nicht erlaubt, nutze einen privaten Account oder frag nach einem Workshop-API-Key. Am Ende des Tages bitte bei allen Tools
abmelden; alle VMs werden direkt nach dem Workshop gelöscht.

## Sonstiges

- Offene Ports: 22 (SSH), 443 (code-server), 8443 (→ localhost:3000), 8081 (mitmweb), 5432 (PostgreSQL); 80, 8080 und 18888 frei für Experimente (80 nur mit `sudo`).
- **mitmproxy-Demo:** `claude-via-mitmproxy.sh "Hi"` (vorher bei Claude Code anmelden) zeigt den API-Verkehr unter der ausgegebenen URL `https://<host>:8081/?token=...`.
- `sudo` funktioniert ohne Passwort. Die VM gehört dir: Hier darfst du auch `--dangerously-skip-permissions` und die Sandbox ausprobieren.
