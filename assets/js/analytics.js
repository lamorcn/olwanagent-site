// Google Analytics 4. Runs on the live address only. Visitors whose clock is set to a European time zone are asked first.
(() => {
  "use strict";
  const ID = document.currentScript.dataset.ga, KEY = "oa-analytics", $ = s => document.querySelector(s);
  const get = () => { try { return localStorage.getItem(KEY); } catch { return null; } }, set = v => { try { localStorage.setItem(KEY, v); } catch {} };
  let zone = ""; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch {}
  const ask = /^(Europe\/|Atlantic\/(Azores|Canary|Faroe|Madeira|Reykjavik)|Arctic\/|Asia\/(Nicosia|Famagusta)|Africa\/Ceuta)/.test(zone);
  const live = /^(www\.)?olwanagent\.com$/.test(location.hostname) && ID;
  let on = false;
  function start() {
    if (on || !live) return; on = true; window["ga-disable-" + ID] = false;
    window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); };
    gtag("consent", "default", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "granted" });
    gtag("js", new Date()); gtag("config", ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
    const s = document.createElement("script"); s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + ID; document.head.append(s);
  }
  const allowed = () => { const c = get(); return c ? c === "yes" : !ask && !navigator.globalPrivacyControl; };
  function choose(yes) {
    set(yes ? "yes" : "no"); if (yes) start(); else { on = false; window["ga-disable-" + ID] = true; window.gtag = undefined; }
    $(".consent")?.remove(); label();
  }
  function label() {
    const p = $("#ga-choice"); if (!p) return; const yes = allowed();
    p.replaceChildren(`Visit statistics are ${yes ? "on" : "off"} in this browser. `);
    const b = document.createElement("button"); b.type = "button"; b.className = "btn plain small"; b.textContent = yes ? "Turn them off" : "Turn them on"; b.onclick = () => { choose(!yes); $("#ga-choice button").focus(); }; p.append(b);
  }
  function bar() {
    const d = document.createElement("section"); d.className = "consent"; d.setAttribute("aria-label", "Visit statistics");
    d.innerHTML = '<p>May we count your visit with Google Analytics? It uses cookies and helps us improve the site. <a href="/privacy/#statistics">Details</a></p><p class="consent-b"><button type="button" class="btn small">Allow</button><button type="button" class="btn small">Decline</button></p>';
    const [y, n] = d.querySelectorAll("button"); y.onclick = () => choose(true); n.onclick = () => choose(false); document.body.append(d);
  }
  // Called after a request is saved. Sends which route was used, never what the visitor typed.
  window.olwanLead = (route, method) => { if (on && window.gtag) gtag("event", "generate_lead", { request_route: route, reply_method: method }); };
  if (allowed()) start(); else if (ask && !get() && !navigator.globalPrivacyControl) bar();
  label();
})();
