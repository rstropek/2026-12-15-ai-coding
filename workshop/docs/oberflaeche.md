# Oberfläche

`DESIGN.md` beschreibt das Aussehen, `spec/2026-12-16-wichteln-v2.html` ist die Vorlage. Hier stehen die technischen Muster dahinter.

`DESIGN.md` und die Klick-Dummys sind von Biome ausgenommen. Dessen Markdown-Formatter entfernt die Einrückung im YAML-Kopf von `DESIGN.md` und macht ihn damit unlesbar.

## Styles

- Die Farben aus `DESIGN.md` stehen als Tokens in `src/app/globals.css`. Das Schlüsselwort `static` ist nötig: Einige Farben werden nur aus TypeScript verwendet, und Tailwind würde sie sonst weglassen.
- Das Instrument ist eigenes CSS in `src/ui/styles`, nicht Tailwind-Klassen. Verläufe von Längen, Container-Größen und Keyframes wären als Utilities kaum lesbar.
- **Größen richten sich nach dem Container `phone`, nicht nach dem Fenster.** Also `cqw`, `cqh` und `@container phone`, kein `vw` und keine Media Queries für die Breite. Am Desktop ist die App eine schmale Spalte.
- Farbe und Ton folgen der Position in der Liste (`scaleStep`), das Aussehen des Wichtels folgt `look`. Entfernt man eine Person, wechseln die anderen die Farbe, behalten aber ihre Figur.

## Animationen

- **Ein Anschlag muss sich sofort wiederholen lassen.** Browser starten eine CSS-Animation nur neu, wenn sich ihr Name ändert. Darum gibt es `strike` und `strike-again` mit gleichem Inhalt, und `beatClass` wechselt ab. Wer eine ändert, muss die zweite mitändern.
- Zeitliche Abläufe laufen über `useTimeline`. Das räumt beim Verlassen des Screens auf. Ein vergessenes `setTimeout` würde das Lied in die nächste Runde hineinspielen.
- CSS beruhigt sich bei reduzierter Bewegung von selbst. Abläufe in JavaScript müssen `prefersReducedMotion` eigens abfragen.

## Bedienung ohne Maus und ohne Blick

- Nach jedem Screenwechsel springt der Fokus auf die Überschrift. So liest der Screenreader vor, was jetzt dran ist. Jeder Screen braucht deshalb genau einen `ScreenTitle`.
- Verschwindet ein bedientes Element, muss der Fokus ausdrücklich weiterwandern. Sonst beginnt die Tastatur wieder ganz oben.
- Icons sind immer dekorativ. Die Bedeutung steht im Text oder im Label.

## Schrift

Rubik kommt aus dem npm-Paket und wird selbst ausgeliefert, ohne Anfrage an Google. Die erweiterten Zeichen (`Łukasz`, `Győri`) stehen in einer eigenen Datei, die nur bei Bedarf lädt. Sie muss in `--font-sans` **vor** der Hauptschrift stehen: Deren Ersatzschrift würde die Zeichen sonst zuerst abfangen.
