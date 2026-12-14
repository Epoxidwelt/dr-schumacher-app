# Dr. Schumacher Produktberater – Präsentationsversion

Eine installierbare, responsive Web-App für die interne Produktberatung.

## Live-Demo

**https://epoxidwelt.github.io/dr-schumacher-app/**

Gehostet über GitHub Pages, aktualisiert sich automatisch bei jedem Push auf `main`. Hier funktionieren E-Mail-Versand und der Live-Preisabgleich vollständig (im Gegensatz zur Sandbox-Vorschau eines Claude Artifacts, wo `mailto:`-Links aus Sicherheitsgründen blockiert sind).

## Funktionen

- Preislistenwahl vor dem Start: UVP oder FH 1–FH 5
- Produktbereiche Fläche, Hände & Haut, Instrumente und Applikation
- Schnellsuche und Wirkspektrum-Filter
- Produktdetailansichten mit Gebindeauswahl
- Favoriten
- Excel-/CSV-Preisimport ausschließlich lokal im Browser
- Direkte Verlinkung zu offiziellen aktuellen Unterlagen von Dr. Schumacher
- Responsive Darstellung auf Smartphone, Tablet und Desktop
- PWA-Grundgerüst

## Lokal starten

```bash
python3 -m http.server 8080
```

Danach `http://localhost:8080` öffnen.

## GitHub + Render

1. Ordner in ein privates GitHub-Repository hochladen.
2. Bei Render eine **Static Site** erstellen.
3. Build Command leer lassen.
4. Publish Directory: `.`
5. Excel-Preislisten niemals ins Repository hochladen. Sie werden über die App lokal importiert.

## Preisdatei

Erwartete Spalten:

- Artikelnummer
- Produktname
- Gebinde
- UVP
- FH 1
- FH 2
- FH 3
- FH 4
- FH 5

Hinweis: Die Produktdaten dieser Präsentationsversion dienen als funktionales UI-Muster. Verbindliche Produktinformationen, Wirksamkeiten und Einwirkzeiten sind stets den aktuell offiziellen Dokumenten zu entnehmen.


## Version 1.2

- Preislistenwahl gilt nur für die aktuelle Browsersitzung und erscheint nach einem Neustart erneut.
- Kundengespräch-Modus verbirgt sämtliche Preise und internen Konditionen.
- Excel-Import unterstützt mehrere Gebinde je Artikelnummer.
- Importprüfung meldet fehlende Artikelnummern, leere Preiszeilen, Dubletten und unbekannte Artikel.

## Neu in Version 1.4

- Geführter Produktberater mit vier einfachen Fragen
- Produktempfehlungen auf Basis der hinterlegten Produkteigenschaften
- Bereich „Zuletzt angesehen“ mit lokalem Verlauf
- Zusätzliche, touchfreundliche Menübereiche
- Keine Cloud-Speicherung der Preislisten oder des Verlaufs

Hinweis: Empfehlungen sind Orientierungshilfen. Verbindlich sind immer die aktuellen offiziellen Produktinformationen und Sicherheitsunterlagen.


## Neu in Version 1.4

- Produktvergleich für bis zu drei Produkte
- Vergleich von Wirkspektrum, Stärken, Gebinden und aktivem Preis
- automatisch erzeugter Formulierungsvorschlag für das Kundengespräch
- Auswahl bleibt lokal auf dem Gerät gespeichert


## Neu in Version 1.5

- Mehrere lokal gespeicherte Merklisten für Kundentermine
- Interne Wettbewerbsorientierung mit möglichen Produktalternativen
- Gesprächsassistent für Kurzvorstellung, Bedarfsermittlung, Preiseinwand und Abschlussfrage
- Alle neuen Daten bleiben lokal im Browser; keine Cloud-Übertragung

Wichtig: Wettbewerbszuordnungen und Gesprächsvorschläge sind interne Orientierungshilfen. Verbindlich sind ausschließlich aktuelle offizielle Produktinformationen, Freigaben und Sicherheitsunterlagen.

