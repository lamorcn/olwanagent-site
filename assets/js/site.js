(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const store = { get: k => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} } };

  // Remember how the visitor first arrived, so the request still carries it after they browse other pages.
  if (!store.get("oa-first")) store.set("oa-first", JSON.stringify({ url: location.href.slice(0, 300), ref: document.referrer.slice(0, 300), q: location.search }));

  const menu = $(".menu"), nav = $("#nav");
  const setMenu = open => { nav.classList.toggle("open", open); menu.setAttribute("aria-expanded", open); menu.textContent = open ? "Close" : "Menu"; };
  menu.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
  nav.addEventListener("click", e => e.target.closest("a") && setMenu(false));
  document.addEventListener("keydown", e => { if (e.key === "Escape" && nav.classList.contains("open")) { setMenu(false); menu.focus(); } });

  // Yiwu time. China has one time zone and no daylight saving.
  const tick = () => {
    const d = new Date(Date.now() + 8 * 36e5), h = d.getUTCHours(), day = d.getUTCDay();
    const time = String(h).padStart(2, "0") + ":" + String(d.getUTCMinutes()).padStart(2, "0");
    $$("[data-clock]").forEach(el => { el.hidden = false; el.textContent = `${time} in Yiwu. ${day && h >= 9 && h < 17 ? "Within office hours" : "Outside office hours"}`; });
  };
  tick(); setInterval(tick, 20000);

  document.addEventListener("click", e => { const a = e.target.closest("[data-path]"); if (a) store.set("oa-path", a.dataset.path); });

  function commission() {
    const g = $("#g"); if (!g) return;
    const f = n => Math.round(n).toLocaleString("en-US");
    const show = () => { const n = +g.value, a = Math.max(250, n * .03), b = Math.max(250, n * .05); $("#o").textContent = a === b ? "$" + f(a) : "$" + f(a) + "–" + f(b); $("#v").textContent = "US$" + f(n); };
    g.addEventListener("input", show); show();
  }

  const dock = $(".dock");
  if (dock) addEventListener("scroll", () => dock.classList.toggle("show", scrollY > (document.body.classList.contains("home") ? innerHeight * 5.6 : 520) && !$("#inquiry")), { passive: true });

  function inquiry() {
    const form = $("#inquiry"); if (!form) return;
    const v = id => $("#" + id).value.trim(), checked = n => form.elements[n].value;
    const showPath = () => { const visit = checked("path") === "visit"; $("#visit").hidden = !visit; $("#remote").hidden = visit; clear(); };
    const clear = () => { $("#summary").hidden = true; $$(".err", form).forEach(e => e.remove()); $$("[aria-invalid]", form).forEach(e => { e.removeAttribute("aria-invalid"); e.removeAttribute("aria-describedby"); }); };
    const showContact = () => {
      const email = checked("contactMethod") === "email", c = $("#contactValue");
      c.type = email ? "email" : "tel"; c.autocomplete = email ? "email" : "tel"; c.placeholder = email ? "" : "+44 7700 900000";
      $("#contactLabel").textContent = email ? "Email address" : "Phone number with country code"; clear();
    };
    $$("[name=path]", form).forEach(r => r.addEventListener("change", showPath));
    $$("[name=contactMethod]", form).forEach(r => r.addEventListener("change", showContact));
    [["visitUndecided", "visitDates"], ["remoteQtyUndecided", "remoteQty"]].forEach(([c, i]) => $("#" + c).addEventListener("change", e => { $("#" + i).disabled = e.target.checked; if (e.target.checked) $("#" + i).value = ""; }));

    const want = new URLSearchParams(location.search).get("path") || store.get("oa-path");
    if (want === "remote") $("#p-remote").checked = true;
    showPath();

    const bad = (id, msg) => { const el = $("#" + id), s = document.createElement("span"); s.className = "err"; s.id = id + "-err"; s.textContent = msg; el.after(s); el.setAttribute("aria-invalid", "true"); el.setAttribute("aria-describedby", s.id); return el; };
    form.addEventListener("submit", async e => {
      e.preventDefault(); clear();
      const path = checked("path"), method = checked("contactMethod"), c = v("contactValue"), errs = [];
      const need = (id, msg) => { if (!v(id) && !$("#" + id).disabled) errs.push(bad(id, msg)); };
      if (path === "visit") { need("visitCity", "Choose a city, or “Not decided yet”."); need("visitDates", "Add rough dates, or tick the box below."); need("visitCategories", "Tell us what you want to see."); }
      else { need("remoteProduct", "Describe the product or paste a link."); need("remoteQty", "Add a rough quantity, or tick the box below."); need("remoteCountry", "Tell us where the goods are going."); }
      const digits = c.replace(/\D/g, "").length;
      if (method === "email" ? !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c) : !(/^\+[\d\s().-]+$/.test(c) && digits >= 7 && digits <= 15))
        errs.push(bad("contactValue", method === "email" ? "Enter an email address, like buyer@company.com." : "Start with + and your country code."));
      if (errs.length) { errs[0].focus(); return; }

      let first = {}; try { first = JSON.parse(store.get("oa-first")) || {}; } catch {}
      const here = new URLSearchParams(location.search), q = new URLSearchParams(first.q || ""), p = k => here.get(k) || q.get(k) || "";
      const body = {
        path, visitCity: v("visitCity"), visitDates: v("visitDates"), visitUndecided: $("#visitUndecided").checked, visitCategories: v("visitCategories"),
        remoteProduct: v("remoteProduct"), remoteQty: v("remoteQty"), remoteQtyUndecided: $("#remoteQtyUndecided").checked, remoteCountry: v("remoteCountry"),
        contactMethod: method, contactValue: c, buyerName: v("buyerName"), buyerBudget: v("buyerBudget"), buyerNotes: v("buyerNotes"), website_url: v("website_url"),
        landingPage: first.url || location.href.slice(0, 300), referrer: first.ref || "",
        utmSource: p("utm_source"), utmMedium: p("utm_medium"), utmCampaign: p("utm_campaign"), utmTerm: p("utm_term"), gclid: p("gclid")
      };
      const send = $("#send"); send.disabled = true; send.textContent = "Sending…";
      try {
        let data;
        if (window.OLWAN_PREVIEW) data = { ok: true, preview: true };
        else {
          const res = await fetch("https://bmtbjiwqwsavnbtcoazf.supabase.co/functions/v1/olwan-agent-inquiry", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(body) });
          data = await res.json().catch(() => ({}));
          if (!res.ok || !data.ok) throw new Error(data.error || "");
        }
        if (!data.preview && !data.duplicate) window.olwanLead?.(path, method);
        $("#doneTitle").textContent = data.preview ? "Preview only: nothing was sent" : data.duplicate ? "We already have your request" : "We have your request";
        $("#doneText").textContent = (data.reference ? `Your reference is ${data.reference}. ` : "") + "Our Yiwu team will read it and reply within 24 business hours by " + (method === "email" ? "email." : "phone.");
        form.hidden = true; $("#done").hidden = false; $("#done").focus();
      } catch (err) {
        const s = $("#summary"); s.textContent = "Your request was not sent. Everything you typed is still here, so you can try again." + (err.message && err.message !== "Failed to fetch" ? ` (${err.message})` : ""); s.hidden = false; s.scrollIntoView({ block: "center" });
      }
      send.disabled = false; send.textContent = "Send my request";
    });
    $("#again").addEventListener("click", () => { form.reset(); $("#visitDates").disabled = $("#remoteQty").disabled = false; showContact(); showPath(); form.hidden = false; $("#done").hidden = true; });
  }

  function planner() {
    const box = $("#rows"); if (!box) return;
    const KEYS = [["l", "Length"], ["w", "Width"], ["h", "Height"], ["q", "Cartons"], ["kg", "Kg each"]];
    const BOX = [["20ft", 28, 21000], ["40ft", 58, 26000], ["40HQ", 68, 26000]];
    let unit = "cm";
    const num = el => Math.max(0, parseFloat(el.value) || 0), fmt = (n, d = 0) => n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
    const add = (vals = []) => {
      const row = document.createElement("div"); row.className = "ln";
      KEYS.forEach(([k, t], i) => { const l = document.createElement("label"), inp = document.createElement("input"); inp.type = "number"; inp.min = 0; inp.step = "any"; inp.inputMode = "decimal"; inp.dataset.k = k; if (vals[i] != null) inp.value = vals[i]; l.append(t, inp); row.append(l); });
      const b = document.createElement("button"); b.type = "button"; b.textContent = "Remove"; b.onclick = () => { row.remove(); if (!box.children.length) add(); calc(); }; row.append(b); box.append(row);
    };
    const calc = () => {
      let cbm = 0, kg = 0, q = 0, vol = 0; const f = unit === "in" ? 2.54 : 1;
      $$(".ln", box).forEach(r => { const g = k => num($(`[data-k=${k}]`, r)), n = Math.floor(g("q")), c = g("l") * g("w") * g("h") * f ** 3 / 1e6 * n; cbm += c; kg += g("kg") * n; q += n; vol += c * 1e6 / 6000; });
      const fit = BOX.find(b => cbm <= b[1] && kg <= b[2]), many = Math.max(Math.ceil(cbm / 68), Math.ceil(kg / 26000));
      $("#verdict").textContent = !cbm ? "Add your carton sizes to see the result." : cbm < 15 && kg < 10000 ? "This suits a shared container." : fit ? `This fits one ${fit[0]} container.` : `This needs about ${many} × 40HQ containers.` + (kg / 26000 > cbm / 68 ? " Weight is the limit, not space." : "");
      $("#t-cbm").textContent = fmt(cbm, 2) + " CBM"; $("#t-kg").textContent = fmt(kg) + " kg"; $("#t-q").textContent = fmt(q);
      $("#t-air").textContent = fmt(Math.max(kg, vol)) + " kg"; $("#t-st").textContent = "US$" + fmt(cbm, 2) + " a day";
      $("#bars").replaceChildren(...BOX.map(([n, c, k]) => { const p = Math.max(cbm / c, kg / k) * 100, d = document.createElement("div"), b = document.createElement("div"), i = document.createElement("i"); d.textContent = `${n}: ${fmt(p)}% used, by ${kg / k > cbm / c ? "weight" : "volume"}`; b.className = "bar"; i.style.width = Math.min(100, p) + "%"; if (p > 100) i.className = "over"; b.append(i); d.append(b); return d; }));
    };
    box.addEventListener("input", calc);
    $$("[name=u]").forEach(r => r.addEventListener("change", () => { const f = r.value === "in" ? 1 / 2.54 : 2.54; unit = r.value; $$("[data-k=l],[data-k=w],[data-k=h]", box).forEach(i => { if (i.value) i.value = +(num(i) * f).toFixed(2); }); calc(); }));
    $("#add").onclick = () => { add(); box.lastChild.querySelector("input").focus(); calc(); };
    $("#reset").onclick = () => { box.replaceChildren(); add(); calc(); };
    add([52, 38, 34, 50, 11.5]); calc();
  }

  const boot = () => { commission(); inquiry(); planner(); };
  window.olwanBoot = boot; boot();
})();
