# Architektur

## Schichten

Abhängigkeiten zeigen nur nach unten:

```text
src/app      Next.js-Hülle, liefert eine leere blaue Seite
src/ui       Screens und Bausteine, deutsche Texte
src/game     Zustandsautomat, Speicherung, Schutz vor fremden Blicken
src/domain   Regeln des Wichtelns, kennt weder React noch Browser
src/audio    Töne
```

Das prüft kein Werkzeug. Importiert `domain` etwas aus `ui` oder `game`, ist es am falschen Ort. Einzige Ausnahme sind Tests: `assess.test.ts` prüft Konflikte samt ihrem deutschen Text, weil nur beides zusammen eine verständliche Erklärung ergibt.

## Wichtige Abstraktionen

- **`reduceGame`** (`game/state.ts`) ist die einzige Stelle, an der sich der Screen ändert. Komponenten melden, was passiert ist, und entscheiden nie selbst, was als Nächstes kommt.
- **`GameStorage`** (`game/storage.ts`) und **`Chime`** (`audio/chime.ts`) sind die Grenzen zum Browser. Nur sie werden in Tests ersetzt.
- **`Random`** (`domain/random.ts`) macht den Zufall austauschbar. `Math.random` hat hier nichts verloren.
- **`Conflict`** (`domain/assess.ts`) beschreibt ein Problem als Daten. Den Satz dazu formuliert `ui/messages.ts`.

## Entscheidungen

- **Der Reducer ignoriert unpassende Aktionen,** statt Fehler zu werfen. Doppeltippen, späte Timer und das Wegschalten kommen sich regelmäßig in die Quere, und keine Reihenfolge darf einen Screen überspringen.
- **Die Lose kommen mit der Aktion `draw` herein,** statt im Reducer gezogen zu werden. React darf Reducer mehrfach aufrufen, und dann gäbe es zwei verschiedene Auslosungen.
- **Keine Routen pro Screen.** Eine Adresse wie `/geschenk/offen` ließe sich neu laden, teilen und über den Verlauf wieder öffnen.
- **Nichts wird am Server gerendert.** Er kennt die Runde nicht und müsste einen falschen Screen schicken. Deshalb `use(browser())` in `WichtelnApp.tsx`.
- **IDs sind fortlaufend, nicht zufällig.** `crypto.randomUUID` fehlt ohne HTTPS, also genau dann, wenn jemand die App im WLAN über eine IP-Adresse öffnet.