## Neu in Version 1.6

- Kundenübersicht aus der aktuell ausgewählten Merkliste
- Felder für Einrichtung, Ansprechpartner und Gesprächsnotiz
- Druckansicht, die im Browser direkt als PDF gespeichert werden kann
- Kundenansicht mit ausgeblendeten Preisen
- Anzeige von Dateiname, Importzeit und Zeilenzahl der zuletzt importierten Preisliste
- lokale JSON-Sicherung des Preisstands

## Neu in Version 1.7

- Angebotsentwurf mit Gebindeauswahl je Produkt
- Mengen- und Rabattfelder mit automatischer Summenberechnung
- Netto-, Mehrwertsteuer- und Bruttosumme
- Gültigkeitsdatum für den Angebotsentwurf
- CSV-Export zur Übergabe an den Innendienst
- Kalkulationsdaten bleiben ausschließlich lokal im Browser

Hinweis: Der erzeugte Entwurf ist unverbindlich und muss vor dem Versand kaufmännisch geprüft werden.

## Neu in Version 2.2

- Besuchsbericht für Kundentermine
- Felder für Ansprechpartner, Ausgangssituation, Feedback, Muster, Ergebnis und nächste Schritte
- Follow-up-Datum und verantwortliche Person
- automatisch erzeugte CRM-Zusammenfassung zum Kopieren
- CSV-Export und Druck-/PDF-Ansicht
- bis zu 25 Berichte lokal auf dem Gerät speicherbar

Alle Besuchsdaten bleiben lokal im Browser. Für eine unternehmensweite Nutzung sollte später eine freigegebene CRM-Schnittstelle ergänzt werden.


## Neu in Version 2.2

- Follow-up-Dashboard aus lokal gespeicherten Besuchsberichten
- Kennzahlen für überfällige, heute fällige, kommende und erledigte Aufgaben
- Aufgabenstatus: Offen, In Bearbeitung oder Erledigt
- Berichte direkt aus dem Dashboard öffnen oder löschen
- Neue Besuchsberichte direkt vom Dashboard anlegen


## Neu in Version 2.3

- Kundenzusammenfassung: besprochene Produkte per Klick auswählen
- automatisch erzeugte E-Mail direkt an den Kunden mit persönlicher Anrede, Gesprächsbezug und den wichtigsten Produktvorteilen
- Auswahl bleibt lokal auf dem Gerät gespeichert

## Version 2.2

- lokale Rollenauswahl für Außendienst, Innendienst und Administrator
- rollenabhängige Sichtbarkeit von Preisverwaltung, Angeboten und Berichten
- sichtbare aktive Benutzerrolle in der Kopfzeile
- Rollenwechsel über Einstellungen oder Kopfzeile
- Hinweis: lokale Rollen sind Bedienlogik, keine zentrale Authentifizierung

## Neu in Version 2.2

- vollständige lokale Gerätesicherung als JSON-Datei
- Wiederherstellung von Preisen, Favoriten, Merklisten, Angebotsdaten, Besuchsberichten und Einstellungen
- Sicherungsdateien werden nicht hochgeladen und verlassen das Gerät nur über den vom Benutzer ausgelösten Download
- Prüfung des Sicherungsformats und Bestätigung vor dem Überschreiben lokaler Daten

## Neu in Version 2.4

- Benutzerrolle und Preisliste werden dauerhaft auf dem Gerät gespeichert und nach einem Neustart automatisch übernommen (vorher: erneute Abfrage bei jeder neuen Browsersitzung)
- Außendienst wählt einmalig die Team-Region (Nord/Süd/Ost/West); interne E-Mails werden automatisch an das passende Innendienst-Team adressiert

## Neu: Tagesquiz (Produktwissen)

