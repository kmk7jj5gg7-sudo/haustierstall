# Pfotania auf TestFlight

1. Apple Developer Program beitreten (App "Apple Developer" auf dem iPhone -> Account -> Enroll). 99 pro Jahr, ab 18.
2. appstoreconnect.apple.com -> Apps -> + -> Neue App: iOS, Name Pfotania, Sprache Deutsch,
   Bundle-ID de.gossmann.pfotania (vorher unter developer.apple.com -> Identifiers anlegen), SKU pfotania.
3. App Store Connect -> Benutzer und Zugriff -> Integrationen -> App Store Connect API -> Schluessel mit Rolle Admin erstellen,
   die .p8-Datei einmal herunterladen.
4. GitHub -> Repo -> Settings -> Secrets and variables -> Actions, vier Secrets anlegen:
   ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY (ganzer Inhalt der .p8-Datei), APPLE_TEAM_ID (developer.apple.com -> Membership).
   Diese Werte niemandem schicken.
5. GitHub -> Actions -> "iPhone-App bauen" -> Run workflow.
6. App Store Connect -> TestFlight: Testergruppe anlegen. Fuer externe Tester: Testinfos und ein Test-Konto
   aus dem Spiel angeben, Beta-Pruefung abwarten, dann oeffentlichen Link einschalten.

Ein TestFlight-Build laeuft nach 90 Tagen ab, dann Schritt 5 wiederholen.
Das Spiel liegt fest in der App. Jede Aenderung am Spiel braucht deshalb einen neuen Build (Schritt 5) und spaeter ein Update im App Store.
