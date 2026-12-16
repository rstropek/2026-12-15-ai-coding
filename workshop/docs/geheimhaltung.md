# Geheimhaltung

Das wichtigste Versprechen der App: Niemand sieht versehentlich ein fremdes Los. Im Zweifel zurück zu „Gib das Handy an …“.

## Prinzipien

1. **Ein offenes Los wird nie gespeichert.** `SavedGame` enthält keinen Screen. Vom Speicher zum Screen führt nur `startGame`, und das landet nie bei einem Geschenk. Wer den Screen mitspeichert, bricht das Versprechen.
2. **Vor dem Auspacken steht der Name nicht im DOM,** auch nicht versteckt. Er wäre sonst über Screenreader oder die Seitensuche zu finden.
3. **Als ausgepackt gilt erst, wer das Geschenk wieder versteckt hat.** Wird jemand beim Lesen unterbrochen, ist dieselbe Person noch einmal dran.
4. **Nichts verrät das Los aus der Ferne.** Plattenfarbe, Geschenkpapier und Klang hängen nur von der Person ab, die auspackt. Die Farbe der beschenkten Person darf auf dem Screen nicht vorkommen.

## Wodurch ein Los verschwindet

Alles läuft über die Aktionen `cover` und `back` und wird in `useCover` (`game/GameProvider.tsx`) angeschlossen. Dasselbe gilt für die offene Übersicht.

- **Sperren oder App wechseln** (`visibilitychange`, `pagehide`): Der Browser kann die Seite direkt danach einfrieren oder für die App-Übersicht fotografieren. Darum `flushSync`: Ein normales Update käme womöglich erst nach dem Entsperren.
- **Zurück:** Vor einem Geschenk legen wir einen zusätzlichen Verlaufseintrag an. „Zurück“ verbraucht diesen Eintrag, statt die Seite zu verlassen. Es gibt höchstens einen, sonst säße man in der App fest.
- **Anderer Tab:** Ändert er die Runde, beginnt dieser Tab wieder bei der Übergabe.

## Fallen

- Verlaufseinträge müssen aus einem Tippen heraus entstehen. Einträge ohne Nutzeraktion überspringt Chrome bei „Zurück“.
- Next.js hält eigene Daten in `history.state`. Immer den bestehenden Zustand übernehmen, sonst lädt der Router die Seite neu.
- Neuer Screen mit geheimem Inhalt? Er braucht einen Fall in `cover` und einen Eintrag in `guarded`.

## Was wir nicht versprechen

Die Lose liegen unverschlüsselt im Browser, und vor der Übersicht steht nur eine Rückfrage. Die Texte dürfen nichts anderes andeuten.
