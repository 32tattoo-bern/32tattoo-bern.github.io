/* 32 Tattoo – Einstellungen. Diese Datei darf ohne Programmierkenntnisse angepasst werden.
   booking: Link zur Google-Kalender-Buchungsseite ("Terminplan") des Artists.
            Leer lassen = Kurzgespräch wird als Wunschtermin per E-Mail angefragt.
   slots:   Zeitslots für das Vorgespräch, die auf der Seite zur Auswahl stehen (siehe unten).
   email:   Adresse, an die Terminanfragen für diesen Artist gehen (leer = Studio-Adresse). */
window.SITE_CONFIG = {
  studioEmail: '32tattoo@bluewin.ch',   // vorläufig Ändus Adresse, bis die Shop-Adresse geklärt ist (Stand 15.12.2026)
  // Anfragen und Buchungen werden über ein eigenes Google-Skript verschickt («32 Tattoo Mail-Versand», script.google.com).
  // Das Skript läuft im Google-Konto 32tattoo.booking@gmail.com, das ist auch der Absender der Mails.
  // An welche Adressen die Mails gehen, steht im Skript selbst (STUDIO und ARTISTS), nicht hier.
  // Abschalten: mailEndpoint auf '' setzen, dann wird die Anfrage wieder als E-Mail vorbereitet.
  formService: 'gas',
  mailEndpoint: 'https://script.google.com/macros/s/AKfycbxv6i0VDIp4ykLj7V4uj9mr83-OtPGxMhKDERwXMf2jZ4kQQYKXixsauwruC1_0KA-YVw/exec',
  formEndpoint: '',
  // wait: Text für «Nächster freier Termin» pro Artist, z. B. 'in etwa 3 Wochen'. Leer = Platzhalter.
  // booking: Eigenes Buchungssystem für Vorgespräche. Die Buchungen liegen in Firebase (Projekt «32tattoo», Standort Zürich).
  //          Diese Angaben sind keine Passwörter, sie dürfen in der Website stehen. Der Schutz liegt in den Regeln der Datenbank.
  //          Abschalten: die ganze Zeile löschen, dann werden Vorgespräche wieder per E-Mail angefragt.
  booking: { projectId: 'tattoo-e9172', apiKey: 'AIzaSyCV6j8IK5gzSBB7EBO0jw6WlXQ_ZraarYI' },
  // stats: Besucherstatistik (nur Tagessummen, ohne Cookies). Ansehen: «Für Artists», Admin-Anmeldung, «Statistik». Abschalten: false.
  stats: true,
  slotDays: 14,            // so viele Tage im Voraus werden Slots angeboten
  artists: {
    // slots: Zeiten für das 15-Minuten-Vorgespräch pro Wochentag (1 = Montag ... 6 = Samstag).
    // BEISPIEL-ZEITEN: bitte pro Artist anpassen. Leere Liste oder fehlender Tag = kein Slot.
    andreas: { name: 'Ändu', email: '32tattoo@bluewin.ch', booking: '', wait: '', slots: { 2: ['12:00', '12:20', '12:40'], 4: ['17:30', '17:50', '18:10'] } },
    // talk: false = bei diesem Artist kann man noch kein Vorgespräch buchen (er erscheint dort nicht zur Auswahl).
    // Töbu: «talk: false» löschen, sobald er sich im Artist-Bereich registriert und Zeiten eingetragen hat (auch in content.py).
    toebu:   { name: 'Töbu',    email: '', booking: '', wait: '', talk: false, slots: { 1: ['12:00', '12:20', '12:40'], 3: ['17:30', '17:50', '18:10'] } },
    fabian:  { name: 'Fabian',  email: 'fabian.o@gmx.ch', booking: '', wait: '', slots: { 3: ['12:00', '12:20', '12:40'], 5: ['17:30', '17:50', '18:10'] } },
    vanessa: { name: 'Vanessa', email: 'vanessa.a.doutora.tattoos@gmail.com', booking: '', wait: '', slots: { 2: ['17:30', '17:50', '18:10'], 6: ['12:00', '12:20', '12:40'] } },
    keenan:  { name: 'Keenan',  email: '', booking: '', wait: '', slots: { 4: ['12:00', '12:20', '12:40'], 6: ['15:00', '15:20', '15:40'] } }
  }
};
