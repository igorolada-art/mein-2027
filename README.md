# Mein 2027

Persönliche Jahresplanung als App fürs iPhone: Ziele, Gewohnheiten, Meilensteine, Rückblick und Bilder.
Sie läuft offline, braucht kein Login und kostet nichts. **Alle Daten und Fotos bleiben nur auf deinem iPhone.**

---

## 1. Veröffentlichen (einmalig, ca. 15 Minuten, am Windows-PC)

1. **GitHub-Konto** anlegen: <https://github.com/signup> (kostenlos).
2. **GitHub Desktop** installieren: <https://desktop.github.com> und mit dem Konto anmelden.
   Du brauchst kein Git-Wissen. GitHub Desktop beachtet die `.gitignore`. Dadurch landen `interview.md`, `plan.json`, die Screenshots und deine Sicherungen **nicht** im Internet.
3. In GitHub Desktop: **File → Add local repository** → den Ordner `mein-2027` wählen.
   Es kommt die Meldung „This directory does not appear to be a Git repository“. Dann auf **create a repository** klicken und auf **Create repository**.
4. Prüfe links unter „Changes“, dass dort **keine** `plan.json`, `interview.md` und keine Bilder stehen. Dann unten bei „Summary“ zum Beispiel `Erste Version` eintragen und auf **Commit to main** klicken.
5. Oben auf **Publish repository** klicken. Den Haken bei **„Keep this code private“ entfernen**, denn GitHub Pages ist nur für öffentliche Repos kostenlos. Danach auf **Publish** klicken.
   Öffentlich ist dann nur der Programmcode, keine persönlichen Daten.
6. Auf github.com im Repo: **Settings → Pages → Build and deployment → Source: „GitHub Actions“** wählen.
7. Unter dem Reiter **Actions** läuft jetzt „Veröffentlichen“. Das dauert 1–2 Minuten. Danach ist die App erreichbar unter:
   **`https://DEIN-NAME.github.io/mein-2027/`**

> Den Repo-Namen später **nicht ändern**. Die Daten auf dem iPhone hängen an dieser Adresse.

## 2. Auf dem iPhone installieren

1. Die Adresse in **Safari** öffnen (nicht Chrome).
2. Auf **Teilen** (Quadrat mit Pfeil) tippen, dann **„Zum Home-Bildschirm“** und **Hinzufügen**.
3. Die App **nur noch über das Symbol auf dem Home-Bildschirm** öffnen.
   Die Home-Bildschirm-App hat ihren eigenen Speicher. Was du im Safari-Tab einträgst, sieht sie nicht.
4. **Plan laden:** Schick dir die `plan.json` aufs iPhone, zum Beispiel per AirDrop, E-Mail an dich selbst oder über iCloud Drive. Speichere sie dort mit **„In Dateien sichern“**.
   Dann in der App auf **Plan importieren → Datei** tippen, die Datei wählen und auf **Übernehmen** tippen.
   Alternativ kannst du den Inhalt der Datei kopieren und mit **Einfügen** einsetzen.

Ab jetzt funktioniert die App auch im Flugmodus.

## 3. Benutzen

- **Heute:** Gewohnheiten abhaken, Aufgaben, Notiz und Foto des Tages. Dauert unter 60 Sekunden.
  - Bei **Wiegen** und **Kontostand** öffnet ein Tippen ein Zahlenfeld.
  - **Donnerstags** erscheint die Wochenplanung. Dort trägst du anhand des Schichtplans ein, an welchen Tagen Gym, Handstand und Claude-Block dran sind.
- **Ziele:** Big Three, alle Bereiche und die Planung (Q1–Q4). Antippen öffnet die Details. Dort kannst du Messwerte eintragen, bearbeiten und löschen.
- **2027:** Überblick mit Leitsatz, Kennzahlen und Lebensrad.
- **Fortschritt:** 12-Wochen-Raster pro Gewohnheit, Wochenquote und Kennzahlen.
- **Mehr:**
  - Rückblick (Woche, Monat, Lebensrad neu bewerten)
  - Bilder (Vision Board, Fototagebuch, Zukunft)
  - Plan mit Claude
  - Daten sichern
  - Einstellungen (Hell/Dunkel, Farben der Bereiche)

### Plan mit Claude aktualisieren

1. **Mehr → Plan mit Claude → Kopieren**, dann in einem neuen Claude-Chat einfügen.
2. Mit Claude besprechen, was sich ändern soll. Claude antwortet mit einem JSON-Block.
3. Die ganze Antwort kopieren, in der App auf **Einfügen** und dann **Prüfen** tippen.
   Die App zeigt dir genau, was neu ist, was sich ändert und was archiviert wird.
4. Erst **Übernehmen** ändert etwas. Häkchen, Messwerte, Notizen und Fotos bleiben immer erhalten. Entfernte Einträge werden nur archiviert.

### Sicherung (wichtig)

Die Daten liegen nur auf dem iPhone. **Wenn du die App vom Home-Bildschirm löschst, sind sie weg.**

- **Mehr → Daten sichern → Alle Daten exportieren** und dann **„In Dateien sichern“** wählen, zum Beispiel iCloud Drive.
- Die App erinnert dich einmal im Monat daran.
- **Wiederherstellen**, zum Beispiel auf einem neuen iPhone: App installieren und unter „Sicherung wiederherstellen“ die Datei wählen.

## 4. Etwas ändern

Voraussetzung ist [Node.js](https://nodejs.org) (LTS) am PC. Im Ordner `mein-2027` in der Eingabeaufforderung oder in PowerShell:

```powershell
npm install
```

```powershell
npm run dev
```

Die Adresse `http://localhost:5173` im Browser öffnen. Änderungen am Code erscheinen sofort.

Vor dem Veröffentlichen kurz prüfen:

```powershell
npm test
```

```powershell
npm run build
```

Dann in **GitHub Desktop**: Summary eintragen, auf **Commit to main** und dann auf **Push origin** klicken. Nach 1–2 Minuten ist die neue Version online.

Das iPhone lädt die neue Version beim nächsten Öffnen der App automatisch, manchmal erst beim zweiten Öffnen. **Deine Daten bleiben dabei erhalten**, weil sie getrennt vom Code in IndexedDB liegen.

Du kannst auch Claude bitten, die App zu ändern. Gib ihm dazu den Ordner und beschreibe, was anders sein soll.

## Technik (kurz)

- Vite, React und TypeScript als PWA mit Service Worker für den Offline-Betrieb
- Daten in **IndexedDB** (`src/lib/db.ts`); Fotos werden vor dem Speichern auf höchstens 1280 px verkleinert
- Plan-Format `mein2027-plan` (`src/lib/plan.ts`) und Sicherungs-Format `mein2027-backup` (`src/lib/backup.ts`)
- Tests: `npm test`
- Neues App-Symbol erzeugen: `npm run icons`
