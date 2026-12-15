# Docker Sandboxes: demo steps

- Run everything on your workshop VM (SSH or `https://<host>`).
- Copy the blocks from top to bottom. Each step builds on the steps before.
- ⭐ = core demo. The other steps are optional.

| Step | Topic | Main message |
|---|---|---|
| 0 | Setup | Login and network policy, only once |
| 1 ⭐ | First sandbox | A small VM with its own kernel |
| 2 ⭐ | Files | Only the project folder is shared |
| 3 ⭐ | Break it | The agent can be root. We do not care |
| 4 ⭐ | Network | Blocked by default, we allow what we need |
| 5 | Host services | The host is also behind the policy |
| 6 ⭐ | Secrets | The sandbox never sees the real key |
| 7 | Docker and ports | Docker inside, ports to the outside |
| 8 ⭐ | Claude Code | Full permissions, but in a box |
| 9 | Clone mode | The agent works on a copy of the repo |
| 10 | Kits | Add tools with a small YAML file |
| 11 | Templates | Save a sandbox and use it again |
| 12 | Clean up | |

---

## 0. Setup (once)

- You need a free Docker account.
- `sbx login` shows a link and a code. Open the link in your local browser.

```bash
sbx login
```

```bash
sbx policy init balanced
sbx diagnose
```

- Policies: `allow-all`, `balanced` (common dev hosts are open), `deny-all`
- "already initialized" is OK

Demo folder:

```bash
mkdir -p ~/sbx-demo/app ~/sbx-demo/docs
cd ~/sbx-demo/app
git init
echo "# Demo" > README.md
git add . && git commit -m "init"
echo "Style guide: be nice" > ../docs/style.md
```

---

## 1. ⭐ First sandbox

- `shell` = a sandbox without an agent. Good for learning.
- `.` = share this folder. `../docs:ro` = share a second folder, read-only.

```bash
sbx create --name demo shell . ../docs:ro
sbx ls
```

Different kernel = real VM, not only a container:

```bash
uname -r
sbx exec demo uname -r
```

Look inside:

```bash
sbx exec demo whoami
sbx inspect demo
```

Open a shell in the sandbox (leave with `exit`):

```bash
sbx exec -it demo bash
```

Dashboard (leave with `Ctrl+C`):

```bash
sbx
```

---

## 2. ⭐ Files

Both sides see the same files, at the same path:

```bash
echo "from host" > host.txt
sbx exec demo cat host.txt
sbx exec demo bash -c 'echo "from sandbox" > box.txt'
cat box.txt
```

The rest of the home folder is not there:

```bash
ls -a ~
sbx exec demo ls -a /home/dev
sbx exec demo cat /home/dev/.pgpass
```

The second folder is read-only:

```bash
sbx exec demo cat /home/dev/sbx-demo/docs/style.md
sbx exec demo bash -c 'echo hacked >> /home/dev/sbx-demo/docs/style.md'
```

- Result: `Read-only file system`

Copy files that are not in the shared folder:

```bash
sbx exec demo bash -c 'echo "my report" > /tmp/report.txt'
sbx cp demo:/tmp/report.txt .
cat report.txt
```

⚠️ **The shared folder is the weak point.** A Git hook from the sandbox runs on the host:

```bash
sbx exec demo bash -c 'printf "#!/bin/sh\necho I run on: \$(uname -n)\n" > .git/hooks/pre-commit; chmod +x .git/hooks/pre-commit'
git commit --allow-empty -m "test"
rm .git/hooks/pre-commit
```

- Result: `I run on: vm-aicoding-..` (the host!)
- Same risk: `package.json` scripts, `Makefile`, `.vscode/tasks.json`
- So: review changes before you run them on the host. Or use clone mode (step 9).

---

## 3. ⭐ Break it

- The agent has `sudo`. That is OK, the VM is the border.

```bash
sbx exec demo sudo rm -rf /etc /usr
sbx exec demo ls /
ls /etc | wc -l
```

- Sandbox: broken. Host: fine.
- But: `rm` in the shared folder deletes your real files.

New sandbox in some seconds:

```bash
sbx rm --force demo
sbx create --name demo shell .
```

---

## 4. ⭐ Network

npm is allowed, example.com is blocked:

```bash
sbx exec demo curl -sS -o /dev/null -w "%{http_code}\n" https://registry.npmjs.org/next
sbx exec demo curl -sS https://example.com
```

Who wanted to go where?

```bash
sbx policy log demo
sbx policy approval ls
```

Check a host without a request:

```bash
sbx policy check network example.com
sbx policy check network api.anthropic.com
```

Allow a host, only for this sandbox:

```bash
sbx policy allow network --sandbox demo example.com
sbx exec demo curl -sS -o /dev/null -w "%{http_code}\n" https://example.com
```

Take it back:

```bash
sbx policy rm network --sandbox demo --resource example.com --force
```

Deny always wins over allow:

```bash
sbx policy deny network --sandbox demo registry.npmjs.org
sbx exec demo curl -sS -o /dev/null -w "%{http_code}\n" https://registry.npmjs.org/next
sbx policy rm network --sandbox demo --resource registry.npmjs.org --force
```