- Kachel „Tagesquiz“ ganz oben im Hauptmenü, bis das Quiz des Tages erledigt ist; danach nur noch bei den Werkzeugen (dort immer verfügbar)
- Täglich 10 Multiple-Choice-Fragen mit je 3 Antwort-Buttons, automatisch aus den hinterlegten Produktdaten erzeugt
- Themen: Anwendungsbereich, Wirkspektrum & Einwirkzeit, Wirkstoffe & Eigenschaften (ohne Zubehör)
- Ein Durchgang pro Tag; nach jeder Antwort sofort richtig/falsch mit kurzer Erklärung
- Falsch beantwortete Fragen werden an den Folgetagen wiederholt (bis zu 3 pro Tag), bis sie richtig beantwortet sind
- Fortschritt wird nur lokal auf dem Gerät gespeichert
- Erscheint beim App-Start automatisch (einmal pro Tag), mit Button „Heute überspringen → zur App“
- Schwierigkeit per Touch wählbar: Leicht (Bereiche, Produktarten, Eigenschaften), Mittel (dazu Wirkstoffe und Wirkspektren), Schwer (vor allem Einwirkzeiten und spezielle Wirkspektren). Wechsel vor der ersten Antwort gilt sofort, sonst ab dem nächsten Quiz.
- „🔄 Neue Fragen“: beliebig viele Zusatzrunden am selben Tag (je 10 neue Fragen im gewählten Schwierigkeitsgrad), auch mitten in einer Runde

## Neu: Wettbewerber & Äquivalente (nur Außendienst)

- Wettbewerbsdaten zu Schülke & Mayr, Bode/Hartmann, B. Braun und Ecolab – Fläche, Hände & Haut, Instrumente
- Produktseite: Abschnitt „Wettbewerbsprodukte“ mit „Direktes Äquivalent“ und „Ähnliche Anwendung“, inkl. Wirkstoff, Wirkspektrum und automatisch erzeugtem Unterschied (nur aus hinterlegten Daten)
- Kachel „Äquivalent finden“: Wettbewerbsprodukt eintippen (tippfehlertolerant, z. B. „sterilium“, „softaman“) → unser Äquivalent groß darunter; Schnellauswahl häufiger Marken; Hersteller-Filter. Auch die Sofortsuche im Hauptmenü erkennt Wettbewerbsprodukte.
- Wettbewerbsvergleich schlägt die recherchierten Äquivalente zuerst vor
- Nur Rolle Außendienst, im Kunden-/Messemodus ausgeblendet; Daten aus öffentlichen Herstellerangaben, Stand 11/2026, ohne Gewähr
- Bei jedem Wettbewerbsprodukt Link direkt zur Produktseite des Herstellers (119 von 126, geprüft 11/2026; deutscher Webauftritt bzw. internationaler Herstellerkatalog). Übrige 7: auf die Hersteller-Website beschränkte Suche. Keine Herstellerbilder in der App (Urheberrecht).
- Hersteller-Hinweise (BODE/HARTMANN, 11/2026): Statusänderung Lebensmittelbereich bei Mikrobac Tissues/XXL, Mikrobac Virucidal Tissues, Bacillol Zero Tissues; geänderte Wirksamkeitsbedingungen bei Bacillol Tissues – in Karten, Suche und Vergleich angezeigt

## Neu: Kaltakquise nach dem Kundengespräch & E-Mail-Arten

- Beim Verlassen des Kundengespräch-Modus (Außendienst) erscheint „Kundengespräch beendet – Kaltakquise erfassen?“
- „Kaltakquise erfassen“ startet den bestehenden Kaltakquise-Ablauf (Anlass „vor Ort“ vorbelegt) und ermittelt den Standort automatisch, sobald die Adresserfassung erreicht ist
- Vor der Vorschau neue Auswahl der E-Mail-Art: Gesprächszusammenfassung (wie bisher), Vorstellung & Zusammenarbeit, Anfrage, Produktinformation, Neuheiten – mit Produktauswahl, editierbarer Vorschau und Versand über das eigene E-Mail-Programm

