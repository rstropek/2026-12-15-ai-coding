# Testen

```bash
npm run test:watch   # beim Entwickeln
npm run qa           # Lint, Typen, Unit-Tests mit Mindestabdeckung
npm run test:e2e     # baut die App und spielt sie im Browser durch
```

Einmalig nötig für E2E: `npx playwright install chromium`. Die E2E-Tests gehören nicht zu `qa`, weil sie über eine Minute dauern und einen Browser brauchen. Vor einem Merge und nach Änderungen an Verlauf, Speicherung oder Layout bitte trotzdem ausführen.

## Welcher Test wofür

| Ebene                            | Wofür                                              |
| -------------------------------- | -------------------------------------------------- |
| Unit (`domain`, `game`, `audio`) | Regeln, Übergänge, Speicherformat. Der Normalfall. |
| Zusammenspiel (`ui/*.test.tsx`)  | Screens mit echtem Zustand und echtem Speicher     |
| E2E (`e2e/`)                     | Nur, was jsdom nicht beweisen kann                 |

E2E ist unersetzlich für **Verlauf** (jsdom kennt kein echtes „Zurück“: Ohne den Verlaufseintrag bleiben alle Unit-Tests grün), **Layout** (jsdom misst nichts), **Netzwerk** und die eine große Reise vom ersten Namen bis zum Konfetti.

## Muster

- **Gegen eine zweite Lösung prüfen.** `allLotsByBruteForce` probiert alle Verteilungen durch und ist direkt aus der Spezifikation geschrieben. Auslosung und Erklärungen müssen an zufälligen Runden damit übereinstimmen. Diese Funktion darf nie Produktionscode verwenden, sonst prüft er sich selbst.
- **Zufall mit festem Startwert** (`seededRandom`). Ein Test, der nur manchmal fehlschlägt, hilft niemandem.
- **Gleichverteilung statistisch prüfen.** Gültige Lose allein beweisen nichts über gleiche Chancen.
- **`renderGame` statt einzelner Komponenten.** Ersetzt ist nur der Lautsprecher. Gesucht wird nach dem, was Menschen sehen: Rolle und Beschriftung.
- **`roundOf` mit Namen,** damit ein Test sich wie eine Familie liest.

## Fallen

- **Test hängt fünf Sekunden und bricht ab:** Testing Library wartet nach jedem Klick auf einen echten Timer und kann Vitests falsche Uhr nicht weiterdrehen. `startFakeClock` verwenden, nicht `vi.useFakeTimers`.
- **`pagehide` ohne `act` auslösen.** `act` würde das Update selbst nachholen und verdecken, dass `flushSync` fehlt.
- E2E läuft mit reduzierter Bewegung, damit niemand auf Animationen wartet. Ein einzelner Test schaltet sie ein.
- Playwright startet immer einen eigenen Server auf Port 3100. Ist der Port belegt, schlägt der Start absichtlich fehl. Ein alter Server würde sonst unbemerkt einen alten Build testen.

## Abdeckung

Die Schwellen in `vitest.config.mts` sind ein Netz gegen vergessene Tests, kein Ziel. Wichtiger ist die Gegenprobe: Schutz kurz ausbauen und nachsehen, ob ein Test rot wird.