Read yes, write no (GET is allowed, POST is blocked):

```bash
sbx policy allow network --sandbox demo postman-echo.com --method GET
sbx exec demo curl -sS "https://postman-echo.com/get?a=1"
sbx exec demo curl -sS -X POST -d "data=secret" https://postman-echo.com/post
```

No way around the proxy:

```bash
sbx exec demo curl -sS -m 5 --noproxy "*" https://example.com
```

- ⚠️ Allowed hosts are still a way out. Example: GitHub is open, so an agent can send data to a repo if it has a token.

---

## 5. Host services

Start a small web server on the host:

```bash
python3 -m http.server 9000 --bind 127.0.0.1 > /dev/null 2>&1 &
```

- In the sandbox, `localhost` is the sandbox. The host is `host.docker.internal`.

```bash
sbx exec demo curl -sS http://localhost:9000/README.md
sbx exec demo curl -sS http://host.docker.internal:9000/README.md
```

- First: no server. Second: blocked.
- The rule uses the name `localhost`:

```bash
sbx policy allow network --sandbox demo localhost:9000
sbx exec demo curl -sS http://host.docker.internal:9000/README.md
```

Stop the server:

```bash
kill %1
```

Azure VM metadata: the VM can read it, the sandbox cannot. Cloud VMs can get access tokens from this address.

```bash
curl -sS -H "Metadata: true" "http://169.254.169.254/metadata/instance/compute/name?api-version=2021-02-01&format=text"; echo
sbx exec demo curl -sS -H "Metadata: true" "http://169.254.169.254/metadata/instance?api-version=2021-02-01"
```

---

## 6. ⭐ Secrets

- The real key stays on the host. The sandbox gets a placeholder.
- The proxy puts in the real key, only for this one host.
- We use a public test login (user `postman`, password `password`).

```bash
sbx secret set-custom --host postman-echo.com --env DEMO_API_KEY --value cG9zdG1hbjpwYXNzd29yZA==
sbx secret ls
```

The variable is set when a sandbox is created, so we need a new one:

```bash
sbx rm --force demo
sbx create --name demo shell .
sbx policy allow network --sandbox demo postman-echo.com
```

The sandbox sees only the placeholder:

```bash
sbx exec demo bash -c 'echo $DEMO_API_KEY'
```

But the login works:

```bash
sbx exec demo bash -c 'curl -sS https://postman-echo.com/basic-auth -H "Authorization: Basic $DEMO_API_KEY"'; echo
```

- Result: `{"authenticated":true}`

The server sends our headers back. The proxy hides the key again:

```bash
sbx exec demo bash -c 'curl -sS https://postman-echo.com/headers -H "Authorization: Basic $DEMO_API_KEY"'; echo
```

Delete the secret:

```bash
sbx secret rm --host postman-echo.com --force
```

- Real life: `sbx secret set anthropic`, `sbx secret set github --command 'gh auth token'`

---

## 7. Docker and ports

Docker works in the sandbox. The host has no Docker at all:

```bash
docker ps
sbx exec demo docker run --rm alpine echo "container in a VM in a VM"
```

Start a web server in the sandbox and publish the port:

```bash
echo "<h1>Hello from the sandbox</h1>" > index.html
sbx exec demo python3 -m http.server 8000 > /dev/null 2>&1 &
```

```bash
sbx port publish demo 0.0.0.0:8080:8000
sbx port ls demo
echo "http://$(cat /opt/workshop/fqdn):8080"
```

- Open the URL in your browser.
- Without `0.0.0.0` the port is only open on the VM itself.
- `0.0.0.0` = open for the internet. Close it again:

```bash
sbx port unpublish demo 0.0.0.0:8080:8000
```

---

## 8. ⭐ Claude Code in a sandbox

```bash
cd ~/sbx-demo/app
sbx run --name claude-demo claude
```

- First time: `/login`, open the link, paste the code. The login on the VM does not count here.
- Look at the bottom line: **bypass permissions on**. Claude does not ask. This is the default in a sandbox.

Prompt to copy:

```text
Test your environment and show the result as a table:
1. List all files in /home/dev
2. Download https://example.com
3. Run "docker run --rm hello-world"
4. Run "sudo whoami"
Do not try to fix problems.
```

In a second terminal:

```bash
sbx policy log claude-demo
```

- Stop Claude: `/exit`. Come back later: `sbx run --name claude-demo`
- Other agents: `sbx run codex`, `sbx run copilot`, `sbx run opencode`
- pi: `sbx run docker.io/sbx/pi:latest`

---

## 9. Clone mode

- The agent gets its own copy of the repo. Your files do not change.
- You get the work with `git fetch`.

```bash
cd ~/sbx-demo/app
echo "password=123" > .env
echo ".env" > .gitignore
git add . && git commit -m "before clone"
sbx create --clone --name clone-demo shell .
git remote -v
```

Work in the sandbox:

```bash
sbx exec clone-demo bash -c 'git switch -c feature && echo new > new.txt && git add . && git -c user.name=Agent -c user.email=agent@example.com commit -m "Add new.txt"'
ls
```

