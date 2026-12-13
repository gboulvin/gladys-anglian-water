# Anglian Water

Anglian-Water-Smart-Meter: stündlicher und täglicher Wasserverbrauch, gelesen aus der Anglian-Water-Cloud (nur Vereinigtes Königreich).

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store der externen Integrationen.
2. Suchen Sie **Anglian Water** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: die Integration erscheint in der Liste.

## Konfiguration

Sie benötigen ein Anglian-Water-Konto, dessen Abrechnungskonto einen Smart Meter (smart oder enhanced smart) hat; einfache, von Hand abgelesene Zähler werden nicht unterstützt.

- **Kontonummer**: steht auf Ihrer letzten Rechnung.
- **Refresh-Token**: das OAuth-Refresh-Token Ihrer Anglian-Water-My-Account-Sitzung. Die interaktive Anmeldung (E-Mail, Passwort, E-Mail-Code) wird nicht nachgebildet: Sie liefern das Token, und die Integration behält das neueste empfangene in ihrem privaten Volume `/data`.
- **Aktualisierungsintervall**: wie oft die Cloud gelesen wird (standardmäßig eine Stunde). Die Zählerdaten hinken etwa einen Tag hinterher, bis zu vier.

Mit **Verbindung testen** prüfen Sie die Zugangsdaten, starten Sie danach eine Gerätesuche.

## Verwendung

Jeder Smart Meter wird zu einem Gerät mit vier Sensoren: Zählerstand (m³), Verbrauch gestern (L), letzter Stundenverbrauch (L) und Wasserkosten gestern (£, wenn Ihr Tarif sie liefert).

## Szenen und Dashboards

- Auslöser **Neue Zählerablesung**: eine neuere Ablesung ist eingetroffen (Variablen: Zählerstand, Verbrauch).
- Auslöser **Zählerdaten verzögert**: seit mehr als vier Tagen keine Ablesung (Variable: Tage Verzug).
- Szenenaktion **Wasserdaten aktualisieren**: liest die Cloud sofort, höchstens einmal pro Minute (Ausgaben: Zähler, Verbrauch gestern).
- Widget **Wasserverbrauch**: Verbrauch gestern, Zählerstand, Wochendiagramm, Aktualität der Daten und Aktualisieren-Schaltfläche.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-anglian-water/issues).
