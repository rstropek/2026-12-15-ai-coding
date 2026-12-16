# Wichteln

Eine Web-App zum Wichteln in der Familie. Ein Handy geht reihum, und jede Person packt darauf ein virtuelles Geschenk aus: So erfährt sie, wen sie beschenkt. Kein Login, keine E-Mails. Namen und Lose bleiben im Browser.

## Loslegen

```bash
npm install
npm run dev
```

Die App läuft dann unter [http://localhost:3000](http://localhost:3000).

## Qualität

```bash
npm run qa        # Lint, Typen und Unit-Tests mit Mindestabdeckung
npm run qa:fix    # dasselbe, behebt vorher sichere Biome-Funde
npm run test:e2e  # baut die App und spielt sie im Browser durch
```

Für die E2E-Tests braucht es einmalig `npx playwright install chromium`.

## Deployment

Jeder Push auf `live-demo`, der `workshop/` ändert, läuft durch [die Pipeline](../.github/workflows/wichteln.yml): Tests, Docker-Image bauen, in die Azure Container Registry pushen, App Service aktualisieren. Live unter [wichteln-ryslgq.azurewebsites.net](https://wichteln-ryslgq.azurewebsites.net).

Die Azure-Ressourcen liegen in der Resource Group `RG-Wichteln` und sind in `infra/main.bicep` beschrieben. GitHub meldet sich per OIDC an, es gibt also kein Passwort, das abläuft. Die Anmeldung gilt nur für den Branch `live-demo`. Zieht die App auf einen anderen Branch um, muss `githubSubject` in der Bicep-Datei mit.

## Wo steht was

- `spec/`: Spezifikation und Klick-Dummys
- `PRODUCT.md`, `DESIGN.md`: worum es geht und wie es aussieht
- `docs/`: Muster, Entscheidungen und Fallen, ein Dokument pro Thema
