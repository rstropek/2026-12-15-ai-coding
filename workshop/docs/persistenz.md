# Persistenz

Alles liegt unter einem einzigen Schlüssel im `localStorage` dieses Browsers. Namen und Lose verlassen das Gerät nie, ein E2E-Test überwacht das. Analysewerkzeuge oder Fehlerberichte, die Seiteninhalte mitschicken, würden dieses Versprechen brechen.

Zugriff nur über `GameStorage` (`game/storage.ts`).

## Prinzipien

- **Gelesenen Daten trauen wir nicht.** Sie können von einer alten Version stammen oder von Hand geändert sein. `parseGame` prüft auch den Inhalt, etwa dass jede Person genau einmal beschenkt wird. Der übrige Code verlässt sich darauf.
- **Alles oder nichts.** Passt etwas nicht, beginnt eine leere Runde. Eine halb reparierte Runde könnte falsche Lose zeigen.
- **Gespeichert wird nach jeder Änderung,** nicht auf Knopfdruck. Die Lose sind schon gesichert, während die Animation noch läuft. Neuladen lost also nicht noch einmal aus.
- **Der Screen wird nicht gespeichert.** Warum, steht unter [Geheimhaltung](geheimhaltung.md).

## Das Format ändern

Runden liegen wochenlang auf den Handys, meist bis Weihnachten.

1. `VERSION` erhöhen, sobald alte Daten nicht mehr passen.
2. Entscheiden, ob alte Runden übernommen werden. Ohne Übernahme **verliert die Familie ihre Lose**.
3. Der Test „stays readable for rounds that are already saved“ enthält ein festes Beispiel. Schlägt er fehl, nicht das Beispiel anpassen, sondern Schritt 1 und 2 erledigen.

## Fallen

- `localStorage` kann schon beim Zugriff einen Fehler werfen, etwa bei blockierten Website-Daten. Die App läuft dann weiter und weist in der Vorbereitung darauf hin.
- Das Ereignis `storage` kommt nur in _anderen_ Tabs an und nur, wenn sich der Wert ändert. Darum schaukeln sich zwei Tabs nicht gegenseitig hoch.
