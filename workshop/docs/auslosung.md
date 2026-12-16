# Auslosung

## Gleiche Chancen

Die Spezifikation verlangt Zufall _unter allen erlaubten Verteilungen_. Naheliegende Verfahren erfüllen das nicht:

- Person für Person aus den noch erlaubten Namen ziehen,
- mischen und ungültige Paare reparieren oder tauschen,
- eine Liste mit `sort(() => Math.random() - 0.5)` mischen.

Sie liefern gültige Lose, aber manche Verteilungen kommen öfter vor. Das fällt beim Ausprobieren nicht auf.

`drawLots` mischt deshalb fair und **verwirft jedes ungültige Ergebnis komplett**. Der Abbruch beim ersten verbotenen Paar ist nur eine Abkürzung und ändert nichts an den Chancen.

Bei extrem engen Regeln trifft das Mischen fast nie. Nach 100.000 Versuchen listet `listLots` die Verteilungen auf und wählt daraus. Das ist fair, solange es höchstens 10.000 sind. Darüber wäre die Auswahl nur noch gültig, nicht mehr exakt gleichverteilt. Dafür bräuchte es eine große Gruppe, in der fast alle einander ausschließen. Das nehmen wir in Kauf.

## Erfüllbarkeit

`assessRules` läuft bei jeder Änderung und darf nie alle Verteilungen durchprobieren. Es sucht stattdessen eine einzige (`findMatching`). Das bleibt auch bei 30 Personen schnell.

- **Keine gefunden:** Der Algorithmus liefert die Gruppe mit, für die zu wenige Personen übrig sind (Satz von Hall). Daraus entsteht die Erklärung.
- **Nur eine möglich:** Jedes Paar der gefundenen Verteilung wird einmal verboten. Geht es nie anders, können sich alle die Lose ausrechnen.

## Erklärungen

- Die Reihenfolge der Prüfungen ist Absicht: zuerst direkte Widersprüche zwischen zwei Regeln, dann einzelne Personen, dann Gruppen. Die greifbarste Erklärung gewinnt.
- Markierte Regeln müssen **für sich allein** schon unerfüllbar sein. Sonst entfernt jemand eine Regel, die gar nichts damit zu tun hat. Ein Test prüft das an zufälligen Runden.

## Bedeutung der Regeln

Ausschlüsse gelten in beide Richtungen, fixe Kombinationen nur in eine. Zwei Personen dürfen einander gegenseitig ziehen. Diese Punkte folgen den Vorschlägen der Spezifikation und sind dort noch als offen geführt.
