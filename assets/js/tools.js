/* ==========================================================================
   Naomi Knight: tools
   NKBowl     kintsugi bowl (shards, cracks, gold seams) used across the site
   Ouch Check 60-second leadership-hurts self-check     [data-ouch]
   Scan       Toxicity → Trust culture scan (radar)    [data-scan]
   Builder    Workshop → program builder               [data-builder]
   Enquiry    4-step smart enquiry                     [data-enquiry]
   Forms      speaking + kindness cards                [data-speak-form] [data-kind-form]
   Every tool's result is saved as an "attachment" and travels with the enquiry.
   ========================================================================== */
(function () {
  "use strict";

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var NS = "http://www.w3.org/2000/svg";
  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var ss = {
    get: function (k) { try { return JSON.parse(window.sessionStorage.getItem(k)); } catch (e) { return null; } },
    set: function (k, v) { try { window.sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
    del: function (k) { try { window.sessionStorage.removeItem(k); } catch (e) { /* storage unavailable */ } }
  };
  function cleanup(fn) { if (window.NKSite && window.NKSite.onCleanup) window.NKSite.onCleanup(fn); }
  function go(href) {
    var a = document.createElement("a");
    a.href = href; a.style.display = "none"; document.body.appendChild(a); a.click(); a.remove();
  }

  /* ---------- Validation: highlight what's missing and bring it into view ---------- */
  function markInvalid(scope) {
    var first = null, boxes = [];
    $$("input, select, textarea", scope).forEach(function (f) {
      if (f.disabled || f.type === "hidden") return;
      var ok = f.checkValidity();
      if (f.type !== "radio" && f.type !== "checkbox") f.setAttribute("aria-invalid", ok ? "false" : "true");
      var box = f.closest(".field, fieldset, .opt-cards") || f;
      if (boxes.indexOf(box) < 0) { boxes.push(box); box.classList.toggle("is-invalid", false); }
      if (!ok) { box.classList.add("is-invalid"); if (!first) first = f; }
    });
    return first;
  }
  function revealInvalid(f) {
    var box = f.closest(".field, fieldset, .opt-cards") || f;
    var r = box.getBoundingClientRect();
    if (r.top < 90 || r.bottom > window.innerHeight - 100) {
      if (window.NKScrollTo) window.NKScrollTo(box); else box.scrollIntoView({ block: "center" });
    }
    try { f.focus({ preventScroll: true }); } catch (e) { f.focus(); }
  }
  function clearInvalidOnEdit(form) {
    function h(e) {
      var f = e.target, box = f.closest && f.closest(".is-invalid");
      if (box && f.checkValidity()) { box.classList.toggle("is-invalid", false); if (f.type !== "radio" && f.type !== "checkbox") f.setAttribute("aria-invalid", "false"); }
    }
    form.addEventListener("input", h); form.addEventListener("change", h);
  }

  /* ---------- Attachments: tool results that travel with the enquiry ---------- */
  var Attach = {
    all: function () { return ss.get("nk:attach") || []; },
    put: function (item) { var a = Attach.all().filter(function (x) { return x.type !== item.type; }); a.push(item); ss.set("nk:attach", a); },
    drop: function (type) { ss.set("nk:attach", Attach.all().filter(function (x) { return x.type !== type; })); }
  };
  window.NKAttach = Attach;

  /* ==========================================================================
     KINTSUGI BOWL
     ========================================================================== */
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var bowlId = 0;
  function buildBowl(host) {
    if (host.querySelector("svg")) return host._bowl;
    var seed = parseInt(host.getAttribute("data-bowl-seed") || "5", 10);
    var R = rng(seed);
    var C = 200, RAD = 176, id = "b" + (++bowlId);
    var svg = el("svg", { viewBox: "0 0 400 400", role: "presentation" }, host);
    var defs = el("defs", {}, svg);
    var g = el("radialGradient", { id: id + "g", cx: "44%", cy: "40%", r: "62%", gradientUnits: "objectBoundingBox" }, defs);
    el("stop", { offset: "0", "stop-color": "#fffaf3" }, g);
    el("stop", { offset: ".55", "stop-color": "#f1e7da" }, g);
    el("stop", { offset: ".86", "stop-color": "#dccbb7" }, g);
    el("stop", { offset: "1", "stop-color": "#c9b49c" }, g);
    var sh = el("filter", { id: id + "s", x: "-20%", y: "-20%", width: "140%", height: "140%" }, defs);
    el("feDropShadow", { dx: "0", dy: "18", stdDeviation: "18", "flood-color": "#000", "flood-opacity": ".45" }, sh);

    var n = 6, start = R() * Math.PI * 2, angles = [];
    for (var i = 0; i < n; i++) angles.push(start + (i / n) * Math.PI * 2 + (R() - .5) * 0.5);
    var p0 = { x: C + (R() - .5) * 40, y: C + (R() - .5) * 40 };
    var cracks = angles.map(function (a) {
      var pts = [p0], steps = 4;
      for (var s = 1; s <= steps; s++) {
        var t = s / steps, rr = RAD * t;
        var jitter = s === steps ? 0 : (R() - .5) * 0.28;
        pts.push({ x: C + Math.cos(a + jitter) * rr + (s === steps ? 0 : (R() - .5) * 10), y: C + Math.sin(a + jitter) * rr + (s === steps ? 0 : (R() - .5) * 10) });
      }
      pts[pts.length - 1] = { x: C + Math.cos(a) * RAD, y: C + Math.sin(a) * RAD };
      return { a: a, pts: pts };
    });
    function poly(pts) { return pts.map(function (p, k) { return (k ? "L" : "M") + p.x.toFixed(1) + " " + p.y.toFixed(1); }).join(" "); }

    var shardsG = el("g", { filter: "url(#" + id + "s)" }, svg);
    var shards = [];
    cracks.forEach(function (ck, k) {
      var nx = cracks[(k + 1) % n];
      var a1 = ck.a, a2 = nx.a; if (a2 < a1) a2 += Math.PI * 2;
      var large = (a2 - a1) > Math.PI ? 1 : 0;
      var end = nx.pts[nx.pts.length - 1];
      var d = poly(ck.pts) + " A" + RAD + " " + RAD + " 0 " + large + " 1 " + end.x.toFixed(1) + " " + end.y.toFixed(1) + " " + nx.pts.slice().reverse().slice(1).map(function (p) { return "L" + p.x.toFixed(1) + " " + p.y.toFixed(1); }).join(" ") + " Z";
      var grp = el("g", { class: "shard" }, shardsG);
      var cp = el("clipPath", { id: id + "c" + k }, defs);
      el("path", { d: d }, cp);
      el("path", { d: d, fill: "url(#" + id + "g)" }, grp);
      var deco = el("g", { "clip-path": "url(#" + id + "c" + k + ")" }, grp);
      el("circle", { cx: C, cy: C, r: 118, fill: "none", stroke: "rgba(94,19,71,.10)", "stroke-width": "2" }, deco);
      el("circle", { cx: C, cy: C, r: 70, fill: "rgba(94,19,71,.035)" }, deco);
      el("circle", { cx: C, cy: C, r: RAD - 3, fill: "none", stroke: "rgba(255,255,255,.7)", "stroke-width": "2" }, deco);
      var mid = (a1 + a2) / 2;
      shards.push({ g: grp, dx: Math.cos(mid), dy: Math.sin(mid), rot: (R() - .5) * 26 });
    });
    var crackG = el("g", {}, svg), goldG = el("g", {}, svg);
    var crackEls = [], goldEls = [];
    cracks.forEach(function (ck) {
      var d = poly(ck.pts);
      crackEls.push(el("path", { d: d, class: "crack", pathLength: "1" }, crackG));
      goldEls.push(el("path", { d: d, class: "gold", pathLength: "1" }, goldG));
    });
    host._bowl = { svg: svg, shards: shards, cracks: crackEls, golds: goldEls };
    return host._bowl;
  }
  window.NKBowl = { build: buildBowl };

  /* ==========================================================================
     THE OUCH CHECK
     ========================================================================== */
  var OUCH_Q = [
    { t: "Every decision seems to leave someone worse off.", a: "labour" },
    { t: "I trade more in compromise than curiosity.", a: "dissonance" },
    { t: "I'm drowning in other people's expectations.", a: "labour" },
    { t: "The gap between what we say we value and what actually happens keeps growing.", a: "dissonance" },
    { t: "I feel lonely in this role.", a: "isolation" },
    { t: "I increasingly feel less like myself.", a: "self" },
    { t: "The last thing I feel like doing is meditating, going for a walk or journaling.", a: "tired" },
    { t: "My team is showing signs of purpose fatigue.", a: "team" }
  ];
  var SCALE = ["Not me", "Rarely", "Sometimes", "Often", "Every day"];
  var AREAS = {
    labour: { name: "Emotional labour", text: "Managing everyone's expectations and guiding the team's effort comes at a cost. You're carrying more of it than anyone sees." },
    dissonance: { name: "Dissonance", text: "The gap between stated values and reality is wearing on you. Left alone, that dissonance compounds." },
    isolation: { name: "Isolation", text: "Leadership can be lonely. A safe space to reflect and test ideas is one of the first things that helps." },
    self: { name: "Losing yourself", text: "When you feel less like yourself, it's time to make room to reflect, imagine and rebuild." },
    tired: { name: "Exhaustion", text: "You're tired, and the things that would help feel like one more task on the list." },
    team: { name: "Purpose fatigue", text: "Your people are feeling the chasm between words and actions. That's a culture signal, not just a personal one." }
  };
  var LEVELS = [
    { max: 24, name: "A twinge", line: "You're carrying it well right now. Keep it that way: stay curious, keep learning, and watch the gap between words and actions.", topic: "program", rec: "The Masterclass Series keeps you learning alongside peers, and the fort(k)nightly Insight Report keeps you ahead of what leaders are facing.", links: [["programs.html", "See leadership programs"], ["insights.html", "Get the Insight Report"]] },
    { max: 49, name: "An ache", line: "The emotional labour is building. This is the best time to act, before it becomes the way things are.", topic: "mentoring", rec: "Monthly one-to-one mentoring gives you a safe space to reflect, test ideas and strengthen your resilience.", links: [["mentoring.html", "Explore mentoring"]] },
    { max: 74, name: "It hurts", line: "Leadership is costing you. You don't have to carry it alone.", topic: "mentoring", rec: "Start with an obligation-free chat. Mentoring is designed for exactly this: reducing isolation, working through dissonance and rebuilding resilience.", links: [["mentoring.html", "Explore mentoring"]] },
    { max: 100, name: "Ouch", line: "This is a lot to carry. Please talk to someone soon, whether that's Naomi, a trusted colleague or your GP.", topic: "chat", rec: "An obligation-free conversation with Naomi is a good first step. If you're struggling right now, Lifeline is there 24/7 on 13 11 14.", links: [["contact.html?topic=chat", "Start a conversation"]] }
  ];

  function initOuch(root) {
    $$("[data-ouch]", root).forEach(function (box) {
      if (box.dataset.ready) return; box.dataset.ready = "1";
      var bowlHost = $("[data-bowl]", box), bowl = bowlHost ? buildBowl(bowlHost) : null;
      var pctEl = $("[data-ouch-pct]", box), levelEl = $("[data-ouch-level]", box);
      var stage = $("[data-ouch-stage]", box), bar = $("[data-ouch-bar]", box), counter = $("[data-ouch-count]", box);
      var answers = new Array(OUCH_Q.length).fill(null);
      var idx = 0;
      var q1 = new URLSearchParams(location.search).get("q1");
      if (q1 !== null && /^[0-4]$/.test(q1)) { answers[0] = +q1; idx = 1; }

      function score() {
        var s = 0, c = 0;
        answers.forEach(function (v) { if (v != null) { s += v; c += 1; } });
        return { pct: Math.round(s / (OUCH_Q.length * 4) * 100), answered: c };
      }
      function paintBowl(final) {
        if (!bowl) return;
        var sc = score();
        var show = Math.min(bowl.cracks.length, Math.ceil(sc.pct / 100 * bowl.cracks.length * 1.15));
        bowl.cracks.forEach(function (p, k) {
          p.style.transition = "stroke-dashoffset 1s cubic-bezier(.16,1,.3,1)";
          p.style.strokeDashoffset = k < show ? "0" : "1";
        });
        bowl.golds.forEach(function (p, k) {
          p.style.transition = "stroke-dashoffset 1.8s cubic-bezier(.76,0,.24,1) " + (k * 0.15) + "s";
          p.style.strokeDashoffset = final && k < Math.max(show, 2) ? "0" : "1";
        });
        if (pctEl) pctEl.textContent = sc.pct;
      }
      function renderQ() {
        var q = OUCH_Q[idx];
        if (bar) bar.style.transform = "scaleX(" + (idx / OUCH_Q.length) + ")";
        if (counter) counter.textContent = "Statement " + (idx + 1) + " of " + OUCH_Q.length;
        stage.innerHTML =
          '<div class="ouch__q is-entering">' +
          '<p class="ouch__stmt">' + esc(q.t) + "</p>" +
          '<div class="scale scale--ouch" role="radiogroup" aria-label="How true is this for you?">' +
          SCALE.map(function (s, v) { return '<button type="button" role="radio" class="scale__btn' + (answers[idx] === v ? " is-picked" : "") + '" aria-checked="' + (answers[idx] === v) + '" data-v="' + v + '"><span>' + s + "</span></button>"; }).join("") +
          "</div>" +
          '<div class="ouch__nav">' + (idx > 0 ? '<button type="button" class="link ouch__back" data-back>← Back</button>' : "<span></span>") + '<span class="ouch__hint">Answer honestly. Nothing is sent anywhere.</span></div>' +
          "</div>";
        requestAnimationFrame(function () { var qq = $(".ouch__q", stage); if (qq) qq.classList.remove("is-entering"); });
        $$(".scale__btn", stage).forEach(function (b) {
          b.addEventListener("click", function () {
            answers[idx] = +b.getAttribute("data-v");
            $$(".scale__btn", stage).forEach(function (x) { x.classList.toggle("is-picked", x === b); x.setAttribute("aria-checked", x === b ? "true" : "false"); });
            paintBowl(false);
            setTimeout(function () { idx += 1; if (idx >= OUCH_Q.length) result(); else renderQ(); }, reduced ? 0 : 320);
          });
        });
        var back = $("[data-back]", stage);
        if (back) back.addEventListener("click", function () { idx = Math.max(0, idx - 1); renderQ(); });
        var first = $(".scale__btn", stage);
        if (first && document.activeElement && box.contains(document.activeElement)) first.focus();
      }
      function result() {
        var sc = score();
        var lvl = LEVELS.filter(function (l) { return sc.pct <= l.max; })[0];
        var byArea = {};
        answers.forEach(function (v, k) { var a = OUCH_Q[k].a; byArea[a] = (byArea[a] || 0) + v; });
        var counts = {}; OUCH_Q.forEach(function (q) { counts[q.a] = (counts[q.a] || 0) + 1; });
        var top = Object.keys(byArea).map(function (a) { return { a: a, v: byArea[a] / counts[a] }; }).sort(function (x, y) { return y.v - x.v; }).filter(function (x) { return x.v >= 1.5; }).slice(0, 2);
        var teamHigh = answers[7] >= 3;
        if (bar) bar.style.transform = "scaleX(1)";
        if (counter) counter.textContent = "Your reading";
        if (levelEl) levelEl.textContent = lvl.name;
        box.classList.add("is-done");
        paintBowl(true);
        stage.innerHTML =
          '<div class="ouch__result">' +
          '<p class="label label--patch">Your reading · ' + sc.pct + '% ouch</p>' +
          '<h2 class="h2 ouch__level">' + esc(lvl.name) + "</h2>" +
          '<p class="lead">' + esc(lvl.line) + "</p>" +
          (top.length ? '<div class="ouch__areas"><p class="label">Where it hurts most</p>' + top.map(function (t) { return '<div class="ouch__area"><h3 class="h4">' + esc(AREAS[t.a].name) + "</h3><p>" + esc(AREAS[t.a].text) + "</p></div>"; }).join("") + "</div>" : "") +
          '<div class="ouch__rec"><p class="label">What would help most</p><p>' + esc(lvl.rec) + (teamHigh ? " Because your team is feeling it too, a Trusted Adviser deep dive or a leadership program for the team is worth a conversation." : "") + "</p>" +
          '<div class="btn-row"><button type="button" class="btn btn--pink" data-send><span>Send my reading to Naomi</span><svg class="btn__arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="M1 8h13M9 3l5 5-5 5"/></svg></button>' +
          lvl.links.map(function (l) { return '<a class="btn btn--ghost" href="' + l[0] + '">' + esc(l[1]) + "</a>"; }).join("") + "</div></div>" +
          '<p class="ouch__fine">This is a reflection tool, not a clinical assessment. If you need support right now, call Lifeline on <a href="tel:131114">13 11 14</a> (24/7).</p>' +
          '<button type="button" class="link ouch__retake" data-retake>Retake the check</button>' +
          "</div>";
        var att = {
          type: "ouch", topic: teamHigh && lvl.topic !== "chat" ? "program" : lvl.topic,
          title: "Ouch Check: " + lvl.name + " (" + sc.pct + "% ouch)",
          lines: OUCH_Q.map(function (q, k) { return "“" + q.t + "” " + SCALE[answers[k]]; }).concat(top.length ? ["Hurts most: " + top.map(function (t) { return AREAS[t.a].name; }).join(", ")] : []),
          score: sc.pct
        };
        Attach.put(att);
        $("[data-send]", stage).addEventListener("click", function () { go("contact.html?topic=" + att.topic + "&from=ouch"); });
        $("[data-retake]", stage).addEventListener("click", function () {
          answers = answers.map(function () { return null; }); idx = 0; box.classList.remove("is-done");
          if (levelEl) levelEl.textContent = "";
          paintBowl(false); renderQ();
        });
        var res = $(".ouch__result", stage);
        if (res && window.NKScrollTo && window.innerWidth < 980) window.NKScrollTo(box);
        if (res) { res.setAttribute("tabindex", "-1"); res.focus({ preventScroll: true }); }
      }
      paintBowl(false);
      renderQ();
    });
  }

  /* ==========================================================================
     TOXICITY → TRUST CULTURE SCAN
     ========================================================================== */
  var DIMS = [
    { k: "trust", n: "Trust", lo: "People cover themselves", hi: "People speak up" },
    { k: "resilience", n: "Resilience", lo: "Setbacks knock us over", hi: "We grow through challenge" },
    { k: "innovation", n: "Innovation", lo: "New ideas get shut down", hi: "New ideas get tried" },
    { k: "engagement", n: "Engagement", lo: "People do the minimum", hi: "People give their best" },
    { k: "agility", n: "Agility", lo: "Change takes forever", hi: "We adapt quickly" },
    { k: "connection", n: "Connection", lo: "Teams work in silos", hi: "Teams work as one" },
    { k: "consciousness", n: "Consciousness", lo: "We don't notice our impact", hi: "We're aware of our impact" }
  ];
  function initScan(root) {
    $$("[data-scan]", root).forEach(function (box) {
      if (box.dataset.ready) return; box.dataset.ready = "1";
      var list = $("[data-scan-list]", box), chart = $("[data-scan-chart]", box), out = $("[data-scan-out]", box);
      var vals = {};
      DIMS.forEach(function (d) { vals[d.k] = 3; });
      list.innerHTML = DIMS.map(function (d, i) {
        return '<div class="scan__row"><div class="scan__top"><label for="scan-' + d.k + '" class="scan__name">' + d.n + '</label><output class="scan__val" for="scan-' + d.k + '">3</output></div>' +
          '<input type="range" min="1" max="5" step="1" value="3" id="scan-' + d.k + '" data-k="' + d.k + '" aria-describedby="scan-h-' + d.k + '">' +
          '<div class="scan__ends" id="scan-h-' + d.k + '"><span>' + d.lo + "</span><span>" + d.hi + "</span></div></div>";
      }).join("");

      var W = 420, C = W / 2, RR = 128;
      /* Wider than tall so long labels (Consciousness, Innovation) never clip */
      var svg = el("svg", { viewBox: "-56 8 " + (W + 112) + " " + (W - 16), role: "img", "aria-label": "Culture radar chart" }, chart);
      var grid = el("g", { class: "radar__grid" }, svg);
      function pt(i, r) { var a = -Math.PI / 2 + i * 2 * Math.PI / DIMS.length; return [C + Math.cos(a) * r, C + Math.sin(a) * r]; }
      for (var ring = 1; ring <= 5; ring++) {
        el("polygon", { points: DIMS.map(function (_, i) { return pt(i, RR * ring / 5).join(","); }).join(" ") }, grid);
      }
      DIMS.forEach(function (d, i) {
        var p = pt(i, RR); el("line", { x1: C, y1: C, x2: p[0], y2: p[1] }, grid);
        var lp = pt(i, RR + 22), t = el("text", { x: lp[0], y: lp[1] + 6, "text-anchor": Math.abs(lp[0] - C) < 10 ? "middle" : (lp[0] > C ? "start" : "end"), class: "radar__label" }, svg);
        t.textContent = d.n;
      });
      var area = el("polygon", { class: "radar__area" }, svg);
      var dots = DIMS.map(function () { return el("circle", { r: 6, class: "radar__dot" }, svg); });
      var cracks = DIMS.map(function () { return el("path", { class: "radar__crack", pathLength: "1" }, svg); });

      function draw() {
        var pts = DIMS.map(function (d, i) { return pt(i, RR * vals[d.k] / 5); });
        area.setAttribute("points", pts.map(function (p) { return p.join(","); }).join(" "));
        dots.forEach(function (c, i) { c.setAttribute("cx", pts[i][0]); c.setAttribute("cy", pts[i][1]); c.classList.toggle("is-low", vals[DIMS[i].k] <= 2); });
        cracks.forEach(function (p, i) {
          var a = pt(i, RR * 0.25), b = pt(i, RR * 0.6), m = [(a[0] + b[0]) / 2 + 8, (a[1] + b[1]) / 2 - 6];
          p.setAttribute("d", "M" + a.join(" ") + " L" + m.join(" ") + " L" + b.join(" "));
          p.style.strokeDashoffset = vals[DIMS[i].k] <= 2 ? "0" : "1";
        });
        var avg = DIMS.reduce(function (s, d) { return s + vals[d.k]; }, 0) / DIMS.length;
        var band = avg < 2.2 ? ["Toxicity risk", "Several parts of the culture are under strain. This is where toxicity takes root."] :
          avg < 3.2 ? ["Fragile", "Trust is present but brittle. Pressure will find the cracks."] :
          avg < 4.2 ? ["Building trust", "Good foundations, with a couple of weak spots worth strengthening."] :
          ["Trust culture", "A culture that grows through challenge. The work now is keeping it that way."];
        var low = DIMS.slice().sort(function (a, b) { return vals[a.k] - vals[b.k]; }).slice(0, 2).filter(function (d) { return vals[d.k] <= 3; });
        out.innerHTML =
          '<p class="label">Your scan · average ' + avg.toFixed(1) + " / 5</p>" +
          '<p class="h3 scan__band">' + band[0] + "</p><p>" + band[1] + "</p>" +
          (low.length ? '<p class="scan__start"><strong>Where Naomi would start:</strong> a Trusted Adviser deep dive on ' + low.map(function (d) { return d.n.toLowerCase(); }).join(" and ") + ", alongside the depth, breadth and impact of emotional labour in your organisation.</p>" : '<p class="scan__start"><strong>Where Naomi would start:</strong> a skills audit and a check on systemic durability, so the culture holds under pressure.</p>') +
          '<div class="btn-row"><button type="button" class="btn btn--pink" data-scan-send><span>Send this scan to Naomi</span><svg class="btn__arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="M1 8h13M9 3l5 5-5 5"/></svg></button></div>';
        $("[data-scan-send]", out).addEventListener("click", function () {
          Attach.put({ type: "scan", topic: "adviser", title: "Toxicity → Trust scan: " + band[0] + " (" + avg.toFixed(1) + "/5)", lines: DIMS.map(function (d) { return d.n + ": " + vals[d.k] + "/5"; }).concat(low.length ? ["Weakest: " + low.map(function (d) { return d.n; }).join(", ")] : []) });
          go("contact.html?topic=adviser&from=scan");
        });
      }
      $$("input[type=range]", list).forEach(function (inp) {
        inp.addEventListener("input", function () {
          vals[inp.getAttribute("data-k")] = +inp.value;
          var o = inp.parentNode.querySelector("output"); if (o) o.textContent = inp.value;
          inp.style.setProperty("--fill", ((inp.value - 1) / 4 * 100) + "%");
          draw();
        });
        inp.style.setProperty("--fill", "50%");
      });
      draw();
    });
  }

  /* ==========================================================================
     WORKSHOP → PROGRAM BUILDER
     ========================================================================== */
  var THEMES = {
    hurts: ["The cost of leadership: emotional labour", "Dissonance and purpose fatigue", "Isolation, trust and holding a safe space", "Resilience: growing through challenge", "Transforming toxicity into trust", "Embedding the change and reporting back"],
    belonging: ["Intersectionality and unconscious bias", "Trust, and what it means to belong", "Cognitive ecologies and emotional labour", "The power of dissonance; complexity and chaos", "Resilience and durable structures, policies and systems", "Tailored action plans and measuring belonging"],
    trust: ["How toxicity takes root", "Leadership and cognitive ecologies", "Organisational architecture and culture", "Purpose, and closing the say–do gap", "Kintsugi: growing through challenge", "Durable governance and reporting back"],
    tailored: ["Shaped with you after a first conversation", "Shaped with you", "Shaped with you", "Shaped with you", "Shaped with you", "Shaped with you"]
  };
  var FOCUS = { hurts: "Leadership Hurts", belonging: "Diversity & Inclusion", trust: "Toxicity to Trust", tailored: "Tailored" };
  var WHO = { emerging: "emerging leaders", managers: "managers and team leaders", exec: "executives and the C-suite", board: "the Board", mixed: "a mixed cohort" };
  function initBuilder(root) {
    $$("[data-builder]", root).forEach(function (box) {
      if (box.dataset.ready) return; box.dataset.ready = "1";
      var form = $("form", box), out = $("[data-builder-out]", box);
      var people = $('input[name="people"]', form), peopleOut = $("[data-people-out]", box);
      function state() {
        var fd = new FormData(form);
        return {
          who: fd.get("who") || "managers", focus: fd.get("focus") || "hurts",
          people: Math.max(1, +fd.get("people") || 20), months: +fd.get("months") || 6, delivery: fd.get("delivery") || "blended",
          diag: !!fd.get("diag"), follow: !!fd.get("follow"), kind: !!fd.get("kind")
        };
      }
      function render() {
        var s = state();
        var cohorts = Math.ceil(s.people / 10);
        if (peopleOut) peopleOut.textContent = s.people + (s.people >= 80 ? "+" : "");
        people.style.setProperty("--fill", ((s.people - 4) / 76 * 100) + "%");
        var themes = THEMES[s.focus];
        var picks = s.months === 6 ? [0, 1, 2, 3, 4, 5] : s.months === 5 ? [0, 1, 2, 3, 5] : [0, 1, 3, 5];
        var deliveryTxt = { face: "Face to face", online: "Online", blended: "Face to face + online" }[s.delivery];
        var steps = [];
        if (s.diag) steps.push({ m: "Before", t: "Trusted Adviser diagnosis", d: "Culture, emotional labour and risk, so the program targets what's really going on." });
        picks.forEach(function (p, i) {
          steps.push({ m: "Month " + (i + 1), t: themes[p], d: (i === 0 ? "Masterclass 1 of " + s.months + " (90 min) · learning community opens · individual mentoring begins" : "Masterclass " + (i + 1) + " (90 min) · put insights into practice and report back") });
        });
        if (s.kind) steps.splice(Math.min(2, steps.length), 0, { m: "Alongside", t: "Kindness movement kick-off", d: "Kindness cards for every participant, to start a movement in the workplace." });
        if (s.follow) steps.push({ m: "After", t: "Follow-up masterclass", d: "Evaluation and measurement: what changed, and what to track next." });
        var title = FOCUS[s.focus] + " program for " + WHO[s.who];
        out.innerHTML =
          '<p class="label label--patch">Your program outline</p>' +
          '<h3 class="h3 builder__title">' + esc(title) + "</h3>" +
          '<div class="builder__stats">' +
          '<div><p class="builder__num">' + cohorts + '</p><p>' + (cohorts === 1 ? "cohort" : "cohorts") + " of up to 10</p></div>" +
          '<div><p class="builder__num">' + (cohorts * s.months + (s.follow ? cohorts : 0)) + "</p><p>masterclasses of 90 min</p></div>" +
          '<div><p class="builder__num">' + s.people + "</p><p>people with individual mentoring</p></div>" +
          "</div>" +
          '<ol class="builder__steps">' + steps.map(function (st) { return '<li><span class="builder__m">' + esc(st.m) + '</span><div><p class="builder__t">' + esc(st.t) + '</p><p class="builder__d">' + esc(st.d) + "</p></div></li>"; }).join("") + "</ol>" +
          '<p class="builder__fine">' + deliveryTxt + " · guided self-directed learning between sessions · a learning community moderated face to face and online. An indicative outline: Naomi tailors every program to your organisation.</p>" +
          '<div class="btn-row"><button type="button" class="btn btn--pink btn--lg" data-builder-send><span>Send this brief to Naomi</span><svg class="btn__arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="M1 8h13M9 3l5 5-5 5"/></svg></button></div>';
        $("[data-builder-send]", out).addEventListener("click", function () {
          Attach.put({ type: "program", topic: s.focus === "tailored" ? "tailored" : "program", title: "Program brief: " + title, people: s.people,
            lines: [s.people + " people · " + cohorts + " cohort(s) · " + s.months + " months · " + deliveryTxt].concat(steps.map(function (st) { return st.m + ": " + st.t; })) });
          go("contact.html?topic=" + (s.focus === "tailored" ? "tailored" : "program") + "&from=builder");
        });
      }
      form.addEventListener("input", render);
      form.addEventListener("change", render);
      /* "Build a Belonging program" style buttons pre-pick the focus */
      $$("[data-focus-pick]", root).forEach(function (b) {
        b.addEventListener("click", function () {
          var v = b.getAttribute("data-focus-pick");
          $$('input[name="focus"]', form).forEach(function (r) { r.checked = r.value === v; });
          render();
        });
      });
      form.addEventListener("submit", function (e) { e.preventDefault(); });
      render();
    });
  }

  /* ==========================================================================
     SMART ENQUIRY (contact page)
     ========================================================================== */
  var TOPICS = {
    chat: "Preliminary chat & discussion", mentoring: "Mentoring & coaching", adviser: "Trusted Adviser consulting",
    program: "Leadership program", tailored: "A tailored program", speaking: "Speaking", kindness: "Kindness cards"
  };
  function initEnquiry(root) {
    $$("[data-enquiry]", root).forEach(function (box) {
      if (box.dataset.ready) return; box.dataset.ready = "1";
      var form = $("form", box);
      var steps = $$(".enq__step", box), bars = $$(".enq__bar i", box), idx = 0;
      var status = $("[data-enq-status]", box);
      var q = new URLSearchParams(location.search);
      var draft = ss.get("nk:draft") || {};

      /* Restore draft, then apply URL hints */
      Object.keys(draft).forEach(function (k) {
        var f = form.elements[k]; if (!f) return;
        if (f.length && f[0] && f[0].type === "radio") { $$('input[name="' + k + '"]', form).forEach(function (r) { r.checked = r.value === draft[k]; }); }
        else if (f.type === "checkbox") f.checked = !!draft[k];
        else f.value = draft[k];
      });
      var topic = q.get("topic");
      if (topic && TOPICS[topic]) $$('input[name="topic"]', form).forEach(function (r) { r.checked = r.value === topic; });
      var kn = q.get("keynote"); if (kn && form.elements.keynote) form.elements.keynote.value = kn;
      var att = Attach.all();
      var progAtt = att.filter(function (a) { return a.type === "program"; })[0];
      if (progAtt && form.elements.people && !form.elements.people.value) form.elements.people.value = progAtt.people || "";
      if (!$('input[name="topic"]:checked', form) && att.length) {
        var t = att[att.length - 1].topic; $$('input[name="topic"]', form).forEach(function (r) { r.checked = r.value === t; });
      }

      function current() { var c = $('input[name="topic"]:checked', form); return c ? c.value : ""; }
      function adapt() {
        var t = current();
        $$("[data-for]", box).forEach(function (g) {
          var on = g.getAttribute("data-for").split(" ").indexOf(t) > -1;
          g.hidden = !on;
          $$("input, select, textarea", g).forEach(function (f) { f.disabled = !on; });
        });
        var lab = $("[data-topic-label]", box); if (lab) lab.textContent = TOPICS[t] || "";
      }
      function saveDraft() {
        var d = {};
        Array.prototype.forEach.call(form.elements, function (f) {
          if (!f.name || f.type === "submit" || f.type === "button") return;
          if (f.type === "radio") { if (f.checked) d[f.name] = f.value; }
          else if (f.type === "checkbox") d[f.name] = f.checked;
          else d[f.name] = f.value;
        });
        ss.set("nk:draft", d);
      }
      function renderAttach() {
        var host = $("[data-enq-attach]", box); if (!host) return;
        var list = Attach.all();
        host.hidden = !list.length;
        host.innerHTML = list.length ? '<p class="label">Travelling with your enquiry</p>' + list.map(function (a) {
          return '<div class="enq__att"><div><p class="enq__att-title">' + esc(a.title) + '</p><p class="enq__att-lines">' + a.lines.slice(0, 3).map(esc).join(" · ") + (a.lines.length > 3 ? " …" : "") + '</p></div><button type="button" class="enq__att-x" data-drop="' + a.type + '" aria-label="Remove ' + esc(a.title) + '">×</button></div>';
        }).join("") : "";
        $$("[data-drop]", host).forEach(function (b) { b.addEventListener("click", function () { Attach.drop(b.getAttribute("data-drop")); renderAttach(); renderReview(); }); });
      }
      function valOf(name) {
        var f = form.elements[name]; if (!f || f.disabled) return "";
        if (f.length && f[0] && (f[0].type === "radio" || f[0].type === "checkbox")) {
          return $$('input[name="' + name + '"]:checked', form).map(function (x) { return x.value; }).join(", ");
        }
        if (f.type === "checkbox") return f.checked ? "Yes" : "";
        return (f.value || "").trim();
      }
      function payload() {
        var p = { topic: TOPICS[current()] || "" };
        Array.prototype.forEach.call(form.elements, function (f) {
          if (!f.name || f.name === "topic" || f.disabled || p[f.name] !== undefined) return;
          var v = valOf(f.name); if (v) p[f.name] = v;
        });
        var a = Attach.all();
        if (a.length) p.attached = a.map(function (x) { return x.title + "\n  " + x.lines.join("\n  "); }).join("\n\n");
        var hot = /this quarter|asap|within a month/i.test((p.timing || "") + (p.date || "")) || a.some(function (x) { return x.score >= 75; });
        p.lead_tag = [TOPICS[current()] ? current() : "", p.people ? p.people + " people" : "", p.timing || "", hot ? "Priority" : "Warm"].filter(Boolean).join(" · ");
        return p;
      }
      function renderReview() {
        var host = $("[data-enq-review]", box); if (!host) return;
        var p = payload();
        var skip = { attached: 1, lead_tag: 1, message: 1 };
        host.innerHTML = '<dl class="enq__dl">' + Object.keys(p).filter(function (k) { return !skip[k]; }).map(function (k) {
          return "<div><dt>" + esc(k.replace(/_/g, " ")) + "</dt><dd>" + esc(p[k]) + "</dd></div>";
        }).join("") + "</dl>";
      }
      function show(n) {
        idx = Math.max(0, Math.min(steps.length - 1, n));
        steps.forEach(function (s, k) { s.hidden = k !== idx; });
        bars.forEach(function (b, k) { b.classList.toggle("is-done", k <= idx); });
        var cnt = $("[data-enq-count]", box); if (cnt) cnt.textContent = "Step " + (idx + 1) + " of " + steps.length;
        if (idx === steps.length - 1) { renderAttach(); renderReview(); }
        var h = $(".enq__h", steps[idx]);
        if (h && n !== 0) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
        if (window.NKScrollTo && n !== 0) window.NKScrollTo(box);
        if (window.NKMotion) window.NKMotion.refresh();
      }
      function validStep() {
        var bad = markInvalid(steps[idx]);
        if (idx === 0 && !current()) { bad = $('input[name="topic"]', form); var oc = $(".opt-cards", steps[idx]); if (oc) oc.classList.add("is-invalid"); }
        var msg = $(".enq__err", steps[idx]);
        if (bad) {
          if (msg) msg.textContent = idx === 0 ? "Choose what you'd like to discuss." : (bad.type === "email" && bad.value ? "Please add a valid email address." : "Please fill in the highlighted field.");
          revealInvalid(bad);
          return false;
        }
        if (msg) msg.textContent = "";
        return true;
      }
      $$("[data-next]", box).forEach(function (b) { b.addEventListener("click", function () { if (validStep()) show(idx + 1); }); });
      $$("[data-prev]", box).forEach(function (b) { b.addEventListener("click", function () { show(idx - 1); }); });
      $$('input[name="topic"]', form).forEach(function (r) {
        r.addEventListener("change", function () { adapt(); saveDraft(); setTimeout(function () { if (idx === 0 && validStep()) show(1); }, reduced ? 0 : 260); });
      });
      form.addEventListener("input", saveDraft);
      clearInvalidOnEdit(form);
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        if (!validStep()) return;
        var p = payload();
        var btn = $("[type=submit]", form); if (btn) btn.disabled = true;
        var subject = "Enquiry: " + (TOPICS[current()] || "Website") + (p.name ? " (" + p.name + ")" : "");
        window.NKSend("enquiry", subject, p).then(function (how) {
          var done = $("[data-enq-done]", box);
          ss.del("nk:draft"); ss.del("nk:attach");
          if (done) {
            $(".enq__inner", box).hidden = true; done.hidden = false;
            var m = $("[data-done-msg]", done);
            if (m) m.textContent = how === "sent" ? (window.SITE_CONFIG.replyPromise || "Thank you. Naomi will be in touch.") : "Your email app should now be open with everything filled in. Press send and Naomi will be in touch.";
            done.setAttribute("tabindex", "-1"); done.focus({ preventScroll: true });
            if (window.NKScrollTo) window.NKScrollTo(box);
          }
        }).catch(function () {
          if (btn) btn.disabled = false;
          if (status) status.textContent = "That didn't go through. Please email " + (window.SITE_CONFIG.email || "naomi@naomiknight.co") + " and Naomi will reply.";
        });
      });
      adapt();
      renderAttach();
      if (current() && q.get("from")) show(1); else show(0);
    });
  }

  /* ==========================================================================
     SIMPLE FORMS: speaking + kindness cards
     ========================================================================== */
  function initSimpleForms(root) {
    $$("form[data-simple-form]", root).forEach(function (form) {
      if (form.dataset.ready) return; form.dataset.ready = "1";
      var kind = form.getAttribute("data-simple-form");
      var status = $(".form-status", form);
      clearInvalidOnEdit(form);
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var bad = markInvalid(form);
        if (bad) {
          if (status) status.textContent = bad.name === "keynote" ? "Please choose a keynote (or “Something custom”)." : (bad.type === "email" && bad.value ? "Please add a valid email address." : "Please fill in the highlighted fields.");
          revealInvalid(bad);
          return;
        }
        var p = {};
        Array.prototype.forEach.call(form.elements, function (f) {
          if (!f.name || f.disabled) return;
          if (f.type === "radio" || f.type === "checkbox") { if (f.checked) p[f.name] = p[f.name] ? p[f.name] + ", " + f.value : f.value; }
          else if (f.value.trim()) p[f.name] = f.value.trim();
        });
        var subject = kind === "speaking" ? "Speaking enquiry" + (p.keynote ? ": " + p.keynote : "") : "Kindness cards sample kit request";
        window.NKSend(kind, subject + (p.name ? " (" + p.name + ")" : ""), p).then(function (how) {
          if (status) status.textContent = how === "sent" ? (window.SITE_CONFIG.replyPromise || "Thank you, Naomi will be in touch.") : "Your email app should now be open with everything filled in. Press send and Naomi will be in touch.";
          if (how === "sent") form.reset();
        }).catch(function () { if (status) status.textContent = "That didn't go through. Please email " + (window.SITE_CONFIG.email || "naomi@naomiknight.co") + "."; });
      });
    });
    /* Kindness card flip */
    $$("[data-kcard]", root).forEach(function (card) {
      var btn = $(".kcard__btn", card);
      if (!btn || btn.dataset.ready) return; btn.dataset.ready = "1";
      btn.addEventListener("click", function () {
        var on = card.classList.toggle("is-flipped");
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      });
    });
    /* "Enquire about this keynote" buttons pre-select the topic */
    $$("[data-pick-keynote]", root).forEach(function (b) {
      b.addEventListener("click", function () {
        var form = $('form[data-simple-form="speaking"]');
        if (!form) return;
        var v = b.getAttribute("data-pick-keynote");
        $$('input[name="keynote"]', form).forEach(function (r) { r.checked = r.value === v; });
        var fs = $('input[name="keynote"]', form); fs = fs && fs.closest(".is-invalid"); if (fs) fs.classList.toggle("is-invalid", false);
      });
    });
  }

  window.NKTools = {
    init: function (root) {
      root = root || document;
      initOuch(root); initScan(root); initBuilder(root); initEnquiry(root); initSimpleForms(root);
    }
  };
})();
