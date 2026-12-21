/* 32 Tattoo – Verhalten der Seite (Menü, Öffnungsstatus, Galerie, Formulare) */
(function () {
  'use strict';
  var CFG = window.SITE_CONFIG || { studioEmail: '', artists: {} };
  var PREVIEW = !!window.SITE_PREVIEW;
  /* Nach einem Update holt der Browser manchmal noch die alte Fassung. Darum beim Laden und beim Zurückkehren auf die Seite kurz prüfen, ob es eine neuere gibt. */
  (function () {
    try {
      var sc = document.currentScript, m = sc && /^(.*)site\.js\?v=(\d+)/.exec(sc.getAttribute('src') || ''); if (!m || PREVIEW) return;
      var check = function () {
        if ([].some.call(document.querySelectorAll('form input:not([type=hidden]):not([type=checkbox]), form textarea'), function (el) { return el.value; })) return;
        fetch(m[1] + 'version.txt?' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (v) {
          v = (v || '').trim(); var seen = ''; try { seen = sessionStorage.getItem('v32') || ''; } catch (e) {}
          if (/^\d+$/.test(v) && v !== m[2] && seen !== v) { try { sessionStorage.setItem('v32', v); } catch (e) {} window.location.reload(); }
        }).catch(function () {});
      };
      check(); document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
    } catch (e) {}
  })();
  var EP = PREVIEW ? '' : (CFG.formService === 'gas' ? (CFG.mailEndpoint || '') : (CFG.formEndpoint || ''));   /* in der Vorschau wird nie gesendet */
  var TXT = {
    de: { open: 'Heute offen bis ', closed: 'Jetzt geschlossen', opens: 'öffnet ', today: 'heute', at: ' um ',
          days: ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'],
          prev: 'Zurück', next: 'Weiter', close: 'Schliessen', need: 'Bitte fülle dieses Feld aus: ',
          any: 'Egal, was passt', copied: 'Kopiert', copy: 'Text kopieren', ask: 'So etwas anfragen', like: 'Etwas in dieser Art: ', send: 'Anfrage senden', sending: 'Wird gesendet …', fail: 'Das Senden hat nicht geklappt. Du kannst die Anfrage stattdessen als E-Mail schicken.' },
    en: { open: 'Open today until ', closed: 'Closed right now', opens: 'opens ', today: 'today', at: ' at ',
          days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
          prev: 'Previous', next: 'Next', close: 'Close', need: 'Please fill in this field: ',
          any: 'No preference', copied: 'Copied', copy: 'Copy text', ask: 'Request something like this', like: 'Something like this: ', send: 'Send request', sending: 'Sending …', fail: 'Sending did not work. You can send the request by e-mail instead.' }
  };
  function langOf(el) { var n = el.closest('[lang]'); return (n && n.getAttribute('lang') === 'en') ? 'en' : 'de'; }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* Öffnungszeiten: Mo–Fr 12:00–18:30, Sa 12:00–17:00, So geschlossen (Zeitzone Zürich) */
  var HOURS = { 1: [720, 1110], 2: [720, 1110], 3: [720, 1110], 4: [720, 1110], 5: [720, 1110], 6: [720, 1020] };
  function zurichNow() {
    try {
      var parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Zurich', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
      var o = {}; parts.forEach(function (p) { o[p.type] = p.value; });
      var idx = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday);
      return { day: idx, min: (parseInt(o.hour, 10) % 24) * 60 + parseInt(o.minute, 10) };
    } catch (e) { var d = new Date(); return { day: d.getDay(), min: d.getHours() * 60 + d.getMinutes() }; }
  }
  function fmt(m) { return Math.floor(m / 60) + ':' + ('0' + (m % 60)).slice(-2); }
  function status() {
    var now = zurichNow();
    $all('[data-open-status]').forEach(function (el) {
      var t = TXT[langOf(el)], h = HOURS[now.day], label = el.querySelector('.label') || el;
      if (h && now.min >= h[0] && now.min < h[1]) { el.classList.remove('closed'); label.textContent = t.open + fmt(h[1]); return; }
      el.classList.add('closed');
      var d = now.day, add = (h && now.min < h[0]) ? 0 : 1;
      for (var i = 0; i < 8; i++) { var dd = (d + add + i) % 7; if (HOURS[dd]) { var when = (add + i === 0) ? t.today : t.days[dd]; label.textContent = t.closed + ' · ' + t.opens + when + t.at + fmt(HOURS[dd][0]); break; } }
    });
  }

  /* Lightbox */
  var lb, lbImg, lbList = [], lbIdx = 0;
  function lbShow(i) { lbIdx = (i + lbList.length) % lbList.length; var a = lbList[lbIdx]; lbImg.src = a.getAttribute('href'); lbImg.alt = (a.querySelector('img') || {}).alt || ''; var ask = lb.querySelector('[data-lb=ask]'); ask.hidden = !a.dataset.artist; ask.textContent = TXT[langOf(a)].ask; }
  function fillLike(form, ak, ref) {
    var b = form.querySelector('[data-choice-group="artist"] [data-choice="' + ak + '"]'); if (b) b.click();
    setMode(form, 'termin'); var ta = form.querySelector('[name=idee]'); if (ta && ref) ta.value = TXT[langOf(form)].like + ref;
  }
  function askLike(a) {
    var ak = a.dataset.artist, ref = a.dataset.ref || '', lang = langOf(a);
    var scope = PREVIEW ? a.closest('.view') : document, link = scope.querySelector('.site-header .cta a');
    if (!PREVIEW) { try { sessionStorage.setItem('artist32', ak); sessionStorage.setItem('talk32', 'termin'); sessionStorage.setItem('ref32', ref); } catch (e) {} }
    if (lb.close) lb.close();
    if (PREVIEW) { var f = document.querySelector('#' + lang + '-termin form[data-form="termin"]'); if (f) fillLike(f, ak, ref); window.location.hash = link.getAttribute('href'); }
    else window.location.href = link.getAttribute('href');
  }
  function lbOpen(a) {
    var t = TXT[langOf(a)];
    if (!lb) {
      lb = document.createElement('dialog'); lb.className = 'lb';
      lb.innerHTML = '<img alt=""><div class="lbbar"><button type="button" data-lb="prev"></button><button type="button" data-lb="close"></button><button type="button" data-lb="next"></button><button type="button" data-lb="ask" class="ask"></button></div>';
      document.body.appendChild(lb); lbImg = lb.querySelector('img');
      lb.addEventListener('click', function (e) {
        var b = e.target.closest('[data-lb]');
        if (!b) { if (e.target === lb) lb.close(); return; }
        if (b.dataset.lb === 'ask') { askLike(lbList[lbIdx]); return; }
        if (b.dataset.lb === 'close') lb.close(); else lbShow(lbIdx + (b.dataset.lb === 'next' ? 1 : -1));
      });
      lb.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') lbShow(lbIdx + 1); if (e.key === 'ArrowLeft') lbShow(lbIdx - 1); });
    }
    lb.querySelector('[data-lb=prev]').textContent = t.prev; lb.querySelector('[data-lb=next]').textContent = t.next; lb.querySelector('[data-lb=close]').textContent = t.close;
    var g = a.closest('[data-gallery]');
    lbList = $all('a[data-lightbox]', g || document).filter(function (x) { return !x.hidden && !x.closest('[hidden]'); });
    lbShow(lbList.indexOf(a));
    if (lb.showModal) lb.showModal(); else lb.setAttribute('open', '');
  }

  function val(form, name) { var el = form.querySelector('[name="' + name + '"]'); return el ? el.value.trim() : ''; }
  function artistMail(key) { var a = CFG.artists[key]; return (a && a.email) || CFG.studioEmail; }
  function artistName(key, t) { var a = CFG.artists[key]; return a ? a.name : t.any; }
  function mailto(to, subject, body) { return 'mailto:' + to + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body); }
  function showResult(form, to, subject, body) {
    var wrap = form.parentNode, res = wrap.querySelector('.result');
    res.querySelector('pre').textContent = body;
    res.querySelector('[data-to]').textContent = to;
    var link = res.querySelector('[data-mail]'); link.setAttribute('href', mailto(to, subject, body));
    form.hidden = true; res.hidden = false; res.setAttribute('tabindex', '-1'); res.focus();
    if (!PREVIEW) { try { window.location.href = link.getAttribute('href'); } catch (e) {} }
  }
  function requireFields(form, names) {
    var t = TXT[langOf(form)], err = form.querySelector('.err');
    for (var i = 0; i < names.length; i++) {
      var el = form.querySelector('[name="' + names[i] + '"]');
      if (el && !el.value.trim()) { var lab = form.querySelector('label[for="' + el.id + '"]'); err.textContent = t.need + (lab ? lab.textContent : names[i]); el.focus(); return false; }
    }
    err.textContent = ''; return true;
  }

  /* ===== Eigenes Buchungssystem (DEMO) =====
     Läuft nur in der Vorschau. Buchungen und freie Zeiten werden im Browser gespeichert (localStorage), nicht auf einem Server.
     Für die echte Version ersetzt man BK.get/save/add/cancel durch Aufrufe an ein kleines Programm auf dem Hosting. */
  var DEMO = PREVIEW, BK_STEP = 20;
  /* ECHT: Buchungen liegen in Firebase (Firestore, Standort Zürich). Einstellungen in config.js unter «booking». */
  var FB = (!PREVIEW && CFG.booking && CFG.booking.projectId) ? CFG.booking : null, LIVE = !!FB, BOOK = DEMO || LIVE, bkLoaded = !LIVE;
  function isoDay(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function hm(min) { return ('0' + Math.floor(min / 60)).slice(-2) + ':' + ('0' + (min % 60)).slice(-2); }
  function mins(t) { var m = t.split(':'); return parseInt(m[0], 10) * 60 + parseInt(m[1], 10); }
  var BK = (function () {
    var mem = null, KEY = 'b32demo-v1';
    function get() {
      if (mem) return mem;
      if (LIVE) { mem = { avail: {}, book: [], taken: {} }; Object.keys(CFG.artists).forEach(function (k) { mem.avail[k] = {}; }); return mem; }
      try { mem = JSON.parse(window.localStorage.getItem(KEY) || 'null'); } catch (e) { mem = null; }
      if (!mem || !mem.avail || !mem.book) { mem = { avail: {}, book: [] }; Object.keys(CFG.artists).forEach(function (k) { mem.avail[k] = JSON.parse(JSON.stringify(CFG.artists[k].slots || {})); }); }
      Object.keys(CFG.artists).forEach(function (k) { if (!mem.avail[k]) mem.avail[k] = {}; });
      return mem;
    }
    function save() { if (LIVE) return; try { window.localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} }
    return {
      get: get, save: save,
      taken: function (k, iso, t) { if (LIVE) return !!get().taken[k + '_' + iso + '_' + t]; return get().book.some(function (b) { return b.a === k && b.d === iso && b.t === t; }); },
      add: function (b) { b.id = 'b' + Date.now() + Math.floor(Math.random() * 1000); get().book.push(b); save(); return b; },
      cancel: function (id) { get().book = get().book.filter(function (b) { return b.id !== id; }); save(); },
      reset: function () { mem = null; try { window.localStorage.removeItem(KEY); } catch (e) {} }
    };
  })();
  var BKT = {
    de: { booked: 'Dein Vorgespräch ist gebucht', with_: 'mit', at: 'um', mail: 'In der echten Version bekommst du jetzt eine Bestätigung per E-Mail, und der Artist auch.', demo: 'Demo: Die Buchung ist nur in diesem Browser gespeichert. Die Zeit ist jetzt für andere nicht mehr frei.', again: 'Weitere Anfrage', see: 'Im Artist-Bereich ansehen',
          loading: 'Freie Zeiten werden geladen …', gone: 'Diese Zeit wurde soeben vergeben. Bitte wähle eine andere.', mailReal: 'Dein Artist hat die Buchung erhalten und ruft dich zur gebuchten Zeit an.', openLive: 'Für Artists',
          email: 'E-Mail-Adresse', pw: 'Passwort', signin: 'Anmelden', signup: 'Neu hier? Konto einrichten', forgot: 'Passwort vergessen', signout: 'Abmelden', pwHint: 'Mindestens 8 Zeichen. Das Passwort wählst du selber.',
          verify: 'Wir haben dir ein E-Mail geschickt. Klick auf den Link darin, um deine Adresse zu bestätigen. Danach hier weiter.', verified: 'Ich habe bestätigt', resend: 'E-Mail nochmals senden', resetSent: 'Wir haben dir ein E-Mail zum Zurücksetzen des Passworts geschickt.',
          noArtist: 'Diese Adresse ist nicht als Artist hinterlegt. Melde dich bei der Person, die die Website betreut.', authFail: 'Das hat nicht geklappt. Prüfe E-Mail-Adresse und Passwort.', netFail: 'Keine Verbindung. Versuch es später noch einmal.', hello: 'Angemeldet als', busy: 'Einen Moment …',
          open: 'Für Artists (Demo)', title: 'Artist-Bereich', sub: 'Demo', back: 'Zurück zur Website', who: 'Wer bist du?', login: 'In der echten Version meldet sich jeder Artist mit seinem Passwort an.',
          tab1: 'Meine Vorgespräche', tab2: 'Wann ich Zeit habe', none: 'Noch keine Vorgespräche gebucht.', cancel: 'Absagen', free: 'frei', from: 'von', to: 'bis', hint: 'Hake die Tage an, an denen du Zeit hast, und wähle von wann bis wann. Du kannst pro Tag mehrere Zeitfenster anlegen. Unter jedem Tag steht, welche Zeiten Kunden buchen können. Ein Vorgespräch dauert 15 Minuten. Alles wird sofort gespeichert.', slots: 'Zeiten', saved: 'Gespeichert', reset: 'Demo zurücksetzen', idea: 'Idee',
          wd: ['', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'] },
    en: { booked: 'Your short call is booked', with_: 'with', at: 'at', mail: 'In the real version you and the artist now get a confirmation by e-mail.', demo: 'Demo: the booking is only stored in this browser. The time is no longer available to others.', again: 'Another request', see: 'View in the artist area',
          loading: 'Loading available times …', gone: 'This time has just been taken. Please choose another.', mailReal: 'Your artist has received the booking and will call you at the booked time.', openLive: 'For artists',
          email: 'E-mail address', pw: 'Password', signin: 'Sign in', signup: 'New here? Set up an account', forgot: 'Forgot password', signout: 'Sign out', pwHint: 'At least 8 characters. You choose the password yourself.',
          verify: 'We have sent you an e-mail. Click the link in it to confirm your address, then continue here.', verified: 'I have confirmed', resend: 'Send e-mail again', resetSent: 'We have sent you an e-mail to reset your password.',
          noArtist: 'This address is not registered as an artist. Please contact the person who looks after the website.', authFail: 'That did not work. Check your e-mail address and password.', netFail: 'No connection. Please try again later.', hello: 'Signed in as', busy: 'One moment …',
          open: 'For artists (demo)', title: 'Artist area', sub: 'Demo', back: 'Back to the website', who: 'Who are you?', login: 'In the real version each artist signs in with a password.',
          tab1: 'My short calls', tab2: 'When I am free', none: 'No short calls booked yet.', cancel: 'Cancel', free: 'free', from: 'from', to: 'to', hint: 'Tick the days you are free and choose from when to when. You can add several time windows per day. Below each day you see the times clients can book. A short call takes 15 minutes. Everything is saved straight away.', slots: 'Times', saved: 'Saved', reset: 'Reset demo', idea: 'Idea',
          wd: ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] }
  };
  function bkLang() { return document.documentElement.lang === 'en' ? 'en' : 'de'; }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function bkBooked(form, b) {
    var t = BKT[langOf(form)], wrap = form.parentNode, p = wrap.querySelector('.booked');
    if (!p) { p = document.createElement('div'); p.className = 'booked'; p.setAttribute('role', 'status'); wrap.appendChild(p); }
    p.innerHTML = '<h2>' + t.booked + '</h2><p class="bkwhen">' + esc(b.day) + ' ' + t.at + ' ' + esc(b.t) + ' ' + t.with_ + ' ' + esc(CFG.artists[b.a].name) + '</p><p>' + (LIVE ? t.mailReal : t.mail) + '</p>' + (LIVE ? '' : '<p class="small">' + t.demo + '</p>') +
      '<p class="row"><button type="button" class="btn" data-bk-again>' + t.again + '</button>' + (LIVE ? '' : '<button type="button" class="btn2" data-bk-open="' + b.a + '">' + t.see + '</button>') + '</p>';
    form.hidden = true; p.hidden = false; p.setAttribute('tabindex', '-1'); p.focus();
  }
  var bkBox = null, bkWho = '', bkTab = 1, bkAsk = '';
  /* Absage: Der Kunde wird nicht automatisch informiert. Darum zeigt der Artist-Bereich vor dem Absagen fertige Nachrichten (SMS, WhatsApp, Anruf, E-Mail). */
  function bkCancelPanel(b) {
    var en = bkLang() === 'en', who = (CFG.artists[b.a] || {}).name || '', parts = String(b.contact || '').split(' · '), tel = (parts[0] || '').replace(/[^0-9+]/g, ''), mail = (/[^\s·]+@[^\s·]+/.exec(b.contact || '') || [''])[0];
    if (/^00/.test(tel)) tel = '+' + tel.slice(2); else if (/^0/.test(tel)) tel = '+41' + tel.slice(1); else if (tel && tel[0] !== '+') tel = '+' + tel;
    if (tel.replace(/\D/g, '').length < 9) tel = '';
    var msg = en ? 'Hi ' + b.name + ', this is ' + who + ' from 32 Tattoo. Sorry, I have to cancel our call on ' + b.day + ' at ' + b.t + '. Please book a new time on our website or call the shop: 031 311 00 67. See you soon!'
                 : 'Hoi ' + b.name + ', hier ist ' + who + ' vom 32 Tattoo. Leider muss ich unser Vorgespräch vom ' + b.day + ' um ' + b.t + ' absagen. Buch dir bitte auf unserer Website eine neue Zeit oder ruf im Shop an: 031 311 00 67. Sorry und bis bald!';
    var q = encodeURIComponent(msg), auto = !!mail && !bkNoMail[b.id], h = '<div class="bkask"><p><b>' + (auto ? (en ? 'Cancel this appointment?' : 'Diesen Termin absagen?') : (en ? 'Tell the client first' : 'Sag zuerst dem Kunden Bescheid')) + '</b><br><span class="small">' + (auto ? (en ? 'The client automatically gets an e-mail when you cancel. If it is urgent, also send a message:' : 'Der Kunde bekommt beim Absagen automatisch ein E-Mail. Wenn es eilt, schreib ihm zusätzlich:') : (en ? 'The client is not informed automatically. The message is already written, you only have to send it.' : 'Der Kunde wird nicht automatisch informiert. Die Nachricht ist schon geschrieben, du musst sie nur noch senden.')) + '</span></p><p class="row">';
    if (tel) h += '<a class="btn2" href="sms:' + tel + '?&body=' + q + '">SMS</a><a class="btn2" href="https://wa.me/' + tel.replace(/\D/g, '') + '?text=' + q + '" target="_blank" rel="noopener">WhatsApp</a><a class="btn2" href="tel:' + tel + '">' + (en ? 'Call' : 'Anrufen') + '</a>';
    if (mail && !auto) h += '<a class="btn2" href="mailto:' + esc(mail) + '?subject=' + encodeURIComponent(en ? 'Your call with 32 Tattoo' : 'Dein Vorgespräch bei 32 Tattoo') + '&body=' + q + '">E-Mail</a>';
    return h + '</p><p class="row"><button type="button" class="btn" data-bk-cancel-yes="' + b.id + '">' + (en ? 'Cancel the appointment now' : 'Termin jetzt absagen') + '</button><button type="button" class="linkbtn" data-bk-cancel-no>' + (en ? 'Keep it' : 'Doch nicht') + '</button></p></div>';
  }
  function bkClose() { if (bkBox) bkBox.remove(); bkBox = null; document.documentElement.classList.remove('bkon'); $all('form[data-form="termin"]').forEach(function (f) { if (!f.hidden) renderSlots(f); }); }
  function bkDraw() {
    var t = BKT[bkLang()], st = BK.get(), h = '<div class="bkin"><div class="bkhead"><div><h2>' + t.title + (LIVE ? '' : ' <span>' + t.sub + '</span>') + '</h2></div><button type="button" class="btn2" data-bk-close>' + t.back + '</button></div>';
    if (LIVE) {
      if (fbUi.busy) h += '<p class="bkempty">' + t.busy + '</p>';
      if (fbUi.msg) h += '<p class="bkmsg" role="alert">' + esc(fbUi.msg) + '</p>';
      if (!fbAuth) {
        h += '<form class="bklogin" data-bk-login><label>' + t.email + '<input type="email" name="email" autocomplete="username" required></label><label>' + t.pw + '<input type="password" name="pw" autocomplete="current-password" minlength="8" required></label><p class="small bknote">' + t.pwHint + '</p>' +
          '<p class="row"><button type="submit" class="btn" data-bk-act="signin">' + t.signin + '</button><button type="submit" class="btn2" data-bk-act="signup">' + t.signup + '</button></p><p><button type="button" class="linkbtn" data-bk-forgot>' + t.forgot + '</button></p></form></div>';
        bkBox.innerHTML = h; return;
      }
      h += '<p class="bknote">' + t.hello + ' <b>' + esc(fbAuth.email) + '</b> · <button type="button" class="linkbtn" data-bk-signout>' + t.signout + '</button></p>';
      if (!fbAuth.verified) { h += '<p class="bkhint">' + t.verify + '</p><p class="row"><button type="button" class="btn" data-bk-verified>' + t.verified + '</button><button type="button" class="btn2" data-bk-resend>' + t.resend + '</button></p></div>'; bkBox.innerHTML = h; return; }
      if (!bkWho && !fbAuth.admin) { h += (fbUi.busy ? '' : '<p class="bkhint">' + t.noArtist + '</p>') + '</div>'; bkBox.innerHTML = h; return; }
      /* Admin-Zugang (Eintrag key «admin» in der Datenbank): darf jeden Artist ansehen und für ihn Zeiten ändern oder absagen. */
      if (fbAuth.admin) h += '<p class="bklabel">' + (bkLang() === 'en' ? 'Admin view. Whose area do you want to see?' : 'Admin-Ansicht. Wessen Bereich möchtest du sehen?') + '</p><div class="pills">' + Object.keys(CFG.artists).map(function (k) { return '<button type="button" class="pill" data-bk-who="' + k + '" aria-pressed="' + (k === bkWho) + '">' + esc(CFG.artists[k].name) + '</button>'; }).join('') + '<button type="button" class="pill" data-bk-stats aria-pressed="' + bkStats + '">Statistik</button></div>' + (bkStats ? statHtml() : '');
      else h += '<p class="bklabel">' + esc(CFG.artists[bkWho].name) + '</p>';
    }
    if (!LIVE) h += '<p class="bklabel">' + t.who + '</p><div class="pills">' + Object.keys(CFG.artists).map(function (k) { return '<button type="button" class="pill" data-bk-who="' + k + '" aria-pressed="' + (k === bkWho) + '">' + esc(CFG.artists[k].name) + '</button>'; }).join('') + '</div><p class="small bknote">' + t.login + '</p>';
    if (bkWho) {
      var mine = st.book.filter(function (b) { return b.a === bkWho; }).sort(function (x, y) { return (x.d + x.t < y.d + y.t) ? -1 : 1; });
      h += '<div class="bktabs"><button type="button" class="pill" data-bk-tab="1" aria-pressed="' + (bkTab === 1) + '">' + t.tab1 + ' (' + mine.length + ')</button><button type="button" class="pill" data-bk-tab="2" aria-pressed="' + (bkTab === 2) + '">' + t.tab2 + '</button></div>';
      if (bkTab === 1) {
        h += mine.length ? '<ul class="bklist">' + mine.map(function (b) { return '<li><div><b>' + esc(b.day) + ' · ' + esc(b.t) + '</b><span>' + esc(b.name) + ' · ' + esc(b.contact) + '</span>' + (b.idee ? '<span class="small">' + t.idea + ': ' + esc(b.idee) + '</span>' : '') + (b.pics ? (BKPICS[b.id] ? '<span class="bkpics">' + BKPICS[b.id].map(function (u) { return '<button type="button" data-bk-zoom><img src="' + u + '" alt="' + (bkLang() === 'en' ? 'Reference picture' : 'Referenzbild') + '"></button>'; }).join('') + '</span>' : '<button type="button" class="linkbtn bkpicbtn" data-bk-pics="' + b.id + '">' + (bkLang() === 'en' ? 'Show pictures' : 'Bilder ansehen') + ' (' + b.pics + ')</button>') : '') + (bkAsk === b.id ? bkCancelPanel(b) : '') + '</div>' + (bkAsk === b.id ? '' : '<button type="button" class="btn2" data-bk-cancel="' + b.id + '">' + t.cancel + '</button>') + '</li>'; }).join('') + '</ul>' : '<p class="bkempty">' + t.none + '</p>';
      } else {
        var opts = function (sel) { var o = ''; for (var m = 9 * 60; m <= 21 * 60; m += 30) o += '<option' + (hm(m) === sel ? ' selected' : '') + '>' + hm(m) + '</option>'; return o; };
        h += '<p class="bkhint">' + t.hint + '</p><div class="bkweek">';
        for (var wd = 1; wd <= 6; wd++) {
          var sl = (st.avail[bkWho][wd] || []).slice().sort(), on = sl.length > 0, rg = bkRanges(sl), en = bkLang() === 'en';
          if (!rg.length) rg = [['12:00', '13:00']];
          h += '<div class="bkday' + (on ? ' on' : '') + '" data-wd="' + wd + '"><label class="bkchk"><input type="checkbox"' + (on ? ' checked' : '') + ' data-bk-on> <b>' + t.wd[wd] + '</b></label><span class="bkranges">' +
            rg.map(function (r, i) { return '<span class="bkrange"><label>' + t.from + ' <select data-bk-from' + (on ? '' : ' disabled') + '>' + opts(r[0]) + '</select></label><label>' + t.to + ' <select data-bk-to' + (on ? '' : ' disabled') + '>' + opts(r[1]) + '</select></label>' + (on && rg.length > 1 ? '<button type="button" class="linkbtn" data-bk-del="' + i + '">' + (en ? 'remove' : 'entfernen') + '</button>' : '') + '</span>'; }).join('') +
            (on ? '<button type="button" class="linkbtn bkadd" data-bk-add>' + (en ? '+ another time window' : '+ weiteres Zeitfenster') + '</button>' : '') + '</span>' +
            '<span class="bkslots small">' + (on ? (en ? 'Clients can book: ' : 'Kunden können buchen: ') + sl.join(', ') : '') + '</span></div>';
        }
        h += '</div><p class="bksaved small" data-bk-saved hidden>' + t.saved + '</p>';
      }
    }
    h += (LIVE ? '' : '<p class="bkreset"><button type="button" class="linkbtn" data-bk-reset>' + t.reset + '</button></p>') + '</div>';
    bkBox.innerHTML = h;
  }
  /* Buchungen frisch vom Server holen, damit neue Anfragen ohne Neuladen der Seite erscheinen. */
  function bkFresh() { if (LIVE && fbAuth && bkWho) fbLoadMine().then(function () { if (bkBox) bkDraw(); }, function () {}); }
  function bkOpen(who) {
    if (!BOOK) return;
    if (LIVE && !bkLoaded) { fbEnsure().then(function () { bkOpen(who); }); return; }
    if (who && !LIVE) { bkWho = who; bkTab = 1; }
    if (!bkBox) { bkBox = document.createElement('div'); bkBox.className = 'bk'; bkBox.setAttribute('role', 'dialog'); bkBox.setAttribute('aria-label', BKT[bkLang()].title); document.body.appendChild(bkBox); document.documentElement.classList.add('bkon'); }
    bkDraw(); bkBox.scrollTop = 0;
    if (LIVE && !fbAuth) fbRestore();
    else if (LIVE) bkFresh();
  }
  /* Slot-Liste eines Tages in Zeitfenster (von, bis) zurückrechnen: aufeinanderfolgende Slots gehören zusammen. */
  function bkRanges(sl) {
    var out = [], cur = null;
    sl.slice().sort().forEach(function (s) { var m = mins(s); if (cur && m - cur[1] === BK_STEP) cur[1] = m; else { cur = [m, m]; out.push(cur); } });
    return out.map(function (r) { return [hm(r[0]), hm(Math.ceil((r[1] + BK_STEP) / 30) * 30)]; });
  }
  function bkSaveDay(row, extra, drop) {
    var wd = row.dataset.wd, on = row.querySelector('[data-bk-on]').checked, set = {}, list = [], rs = [];
    $all('.bkrange', row).forEach(function (r, i) { if (String(i) === String(drop)) return; rs.push([mins(r.querySelector('[data-bk-from]').value), mins(r.querySelector('[data-bk-to]').value)]); });
    if (extra && rs.length) { var end = Math.max.apply(null, rs.map(function (r) { return Math.max(r[1], r[0] + 30); })), f2 = Math.min(end + 60, 20 * 60); rs.push([f2, Math.min(f2 + 60, 21 * 60)]); }
    if (on) rs.forEach(function (r) { var f = r[0], to = r[1]; if (to <= f) to = f + 60; for (var m = f; m + 15 <= to; m += BK_STEP) set[hm(m)] = 1; });
    list = Object.keys(set).sort();
    var av = BK.get().avail[bkWho]; if (list.length) av[wd] = list; else delete av[wd]; BK.save(); bkDraw();
    if (LIVE) fbSaveAvail(bkWho).catch(function () { fbUi.msg = BKT[bkLang()].netFail; bkDraw(); });
    var sv = bkBox.querySelector('[data-bk-saved]'); if (sv) { sv.hidden = false; setTimeout(function () { if (sv) sv.hidden = true; }, 1600); }
  }
  if (BOOK) {
    $all('.site-footer').forEach(function (f) { var en = (f.closest('[lang]') || document.documentElement).lang === 'en', p = document.createElement('p'); p.className = 'small'; p.innerHTML = '<button type="button" class="linkbtn" data-bk-open="">' + BKT[en ? 'en' : 'de'][LIVE ? 'openLive' : 'open'] + '</button>'; f.appendChild(p); });
    document.addEventListener('click', function (e) {
      var el; if (!e.target.closest) return;
      if ((el = e.target.closest('[data-bk-open]'))) { bkOpen(el.dataset.bkOpen); return; }
      if ((el = e.target.closest('[data-bk-again]'))) { var w = el.closest('.booked'), fm = w.parentNode.querySelector('form'); w.hidden = true; fm.hidden = false; renderSlots(fm); return; }
      if (!bkBox) return;
      if (e.target.closest('[data-bk-close]')) { bkClose(); return; }
      if (LIVE && e.target.closest('[data-bk-stats]')) { if (!(fbAuth && fbAuth.admin)) return; bkStats = true; bkWho = ''; BK.get().book = []; bkDraw(); statLoad(); return; }
      if (LIVE && (el = e.target.closest('[data-bk-range]'))) { statRange = parseInt(el.dataset.bkRange, 10) || 30; bkDraw(); statLoad(); return; }
      if ((el = e.target.closest('.sthit'))) { statTip(el); return; }
      if ((el = e.target.closest('[data-bk-who]'))) { if (LIVE && !(fbAuth && fbAuth.admin)) return; bkStats = false; bkWho = el.dataset.bkWho; if (LIVE) { bkTab = 1; bkAsk = ''; BK.get().book = []; } bkDraw(); if (LIVE) bkFresh(); return; }
      if ((el = e.target.closest('[data-bk-add]'))) { bkSaveDay(el.closest('.bkday'), true); return; }
      if ((el = e.target.closest('[data-bk-del]'))) { bkSaveDay(el.closest('.bkday'), false, el.dataset.bkDel); return; }
      if ((el = e.target.closest('[data-bk-tab]'))) { bkTab = parseInt(el.dataset.bkTab, 10); bkDraw(); if (bkTab === 1) bkFresh(); return; }
      if (LIVE && (el = e.target.closest('[data-bk-pics]'))) { fbLoadPics(el.dataset.bkPics); return; }
      if ((el = e.target.closest('[data-bk-zoom]'))) { el.classList.toggle('big'); return; }
      if ((el = e.target.closest('[data-bk-cancel]'))) { bkAsk = el.dataset.bkCancel; bkDraw(); return; }
      if (e.target.closest('[data-bk-cancel-no]')) { bkAsk = ''; bkDraw(); return; }
      if ((el = e.target.closest('[data-bk-cancel-yes]'))) { var cid = el.dataset.bkCancelYes; bkAsk = ''; if (LIVE) { fbCancelMail(cid); return; } BK.cancel(cid); bkDraw(); return; }
      if (LIVE && e.target.closest('[data-bk-signout]')) { fbSignOut(); return; }
      if (LIVE && e.target.closest('[data-bk-verified]')) { fbCheckVerified(); return; }
      if (LIVE && e.target.closest('[data-bk-resend]')) { fbSendVerify(); return; }
      if (LIVE && e.target.closest('[data-bk-forgot]')) { fbForgot(); return; }
      if (e.target.closest('[data-bk-reset]')) { BK.reset(); bkWho = ''; bkDraw(); return; }
    });
    document.addEventListener('change', function (e) { var row = bkBox && e.target.closest && e.target.closest('.bkday'); if (row) bkSaveDay(row); });
    ['mouseover', 'focusin'].forEach(function (ev) { document.addEventListener(ev, function (e) { if (!bkBox || !e.target.closest) return; var el = e.target.closest('.sthit'); if (el) statTip(el); else if (ev === 'mouseover' && !e.target.closest('.stchart')) statTip(null); }); });
    document.addEventListener('submit', function (e) { var f = e.target.closest && e.target.closest('[data-bk-login]'); if (!f) return; e.preventDefault(); e.stopPropagation(); fbLogin(f, (e.submitter && e.submitter.dataset.bkAct) || 'signin'); }, true);
  }

  /* ----- Firebase: Speicher (Firestore) und Anmeldung, direkt über die Web-Schnittstelle, ohne Zusatzbibliothek ----- */
  var fbAuth = null, fbUi = { busy: false, msg: '' }, FS_ROOT = LIVE ? 'projects/' + FB.projectId + '/databases/(default)/documents' : '', FS_URL = 'https://firestore.googleapis.com/v1/' + FS_ROOT, ID_URL = 'https://identitytoolkit.googleapis.com/v1/accounts:';
  function fbReq(url, opts, auth) {
    opts = opts || {}; opts.headers = opts.headers || {}; if (opts.body) opts.headers['Content-Type'] = 'application/json';
    var go = function () { if (auth && fbAuth) opts.headers.Authorization = 'Bearer ' + fbAuth.idToken; return fetch(url + (url.indexOf('?') < 0 ? '?' : '&') + 'key=' + FB.apiKey, opts).then(function (r) { return r.text().then(function (tx) { var j = {}; try { j = tx ? JSON.parse(tx) : {}; } catch (e) {} if (!r.ok) { var er = new Error((j.error && j.error.message) || ('HTTP ' + r.status)); er.status = r.status; throw er; } return j; }); }); };
    if (auth && fbAuth && Date.now() - fbAuth.at > 45 * 60000) return fbRefresh().then(go);
    return go();
  }
  function fsStr(v) { return { stringValue: String(v == null ? '' : v) }; }
  function fsId(b) { return b.a + '_' + b.d + '_' + b.t; }
  function fsDocName(col, id) { return FS_ROOT + '/' + col + '/' + id; }

  /* ----- Besucherstatistik: zählt nur Tagessummen bei Firebase (Sammlung «stats», ein Eintrag pro Tag).
     Keine Cookies, nichts wird im Browser gespeichert, keine Angaben zur Person. Gezählt wird nur auf 32tattoo.com,
     nicht bei angemeldeten Artists und nicht bei Suchmaschinen-Robotern. Auswertung: Artist-Bereich, Admin-Ansicht, «Statistik».
     Abschalten: in config.js «stats: false» eintragen. Neue Zähler müssen auch in den Regeln der Datenbank stehen. ----- */
  var STAT_SINCE = '2026-12-21';
  var STAT_PAGES = ['index', 'tattoos', 'tattoos-andreas', 'tattoos-toebu', 'tattoos-fabian', 'tattoos-vanessa', 'tattoos-keenan', 'stil-traditional', 'stil-japanese', 'stil-fineline', 'stil-blackgray', 'stil-coverup', 'infos', 'erstes-tattoo', 'ueber-uns', 'kontakt', 'termin', 'impressum'];
  function statDay(d) { var v = ''; try { v = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Zurich', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d || new Date()); } catch (e) {} return /^\d{4}-\d\d-\d\d$/.test(v) ? v : isoDay(d || new Date()); }
  function statOn() {
    if (!LIVE || CFG.stats === false) return false;
    try {
      var test = !!window.SITE_STATS_TEST;
      if (!test && !/(^|\.)32tattoo\.com$/.test(window.location.hostname)) return false;
      if (!test && navigator.webdriver) return false;
      if (/bot|crawl|spider|slurp|lighthouse|headless|preview|monitor/i.test(navigator.userAgent)) return false;
      if (window.localStorage.getItem('b32auth')) return false;
    } catch (e) {}
    return true;
  }
  function statSend(keys) {
    if (!keys || !keys.length || !statOn()) return;
    try {
      fetch(FS_URL + ':commit?key=' + FB.apiKey, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ writes: [{ update: { name: fsDocName('stats', statDay()), fields: {} }, updateMask: { fieldPaths: [] }, updateTransforms: keys.map(function (k) { return { fieldPath: k, increment: { integerValue: '1' } }; }) }] }) }).catch(function () {});
    } catch (e) {}
  }
  function statView() {
    if (!statOn()) return;
    var path = window.location.pathname, en = /(^|\/)en\//.test(path), slug = (path.split('/').pop() || 'index').replace(/\.html$/, ''), nav = '', ref = '';
    if (STAT_PAGES.indexOf(slug) < 0) return;
    try { nav = (performance.getEntriesByType('navigation')[0] || {}).type || ''; } catch (e) {}
    if (nav === 'reload' || nav === 'back_forward') return;   /* neu laden und «zurück» nicht doppelt zählen */
    var keys = ['pv', 'p_' + slug.replace(/-/g, '_'), en ? 'l_en' : 'l_de'];
    try { ref = document.referrer ? new URL(document.referrer).hostname.toLowerCase() : ''; } catch (e) {}
    if (!(ref && (ref === window.location.hostname || /(^|\.)32tattoo\.com$/.test(ref)))) {
      /* Wer von aussen kommt, beginnt einen neuen Besuch. So braucht es keinen Merker im Browser. */
      var q = window.location.search, ua = navigator.userAgent, src;
      if (/[?&](gclid|gbraid|wbraid)=/.test(q) || /[?&]utm_medium=(cpc|paid)/i.test(q)) src = 'ads';
      else if (/instagram/.test(ref) || /Instagram/.test(ua) || /[?&]utm_source=(ig|instagram)/i.test(q)) src = 'insta';
      else if (/facebook\.|(^|\.)fb\./.test(ref) || /FBAN|FBAV/.test(ua)) src = 'facebook';
      else if (!ref) src = 'direct';
      else if (/(^|\.)google\./.test(ref)) src = 'google';
      else if (/bing\.|duckduckgo\.|ecosia\.|yahoo\.|brave\.|startpage\.|qwant\.|search\.ch$/.test(ref)) src = 'search';
      else src = 'other';
      keys.push('v', 's_' + src, ((window.matchMedia && window.matchMedia('(max-width: 860px)').matches) || /Mobi|Android|iPhone/i.test(ua)) ? 'd_mobile' : 'd_desktop');
    }
    statSend(keys);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a'); if (!a) return;
    if (a.hasAttribute('data-talk-link')) statSend(['c_talk']);
    else if (a.hasAttribute('data-termin-link')) statSend(['c_termin']);
    else if (/instagram\.com/.test(a.getAttribute('href') || '')) statSend(['c_insta']);
  }, true);

  /* Auswertung für die Admin-Ansicht */
  var bkStats = false, statData = null, statErr = '', statRange = 30;
  var STAT_LBL = {
    p: { index: 'Startseite', tattoos: 'Artists', tattoos_andreas: 'Ändu', tattoos_toebu: 'Töbu', tattoos_fabian: 'Fabian', tattoos_vanessa: 'Vanessa', tattoos_keenan: 'Keenan', stil_traditional: 'Stil Traditional', stil_japanese: 'Stil Japanese', stil_fineline: 'Stil Fine Line', stil_blackgray: 'Stil Black & Gray', stil_coverup: 'Stil Cover-up', infos: 'Infos', erstes_tattoo: 'Erstes Tattoo', ueber_uns: 'Über uns', kontakt: 'Kontakt', termin: 'Termin anfragen', impressum: 'Impressum & Datenschutz' },
    s: { google: 'Google-Suche', direct: 'Direkt (Adresse, Lesezeichen, QR-Code)', insta: 'Instagram', facebook: 'Facebook', search: 'Andere Suchmaschinen', ads: 'Google-Anzeige', other: 'Andere Websites' },
    d: { mobile: 'Handy', desktop: 'Computer oder Tablet' },
    l: { de: 'Deutsch', en: 'Englisch' }
  };
  function statDays() {
    var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(statDay()), base = Date.UTC(+m[1], +m[2] - 1, +m[3], 12), out = [], i, d;
    for (i = statRange - 1; i >= 0; i--) { d = new Date(base - i * 864e5).toISOString().slice(0, 10); if (d >= STAT_SINCE) out.push(d); }
    return out;
  }
  function statLoad() {
    statData = null; statErr = '';
    var days = statDays();
    return fbReq(FS_URL + ':batchGet', { method: 'POST', body: JSON.stringify({ documents: days.map(function (d) { return fsDocName('stats', d); }) }) }, true).then(function (rows) {
      var o = {}; (rows || []).forEach(function (r) { if (!r.found) return; var f = r.found.fields || {}, x = {}; Object.keys(f).forEach(function (k) { x[k] = parseInt(f[k].integerValue || '0', 10) || 0; }); o[r.found.name.split('/').pop()] = x; });
      statData = o;
    }, function (er) { statErr = (er && er.status === 403) ? 'Die Statistik ist nur für den Admin-Zugang sichtbar.' : 'Die Statistik konnte nicht geladen werden. Bitte später nochmals versuchen.'; }).then(function () { if (bkBox) bkDraw(); });
  }
  function statNum(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '’'); }
  function statDate(d, long) { var p = d.split('-'), wd = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][new Date(Date.UTC(+p[0], +p[1] - 1, +p[2], 12)).getUTCDay()]; return (long ? wd + ' ' : '') + (+p[2]) + '.' + (+p[1]) + '.'; }
  function statHtml() {
    var h = '<div class="st"><div class="bktabs">' + [7, 30, 90].map(function (n) { return '<button type="button" class="pill" data-bk-range="' + n + '" aria-pressed="' + (statRange === n) + '">' + n + ' Tage</button>'; }).join('') + '</div>';
    if (statErr) return h + '<p class="bkmsg" role="alert">' + esc(statErr) + '</p></div>';
    if (!statData) return h + '<p class="bkempty">Statistik wird geladen …</p></div>';
    var days = statDays(), sum = {}, max = 0, g = function (d, k) { return (statData[d] || {})[k] || 0; };
    days.forEach(function (d) { var x = statData[d] || {}; Object.keys(x).forEach(function (k) { sum[k] = (sum[k] || 0) + x[k]; }); if (g(d, 'v') > max) max = g(d, 'v'); });
    var S = function (k) { return sum[k] || 0; };
    h += '<p class="small bknote">' + (days.length ? statDate(days[0]) + ' bis ' + statDate(days[days.length - 1]) + new Date().getFullYear() : '') + ' · gezählt wird seit dem ' + statDate(STAT_SINCE) + STAT_SINCE.slice(0, 4) + '</p>';
    h += '<div class="sttiles">' + [['Besuche', 'v'], ['Seitenaufrufe', 'pv'], ['Klicks «Termin anfragen»', 'c_termin'], ['Klicks «Vorgespräch»', 'c_talk'], ['Klicks auf Instagram', 'c_insta'], ['Abgeschickte Terminanfragen', 'a_anfrage'], ['Gebuchte Vorgespräche', 'a_buchung']].map(function (t) { return '<div class="sttile"><span>' + t[0] + '</span><b>' + statNum(S(t[1])) + '</b></div>'; }).join('') + '</div>';
    /* Säulen: Besuche pro Tag */
    var W = Math.max(280, Math.min(720, ((bkBox && bkBox.clientWidth) || 760) - 40)), H = W < 500 ? 190 : 220, L = 34, R = 6, T = 10, B = 24, pw = W - L - R, ph = H - T - B, n = days.length || 1, slot = pw / n, bw = Math.max(2, Math.min(24, slot - (slot > 8 ? 3 : 1)));
    var step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000].filter(function (x) { return x * 4 >= Math.max(max, 4); })[0] || 10000, top = step * 4;
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Besuche pro Tag als Säulen. Die Zahlen stehen in der Tabelle darunter.">';
    [0, 1, 2, 3, 4].forEach(function (i) { var y = T + ph - ph * i / 4; svg += '<line class="stgrid" x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '"/><text class="sttick" x="' + (L - 6) + '" y="' + (y + 4) + '" text-anchor="end">' + statNum(step * i) + '</text>'; });
    var every = n <= 10 ? (W < 500 && n > 7 ? 2 : 1) : n <= 31 ? 7 : (W < 500 ? 28 : 14);
    days.forEach(function (d, i) {
      var v = g(d, 'v'), bh = v ? Math.max(2, ph * v / top) : 0, x = L + slot * i + (slot - bw) / 2, y = T + ph - bh, r = Math.min(4, bw / 2, bh);
      if (bh) svg += '<path class="stbar" d="M' + x + ' ' + (y + bh) + 'V' + (y + r) + 'q0 -' + r + ' ' + r + ' -' + r + 'h' + (bw - 2 * r) + 'q' + r + ' 0 ' + r + ' ' + r + 'V' + (y + bh) + 'z"/>';
      if ((n - 1 - i) % every === 0) svg += '<text class="sttick" x="' + (L + slot * i + slot / 2) + '" y="' + (H - 6) + '" text-anchor="middle">' + statDate(d) + '</text>';
      svg += '<rect class="sthit" tabindex="0" x="' + (L + slot * i) + '" y="' + T + '" width="' + slot + '" height="' + ph + '" data-tip="' + esc(statDate(d, true) + ': ' + statNum(v) + (v === 1 ? ' Besuch' : ' Besuche') + ', ' + statNum(g(d, 'pv')) + (g(d, 'pv') === 1 ? ' Seitenaufruf' : ' Seitenaufrufe')) + '" data-x="' + ((L + slot * i + slot / 2) / W * 100).toFixed(2) + '"/>';
    });
    h += '<h3 class="sth">Besuche pro Tag</h3><div class="stchart">' + svg + '</svg><div class="sttip" hidden></div></div>';
    h += '<details class="sttab"><summary>Als Tabelle</summary><table><thead><tr><th>Tag</th><th>Besuche</th><th>Seitenaufrufe</th></tr></thead><tbody>' + days.slice().reverse().map(function (d) { return '<tr><td>' + statDate(d, true) + '</td><td>' + statNum(g(d, 'v')) + '</td><td>' + statNum(g(d, 'pv')) + '</td></tr>'; }).join('') + '</tbody></table></details>';
    /* Listen mit Balken */
    var list = function (title, pre, note) {
      var rows = Object.keys(STAT_LBL[pre]).map(function (k) { return [STAT_LBL[pre][k], S(pre + '_' + k)]; }).filter(function (r) { return r[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; }), mx = rows.length ? rows[0][1] : 1, tot = rows.reduce(function (a, r) { return a + r[1]; }, 0);
      return '<h3 class="sth">' + title + '</h3>' + (note ? '<p class="small bknote stnote">' + note + '</p>' : '') + (rows.length ? '<ul class="strows">' + rows.map(function (r) { return '<li><span class="stl">' + esc(r[0]) + '</span><span class="sttrack"><i style="width:' + Math.max(1, r[1] / mx * 100).toFixed(1) + '%"></i></span><b title="' + Math.round(r[1] / tot * 100) + ' %">' + statNum(r[1]) + '</b></li>'; }).join('') + '</ul>' : '<p class="bkempty">Noch keine Zahlen in diesem Zeitraum.</p>');
    };
    h += list('Beliebteste Seiten', 'p', 'Seitenaufrufe, Deutsch und Englisch zusammen') + list('Woher die Besuche kommen', 's') + list('Gerät', 'd') + list('Sprache', 'l', 'Seitenaufrufe');
    return h + '<p class="small bknote">Nicht mitgezählt werden angemeldete Artists (auf dem Gerät, auf dem sie angemeldet sind) und Suchmaschinen-Roboter. Ein Besuch beginnt, wenn jemand von aussen auf die Website kommt.</p></div>';
  }
  function statTip(el) {
    var box = bkBox && bkBox.querySelector('.sttip'); if (!box) return;
    if (!el) { box.hidden = true; return; }
    box.textContent = el.getAttribute('data-tip'); box.hidden = false; var x = parseFloat(el.getAttribute('data-x')); box.style.left = Math.min(82, Math.max(18, x)) + '%';
  }
  var fbP = null;
  function fbEnsure() { return fbP || (fbP = fbLoad()); }
  function fbLoad() {
    var today = isoDay(new Date()), m = BK.get();
    return Promise.all([
      fbReq(FS_URL + '/avail?pageSize=50').then(function (j) { (j.documents || []).forEach(function (d) { var k = d.name.split('/').pop(), f = (((d.fields || {}).slots || {}).mapValue || {}).fields || {}, o = {}; Object.keys(f).forEach(function (wd) { o[wd] = (((f[wd].arrayValue || {}).values) || []).map(function (x) { return x.stringValue; }); }); if (m.avail[k]) m.avail[k] = o; }); }),
      fbReq(FS_URL + ':runQuery', { method: 'POST', body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'taken' }], where: { fieldFilter: { field: { fieldPath: 'd' }, op: 'GREATER_THAN_OR_EQUAL', value: fsStr(today) } }, limit: 2000 } }) }).then(function (rows) { m.taken = {}; (rows || []).forEach(function (r) { if (r.document) m.taken[r.document.name.split('/').pop()] = 1; }); })
    ]).then(function () { bkLoaded = true; }, function () { bkLoaded = true; });
  }
  function fbBook(b, pics) {
    var id = fsId(b); pics = pics || [];
    var more = pics.map(function (d, i) { return { update: { name: fsDocName('pics', id + '_' + i), fields: { a: fsStr(b.a), b: fsStr(id), img: fsStr(d) } }, updateTransforms: [{ fieldPath: 'created', setToServerValue: 'REQUEST_TIME' }], currentDocument: { exists: false } }; });
    return fbReq(FS_URL + ':commit', { method: 'POST', body: JSON.stringify({ writes: [
      { update: { name: fsDocName('taken', id), fields: { a: fsStr(b.a), d: fsStr(b.d), t: fsStr(b.t) } }, currentDocument: { exists: false } },
      { update: { name: fsDocName('bookings', id), fields: { a: fsStr(b.a), d: fsStr(b.d), t: fsStr(b.t), day: fsStr(b.day), name: fsStr(b.name.slice(0, 80)), contact: fsStr(b.contact.slice(0, 120)), idee: fsStr((b.idee || '').slice(0, 1000)) } }, updateTransforms: [{ fieldPath: 'created', setToServerValue: 'REQUEST_TIME' }], currentDocument: { exists: false } }
    ].concat(more).map(function (w) { if (pics.length && /\/bookings\//.test(w.update.name)) w.update.fields.pics = { integerValue: String(pics.length) }; return w; }) }) });
  }
  /* Der Artist erfährt per E-Mail von der Buchung (über FormSubmit, an seine Adresse oder sonst an die Shop-Adresse). */
  /* Versand über das eigene Google-Skript (formService 'gas'). Die Empfänger-Adressen stehen nur im Skript, die Seite schickt bloss den Artist-Schlüssel. */
  /* Bild verkleinern (Handyfotos sind oft mehrere MB gross). Ergebnis: JPEG als Base64. */
  function picShrink(f, maxPx, q) {
    return new Promise(function (res) {
      var raw = function () { if (f.size > 4 * 1024 * 1024) { res(null); return; } var r = new FileReader(); r.onload = function () { res({ name: f.name, type: f.type || 'image/jpeg', data: String(r.result).split(',')[1] || '' }); }; r.onerror = function () { res(null); }; r.readAsDataURL(f); };
      try {
        var url = URL.createObjectURL(f), im = new Image();
        im.onload = function () {
          try {
            var k = Math.min(1, maxPx / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
            c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
            res({ name: (f.name || 'bild').replace(/\.[^.]*$/, '') + '.jpg', type: 'image/jpeg', data: c.toDataURL('image/jpeg', q).split(',')[1] || '' });
          } catch (e) { raw(); }
        };
        im.onerror = function () { URL.revokeObjectURL(url); raw(); }; im.src = url;
      } catch (e) { raw(); }
    });
  }
  /* Referenzbilder für den Artist-Bereich: höchstens 3, je unter 680 000 Zeichen (Grenze der Datenbank). */
  var PIC_MAX = 680000;
  function picsForDb(fileInput) {
    var files = fileInput && fileInput.files ? Array.prototype.slice.call(fileInput.files, 0, 3) : [];
    return Promise.all(files.map(function (f) {
      return picShrink(f, 1200, 0.75).then(function (p) { return p && p.type === 'image/jpeg' && p.data.length <= PIC_MAX ? p : picShrink(f, 900, 0.6); })
        .then(function (p) { return p && p.type === 'image/jpeg' && p.data && p.data.length <= PIC_MAX ? p.data : null; });
    })).then(function (list) { return list.filter(Boolean); }, function () { return []; });
  }
  function gasSend(payload, fileInput) {
    var files = fileInput && fileInput.files ? Array.prototype.slice.call(fileInput.files, 0, 3) : [];
    var shrink = function (f) { return picShrink(f, 1600, 0.82); };
    return Promise.all(files.map(shrink)).then(function (list) {
      payload.files = list.filter(Boolean);
      return fetch(CFG.mailEndpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload) });
    }).then(function (r) { if (!r.ok) throw new Error('status ' + r.status); return r.json(); }).then(function (j) { if (!j || !j.ok) throw new Error('mail'); });
  }
  var BKPICS = {};
  function fbNotify(b, fi) {
    try {
      if (CFG.formService === 'gas' && CFG.mailEndpoint) { var mm = /[^\s·]+@[^\s·]+/.exec(b.contact || ''); gasSend({ kind: 'buchung', artist: b.a, subject: 'Neues Vorgespräch: ' + b.day + ' ' + b.t + ' – ' + b.name, reply: mm ? mm[0] : '', fields: { Artist: (CFG.artists[b.a] || {}).name || '', Tag: b.day, Zeit: b.t, Name: b.name, Kontakt: b.contact, Idee: b.idee || '-' } }, fi).catch(function () {}); return; }
      var ar = CFG.artists[b.a], to = (ar && ar.email) || CFG.studioEmail; if (!to || CFG.formService !== 'formsubmit') return;
      fetch('https://formsubmit.co/ajax/' + encodeURIComponent(to), { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ _subject: 'Neues Vorgespräch: ' + b.day + ' ' + b.t + ' – ' + b.name, _template: 'table', _captcha: 'false', Artist: ar.name, Tag: b.day, Zeit: b.t, Name: b.name, Kontakt: b.contact, Idee: b.idee || '-' }) }).catch(function () {});
    } catch (e) {}
  }
  function fbStore(a) { fbAuth = a; try { if (a) window.localStorage.setItem('b32auth', a.refreshToken); else window.localStorage.removeItem('b32auth'); } catch (e) {} }
  function fbRefresh() {
    return fetch('https://securetoken.googleapis.com/v1/token?key=' + FB.apiKey, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(fbAuth.refreshToken) })
      .then(function (r) { if (!r.ok) throw new Error('refresh'); return r.json(); }).then(function (j) { fbAuth.idToken = j.id_token; fbAuth.refreshToken = j.refresh_token; fbAuth.at = Date.now(); fbStore(fbAuth); });
  }
  function fbBusy(on, msg) { fbUi.busy = on; if (msg !== undefined) fbUi.msg = msg; if (bkBox) bkDraw(); }
  function fbAfterAuth() {
    /* Stand der Bestätigung holen, dann nachsehen, zu welchem Artist die Adresse gehört, dann dessen Buchungen laden. */
    return fbReq(ID_URL + 'lookup', { method: 'POST', body: JSON.stringify({ idToken: fbAuth.idToken }) }).then(function (j) {
      var u = (j.users || [])[0] || {}; fbAuth.email = (u.email || fbAuth.email || '').toLowerCase(); fbAuth.verified = !!u.emailVerified; fbAuth.admin = false; bkWho = '';
      if (!fbAuth.verified) return;
      return fbRefresh().then(function () { return fbReq(FS_URL + '/artists/' + encodeURIComponent(fbAuth.email), {}, true); }).then(function (d) { var k = ((d.fields || {}).key || {}).stringValue; if (k === 'admin') { fbAuth.admin = true; bkWho = ''; bkTab = 1; BK.get().book = []; return; } if (k && CFG.artists[k]) { bkWho = k; bkTab = 1; return fbLoadMine(); } }, function () { bkWho = ''; });
    });
  }
  function fbLoadMine() {
    return fbReq(FS_URL + ':runQuery', { method: 'POST', body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'bookings' }], where: { fieldFilter: { field: { fieldPath: 'a' }, op: 'EQUAL', value: fsStr(bkWho) } }, limit: 500 } }) }, true).then(function (rows) {
      var today = isoDay(new Date()); BK.get().book = (rows || []).filter(function (r) { return r.document; }).map(function (r) { var f = r.document.fields || {}, g = function (n) { return (f[n] || {}).stringValue || ''; }; return { id: r.document.name.split('/').pop(), a: g('a'), d: g('d'), t: g('t'), day: g('day'), name: g('name'), contact: g('contact'), idee: g('idee'), pics: parseInt((f.pics || {}).integerValue || '0', 10) || 0 }; }).filter(function (b) { return b.d >= today; });
    });
  }
  function fbLogin(form, act) {
    var t = BKT[bkLang()], email = form.querySelector('[name=email]').value.trim().toLowerCase(), pw = form.querySelector('[name=pw]').value;
    fbBusy(true, '');
    fbReq(ID_URL + (act === 'signup' ? 'signUp' : 'signInWithPassword'), { method: 'POST', body: JSON.stringify({ email: email, password: pw, returnSecureToken: true }) })
      .then(function (j) { fbStore({ idToken: j.idToken, refreshToken: j.refreshToken, email: email, at: Date.now(), verified: false }); if (act === 'signup') return fbSendVerify(true); })
      .then(function () { return fbAfterAuth(); })
      .then(function () { fbBusy(false, ''); }, function (er) {
        var en = bkLang() === 'en', m = (er && er.message) || '', msg;
        if (!er || !er.status) msg = t.netFail;
        else if (/EMAIL_EXISTS/.test(m)) msg = en ? 'There is already an account for this address. Click «Sign in», or «Forgot password».' : 'Für diese Adresse gibt es schon ein Konto. Klick auf «Anmelden» oder auf «Passwort vergessen».';
        else if (act !== 'signup' && /INVALID_LOGIN_CREDENTIALS|EMAIL_NOT_FOUND|INVALID_PASSWORD/.test(m)) msg = en ? 'That did not work. First time here? Then click «New here? Set up an account». Otherwise check your address and password.' : 'Das hat nicht geklappt. Zum ersten Mal hier? Dann klick auf «Neu hier? Konto einrichten». Sonst prüfe Adresse und Passwort.';
        else msg = t.authFail + ' (' + m.slice(0, 60) + ')';
        fbBusy(false, msg); });
  }
  function fbSendVerify(quiet) { return fbReq(ID_URL + 'sendOobCode', { method: 'POST', body: JSON.stringify({ requestType: 'VERIFY_EMAIL', idToken: fbAuth.idToken }) }).then(function () { if (quiet !== true) fbBusy(false, ''); }, function () { if (quiet !== true) fbBusy(false, BKT[bkLang()].netFail); }); }
  function fbCheckVerified() { fbBusy(true, ''); fbAfterAuth().then(function () { fbBusy(false, ''); }, function () { fbBusy(false, BKT[bkLang()].netFail); }); }
  function fbForgot() { var t = BKT[bkLang()], f = bkBox.querySelector('[name=email]'), email = f ? f.value.trim().toLowerCase() : ''; if (!email) { fbBusy(false, t.email + '?'); return; } fbReq(ID_URL + 'sendOobCode', { method: 'POST', body: JSON.stringify({ requestType: 'PASSWORD_RESET', email: email }) }).then(function () { fbBusy(false, t.resetSent); }, function () { fbBusy(false, t.resetSent); }); }
  function fbSignOut() { bkStats = false; statData = null; fbStore(null); bkWho = ''; BK.get().book = []; fbBusy(false, ''); }
  function fbRestore() {
    var rt = null; try { rt = window.localStorage.getItem('b32auth'); } catch (e) {} if (!rt) return;
    fbAuth = { refreshToken: rt, idToken: '', email: '', at: 0, verified: false }; fbBusy(true, '');
    fbRefresh().then(function () { return fbAfterAuth(); }).then(function () { fbBusy(false, ''); }, function () { fbStore(null); fbBusy(false, ''); });
  }
  function fbSaveAvail(k) {
    var av = BK.get().avail[k], f = {}; Object.keys(av).forEach(function (wd) { f[wd] = { arrayValue: { values: av[wd].map(fsStr) } }; });
    return fbReq(FS_URL + '/avail/' + k, { method: 'PATCH', body: JSON.stringify({ fields: { slots: { mapValue: { fields: f } } } }) }, true);
  }
  /* Referenzbilder einer Buchung erst laden, wenn der Artist sie ansehen will. */
  function fbLoadPics(id) {
    var b = BK.get().book.filter(function (x) { return x.id === id; })[0]; if (!b || !b.pics) return;
    var jobs = []; for (var i = 0; i < b.pics; i++) jobs.push(fbReq(FS_URL + '/pics/' + encodeURIComponent(id + '_' + i), {}, true).then(function (d) { var v = ((d.fields || {}).img || {}).stringValue; return v ? 'data:image/jpeg;base64,' + v : null; }, function () { return null; }));
    fbBusy(true, ''); Promise.all(jobs).then(function (list) { BKPICS[id] = list.filter(Boolean); fbBusy(false, BKPICS[id].length ? '' : BKT[bkLang()].netFail); });
  }
  /* Absage per E-Mail an den Kunden: Das Google-Skript liest die Buchung mit der Anmeldung des Artists und schreibt dem Kunden. */
  var bkNoMail = {};
  function fbCancelMail(id) {
    var b = BK.get().book.filter(function (x) { return x.id === id; })[0], en = bkLang() === 'en';
    var hasMail = b && /[^\s·]+@[^\s·]+/.test(b.contact || '');
    if (!hasMail || bkNoMail[id] || CFG.formService !== 'gas' || !CFG.mailEndpoint) { fbCancel(id, ''); return; }
    fbBusy(true, '');
    var fresh = (Date.now() - fbAuth.at > 45 * 60000) ? fbRefresh() : Promise.resolve();
    fresh.then(function () { return fetch(CFG.mailEndpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ kind: 'absage', id: id, token: fbAuth.idToken }) }); })
      .then(function (r) { if (!r.ok) throw new Error('status'); return r.json(); }).then(function (j) { if (!j || !j.ok) throw new Error('mail'); })
      .then(function () { fbCancel(id, en ? 'The client has been informed by e-mail.' : 'Der Kunde wurde per E-Mail informiert.'); },
            function () { bkNoMail[id] = 1; bkAsk = id; fbBusy(false, en ? 'The e-mail to the client could not be sent. Please tell them by text or phone, then click «Cancel the appointment now» again.' : 'Das E-Mail an den Kunden ging nicht raus. Sag ihm bitte per SMS oder Anruf Bescheid und klick dann nochmals auf «Termin jetzt absagen».'); });
  }
  function fbCancel(id, okMsg) {
    fbBusy(true, '');
    var bc = BK.get().book.filter(function (x) { return x.id === id; })[0], dels = []; for (var pi = 0; bc && pi < (bc.pics || 0); pi++) dels.push({ delete: fsDocName('pics', id + '_' + pi) });
    fbReq(FS_URL + ':commit', { method: 'POST', body: JSON.stringify({ writes: [{ delete: fsDocName('bookings', id) }, { delete: fsDocName('taken', id) }].concat(dels) }) }, true)
      .then(function () { BK.cancel(id); delete BK.get().taken[id]; fbBusy(false, okMsg || ''); }, function () { fbBusy(false, BKT[bkLang()].netFail); });
  }
  /* Freie Zeiten nur dort bei Firebase abrufen, wo sie gebraucht werden: auf der Seite mit dem Formular (und im Artist-Bereich, siehe bkOpen). */
  if (LIVE && document.querySelector('form[data-form="termin"]')) fbEnsure().then(function () { $all('form[data-form="termin"]').forEach(function (f) { if (!f.hidden) renderSlots(f); }); });

  var DAYS = { de: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'], en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] };
  var SLOT_TXT = { de: { pick: 'Wähle oben zuerst deinen Artist, dann siehst du die freien Zeiten.', none: 'Im Moment sind hier keine Zeiten frei. Schreib deine Wunschzeit ins Feld «Deine Idee».', need: 'Bitte wähle einen Zeitslot für das Vorgespräch.' },
                   en: { pick: 'Pick your artist above first to see the available times.', none: 'There are no free times here at the moment. Please write your preferred time in the field «Your idea».', need: 'Please pick a time slot for the short call.' } };
  function mkPill(label, pressed) { var b = document.createElement('button'); b.type = 'button'; b.className = 'pill'; b.textContent = label; b.setAttribute('aria-pressed', pressed ? 'true' : 'false'); return b; }
  /* Artists, bei denen man noch kein Vorgespräch buchen kann (config.js: talk: false), stehen beim Vorgespräch nicht zur Auswahl, bei der Terminanfrage schon. */
  var preselecting = false;
  function syncTalk(form) {
    var grp = form.querySelector('[data-choice-group="artist"]'), rd = form.querySelector('[name=reden]'); if (!grp || !rd) return;
    var talk = rd.checked, cur = grp.querySelector('input[type=hidden]').value, lost = '';
    $all('[data-choice]', grp).forEach(function (b) { var a = CFG.artists[b.dataset.choice], off = talk && a && a.talk === false; b.hidden = !!off; if (off && b.dataset.choice === cur) lost = a.name; });
    var note = form.querySelector('[data-talk-note]');
    if (!note) { note = document.createElement('p'); note.className = 'hint'; note.setAttribute('data-talk-note', ''); note.hidden = true; grp.parentNode.appendChild(note); }
    if (lost) {
      var any = grp.querySelector('[data-choice=""]'); $all('[data-choice]', grp).forEach(function (b) { b.setAttribute('aria-pressed', b === any ? 'true' : 'false'); });
      var hid = grp.querySelector('input[type=hidden]'); hid.value = ''; hid.dataset.label = any ? any.textContent : '';
      note.textContent = langOf(form) === 'en' ? 'Short calls with ' + lost + ' cannot be booked online yet. Pick another artist, or choose «Request an appointment».' : 'Bei ' + lost + ' kannst du im Moment noch kein Vorgespräch online buchen. Wähle einen anderen Artist oder «Direkt Termin anfragen».';
      note.hidden = false;
    } else if (!talk || cur) note.hidden = true;
  }
  function renderSlots(form, dayIdx) {
    var box = form.querySelector('[data-slots]'); if (!box) return;
    var talk = form.querySelector('[name=reden]').checked; box.hidden = !talk;
    var lang = langOf(form), tx = SLOT_TXT[lang], msg = box.querySelector('[data-slot-msg]'), dEl = box.querySelector('[data-days]'), tEl = box.querySelector('[data-times]'), hid = box.querySelector('[name=slot]');
    dEl.innerHTML = ''; tEl.innerHTML = ''; hid.value = ''; msg.textContent = ''; box.dataset.has = ''; var note = box.querySelector('[data-slot-note]'); if (note) note.hidden = true;
    if (!talk) return;
    var key = val(form, 'artist'), a = CFG.artists[key];
    /* Ein Artist gewählt: nur dessen Slots. «Egal, was passt»: alle freien Slots aller Artists. */
    var keys = a ? [key] : Object.keys(CFG.artists).filter(function (k) { return CFG.artists[k].talk !== false; });
    var days = [], now = new Date();
    for (var i = 1; i <= (CFG.slotDays || 14); i++) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i), list = [], iso = isoDay(d);
      keys.forEach(function (k) { var sl = BOOK ? BK.get().avail[k] : CFG.artists[k].slots; ((sl || {})[d.getDay()] || []).forEach(function (s) { if (BOOK && BK.taken(k, iso, s)) return; list.push({ t: s, who: CFG.artists[k].name, k: k, iso: iso }); }); });
      list.sort(function (x, y) { var p = function (v) { var m = v.t.split(':'); return parseInt(m[0], 10) * 60 + parseInt(m[1], 10); }; return p(x) - p(y) || (x.who < y.who ? -1 : 1); });
      if (list.length) days.push({ label: DAYS[lang][d.getDay()] + ' ' + d.getDate() + '.' + (d.getMonth() + 1) + '.', slots: list });
    }
    if (!bkLoaded) { msg.textContent = BKT[lang].loading; return; }
    if (!days.length) { msg.textContent = tx.none; return; }
    box.dataset.has = '1'; dayIdx = dayIdx || 0; if (note) note.hidden = false;
    days.forEach(function (d, i) { var b = mkPill(d.label, i === dayIdx); b.addEventListener('click', function () { renderSlots(form, i); }); dEl.appendChild(b); });
    days[dayIdx].slots.forEach(function (s) {
      var b = mkPill(a ? s.t : s.t + ' · ' + s.who, false);
      b.addEventListener('click', function () { Array.prototype.forEach.call(tEl.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); hid.value = days[dayIdx].label + ' ' + s.t + (a ? '' : ' (' + s.who + ')'); hid.dataset.k = s.k; hid.dataset.iso = s.iso; hid.dataset.t = s.t; hid.dataset.day = days[dayIdx].label; form.querySelector('.err').textContent = ''; });
      tEl.appendChild(b);
    });
  }
  document.addEventListener('change', function (e) { var f = e.target.closest && e.target.closest('form[data-form="termin"]'); if (f && e.target.name === 'reden') renderSlots(f); });

  function syncBooking(form) {
    var key = val(form, 'artist'), a = CFG.artists[key], box = form.querySelector('[data-booking]'), manual = form.querySelector('[data-manual]');
    if (!box) return;
    var has = !!(a && a.booking);
    box.hidden = !has; manual.hidden = has;
    if (has) box.querySelector('a').setAttribute('href', a.booking);
  }

  document.addEventListener('click', function (e) {
    var el;
    if ((el = e.target.closest('[data-menu-btn]'))) { var nav = el.closest('.site-header').querySelector('.nav'); var open = nav.classList.toggle('open'); el.setAttribute('aria-expanded', open ? 'true' : 'false'); return; }
    if ((el = e.target.closest('a[data-lightbox]'))) { e.preventDefault(); lbOpen(el); return; }
    if ((el = e.target.closest('[data-filter]'))) {
      var sec = el.closest('[data-gallery]'), f = el.dataset.filter;
      $all('[data-filter]', sec).forEach(function (b) { b.setAttribute('aria-pressed', b === el ? 'true' : 'false'); });
      $all('[data-artist]', sec).forEach(function (it) { it.hidden = !(f === 'all' || it.dataset.artist === f); });
      return;
    }
    if ((el = e.target.closest('[data-choice]'))) {
      var grp = el.closest('[data-choice-group]');
      $all('[data-choice]', grp).forEach(function (b) { b.setAttribute('aria-pressed', b === el ? 'true' : 'false'); });
      grp.querySelector('input[type=hidden]').value = el.dataset.choice;
      grp.querySelector('input[type=hidden]').dataset.label = el.textContent;
      var form = el.closest('form'); if (form && form.dataset.form === 'gespraech') syncBooking(form);
      if (form && form.dataset.form === 'termin') { if (grp.dataset.choiceGroup === 'modus') form.querySelector('[name=reden]').checked = el.dataset.choice === 'talk'; if (!preselecting) syncTalk(form); renderSlots(form); }
      return;
    }
    if ((el = e.target.closest('[data-tab]'))) {
      var box = el.closest('.amain');
      $all('[data-tab]', box).forEach(function (b) { b.setAttribute('aria-selected', b === el ? 'true' : 'false'); });
      $all('[data-panel]', box).forEach(function (p) { p.hidden = p.dataset.panel !== el.dataset.tab; });
      return;
    }
    if ((el = e.target.closest('[data-scroll]'))) {
      var sc = el.closest('.wrap').querySelector('[data-scroller]'), item = sc.firstElementChild;
      sc.scrollBy({ left: parseInt(el.dataset.scroll, 10) * ((item ? item.getBoundingClientRect().width : 300) + 20), behavior: 'smooth' });
      return;
    }
    if ((el = e.target.closest('[data-reset]'))) { var w = el.closest('.formgrid'); w.querySelector('form').hidden = false; w.querySelector('.result').hidden = true; return; }
    if ((el = e.target.closest('[data-copy]'))) {
      var t = TXT[langOf(el)], txt = el.closest('.result').querySelector('pre').textContent;
      try { navigator.clipboard.writeText(txt).then(function () { el.textContent = t.copied; }, function () {}); } catch (err) {}
      return;
    }
    if ((el = e.target.closest('a[data-map-embed]')) && !PREVIEW) {
      e.preventDefault(); var fr = document.createElement('iframe'); fr.src = el.dataset.mapEmbed; fr.loading = 'lazy'; fr.title = 'Google Maps'; el.parentNode.replaceChild(fr, el);
    }
  });

  document.addEventListener('keydown', function (e) {
    var sc = e.target.closest && e.target.closest('[data-scroller]'); if (!sc || e.target !== sc) return;
    if (e.key === 'ArrowRight') sc.scrollBy({ left: 320, behavior: 'smooth' });
    if (e.key === 'ArrowLeft') sc.scrollBy({ left: -320, behavior: 'smooth' });
  });

  document.addEventListener('submit', function (e) {
    var form = e.target.closest('form[data-form]'); if (!form) return;
    e.preventDefault();
    var en = langOf(form) === 'en', t = TXT[en ? 'en' : 'de'];
    function lab(name) { var h = form.querySelector('[name="' + name + '"]'); return (h && h.dataset.label) || (h && h.value) || '-'; }
    if (form.dataset.form === 'termin') {
      if (!requireFields(form, (form.querySelector('[name=reden]') || {}).checked ? ['name', 'kontakt', 'mail'] : ['idee', 'name', 'kontakt', 'mail'])) return;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val(form, 'mail'))) { form.querySelector('.err').textContent = en ? 'Please enter a valid e-mail address.' : 'Bitte gib eine gültige E-Mail-Adresse an.'; form.querySelector('[name=mail]').focus(); return; }
      if (val(form, 'kontakt').replace(/\D/g, '').length < 9) { form.querySelector('.err').textContent = en ? 'Please enter a phone number we can reach you on.' : 'Bitte gib eine Telefonnummer an, unter der wir dich erreichen.'; form.querySelector('[name=kontakt]').focus(); return; }
      var kon = val(form, 'kontakt') + (val(form, 'mail') ? ' · ' + val(form, 'mail') : '');
      var key = val(form, 'artist'), talk = !!(form.querySelector('[name=reden]') || {}).checked, slot = val(form, 'slot');
      if (talk && form.querySelector('[data-slots]').dataset.has && !slot) { form.querySelector('.err').textContent = SLOT_TXT[en ? 'en' : 'de'].need; return; }
      var body = [
        (talk ? (en ? 'Short call request via 32tattoo.com' : 'Anfrage Vorgespräch über 32tattoo.com') : (en ? 'Appointment request via 32tattoo.com' : 'Terminanfrage über 32tattoo.com')), '',
        (en ? 'Idea: ' : 'Idee: ') + (val(form, 'idee') || '-'),
        'Artist: ' + (key ? artistName(key, t) : t.any),
        (en ? 'Short call first: ' : 'Vorgespräch: ') + (talk ? (slot ? (en ? 'yes, preferred slot ' : 'ja, Wunsch-Slot ') + slot : (en ? 'yes' : 'ja')) : (en ? 'no' : 'nein')), '',
        'Name: ' + val(form, 'name'),
        (en ? 'Contact: ' : 'Kontakt: ') + kon
      ].join('\n');
      var subj = (talk ? (en ? 'Short call request' : 'Anfrage Vorgespräch') : (en ? 'Appointment request' : 'Terminanfrage')) + ' – ' + val(form, 'name'), to = artistMail(key), ar = CFG.artists[key];
      $all('[data-cal]', form.parentNode).forEach(function (cal) { cal.hidden = !(talk && ar && ar.booking); if (!cal.hidden) cal.setAttribute('href', ar.booking); });
      if (BOOK && talk && slot) {
        var sh = form.querySelector('[name=slot]'), bk = { a: sh.dataset.k, d: sh.dataset.iso, t: sh.dataset.t, day: sh.dataset.day, name: val(form, 'name'), contact: kon, idee: val(form, 'idee') }, fiB = form.querySelector('[name=referenz]');
        if (DEMO) { bkBooked(form, BK.add(bk)); return; }
        var sb = form.querySelector('button[type=submit]'), se = form.querySelector('.err'); sb.disabled = true; sb.textContent = t.sending;
        var hasImg = !!(fiB && fiB.files && fiB.files.length), mailHint = function () { if (hasImg && bk.idee.length < 800) bk.idee = (bk.idee ? bk.idee + ' ' : '') + (en ? '[Reference picture sent by e-mail]' : '[Referenzbild kommt per E-Mail]'); };
        picsForDb(fiB).then(function (pics) {
          if (!pics.length) { mailHint(); return fbBook(bk, []); }
          return fbBook(bk, pics).catch(function (er) { if (er && er.status === 409) throw er; mailHint(); return fbBook(bk, []); });
        }).then(function () { BK.get().taken[bk.a + '_' + bk.d + '_' + bk.t] = 1; fbNotify(bk, fiB); bkBooked(form, bk); statSend(['a_buchung']); })
          .catch(function (er) {
            if (er && er.status === 409) { se.textContent = BKT[en ? 'en' : 'de'].gone; fbLoad().then(function () { renderSlots(form); }); }
            else { se.textContent = t.fail; showResult(form, to, subj, body); }
          }).then(function () { sb.disabled = false; sb.textContent = t.send; });
        return;
      }
      if (!EP) { showResult(form, to, subj, body); return; }
      var btn = form.querySelector('button[type=submit]'), errEl = form.querySelector('.err'), fi = form.querySelector('[name=referenz]');
      var hasFiles = !!(fi && fi.files && fi.files.length);
      var fields = { _subject: subj, _template: 'table', _captcha: 'false', Name: val(form, 'name'), Kontakt: kon, Artist: key ? artistName(key, t) : t.any, Art: talk ? 'Vorgespräch' : 'Termin', Slot: slot || '-', Idee: val(form, 'idee') || '-' };
      function done() { statSend(['a_anfrage']); form.hidden = true; var sp = form.parentNode.querySelector('.sent'); sp.hidden = false; sp.setAttribute('tabindex', '-1'); sp.focus(); }
      function failed() { errEl.textContent = t.fail; showResult(form, to, subj, body); }
      function reset() { btn.disabled = false; btn.textContent = t.send; }
      btn.disabled = true; btn.textContent = t.sending;
      if (CFG.formService === 'gas') { gasSend({ kind: talk ? 'vorgespraech' : 'termin', artist: key || '', subject: subj, reply: val(form, 'mail'), fields: { Name: fields.Name, Kontakt: fields.Kontakt, Artist: fields.Artist, Art: fields.Art, Slot: fields.Slot, Idee: fields.Idee } }, fi).then(done, failed).then(reset); return; }
      if (CFG.formService === 'formsubmit' && hasFiles) {
        /* Mit Bild: normales Formular in einen unsichtbaren Rahmen senden (Dateien gehen nicht per JSON). */
        var fr = document.createElement('iframe'); fr.name = 'send32'; fr.hidden = true; fr.title = 'send'; document.body.appendChild(fr);
        var extra = [], finished = false;
        Object.keys(fields).forEach(function (k) { var i = document.createElement('input'); i.type = 'hidden'; i.name = k; i.value = fields[k]; form.appendChild(i); extra.push(i); });
        var tm = setTimeout(function () { if (!finished) { finished = true; cleanup(); failed(); reset(); } }, 20000);
        function cleanup() { extra.forEach(function (i) { i.remove(); }); ['action', 'method', 'enctype', 'target'].forEach(function (x) { form.removeAttribute(x); }); }
        fr.addEventListener('load', function () { if (finished) return; finished = true; clearTimeout(tm); cleanup(); done(); reset(); });
        form.setAttribute('action', EP.replace('/ajax/', '/')); form.setAttribute('method', 'POST'); form.setAttribute('enctype', 'multipart/form-data'); form.setAttribute('target', 'send32');
        HTMLFormElement.prototype.submit.call(form);
        return;
      }
      var opts;
      if (CFG.formService === 'formsubmit') { opts = { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(fields) }; }
      else { var fd = new FormData(); Object.keys(fields).forEach(function (k) { fd.append(k, fields[k]); }); fd.append('message', body); if (hasFiles) { for (var n = 0; n < fi.files.length; n++) fd.append('referenz', fi.files[n]); } opts = { method: 'POST', body: fd, headers: { Accept: 'application/json' } }; }
      fetch(EP, opts).then(function (r) { if (!r.ok) throw new Error('status ' + r.status); done(); }).catch(failed).then(reset);
    }
    if (form.dataset.form === 'gespraech') {
      if (!requireFields(form, ['zeit', 'name', 'kontakt'])) return;
      var k = val(form, 'artist');
      var b = [
        (en ? 'Request for a 15-minute call via 32tattoo.com' : 'Anfrage Kurzgespräch (15 Minuten) über 32tattoo.com'), '',
        'Artist: ' + artistName(k, t),
        (en ? 'How: ' : 'Art: ') + lab('art'),
        (en ? 'Preferred times: ' : 'Wunschzeiten: ') + val(form, 'zeit'),
        (en ? 'About: ' : 'Worum es geht: ') + (val(form, 'idee') || '-'), '',
        'Name: ' + val(form, 'name'),
        (en ? 'Contact: ' : 'Kontakt: ') + val(form, 'kontakt')
      ].join('\n');
      showResult(form, artistMail(k), (en ? 'Short call request' : 'Anfrage Kurzgespräch') + ' – ' + val(form, 'name'), b);
    }
  });

  /* Artist aus dem Link vorwählen: termin.html?artist=toebu bzw. data-preselect */
  function setMode(form, mode) { var b = form.querySelector('[data-choice-group="modus"] [data-choice="' + mode + '"]'); if (b) b.click(); }
  function preselect() {
    var key = '';
    try { key = new URLSearchParams(window.location.search).get('artist') || ''; } catch (e) {}
    try { key = key || sessionStorage.getItem('artist32') || ''; } catch (e) {}
    preselecting = true;
    $all('form[data-form]').forEach(function (form) {
      if (key) { var b = form.querySelector('[data-choice-group="artist"] [data-choice="' + key + '"]'); if (b) b.click(); }
      if (form.dataset.form === 'gespraech') syncBooking(form);
      if (form.dataset.form === 'termin') { var mode = ''; try { var q = new URLSearchParams(window.location.search).get('talk'); mode = q === '1' ? 'talk' : (q === '0' ? 'termin' : (sessionStorage.getItem('talk32') || '')); sessionStorage.removeItem('talk32'); sessionStorage.removeItem('artist32'); } catch (e) {} setMode(form, mode || 'talk'); var ref = ''; try { ref = sessionStorage.getItem('ref32') || ''; sessionStorage.removeItem('ref32'); } catch (e) {} if (ref && !PREVIEW) form.querySelector('[name=idee]').value = TXT[langOf(form)].like + ref; }
    });
    preselecting = false;
    $all('form[data-form="termin"]').forEach(function (form) { syncTalk(form); renderSlots(form); });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-artist-link],a[data-talk-link],a[data-termin-link]'); if (!a) return;
    var ak = a.dataset.artistLink || '', mode = a.hasAttribute('data-talk-link') ? 'talk' : 'termin';
    if (!PREVIEW) { try { if (ak) sessionStorage.setItem('artist32', ak); else sessionStorage.removeItem('artist32'); sessionStorage.setItem('talk32', mode); } catch (err) {} }
    if (PREVIEW) { $all('form[data-form] [data-choice-group="artist"] [data-choice="' + ak + '"]').forEach(function (b) { b.click(); }); $all('form[data-form="termin"]').forEach(function (f) { setMode(f, mode); }); }
  }, true);

  /* Vorschau: alle Seiten in einer Datei, Navigation über #de-home usw. */
  function route() {
    var id = (window.location.hash || '').slice(1), views = $all('.view');
    var target = id && document.getElementById(id);
    if (target && !target.classList.contains('view')) { if ($all('.view').some(function (v) { return !v.hidden; })) return; target = null; }
    if (!target) target = document.getElementById('de-home');
    views.forEach(function (v) { v.hidden = v !== target; });
    document.documentElement.lang = target.getAttribute('lang');
    document.title = target.dataset.title;
    window.scrollTo(0, 0);
    $all('.nav.open').forEach(function (n) { n.classList.remove('open'); });
  }
  if (PREVIEW) { window.addEventListener('hashchange', route); route(); }

  $all('[data-wait]').forEach(function (el) { var a = CFG.artists[el.dataset.wait]; if (a && a.wait) { el.querySelector('span').textContent = a.wait; el.hidden = false; } });
  if (EP) { $all('[data-upload]').forEach(function (x) { x.hidden = false; }); $all('form[data-form="termin"] button[type=submit]').forEach(function (b) { b.textContent = TXT[langOf(b)].send; }); }
  /* Easter Egg: «32» tippen oder dreimal schnell auf «32Tattoo» im Seitenfuss tippen. Der Name kommt vom 32er Ford, nicht von der Hausnummer. */
  var eggBusy = false, eggKeys = '', eggTaps = [];
  function egg() {
    if (eggBusy) return; eggBusy = true;
    var en = document.documentElement.lang === 'en';
    var box = document.createElement('div'); box.className = 'egg'; box.setAttribute('role', 'status');
    box.innerHTML = '<div class="eggcar"><p>' + (en ? 'By the way: 32 is not the house number. It is the ’32 Ford.' : 'Übrigens: 32 ist nicht die Hausnummer. Es ist der 32er Ford.') + '</p>' +
      /* 32er Ford Highboy: gechopptes 3-Fenster-Coupé ohne Kotflügel, offener Flathead V8, Lakes Pipes, Flammen. Masse in Zoll, Radstand 106. */
      '<svg viewBox="3 7 158 71" width="380" height="171" aria-hidden="true"><defs><linearGradient id="eggbody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D2463D"/><stop offset=".45" stop-color="#C23028"/>' +
      '<stop offset="1" stop-color="#9C241D"/></linearGradient><linearGradient id="eggchrome" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#c9ccd0"/>' +
      '<stop offset=".55" stop-color="#8d9196"/><stop offset="1" stop-color="#e3e5e8"/></linearGradient><linearGradient id="eggglass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9f3f5"/>' +
      '<stop offset="1" stop-color="#9fb9c0"/></linearGradient><linearGradient id="eggflame" gradientUnits="userSpaceOnUse" x1="105" y1="0" x2="68" y2="0"><stop offset="0" stop-color="#FFE066"/><stop offset=".45" stop-color="#F9B233"/>' +
      '<stop offset="1" stop-color="#EE6A1E"/></linearGradient></defs><ellipse cx="84" cy="75.2" rx="76" ry="1.8" fill="#000" opacity=".2"/><g fill="none" stroke-linecap="round">' +
      '<path d="M146 59.9 L113 58.6 L146 63.3" stroke="#8d9196" stroke-width="1"/><path d="M142.6 61 L140.4 54.5" stroke="#c9ccd0" stroke-width="1.5"/><path d="M42 56.8 L69 58 L42 60.6" stroke="#444" stroke-width="1"/></g>' +
      '<g class="eggbody"><g transform="rotate(1.3 40 58.5) translate(0 3)"><rect x="138.4" y="24.6" width="4" height="25" fill="#262626"/>' +
      '<path d="M132.6 33 Q137.5 32 139.4 27.5" fill="none" stroke="#222" stroke-width="1.5" stroke-linecap="round"/><rect x="109.5" y="36.5" width="25" height="12" rx="1" fill="#33363a"/>' +
      '<rect x="110.5" y="31.2" width="23" height="6" rx=".8" fill="url(#eggchrome)" stroke="#777" stroke-width=".25"/>' +
      '<path d="M112.5 32 V36.4 M114 32 V36.4 M115.5 32 V36.4 M117 32 V36.4 M118.5 32 V36.4 M120 32 V36.4 M121.5 32 V36.4 M123 32 V36.4 M124.5 32 V36.4 M126 32 V36.4 M127.5 32 V36.4 M129 32 V36.4 M130.5 32 V36.4 M132 32 V36.4 " stroke="#80858a" stroke-width=".3"/>' +
      '<rect x="114" y="28" width="3" height="3.4" rx=".4" fill="#b08a3c"/><rect x="113.5" y="25.6" width="4" height="2.5" rx="1.1" fill="url(#eggchrome)" stroke="#777" stroke-width=".2"/>' +
      '<rect x="120" y="28" width="3" height="3.4" rx=".4" fill="#b08a3c"/><rect x="119.5" y="25.6" width="4" height="2.5" rx="1.1" fill="url(#eggchrome)" stroke="#777" stroke-width=".2"/>' +
      '<rect x="126" y="28" width="3" height="3.4" rx=".4" fill="#b08a3c"/><rect x="125.5" y="25.6" width="4" height="2.5" rx="1.1" fill="url(#eggchrome)" stroke="#777" stroke-width=".2"/>' +
      '<circle cx="134.6" cy="42" r="2.6" fill="#1c1c1c"/><circle cx="134.6" cy="42" r="1" fill="#8d9196"/><path d="M9 48 H150 Q154.8 48.2 155.2 51.6 Q154 53.8 150 54 H9 Z" fill="#151515"/>' +
      '<path d="M19 50.4 H149.5" stroke="#5b5b5b" stroke-width=".45" fill="none"/><rect x="8.8" y="46.4" width="6" height="7.4" rx="2" fill="#8E1F19"/><rect x="7.4" y="49.4" width="1.4" height="3" rx=".7" fill="url(#eggchrome)"/>' +
      '<g fill="none" stroke-linecap="round"><path d="M115 41.5 q-1 7.5 -8 9.6" stroke="#6f7378" stroke-width="2.5"/><path d="M115 41.5 q-1 7.5 -8 9.6" stroke="#eef0f2" stroke-width="1.7"/>' +
      '<path d="M121 41.5 q-1 7.5 -8 9.6" stroke="#6f7378" stroke-width="2.5"/><path d="M121 41.5 q-1 7.5 -8 9.6" stroke="#eef0f2" stroke-width="1.7"/><path d="M127 41.5 q-1 7.5 -8 9.6" stroke="#6f7378" stroke-width="2.5"/>' +
      '<path d="M127 41.5 q-1 7.5 -8 9.6" stroke="#eef0f2" stroke-width="1.7"/><path d="M120 51.6 H72" stroke="#6f7378" stroke-width="3"/><path d="M120 51.4 H72" stroke="#eef0f2" stroke-width="2.1"/>' +
      '<path d="M119 50.8 H73" stroke="#fff" stroke-width=".5"/></g><ellipse cx="71.6" cy="51.5" rx=".7" ry="1.4" fill="#444"/>' +
      '<path d="M105 48 V23.4 L98.6 21 L96.7 11 Q96.3 8.8 92.8 8.6 L62 8 C51 7.9 43.2 10 40.2 15.6 L37.6 21.4 C29.5 23 20.5 28 16 37.5 Q14.2 42 14.6 48 Z" fill="url(#eggbody)" stroke="#8E1F19" stroke-width=".5" stroke-linejoin="round"/>' +
      '<path d="M45 10.9 C50 9.4 56 9 62 9 L91 9.5" fill="none" stroke="#E0564C" stroke-width=".7" stroke-linecap="round" opacity=".8"/>' +
      '<path d="M21 31.5 C25 26.5 31 23.8 38 22.6 L104 22.6" fill="none" stroke="#8E1F19" stroke-width=".45"/>' +
      '<path d="M24 31 C28 27 33 25 39 24.2 L103 24.2" fill="none" stroke="#E0564C" stroke-width=".6" stroke-linecap="round" opacity=".7"/>' +
      '<path d="M68.5 20.6 V13.9 Q68.5 12.1 70.3 12.1 H93 Q94.6 12.1 94.9 13.6 L96.3 20.6 Z" fill="#20262a"/><path d="M69.3 20.6 V14 Q69.3 12.9 70.5 12.9 H92.8 Q93.9 12.9 94.1 13.9 L95.4 20.6 Z" fill="url(#eggglass)" opacity=".9"/>' +
      '<path d="M83.5 20.6 Q84 16.4 88.8 16.2" fill="none" stroke="#20262a" stroke-width="1"/><path d="M72 20.6 V16.4 Q72 14.6 74 14.6 H76.5 V20.6 Z" fill="#20262a" opacity=".75"/>' +
      '<path d="M79.4 13.1 L75.6 20.4 M82.2 13.1 L78.4 20.4" stroke="#fff" stroke-width=".6" opacity=".55"/>' +
      '<path d="M105 24.7 C97 24.2 88 28.6 72 26.4 C82 29.6 88 28.4 93 31.4 C89 30.2 85 33.6 78.5 32.3 C85 35.3 89 33.7 94.5 36.6 C88 34.6 80 40 69 37.5 C79 41.6 88 39.4 95 42.1 C91 41 86 46 80.5 44.7 C88 47.5 97 47 105 47.4 Z" fill="url(#eggflame)" stroke="#FFF1B0" stroke-width=".3" stroke-linejoin="round"/>' +
      '<path d="M67 10.4 V47.2 H98.2 V21.2" fill="none" stroke="#8E1F19" stroke-width=".45"/><rect x="91.2" y="25.6" width="4" height="1.1" rx=".55" fill="url(#eggchrome)" stroke="#777" stroke-width=".2"/>' +
      '<rect x="66.3" y="27" width="1.4" height="2" rx=".4" fill="url(#eggchrome)"/><rect x="66.3" y="40" width="1.4" height="2" rx=".4" fill="url(#eggchrome)"/>' +
      '<text x="51.5" y="36.6" text-anchor="middle" font-family="Raleway,Arial,sans-serif" font-weight="800" font-size="11.5" fill="#F6ECD9">32</text>' +
      '<ellipse cx="15.9" cy="41" rx=".9" ry="1.5" fill="#ff5a3c" stroke="#ddd" stroke-width=".3"/><path d="M105 21.7 L142.4 22.1 V24.7 L105 24.4 Z" fill="url(#eggbody)" stroke="#8E1F19" stroke-width=".4" stroke-linejoin="round"/>' +
      '<path d="M106 22.5 L141.8 22.9" stroke="#E0564C" stroke-width=".5" opacity=".8"/>' +
      '<path d="M142.2 22.2 Q142.4 21.5 144.6 21.5 Q147.9 21.6 148.5 24.2 L149.7 48.6 Q149.8 51.8 146.6 51.8 H142.2 Z" fill="url(#eggbody)" stroke="#8E1F19" stroke-width=".45" stroke-linejoin="round"/>' +
      '<path d="M148.8 25 L150.3 26.2 L151 48.4 L149.8 49.8 Z" fill="url(#eggchrome)" stroke="#777" stroke-width=".2"/><path d="M152.6 49 L152.6 38.6" stroke="#8d9196" stroke-width="1" fill="none"/>' +
      '<path d="M148.8 35.5 Q149.4 32.5 153 32.4 Q155 32.5 155 35.5 Q155 38.5 153 38.6 Q149.4 38.5 148.8 35.5 Z" fill="#151515" stroke="#000" stroke-width=".25"/>' +
      '<path d="M154 32.5 Q156 33 156 35.5 Q156 38 154 38.5 Z" fill="url(#eggchrome)" stroke="#777" stroke-width=".25"/></g></g><g class="eggwheel"><circle cx="40" cy="58.5" r="15.5" fill="#151515"/>' +
      '<circle cx="40" cy="58.5" r="14" fill="none" stroke="#3a3a3a" stroke-width=".5"/><circle cx="40" cy="58.5" r="9.9" fill="none" stroke="#2c2c2c" stroke-width=".5"/><circle cx="40" cy="58.5" r="8.6" fill="url(#eggchrome)"/>' +
      '<circle cx="40" cy="58.5" r="7.1" fill="#C23028" stroke="#6d1711" stroke-width=".35"/><circle cx="45.52" cy="60.29" r=".62" fill="#5a120d"/><circle cx="40.00" cy="64.30" r=".62" fill="#5a120d"/>' +
      '<circle cx="34.48" cy="60.29" r=".62" fill="#5a120d"/><circle cx="36.59" cy="53.81" r=".62" fill="#5a120d"/><circle cx="43.41" cy="53.81" r=".62" fill="#5a120d"/>' +
      '<circle cx="40" cy="58.5" r="3.956" fill="url(#eggchrome)" stroke="#777" stroke-width=".25"/><path d="M37.55 57.71 a2.61 2.61 0 0 1 2.97 -1.98" fill="none" stroke="#fff" stroke-width=".7" stroke-linecap="round"/>' +
      '<circle cx="40" cy="50.7" r=".5" fill="#333"/></g><g class="eggwheel w2"><circle cx="146" cy="61.5" r="12.5" fill="#151515"/><circle cx="146" cy="61.5" r="11" fill="none" stroke="#3a3a3a" stroke-width=".5"/>' +
      '<circle cx="146" cy="61.5" r="8.9" fill="none" stroke="#2c2c2c" stroke-width=".5"/><circle cx="146" cy="61.5" r="7.6" fill="url(#eggchrome)"/><circle cx="146" cy="61.5" r="6.1" fill="#C23028" stroke="#6d1711" stroke-width=".35"/>' +
      '<circle cx="150.57" cy="62.98" r=".62" fill="#5a120d"/><circle cx="146.00" cy="66.30" r=".62" fill="#5a120d"/><circle cx="141.43" cy="62.98" r=".62" fill="#5a120d"/><circle cx="143.18" cy="57.62" r=".62" fill="#5a120d"/>' +
      '<circle cx="148.82" cy="57.62" r=".62" fill="#5a120d"/><circle cx="146" cy="61.5" r="3.496" fill="url(#eggchrome)" stroke="#777" stroke-width=".25"/>' +
      '<path d="M143.83 60.80 a2.31 2.31 0 0 1 2.62 -1.75" fill="none" stroke="#fff" stroke-width=".7" stroke-linecap="round"/><circle cx="146" cy="54.7" r=".5" fill="#333"/></g></svg>' +
      '</div>';
    document.body.appendChild(box);
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) box.classList.add('still');
    else {
      /* Räder drehen so schnell, wie das Auto fährt (hinten 31 Zoll, vorn 25 Zoll) */
      var cw = box.querySelector('svg').getBoundingClientRect().width || 380, v = (window.innerWidth + 430) / 10;
      [].forEach.call(box.querySelectorAll('.eggwheel'), function (w) { w.style.animationDuration = (2 * Math.PI * (w.classList.contains('w2') ? 12.5 : 15.5) * cw / 158 / v).toFixed(2) + 's'; });
    }
    setTimeout(function () { box.remove(); eggBusy = false; }, still ? 5000 : 10300);
  }
  document.addEventListener('keydown', function (e) {
    if (bkBox) { if (e.key === 'Escape') bkClose(); return; }
    if (diaOn) { if (e.key === 'Escape') diaEnd(); else if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); diaGo(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); diaGo(-1); } return; }
    if (e.key === 'Escape') { if (inkOn) inkEnd(true); if (y97On) y97End(); return; }
    var tg = e.target && e.target.tagName; if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT' || e.ctrlKey || e.metaKey || e.altKey) return;
    if ((e.key || '').length !== 1) return;
    eggKeys = (eggKeys + e.key.toLowerCase()).slice(-4);
    if (eggKeys === '1997') { eggKeys = ''; y97(); }
    else if (eggKeys.slice(-3) === 'ink') { eggKeys = ''; ink(); }
    else if (eggKeys.slice(-3) === 'dia') { eggKeys = ''; dia(); }
    else if (eggKeys.slice(-2) === '32' && eggKeys.slice(-4, -2) !== '19') { var k = eggKeys; setTimeout(function () { if (eggKeys === k) { eggKeys = ''; egg(); } }, 0); }
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('[data-egg]')) return;
    var now = Date.now(); eggTaps = eggTaps.filter(function (x) { return now - x < 1500; }); eggTaps.push(now);
    if (eggTaps.length >= 3) { eggTaps = []; egg(); }
  });
  /* Easter Egg 2: «1997» tippen oder dreimal schnell auf die Jahreszahl 1997 tippen. Die Seite sieht kurz aus wie im Gründungsjahr. */
  var y97On = false, y97T = null, y97Box = null, y97Taps = [];
  function y97End() { clearTimeout(y97T); document.documentElement.classList.remove('y97'); if (y97Box) y97Box.remove(); y97Box = null; y97On = false; }
  function y97() {
    if (y97On || inkOn) return; y97On = true;
    var en = document.documentElement.lang === 'en', yr = new Date().getFullYear();
    var line = en ? '+++ Welcome to the homepage of 32 Tattoo +++ New on the Internet since 1997 +++ Please sign our guestbook +++ This page is under construction +++'
                  : '+++ Willkommen auf der Homepage von 32 Tattoo +++ Neu im Internet seit 1997 +++ Bitte tragt euch ins Gästebuch ein +++ Diese Seite ist noch im Aufbau +++';
    y97Box = document.createElement('div'); y97Box.className = 'y97ui';
    y97Box.innerHTML = '<div class="y97top" aria-hidden="true"><span>' + line + ' ' + line + '</span></div>' +
      '<div class="y97bot" role="status"><p>' + (en ? 'You are visitor no.' : 'Sie sind Besucher Nr.') + ' <b>000032</b></p><p>Best viewed with Netscape Navigator 3.0 · 800 × 600</p>' +
      '<button type="button" data-y97-end>' + (en ? 'Back to ' : 'Zurück ins Jahr ') + yr + '</button></div>';
    document.body.appendChild(y97Box); document.documentElement.classList.add('y97');
    y97T = setTimeout(y97End, 14000);
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    if (e.target.closest('[data-y97-end]')) { y97End(); return; }
    if (!e.target.closest('[data-egg97]')) return;
    var now = Date.now(); y97Taps = y97Taps.filter(function (x) { return now - x < 1500; }); y97Taps.push(now);
    if (y97Taps.length >= 3) { y97Taps = []; y97(); }
  });

  /* Easter Egg 3: fünfmal schnell aufs Logo klicken oder «ink» tippen. Dann kann man auf der Seite zeichnen. */
  var inkOn = false, inkSvg = null, inkBar = null, inkMach = null, inkCol = '#000', inkW = 3, inkCur = null, inkTaps = 0, inkT = null, inkSnd = true, inkAC = null, inkOsc = null, inkCv = null, inkCx = null, inkS = 1, inkSh = null, inkRaf = 0, inkHad = false, inkDab = {}, NS = 'http://www.w3.org/2000/svg';
  /* Old-School-Spulenmaschine: Nadelspitze liegt bei 40/196 */
  var MACH = '<svg viewBox="0 0 120 200" width="120" height="200" aria-hidden="true"><g stroke="#000" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">' +
    '<path d="M26 98 H98 V28 Q98 12 82 12 H66 V22 H80 Q88 22 88 30 V88 H26 Z" fill="#c9c9c9"/>' +
    '<rect x="50" y="52" width="16" height="36" fill="#C23028"/><rect x="70" y="52" width="16" height="36" fill="#C23028"/>' +
    '<path d="M48 52 H68 M68 52 H88 M48 88 H88" stroke-width="5"/><path d="M52 62 H64 M52 70 H64 M52 78 H64 M72 62 H84 M72 70 H84 M72 78 H84" stroke-width="1.5"/>' +
    '<path d="M66 17 L52 36" stroke-width="4"/><circle cx="67" cy="17" r="5" fill="#F4CF7A"/>' +
    '<rect x="29" y="98" width="22" height="14" fill="#c9c9c9"/><circle cx="56" cy="105" r="4" fill="#F4CF7A"/>' +
    '<rect x="32" y="112" width="16" height="46" rx="3" fill="#222"/><path d="M33 122 H47 M33 131 H47 M33 140 H47 M33 149 H47" stroke="#888" stroke-width="1.5"/>' +
    '<path d="M35 158 H45 L42 178 H38 Z" fill="#c9c9c9"/>' +
    '<g class="arm"><path d="M90 40 L97 33" stroke-width="3"/><rect x="34" y="38" width="58" height="9" rx="2" fill="#8d8d8d"/><path d="M52 36 L40 40" stroke-width="3"/>' +
    '<circle cx="40" cy="42" r="4" fill="#F4CF7A"/><path d="M40 46 V112" stroke-width="2"/><path d="M40 176 V196" stroke-width="1.6"/></g>' +
    '<circle class="drop" cx="40" cy="196" r="3" stroke="none"/></g></svg>';
  function inkMove(e) { if (!inkMach) return; inkMach.hidden = false; inkMach.style.transform = 'translate(' + (e.clientX - 40) + 'px,' + (e.clientY - 196) + 'px) rotate(28deg)'; }
  function inkRun(on) {
    if (inkMach) inkMach.classList.toggle('run', on);
    try {
      if (on && inkSnd) {
        var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; if (!inkAC) inkAC = new AC(); if (inkAC.state === 'suspended') inkAC.resume();
        if (inkOsc) return; var o = inkAC.createOscillator(), f = inkAC.createBiquadFilter(), g = inkAC.createGain(), l = inkAC.createOscillator(), lg = inkAC.createGain();
        o.type = 'sawtooth'; o.frequency.value = inkW > 4 ? 92 : 118; f.type = 'lowpass'; f.frequency.value = 1100; g.gain.value = 0.06; l.frequency.value = 9; lg.gain.value = 4;
        l.connect(lg); lg.connect(o.frequency); o.connect(f); f.connect(g); g.connect(inkAC.destination); o.start(); l.start(); inkOsc = [o, l];
      } else if (inkOsc) { inkOsc.forEach(function (x) { try { x.stop(); } catch (err) {} }); inkOsc = null; }
    } catch (err) { inkOsc = null; }
  }
  /* Shader: malt nicht als Linie, sondern auf eine Leinwand unter den Linien. Weiche Tupfer, die sich aufbauen: langsam oder mehrmals drüber = dunkler, schnell wegziehen = läuft hell aus. */
  function inkSize() {
    if (!inkSvg) return; inkSvg.style.height = '0px'; if (inkCv) inkCv.style.height = '0px';
    var W = document.documentElement.clientWidth, H = Math.max(document.documentElement.scrollHeight, window.innerHeight);
    inkSvg.style.height = H + 'px'; if (!inkCv) return; inkCv.style.width = W + 'px'; inkCv.style.height = H + 'px';
    var s = Math.min(1, Math.sqrt(12e6 / (W * H))), w = Math.round(W * s), h = Math.round(H * s); if (inkCv.width === w && inkCv.height === h) return;
    var old = null, os = inkS; if (inkHad && inkCv.width) { old = document.createElement('canvas'); old.width = inkCv.width; old.height = inkCv.height; old.getContext('2d').drawImage(inkCv, 0, 0); }
    inkCv.width = w; inkCv.height = h; inkS = s; inkCx = inkCv.getContext('2d');
    if (old) inkCx.drawImage(old, 0, 0, old.width / os * s, old.height / os * s);
    inkCx.setTransform(s, 0, 0, s, 0, 0);
  }
  function inkBrush(col) {
    if (inkDab[col]) return inkDab[col];
    var R = 22, c = document.createElement('canvas'), x, g, rgb = col === '#000' ? '0,0,0' : '194,48,40'; c.width = c.height = R * 2; x = c.getContext('2d'); g = x.createRadialGradient(R, R, 0, R, R, R);
    [[0, 1], [0.25, 0.8], [0.5, 0.42], [0.75, 0.13], [1, 0]].forEach(function (s) { g.addColorStop(s[0], 'rgba(' + rgb + ',' + s[1] + ')'); });
    x.fillStyle = g; x.fillRect(0, 0, R * 2, R * 2); return (inkDab[col] = c);
  }
  function inkShade() {
    if (!inkSh || !inkCx) { inkRaf = 0; return; }
    var R = 22, now = performance.now(), k = Math.min(3, Math.max(0.3, (now - inkSh.t) / 16.7)), dx = inkSh.x - inkSh.px, dy = inkSh.y - inkSh.py, L = Math.sqrt(dx * dx + dy * dy), n = Math.max(1, Math.ceil(L / 6)), b = inkBrush(inkCol), i, t, a, r;
    inkSh.t = now; inkCx.globalAlpha = Math.min(0.2, Math.max(0.012, 0.055 * k / Math.sqrt(n)));
    for (i = 1; i <= n; i++) { t = i / n; inkCx.drawImage(b, inkSh.px + dx * t - R, inkSh.py + dy * t - R); }
    /* feine Körnung wie beim Pepper Shading */
    inkCx.fillStyle = inkCol;
    for (i = Math.round((3 + Math.min(7, n)) * k); i > 0; i--) {
      t = Math.random(); a = Math.random() * 6.283; r = R * 0.75 * Math.random(); inkCx.globalAlpha = 0.08 + Math.random() * 0.22;
      inkCx.beginPath(); inkCx.arc(inkSh.px + dx * t + Math.cos(a) * r, inkSh.py + dy * t + Math.sin(a) * r, 0.5 + Math.random() * 0.7, 0, 6.283); inkCx.fill();
    }
    inkCx.globalAlpha = 1; inkSh.px = inkSh.x; inkSh.py = inkSh.y; inkHad = true; inkRaf = requestAnimationFrame(inkShade);
  }
  function inkEnd(toast) {
    if (!inkOn) return; inkOn = false; var had = inkHad || (inkSvg && inkSvg.childNodes.length > 0);
    inkRun(false); if (inkRaf) cancelAnimationFrame(inkRaf); inkRaf = 0; if (inkSvg) inkSvg.remove(); if (inkCv) inkCv.remove(); if (inkBar) inkBar.remove(); if (inkMach) inkMach.remove(); inkSvg = inkBar = inkMach = inkCur = inkCv = inkCx = inkSh = null; inkHad = false; window.removeEventListener('resize', inkSize);
    if (!toast) return; $all('.inktoast').forEach(function (x) { x.remove(); });
    var en = document.documentElement.lang === 'en', scope = PREVIEW ? ($all('.view').filter(function (v) { return !v.hidden && v.offsetParent !== null; })[0] || document) : document;
    var link = scope.querySelector('.site-header .cta a'), t = document.createElement('div'); t.className = 'inktoast'; t.setAttribute('role', 'status');
    t.innerHTML = '<span>' + (had ? (en ? 'Not bad. Leave the rest to us.' : 'Nicht schlecht. Den Rest überlässt du besser uns.') : (en ? 'Nothing inked yet? No problem. Leave it to us.' : 'Noch nichts gestochen? Kein Problem. Überlass es uns.')) + '</span>' + (link ? ' <a href="' + link.getAttribute('href') + '">' + (en ? 'Request an appointment' : 'Termin anfragen') + '</a>' : '');
    document.body.appendChild(t); t.addEventListener('click', function () { t.remove(); }); setTimeout(function () { t.remove(); }, 8000);
  }
  function ink() {
    if (inkOn || y97On) return; inkOn = true; inkCol = '#000'; inkW = 3;
    var en = document.documentElement.lang === 'en';
    inkSvg = document.createElementNS(NS, 'svg'); inkSvg.setAttribute('class', 'inksvg'); inkSvg.setAttribute('aria-hidden', 'true');
    inkBar = document.createElement('div'); inkBar.className = 'inkbar'; inkBar.setAttribute('role', 'toolbar');
    inkBar.innerHTML = '<span class="inkmsg">' + (en ? 'Your machine. Press, hold and draw.' : 'Deine Maschine. Drücken, halten, stechen.') + '</span>' +
      '<button type="button" class="inkdot on" data-ink-col="#000" style="background:#000" aria-label="' + (en ? 'Black' : 'Schwarz') + '"></button>' +
      '<button type="button" class="inkdot" data-ink-col="#C23028" style="background:#C23028" aria-label="' + (en ? 'Red' : 'Rot') + '"></button>' +
      '<button type="button" data-ink-w aria-pressed="false">Liner</button><button type="button" data-ink-snd aria-pressed="' + inkSnd + '">' + (en ? 'Sound: ' : 'Ton: ') + (inkSnd ? (en ? 'on' : 'an') : (en ? 'off' : 'aus')) + '</button>' +
      '<button type="button" data-ink-wipe>' + (en ? 'Wipe off' : 'Abwischen') + '</button><button type="button" class="inkdone" data-ink-done>' + (en ? 'Done' : 'Fertig') + '</button>';
    inkMach = document.createElement('div'); inkMach.className = 'inkmach'; inkMach.hidden = true; inkMach.innerHTML = MACH; inkMach.style.color = inkCol;
    inkCv = document.createElement('canvas'); inkCv.className = 'inkcv'; inkCv.width = inkCv.height = 0; inkCv.setAttribute('aria-hidden', 'true'); inkHad = false; document.body.appendChild(inkCv);
    document.body.appendChild(inkSvg); document.body.appendChild(inkBar); document.body.appendChild(inkMach); inkSize(); window.addEventListener('resize', inkSize);
    inkSvg.addEventListener('pointerdown', function (e) {
      if (e.button) return; e.preventDefault(); try { inkSvg.setPointerCapture(e.pointerId); } catch (err) {}
      inkMove(e); inkRun(true);
      if (inkW > 4) { inkSh = { x: e.pageX, y: e.pageY, px: e.pageX, py: e.pageY, t: performance.now() }; if (!inkRaf) inkRaf = requestAnimationFrame(inkShade); }
      else { inkCur = document.createElementNS(NS, 'path'); inkCur.setAttribute('stroke', inkCol); inkCur.setAttribute('stroke-width', inkW); inkCur.setAttribute('d', 'M' + e.pageX + ' ' + e.pageY + ' l0.1 0.1'); inkSvg.appendChild(inkCur); }
      try { if (navigator.vibrate) navigator.vibrate(12); } catch (err) {}
    });
    inkSvg.addEventListener('pointermove', function (e) { inkMove(e); if (inkSh) { inkSh.x = e.pageX; inkSh.y = e.pageY; } if (!inkCur) return; inkCur.setAttribute('d', inkCur.getAttribute('d') + ' L' + Math.round(e.pageX) + ' ' + Math.round(e.pageY)); });
    ['pointerup', 'pointercancel'].forEach(function (n) { inkSvg.addEventListener(n, function (e) { inkCur = null; inkSh = null; inkRun(false); if (e.pointerType === 'touch' && inkMach) inkMach.hidden = true; }); });
    inkSvg.addEventListener('pointerleave', function () { if (!inkCur && !inkSh && inkMach) inkMach.hidden = true; });
    inkBar.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.inkCol) { inkCol = b.dataset.inkCol; inkMach.style.color = inkCol; $all('.inkdot').forEach(function (x) { x.classList.toggle('on', x === b); }); }
      else if ('inkW' in b.dataset) { inkW = inkW > 4 ? 3 : 9; b.textContent = inkW > 4 ? 'Shader' : 'Liner'; b.setAttribute('aria-pressed', inkW > 4); }
      else if ('inkSnd' in b.dataset) { inkSnd = !inkSnd; b.setAttribute('aria-pressed', inkSnd); b.textContent = (en ? 'Sound: ' : 'Ton: ') + (inkSnd ? (en ? 'on' : 'an') : (en ? 'off' : 'aus')); }
      else if ('inkWipe' in b.dataset) { while (inkSvg.firstChild) inkSvg.removeChild(inkSvg.firstChild); if (inkCx) { inkCx.save(); inkCx.setTransform(1, 0, 0, 1, 0, 0); inkCx.clearRect(0, 0, inkCv.width, inkCv.height); inkCx.restore(); } inkHad = false; }
      else if ('inkDone' in b.dataset) inkEnd(true);
    });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.logo,[data-ink]'); if (!a || inkOn || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    e.preventDefault(); inkTaps++; clearTimeout(inkT);
    if (inkTaps >= 5) { inkTaps = 0; ink(); return; }
    inkT = setTimeout(function () { inkTaps = 0; if (a.href) window.location.href = a.href; }, a.href ? 320 : 1500);
  });
  /* Startbild: Bilder wechseln sich ab. Am Handy (eine Spalte) laufen alle Bilder in derselben Spalte. */
  $all('[data-slides]').forEach(function (bg) {
    var slots = [].slice.call(bg.querySelectorAll('.slot')); if (!slots.length) return;
    if (window.matchMedia && window.matchMedia('(max-width:860px)').matches) { slots.slice(1).forEach(function (s) { [].slice.call(s.querySelectorAll('img')).forEach(function (im) { im.classList.remove('on'); slots[0].appendChild(im); }); }); slots = [slots[0]]; }
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var turn = 0;
    setInterval(function () {
      if (document.hidden || y97On) return;
      var s = slots[turn % slots.length], ims = s.querySelectorAll('img'), cur = s.querySelector('img.on'), i = [].indexOf.call(ims, cur), nx = ims[(i + 1) % ims.length]; turn++;
      if (!nx || nx === cur) return;
      var go = function () { if (cur) cur.classList.remove('on'); nx.classList.add('on'); };
      if (nx.complete && nx.naturalWidth) go(); else { nx.loading = 'eager'; nx.addEventListener('load', go, { once: true }); }
    }, slots.length > 1 ? 2600 : 4200);
  });
  /* Easter Egg 4: Dia-Abend. «dia» tippen oder dreimal schnell auf das © im Seitenfuss tippen. Weiter mit Pfeiltasten, Klick oder Tipp. */
  var diaOn = false, diaBox = null, diaList = [], diaI = 0, diaTaps = [], diaAC = null, diaBusy = false;
  function diaKlack() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; if (!diaAC) diaAC = new AC(); if (diaAC.state === 'suspended') diaAC.resume();
      [0, 0.11].forEach(function (dt, k) {
        var n = Math.floor(diaAC.sampleRate * 0.035), buf = diaAC.createBuffer(1, n, diaAC.sampleRate), d = buf.getChannelData(0);
        for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
        var src = diaAC.createBufferSource(), f = diaAC.createBiquadFilter(), g = diaAC.createGain(); src.buffer = buf; f.type = 'bandpass'; f.frequency.value = k ? 900 : 1700; g.gain.value = 0.35;
        src.connect(f); f.connect(g); g.connect(diaAC.destination); src.start(diaAC.currentTime + dt);
      });
    } catch (err) {}
  }
  function diaEnd() { if (!diaOn) return; diaOn = false; if (diaBox) diaBox.remove(); diaBox = null; document.documentElement.classList.remove('diaon'); }
  function diaShow() {
    var s = diaList[diaI], sl = diaBox.querySelector('.diaslide'), cap = diaBox.querySelector('.diacap'), en = document.documentElement.lang === 'en';
    sl.innerHTML = ''; sl.className = 'diaslide' + (s.flip && !s.fixed ? ' flip' : '') + (s.img ? '' : ' txt');
    if (s.img) { var im = s.img.cloneNode(false); im.removeAttribute('loading'); im.removeAttribute('width'); im.removeAttribute('height'); im.hidden = false; sl.appendChild(im); }
    else sl.innerHTML = '<div class="diatxt"><b>' + s.t + '</b><span>' + s.s + '</span></div>';
    cap.textContent = s.flip && !s.fixed ? (en ? 'Oops. Loaded upside down.' : 'Ups. Verkehrt eingelegt.') : (s.cap || ' ');
    diaBox.querySelector('.diacnt').textContent = (diaI + 1) + ' / ' + diaList.length;
  }
  function diaGo(d) {
    if (!diaOn || diaBusy) return; var s = diaList[diaI];
    if (d > 0 && s.flip && !s.fixed) { s.fixed = true; diaKlack(); diaBox.querySelector('.diaslide').classList.remove('flip'); diaBox.querySelector('.diacap').textContent = s.cap; return; }
    var n = diaI + d; if (n < 0) return; if (n >= diaList.length) { diaEnd(); return; }
    var sl = diaBox.querySelector('.diaslide'); diaBusy = true; diaKlack(); sl.classList.add(d > 0 ? 'outl' : 'outr');
    setTimeout(function () {
      if (!diaOn) { diaBusy = false; return; }
      diaI = n; diaShow(); sl.style.transition = 'none'; sl.classList.add(d > 0 ? 'outr' : 'outl'); void sl.offsetWidth; sl.style.transition = ''; sl.classList.remove('outl', 'outr'); diaBusy = false;
    }, 280);
  }
  function dia() {
    if (diaOn || inkOn || y97On) return;
    var en = document.documentElement.lang === 'en', scope = PREVIEW ? ($all('.view').filter(function (v) { return !v.hidden && v.offsetParent !== null; })[0] || document) : document;
    var src = scope.querySelector('.dias') || document.querySelector('.dias'); if (!src) return;
    diaList = [{ t: en ? 'Slide night' : 'Dia-Abend', s: en ? '32 Tattoo since 1997' : '32 Tattoo seit 1997', cap: en ? 'Lights off. Next with arrow keys or a tap.' : 'Licht aus. Weiter mit Pfeiltaste oder Tipp.' }];
    [].forEach.call(src.querySelectorAll('img'), function (im, k) { diaList.push({ img: im, cap: (im.dataset.y ? im.dataset.y + ' · ' : '') + im.dataset.c, flip: k === 3 }); });
    diaList.push({ t: en ? 'The end' : 'Ende', s: en ? 'Who turns the lights back on?' : 'Wer macht das Licht wieder an?', cap: '' });
    diaI = 0; diaOn = true; diaBusy = false;
    diaBox = document.createElement('div'); diaBox.className = 'dia'; diaBox.setAttribute('role', 'dialog'); diaBox.setAttribute('aria-label', en ? 'Slide night' : 'Dia-Abend');
    diaBox.innerHTML = '<div class="diascreen" data-dia-next><div class="diaslide"></div><div class="diadust" aria-hidden="true"></div></div><p class="diacap" aria-live="polite"></p>' +
      '<div class="diactl"><button type="button" data-dia-prev aria-label="' + (en ? 'Back' : 'Zurück') + '">‹</button><span class="diacnt"></span><button type="button" data-dia-next aria-label="' + (en ? 'Next' : 'Weiter') + '">›</button>' +
      '<button type="button" class="diaoff" data-dia-end>' + (en ? 'Lights on' : 'Licht an') + '</button></div>';
    document.body.appendChild(diaBox); document.documentElement.classList.add('diaon'); diaShow(); diaKlack();
    diaBox.addEventListener('click', function (e) {
      if (e.target.closest('[data-dia-end]')) diaEnd(); else if (e.target.closest('[data-dia-prev]')) diaGo(-1); else if (e.target.closest('[data-dia-next]')) diaGo(1);
    });
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('[data-dia]')) return;
    var now = Date.now(); diaTaps = diaTaps.filter(function (x) { return now - x < 1500; }); diaTaps.push(now);
    if (diaTaps.length >= 3) { diaTaps = []; dia(); }
  });
  try { console.log('%c32 Tattoo%c  As ancient as time, as modern as tomorrow.  (Tipp: einmal «32» tippen. Oder «1997». Oder «ink». Oder «dia».)', 'background:#C23028;color:#fff;font-weight:700;padding:2px 8px', ''); } catch (e) {}

  status(); setInterval(status, 60000); preselect(); statView();
})();