## Testprotokoll (Kachel „Testprotokoll“, nur Außendienst)
- Ablauf, je Frage ein Klick, alles optional: Branche → Kunde (Standort orten, Kundennummer übernehmen, Ansprechpartner) → Kategorie → Produkt → bisheriges Produkt (Wettbewerber-Liste oder Freitext) → Einsatzort → 6–7 Fragen mit 1–5 Sternen → Start-/Zwischen-/Enddatum → Kundenfragen, Notizen, Fotos.
- Nach dem Speichern: Abfrage Zwischen-/Endbericht. Bericht als CRM-Eintrag (Mail an sich selbst) und/oder E-Mail an den Kunden, Fotos über „Mit Fotos teilen“.
- Info-Blatt für den Kunden: Ablauf, Einwirkzeiten, Anwendung, PIF/SDB/BA-Links.
- Beim App-Start Erinnerung, wenn Zwischen- oder Enddatum erreicht und der Bericht noch offen ist.
- Daten liegen lokal im Gerät (localStorage `testungen`).

## Tücher-Kalkulator (grüne Kachel, nur Außendienst)
- Vergleich A (selbst getränkte Trockenrolle) mit B (vorgetränkte Tücher) für dieselbe Aufgabe; drei Schritte auf einer Seite.
- Rechenregeln: Gebindekosten ÷ nutzbare Tücher = Kosten pro Tuch; × Tücher pro Durchgang = Materialkosten pro Durchgang; Differenz B − A; max. B-Packungspreis bei Gleichstand.
- Kunden-PDF (jsPDF, bereits in der App eingebunden): Vorschau und PDF aus demselben Berichtsmodell. Bestandssystem ohne Freigabe ohne Preise, Kosten, Differenz und Preisgrenze. Ohne bestätigte Eignung/gemessene Werte als „Beispielrechnung“.
- Werte nur in der laufenden Sitzung (sessionStorage), „Alles löschen“.
- Im PDF wird „qm“ statt „m²“ geschrieben (Standardschrift im PDF kann „²“ nicht darstellen).

### Tücher-Kalkulator – Umbau 12/2026
- Jede Variante: Rolle oder Packung/Stück, trocken (selbst getränkt) oder vorgetränkt; Produktauswahl aus dem Sortiment (Größe → Tücherzahl, Preis aus der Preisliste).
- Trocken: Haken „Konzentrat verwenden“ – Konzentrat + Gebinde, Preis, Ansatz in l (Standard 3 l) und Konzentration in % → Lösung je Ansatz ÷ Tücher = Kosten pro Tuch.
- Platzhalter: A = Trockenrolle 90 Blatt + OPTISAL PLUS 5 L (81,11 € UVP), 1 % in 3 l; B = DESCOSEPT SENSITIVE WIPES 100 Tücher (13,00 € UVP → 0,13 €/Tuch).
- Differenz pro Tuch und pro Durchgang; „E-Mail erstellen“ mit neutralen Vor- und Nachteilen aus den Produktdaten der App (Fakten, Einwirkzeiten, Standzeit).

### Tücher-Kalkulator – Überarbeitung 14.12.2026
- Startansicht „Netto pro Tuch“: DESCOSEPT SENSITIVE WIPES 100er-Flowpack, einziges Pflichtfeld Nettopreis pro Flowpack (keine Beispielpreise). Andere Artikel über „Artikel wechseln“.
- Schalter „Trockentuch-System vergleichen?“ und „Verworfene Tücher berücksichtigen?“ (Standard Nein).
- Trockentuch-System: Rolle/Set, Einwegspender ja/nein, Flüssigkeit als Konzentrat (Füllmenge × % ÷ 100 oder ml direkt, Prozent nur bei volumenbezogener Angabe) oder gebrauchsfertig (ohne Prozentfeld).
- Kunden-PDF mit Rechenweg und Gegenüberstellung; vertrauliche Bestandsdaten nur mit ausdrücklicher Freigabe. „Anschreiben kopieren“ – die App sendet nichts.
