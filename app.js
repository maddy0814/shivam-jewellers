(function () {
  "use strict";

  var CFG = window.SHOP_CONFIG;
  var SHOP = CFG.shop;
  var GRAMS_PER_OZ = 31.1034768;
  var API = "https://api.gold-api.com/price/";
  var CACHE_KEY = "rates-cache-v1";
  var LANG_KEY = "rates-lang";
  var STALE_MS = 2 * 60 * 60 * 1000; // feed older than 2h => market closed (weekends/holidays)
  var REFRESH_MS = CFG.refreshSeconds * 1000;
  var RING_LEN = 2 * Math.PI * 9;    // matches r="9" in the status ring
  var OWNER = /[?&]owner\b/.test(location.search);

  // ---------- text ----------
  var T = {
    en: {
      title: "Today's Rate",
      brandSub: "Gold & Silver · {town}",
      loading: "Connecting",
      live: "Live",
      closed: "Market closed",
      offline: "Offline",
      failed: "Rates unavailable",
      updated: "Updated {t}",
      lastTrade: "Last traded {t}",
      lastKnown: "Last known {t}",
      callUs: "Please call us for today's rate",
      perGram: "per gram",
      askUs: "For rates & bookings",
      call: "Call the shop",
      callShort: "Call",
      wa: "WhatsApp us",
      waShort: "WhatsApp",
      share: "Share today's rates",
      copied: "Rates copied. Paste them into any chat.",
      taxEx: "Per-gram rates exclude {g}% GST and making charges.",
      taxIn: "Per-gram rates include {g}% GST. Making charges are extra.",
      moves: "Rates follow the live market; the final rate is fixed at the counter.",
      visit: "Visit the shop",
      directions: "Get directions",
      market: "International market",
      goldSpot: "Gold",
      silverSpot: "Silver",
      source: "Market data from gold-api.com. Rates are indicative.",
      waMsg: "Hi {shop}, I'd like to know today's rate.",
      shareHead: "{shop}, {town} — rates at {t}",
      shareTax: "GST and making charges extra.",
      shareCall: "Call {p}"
    },
    te: {
      title: "నేటి ధర",
      brandSub: "బంగారం & వెండి · {town}",
      loading: "కనెక్ట్ అవుతోంది",
      live: "లైవ్",
      closed: "మార్కెట్ మూసి ఉంది",
      offline: "ఆఫ్‌లైన్",
      failed: "ధరలు అందుబాటులో లేవు",
      updated: "అప్‌డేట్: {t}",
      lastTrade: "చివరి ట్రేడ్: {t}",
      lastKnown: "చివరి ధర: {t}",
      callUs: "నేటి ధర కోసం దయచేసి కాల్ చేయండి",
      perGram: "గ్రాముకు",
      askUs: "ధరలు & బుకింగ్ కోసం",
      call: "షాప్‌కు కాల్ చేయండి",
      callShort: "కాల్",
      wa: "వాట్సాప్ చేయండి",
      waShort: "వాట్సాప్",
      share: "నేటి ధరలు షేర్ చేయండి",
      copied: "ధరలు కాపీ అయ్యాయి. ఏ చాట్‌లోనైనా పేస్ట్ చేయండి.",
      taxEx: "గ్రాము ధరలలో {g}% GST మరియు తయారీ ఛార్జీలు కలపలేదు.",
      taxIn: "గ్రాము ధరలలో {g}% GST కలిపి ఉంది. తయారీ ఛార్జీలు అదనం.",
      moves: "ధరలు లైవ్ మార్కెట్‌ను బట్టి మారుతాయి; తుది ధర కౌంటర్‌లో నిర్ణయించబడుతుంది.",
      visit: "మా షాప్‌కు రండి",
      directions: "మ్యాప్‌లో దారి చూడండి",
      market: "అంతర్జాతీయ మార్కెట్",
      goldSpot: "బంగారం",
      silverSpot: "వెండి",
      source: "మార్కెట్ డేటా: gold-api.com. ధరలు సూచనాత్మకం.",
      waMsg: "నమస్తే {shop}, నేటి ధర తెలుసుకోవాలనుకుంటున్నాను.",
      shareHead: "{shop}, {town} — {t} ధరలు",
      shareTax: "GST & తయారీ ఛార్జీలు అదనం.",
      shareCall: "కాల్: {p}"
    }
  };

  var lang = pickLang();

  function t(key, vars) {
    var s = (T[lang] && T[lang][key]) || T.en[key] || "";
    if (vars) Object.keys(vars).forEach(function (k) { s = s.replace("{" + k + "}", vars[k]); });
    return s;
  }
  function pickLang() {
    try {
      var saved = localStorage.getItem(LANG_KEY);
      if (saved === "en" || saved === "te") return saved;
    } catch (e) { /* storage blocked */ }
    if ((navigator.language || "").toLowerCase().indexOf("te") === 0) return "te";
    return CFG.defaultLanguage === "te" ? "te" : "en";
  }
  function pick(en, te) { return lang === "te" && te ? te : en; }
  function other(en, te) { return lang === "te" ? en : te || ""; }
  function shopName() { return pick(SHOP.name, SHOP.nameTe); }
  function townName() { return pick(SHOP.town, SHOP.townTe); }
  function locale() { return lang === "te" ? "te-IN" : "en-IN"; }

  // ---------- formatting ----------
  var fmt0 = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
  var fmt2 = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var fmtUsd = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function money(v, decimals) { return "₹" + (decimals ? fmt2 : fmt0).format(v); }
  function timeStr(ms) {
    return new Date(ms).toLocaleTimeString(locale(), { hour: "numeric", minute: "2-digit" });
  }
  function dayTimeStr(ms) {
    return new Date(ms).toLocaleString(locale(), { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  }

  // ---------- pricing ----------
  function india999PerGram(market, metal) {
    return market[metal].inrPerOz / GRAMS_PER_OZ * (1 + CFG.indiaPremiumPct[metal] / 100);
  }
  function itemPerGram(item, market) {
    var rate = india999PerGram(market, item.metal) * (item.fineness / 999);
    rate = rate * (1 + (item.marginPct || 0) / 100) + (item.marginPerGram || 0);
    if (CFG.includeGst) rate *= 1 + CFG.gstPct / 100;
    return item.metal === "silver" ? Math.round(rate * 10) / 10 : Math.round(rate);
  }
  function secondaryValue(item, perGram) {
    var v = perGram * item.secondary.grams;
    return item.metal === "silver" ? Math.round(v / 10) * 10 : v;
  }

  // ---------- data ----------
  function fetchMetal(sym) {
    return fetch(API + sym + "/INR", { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then(function (j) {
      if (!(j.price > 0) || !(j.exchangeRate > 0)) throw new Error("bad data");
      return {
        inrPerOz: j.price,
        usdPerOz: j.price / j.exchangeRate,
        usdInr: j.exchangeRate,
        updatedAt: Date.parse(j.updatedAt) || Date.now()
      };
    });
  }
  function fetchMarket() {
    return Promise.all([fetchMetal("XAU"), fetchMetal("XAG")]).then(function (r) {
      return { gold: r[0], silver: r[1], fetchedAt: Date.now() };
    });
  }
  function saveCache(m) { try { localStorage.setItem(CACHE_KEY, JSON.stringify(m)); } catch (e) { /* ignore */ } }
  function loadCache() {
    try {
      var m = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
      return m && m.gold && m.silver ? m : null;
    } catch (e) { return null; }
  }

  // ---------- state ----------
  var state = { market: null, mode: "loading", nextAt: 0, inFlight: false };
  var rows = [];

  function $(id) { return document.getElementById(id); }
  function each(sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), fn); }

  // ---------- odometer ----------
  // Each digit is a vertical strip 0–9 that slides to the new value, like a counter rate board.
  function setOdometer(el, text) {
    var shape = text.replace(/\d/g, "0");
    if (el._shape !== shape) {
      el._shape = shape;
      el.textContent = "";
      el._strips = [];
      text.split("").forEach(function (ch) {
        if (/\d/.test(ch)) {
          var box = document.createElement("span");
          box.className = "d";
          var strip = document.createElement("span");
          strip.className = "strip";
          for (var k = 0; k < 10; k++) {
            var s = document.createElement("span");
            s.textContent = k;
            strip.appendChild(s);
          }
          box.appendChild(strip);
          el.appendChild(box);
          el._strips.push(strip);
        } else {
          var c = document.createElement("span");
          c.className = "c" + (ch === "₹" ? " sym" : "");
          c.textContent = ch;
          el.appendChild(c);
        }
      });
      // start every new strip at 0 so the first reading rolls up into place
      el._strips.forEach(function (s) { s.style.transition = "none"; s.style.setProperty("--n", 0); });
      void el.offsetWidth;
      el._strips.forEach(function (s) { s.style.transition = ""; });
    }
    var digits = text.replace(/\D/g, "");
    el._strips.forEach(function (s, i) {
      s.style.setProperty("--delay", (i * 0.045).toFixed(3) + "s");
      s.style.setProperty("--n", digits.charAt(i));
    });
  }

  // ---------- static text ----------
  function applyLanguage() {
    document.documentElement.lang = lang;
    document.body.classList.toggle("lang-te", lang === "te");
    each("[data-t]", function (el) { el.textContent = t(el.getAttribute("data-t")); });
    each(".lang button", function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === lang));
    });
    $("shop-name").textContent = shopName();
    $("shop-name-alt").textContent = other(SHOP.name, SHOP.nameTe);
    $("brand-sub").textContent = t("brandSub", { town: townName() });
    $("footer-name").textContent = shopName() + ", " + townName();
    $("today").textContent = new Date().toLocaleDateString(locale(), {
      weekday: "long", day: "numeric", month: "long", year: "numeric"
    });
    $("note").textContent = (CFG.includeGst ? t("taxIn", { g: CFG.gstPct }) : t("taxEx", { g: CFG.gstPct })) + " " + t("moves");
    $("address").textContent = [SHOP.address, townName()].filter(Boolean).join(", ");
    var wa = "https://wa.me/" + SHOP.whatsapp + "?text=" + encodeURIComponent(t("waMsg", { shop: SHOP.name }));
    $("wa-btn").href = wa;
    $("dock-wa").href = wa;
    rows.forEach(function (r) {
      r.name.textContent = pick(r.item.label, r.item.labelTe);
      r.alt.textContent = other(r.item.label, r.item.labelTe);
      r.unit.textContent = t("perGram");
      r.secLabel.textContent = pick(r.item.secondary.label, r.item.secondary.labelTe);
    });
    renderStatus();
  }

  function setupStatic() {
    document.body.classList.toggle("owner", OWNER);
    var tel = "tel:" + SHOP.phone.replace(/[^\d+]/g, "");
    $("phone-link").href = tel;
    $("phone-link").textContent = SHOP.phone;
    $("call-btn").href = tel;
    $("dock-call").href = tel;
    $("year").textContent = new Date().getFullYear();

    if (SHOP.lat != null && SHOP.lng != null) {
      var q = SHOP.lat + "," + SHOP.lng;
      $("map-link").href = "https://www.google.com/maps/search/?api=1&query=" + q;
      $("map-frame").src = "https://maps.google.com/maps?q=" + q + "&z=16&output=embed";
    } else {
      $("visit").hidden = true;
    }

    each(".lang button", function (b) {
      b.addEventListener("click", function () {
        lang = b.getAttribute("data-lang");
        try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* ignore */ }
        applyLanguage();
      });
    });
    $("share-btn").addEventListener("click", shareRates);
    addStructuredData();
  }

  function addStructuredData() {
    var data = {
      "@context": "https://schema.org",
      "@type": "JewelryStore",
      name: SHOP.name,
      telephone: SHOP.phone.replace(/\s/g, ""),
      address: { "@type": "PostalAddress", addressLocality: SHOP.town, addressRegion: "Telangana", addressCountry: "IN" }
    };
    if (SHOP.address) data.address.streetAddress = SHOP.address;
    if (SHOP.lat != null) data.geo = { "@type": "GeoCoordinates", latitude: SHOP.lat, longitude: SHOP.lng };
    var s = document.createElement("script");
    s.type = "application/ld+json";
    s.textContent = JSON.stringify(data);
    document.head.appendChild(s);
  }

  // ---------- rows ----------
  function buildRows() {
    var list = $("rates");
    list.textContent = "";
    rows = CFG.items.map(function (item) {
      var li = document.createElement("li");
      li.className = "row " + item.metal + " is-loading";
      li.innerHTML =
        '<div class="stamp" aria-hidden="true"><b></b><small></small></div>' +
        '<div class="row-name"><h2></h2><span class="alt"></span><span class="trend"></span></div>' +
        '<p class="row-price"><span class="price odo" aria-hidden="true">₹0,000</span>' +
          '<span class="sr"></span><span class="unit"></span></p>' +
        '<p class="row-sub"><span class="sec-label"></span><strong class="sec-price">₹0,00,000</strong></p>';
      li.querySelector(".stamp b").textContent = item.stamp;
      li.querySelector(".stamp small").textContent = item.stampSub;
      list.appendChild(li);
      return {
        item: item, el: li,
        name: li.querySelector("h2"),
        alt: li.querySelector(".alt"),
        trend: li.querySelector(".trend"),
        price: li.querySelector(".price"),
        sr: li.querySelector(".sr"),
        unit: li.querySelector(".unit"),
        secLabel: li.querySelector(".sec-label"),
        secPrice: li.querySelector(".sec-price"),
        shown: null
      };
    });
  }

  function renderRates(showTrend) {
    var m = state.market;
    if (!m) return;
    rows.forEach(function (r) {
      var item = r.item;
      var isSilver = item.metal === "silver";
      var perGram = itemPerGram(item, m);
      var prev = r.shown;
      var text = money(perGram, isSilver);

      r.el.classList.remove("is-loading");
      setOdometer(r.price, text);
      r.sr.textContent = text;
      r.secPrice.textContent = money(secondaryValue(item, perGram));

      if (showTrend && prev != null && prev !== perGram) {
        var up = perGram > prev;
        var diff = Math.abs(perGram - prev);
        r.trend.className = "trend " + (up ? "up" : "down");
        r.trend.textContent = (up ? "▲ " : "▼ ") + money(diff, isSilver && diff < 10);
        r.el.classList.remove("flash-up", "flash-down");
        void r.el.offsetWidth; // restart the glow
        r.el.classList.add(up ? "flash-up" : "flash-down");
      }
      r.shown = perGram;
    });

    $("ref-gold").textContent = "$" + fmtUsd.format(m.gold.usdPerOz) + " /oz";
    $("ref-silver").textContent = "$" + fmtUsd.format(m.silver.usdPerOz) + " /oz";
    $("ref-usdinr").textContent = "₹" + fmt2.format(m.gold.usdInr);
    $("ref-g999").textContent = money(india999PerGram(m, "gold")) + " /g";
    $("ref-s999").textContent = money(india999PerGram(m, "silver") * 1000) + " /kg";
  }

  function marketTime() {
    var m = state.market;
    return m ? Math.max(m.gold.updatedAt, m.silver.updatedAt) : 0;
  }

  function currentMode() {
    if (state.mode === "live" && Date.now() - marketTime() > STALE_MS) return "closed";
    return state.mode;
  }

  function renderStatus() {
    var mode = currentMode();
    var m = state.market;
    $("status").className = "status " + mode;
    $("status-text").textContent = t(mode);
    var sub = "";
    if (mode === "live" && m) sub = t("updated", { t: timeStr(m.fetchedAt) });
    else if (mode === "closed") sub = t("lastTrade", { t: dayTimeStr(marketTime()) });
    else if (mode === "offline" && m) sub = t("lastKnown", { t: dayTimeStr(m.fetchedAt) });
    else if (mode === "failed") sub = t("callUs");
    $("updated").textContent = sub;
    renderRing();
  }

  var lastRingFrac = 0;
  function renderRing() {
    var ring = $("ring");
    var frac = 0;
    if (state.mode === "live" && !document.hidden) {
      frac = 1 - Math.max(0, state.nextAt - Date.now()) / REFRESH_MS;
      frac = Math.max(0, Math.min(1, frac));
    }
    // jump (don't sweep backwards) when a new cycle starts
    ring.style.transition = frac < lastRingFrac ? "none" : "";
    ring.style.strokeDashoffset = String(RING_LEN * (1 - frac));
    lastRingFrac = frac;
  }

  // ---------- refresh loop ----------
  function refresh() {
    if (state.inFlight) return;
    state.inFlight = true;
    // only show ▲/▼ for moves between two live readings, not vs. an old cached visit
    var showTrend = state.mode === "live";
    fetchMarket().then(function (m) {
      state.market = m;
      state.mode = "live";
      saveCache(m);
    }).catch(function () {
      if (!state.market) state.market = loadCache();
      state.mode = state.market ? "offline" : "failed";
      showTrend = false;
    }).then(function () {
      state.inFlight = false;
      state.nextAt = Date.now() + REFRESH_MS;
      renderRates(showTrend);
      renderStatus();
    });
  }

  setInterval(function () {
    if (document.hidden) return;
    if (Date.now() >= state.nextAt) refresh();
    else renderRing();
  }, 1000);

  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && Date.now() - ((state.market && state.market.fetchedAt) || 0) > REFRESH_MS) refresh();
  });

  // ---------- share ----------
  function shareText() {
    var m = state.market;
    var lines = [t("shareHead", { shop: shopName(), town: townName(), t: dayTimeStr((m && m.fetchedAt) || Date.now()) })];
    rows.forEach(function (r) {
      if (r.shown == null) return;
      var isSilver = r.item.metal === "silver";
      lines.push("• " + pick(r.item.label, r.item.labelTe) + ": " + money(r.shown, isSilver) + "/g  (" +
        pick(r.item.secondary.label, r.item.secondary.labelTe) + " " + money(secondaryValue(r.item, r.shown)) + ")");
    });
    lines.push(t("shareTax"));
    lines.push(t("shareCall", { p: SHOP.phone }));
    if (/^https?:$/.test(location.protocol) && !/^(localhost|127\.|192\.168\.)/.test(location.hostname)) {
      lines.push(location.origin + location.pathname);
    }
    return lines.join("\n");
  }

  function toast(msg) {
    var el = $("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () { el.classList.remove("show"); }, 3000);
  }

  function shareRates() {
    var text = shareText();
    if (navigator.share) {
      navigator.share({ text: text }).catch(function () { /* cancelled */ });
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(t("copied")); }, function () { /* ignore */ });
    }
    window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank", "noopener");
  }

  // ---------- kasula haram: a gold coin necklace draped across the top ----------
  var SVGNS = "http://www.w3.org/2000/svg";
  function svgEl(name, attrs, parent) {
    var el = document.createElementNS(SVGNS, name);
    Object.keys(attrs).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(el);
    return el;
  }

  function drawGarland() {
    var host = $("garland");
    var W = Math.round(host.clientWidth);
    var H = Math.round(host.clientHeight);
    if (!W || !H || host._w === W) return;
    host._w = W;

    var small = W < 600;
    var r = small ? 6.5 : 8;            // coin radius
    var pr = small ? 15 : 19;           // pendant radius
    var top = 2;
    var sag = H - (pr * 2 + 12);        // lowest point of the chain (centre)
    var mid = W / 2;
    function chainY(x) { var u = (x - mid) / mid; return top + (sag - top) * (1 - u * u); }

    var svg = svgEl("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, focusable: "false" });
    var defs = svgEl("defs", {}, svg);
    var coin = svgEl("radialGradient", { id: "coinG", cx: "38%", cy: "32%", r: "75%" }, defs);
    [["0", "#fff6d2"], [".35", "#f2d27f"], [".75", "#c8952f"], ["1", "#7d5a1c"]].forEach(function (s) {
      svgEl("stop", { offset: s[0], "stop-color": s[1] }, coin);
    });
    var ruby = svgEl("radialGradient", { id: "rubyG", cx: "40%", cy: "35%", r: "70%" }, defs);
    [["0", "#ff9aa2"], [".45", "#d01a35"], ["1", "#5e0412"]].forEach(function (s) {
      svgEl("stop", { offset: s[0], "stop-color": s[1] }, ruby);
    });

    // the chain
    var d = "";
    for (var x = 0; x <= W; x += 4) d += (x ? "L" : "M") + x + " " + chainY(x).toFixed(1) + " ";
    svgEl("path", { d: d, fill: "none", stroke: "#b8862f", "stroke-width": "1.6", "stroke-linecap": "round" }, svg);

    // coins hung at even spacing along the chain, leaving room for the pendant
    var gap = r * 2.45, acc = gap / 2, px = 0, py = chainY(0);
    var g = svgEl("g", {}, svg);
    for (x = 1; x <= W; x++) {
      var y = chainY(x);
      acc += Math.hypot(x - px, y - py);
      px = x; py = y;
      if (acc < gap) continue;
      acc = 0;
      if (Math.abs(x - mid) < pr + r + 4) continue;
      svgEl("line", { x1: x, y1: y, x2: x, y2: y + 3, stroke: "#b8862f", "stroke-width": "1.2" }, g);
      svgEl("circle", { cx: x, cy: y + 3 + r, r: r, fill: "url(#coinG)", stroke: "#6f4f17", "stroke-width": ".6" }, g);
      svgEl("circle", { cx: x, cy: y + 3 + r, r: r * .55, fill: "none", stroke: "rgba(111,79,23,.55)", "stroke-width": ".6" }, g);
      svgEl("circle", { cx: x, cy: y - .5, r: 1.6, fill: "#e9c46e" }, g); // bead on the chain
    }

    // centre pendant: a large Lakshmi coin set with a ruby, with a pearl drop
    var cy = sag + 5 + pr;
    svgEl("line", { x1: mid, y1: sag, x2: mid, y2: sag + 5, stroke: "#b8862f", "stroke-width": "1.6" }, svg);
    svgEl("circle", { cx: mid, cy: cy, r: pr, fill: "url(#coinG)", stroke: "#6f4f17", "stroke-width": ".8" }, svg);
    svgEl("circle", { cx: mid, cy: cy, r: pr * .74, fill: "none", stroke: "rgba(111,79,23,.6)", "stroke-width": ".8", "stroke-dasharray": "1.5 2" }, svg);
    svgEl("circle", { cx: mid, cy: cy, r: pr * .38, fill: "url(#rubyG)", stroke: "#f3d891", "stroke-width": "1" }, svg);
    svgEl("circle", { cx: mid, cy: cy + pr + 5, r: small ? 3.6 : 4.4, fill: "#f6efe2", stroke: "#cdbfa6", "stroke-width": ".6" }, svg);

    host.textContent = "";
    host.appendChild(svg);
  }

  var resizeTimer;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(drawGarland, 120);
  });

  // ---------- start ----------
  drawGarland();
  buildRows();
  setupStatic();
  state.market = loadCache();
  if (state.market) renderRates(false); // show last known rates instantly while connecting
  applyLanguage();
  refresh();
})();
