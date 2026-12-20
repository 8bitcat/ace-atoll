/* Game Center – js/gamecenter.js (rapportval s9, 1.1). Vanligt skript (inte modul), så det laddas före main.js.
 * Pluginet är vårt eget (ios-linux/mall/GameCenterPlugin.swift, jsName GameCenter, samma som Santa Surfer).
 * Topplistorna skapas i App Store Connect med app/tools/asc-gamecenter.mjs – id:na måste vara samma.
 *
 *   • Spelaren loggas in tyst vid start. Spelet väntar aldrig på Game Center; utan inloggning händer ingenting.
 *   • En vakt läser sparfilen (localStorage 'aceatoll.save') var 5:e sekund:
 *       aceatoll.lb.dailychallenge = save.challenge.best när save.challenge.day är i dag (Dagens utmaning). Dagslista hos Apple
 *                               som börjar om 00:00 UTC; minnet nollas när UTC-dygnet byts, så dagens bästa skickas igen.
 *       aceatoll.lb.islandcup   = save.cupWins, antalet vunna Ö-cuper (pokaler).
 *     En topplista skickas bara när värdet blivit bättre (minnet: 'aceatoll.gc').
 *   • window.AAGC = { available(), show() } – knapparna 🏆 Game Center (inställningar, utmaningen, cupen) anropar show().
 *     available() är true först när inloggningen lyckats någon gång: på webben och i app 1.0 (utan entitlement) syns inga knappar.
 */
(function () {
  'use strict';
  var SAVE = 'aceatoll.save', MINNE = 'aceatoll.gc';
  var LB_CHAL = 'aceatoll.lb.dailychallenge', LB_CUP = 'aceatoll.lb.islandcup';

  function native() { try { return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); } catch (e) { return false; } }
  function gc() {
    if (!native()) return null;
    var C = window.Capacitor;
    try { if (C.isPluginAvailable && !C.isPluginAvailable('GameCenter')) return null; } catch (e) { return null; }
    return (C.Plugins && C.Plugins.GameCenter) || null;
  }
  function lasJson(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  var M = lasJson(MINNE) || {};
  if (!M.basta || typeof M.basta !== 'object') M.basta = {};
  function spara() { try { localStorage.setItem(MINNE, JSON.stringify(M)); } catch (e) { /* fullt eller privat läge */ } }
  function tal(x) { x = Number(x); return isFinite(x) && x > 0 ? Math.floor(x) : 0; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function lokalDag() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }

  // vad topplistorna ska ha just nu (bara värden > 0)
  function lage() {
    var s = lasJson(SAVE) || {}, poang = {};
    var c = s.challenge && typeof s.challenge === 'object' ? s.challenge : {};
    if (c.day === lokalDag() && tal(c.best) > 0) poang[LB_CHAL] = tal(c.best);
    if (tal(s.cupWins) > 0) poang[LB_CUP] = tal(s.cupWins);
    return { poang: poang, utcDag: new Date().toISOString().slice(0, 10) };
  }

  var inloggad = false, upptagen = false;
  function loggaIn() {
    var g = gc();
    if (!g) return Promise.resolve(false);
    return Promise.resolve().then(function () { return g.signIn(); })
      .then(function (r) { inloggad = !!(r && r.inloggad); if (inloggad && !M.ok) { M.ok = true; spara(); } return inloggad; }, function () { inloggad = false; return false; });
  }

  function vakt() {
    var g = gc();
    if (!g || !inloggad || upptagen) return Promise.resolve();
    upptagen = true;
    var l = lage(), kedja = Promise.resolve();
    if (M.utcDag !== l.utcDag) { M.utcDag = l.utcDag; delete M.basta[LB_CHAL]; spara(); }   // ny period hos Apple: skicka igen
    Object.keys(l.poang).forEach(function (id) {
      var v = l.poang[id];
      if (!(v > (M.basta[id] | 0))) return;
      kedja = kedja.then(function () { return g.submitScore({ leaderboardId: id, score: v }); })
        .then(function (r) { if (r && r.ok) { M.basta[id] = Math.max(v, M.basta[id] | 0); spara(); } }, function () { /* nästa varv */ });
    });
    return kedja.then(function () { upptagen = false; }, function () { upptagen = false; });
  }

  // knappen: Game Center-panelen, Apples inloggning, eller { inloggad: false } så att spelet visar var man loggar in
  function show() {
    var g = gc();
    if (!g) return Promise.resolve({ ok: false, available: false });
    return Promise.resolve().then(function () { return g.show(); }).then(function (r) { return r || {}; }, function () { return { ok: false }; })
      .then(function (r) {
        setTimeout(function () { loggaIn().then(vakt); }, 4000);   // spelaren kan ha loggat in i Apples ruta
        return r;
      });
  }

  // knapparna syns först när Game Center har loggat in på enheten någon gång (M.ok). App 1.0 har pluginet men inte
  // entitlementen, så där lyckas inloggningen aldrig och knapparna syns inte efter en självuppdatering.
  window.AAGC = { available: function () { return !!gc() && (inloggad || !!M.ok); }, show: show, lage: lage, vakt: vakt };

  function starta() {
    if (!gc()) return;   // webben och app 1.0: ingen Game Center
    loggaIn().then(vakt);
    setInterval(vakt, 5000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && !inloggad) loggaIn().then(vakt); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(starta, 1500); });
  else setTimeout(starta, 1500);
})();