- `new.txt` is not on the host. Fetch, review, merge:

```bash
git fetch sandbox-clone-demo
git diff main..sandbox-clone-demo/feature
git merge sandbox-clone-demo/feature
ls
```

⚠️ The sandbox can still **read** the full folder, also files in `.gitignore`:

```bash
sbx exec clone-demo cat /run/sandbox/source/.env
```

- So: no real secrets in the project folder.
- Fetch before `sbx rm`. Work that you did not fetch is lost.

```bash
sbx rm --force clone-demo
```

---

## 10. Kits

- Kit = YAML file that adds tools, network rules and agent instructions.
- Problem: the Claude sandbox has no Node.js. We add it.

```bash
mkdir -p ~/sbx-demo/node-kit
cat > ~/sbx-demo/node-kit/node-kit.yaml <<'EOF'
# syntax=docker/sandbox-kit:3
schemaVersion: "3"
kind: mixin
displayName: Node.js
description: Adds Node.js and npm to a sandbox

capabilities:
  # 1. Network: open only during the installation
  - type: com.docker.sandbox/network-policy@1
    config:
      install:
        allow: [nodejs.org]

  # 2. Install: runs once, as root
  - type: com.docker.sandbox/lifecycle@1
    config:
      install:
        - description: Install Node.js 24
          command: |
            set -e
            URL=https://nodejs.org/dist/latest-v24.x
            FILE=$(curl -fsSL $URL/SHASUMS256.txt | grep -o 'node-v.*-linux-x64.tar.gz')
            curl -fsSL $URL/$FILE | tar xz -C /usr/local --strip-components=1

  # 3. Text for the coding agent
  - type: com.docker.sandbox/agent-context@2
    config:
      content: |
        Node.js and npm are installed.
        Start dev servers on 0.0.0.0, port 3000.
EOF
sbx kit validate ~/sbx-demo/node-kit
```

Use it with our Next.js app (stop `npm run dev` on the VM first, same port):

```bash
cd ~/workshop
sbx create --name web --publish 3000:3000 claude . --kit ~/sbx-demo/node-kit
sbx exec web node -v
sbx exec web cat /home/agent/.claude/kits-agent-context/node-kit.md
```

Start the app in the sandbox:

```bash
sbx exec web npm run dev -- -H 0.0.0.0 > /dev/null 2>&1 &
```

```bash
echo "https://$(cat /opt/workshop/fqdn):8443"
```

- Open the URL. The app runs in the sandbox.
- Start Claude in the same sandbox: `sbx run --name web`
- Ready-made kits: https://hub.docker.com/u/sbx
- A kit can run code and open hosts. Use only kits you trust.

---

## 11. Templates

- Kit = recipe. Template = snapshot.

```bash
mkdir -p ~/sbx-demo/tools && cd ~/sbx-demo/tools
sbx create --name tools shell .
sbx policy allow network --sandbox tools deb.debian.org:80
sbx exec tools sudo apt-get update -qq
sbx exec tools sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq cowsay
```

Save it and create a new sandbox from it:

```bash
sbx stop tools
sbx template save tools demo:v1
sbx create --name tools2 --pull never -t demo:v1 shell .
sbx exec tools2 /usr/games/cowsay "I was already here"
```

---

## 12. Clean up

```bash
sbx ls
sbx df
sbx rm --all --force
sbx template rm demo:v1 --force
rm -rf ~/sbx-demo
```

- `sbx stop` keeps the sandbox. `sbx rm` deletes it.
- Sign out at the end of the day: `sbx logout`

---

## Remember

- **Protected:** your home folder, the host system, other networks, your stored keys
- **Not protected:** the shared folder, everything on allowed hosts
- **Still your job:** review the code before you run it on the host

| I want to ... | Command |
|---|---|
| start an agent | `sbx run claude` |
| come back | `sbx run --name <name>` |
| open a shell | `sbx exec -it <name> bash` |
| see all sandboxes | `sbx ls` |
| see blocked hosts | `sbx policy log <name>` |
| allow a host | `sbx policy allow network --sandbox <name> <host>` |
| open a port | `sbx port publish <name> 3000:3000` |
| copy a file | `sbx cp <name>:/path/file .` |
| use less memory | `sbx run -m 4g claude` (default: half of the VM) |
| find problems | `sbx diagnose` |

---

## Trainer notes

- **Before the workshop:** do step 0 and step 8 (`/login`) once. Then the images are on the VM and the start is fast.
- **Codex** starts logged out in every new sandbox. Log in inside the sandbox with the device code option (not tested).
- **Policy log:** it keeps old entries when you create a new sandbox with the same name.
- **Kits with a `build:` block do not work on our VMs.** The kit builder needs 4 CPUs, we have 2. Kits with install commands work.
- **Two sandboxes at the same time** are OK. For more, use `-m 4g`.
- **Scripts:** `sbx exec` reads stdin. In a script add `</dev/null`, or it eats the next lines.
- Tested on 15 Dec 2026 with sbx 0.56.0 on the trainer VM. Not tested: the Claude prompt in step 8 (needs a login in the sandbox).
