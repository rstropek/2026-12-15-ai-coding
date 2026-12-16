# Notizen zum Projekt

Ein Dokument pro Querschnittsthema. Hier steht nur, was man dem Code nicht ansieht: Gründe, Fallen und wo die wichtigen Grenzen verlaufen.

| Dokument                          | Lesen, bevor du …                                      |
| --------------------------------- | ------------------------------------------------------ |
| [Architektur](architektur.md)     | ein Modul anlegst oder Zustand hinzufügst              |
| [Geheimhaltung](geheimhaltung.md) | einen Screen, ein Ereignis oder die Navigation änderst |
| [Auslosung](auslosung.md)         | an Regeln, Zufall oder Fehlermeldungen arbeitest       |
| [Persistenz](persistenz.md)       | etwas speicherst oder das Format änderst               |
| [Oberfläche](oberflaeche.md)      | Styles, Animationen oder Komponenten änderst           |
| [Testen](testen.md)               | Tests schreibst oder ein Test rätselhaft hängt         |

Was die App können soll, steht in `spec/` und `PRODUCT.md`, wie sie aussehen soll, in `DESIGN.md`.

**Pflege:** Ändert sich ein Grund, ändere das Dokument im selben Commit. Was der Code selbst sagt, gehört nicht hierher.
