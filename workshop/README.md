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

## Wo steht was

- `spec/`: Spezifikation und Klick-Dummys
- `PRODUCT.md`, `DESIGN.md`: worum es geht und wie es aussieht
- `docs/`: Muster, Entscheidungen und Fallen, ein Dokument pro Thema
