/* ==========================================================================
   Naomi Knight: motion layer (GSAP + ScrollTrigger)
   Page-scoped: NKMotion.init(root, mode) builds a page's animations and
   NKMotion.destroy() tears them down, so pages can be swapped in place.
   Word reveals animate the words themselves (no overflow masks: iOS Safari
   leaves slivers of clipped glyphs).
   ========================================================================== */
(function () {
  "use strict";

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- Split into words (keeps <em>, <br>, <strong>) ---------- */
  function splitWords(el) {
    if (el.dataset.splitDone) return $$(".split-w", el);
    el.dataset.splitDone = "1";
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) frag.appendChild(document.createTextNode(" "));
            else { var s = document.createElement("span"); s.className = "split-w"; s.textContent = p; frag.appendChild(s); }
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1 && child.tagName !== "BR" && !child.classList.contains("split-w") && child.tagName !== "svg") walk(child);
      });
    })(el);
    return $$(".split-w", el);
  }
  function splitStatement(el) {
    if (el.dataset.wordsDone) return;
    el.dataset.wordsDone = "1";
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) frag.appendChild(document.createTextNode(p));
            else { var s = document.createElement("span"); s.className = "w"; s.textContent = p; frag.appendChild(s); }
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1 && child.tagName !== "BR") walk(child);
      });
    })(el);
  }

  /* ---------- Static fallback (no GSAP / reduced motion) ---------- */
  if (!window.gsap || !window.ScrollTrigger || reduced) {
    var staticInit = function (root) {
      root = root || document;
      $$("[data-reveal]", document).forEach(function (el) { el.classList.add("is-in"); });
      $$("[data-strike]", root).forEach(function (el) { el.classList.add("is-struck"); });
      $$(".seam", document).forEach(function (el) { el.classList.add("is-drawn"); });
      $$("[data-bowl]", root).forEach(function (host) {
        if (!window.NKBowl) return;
        var b = window.NKBowl.build(host);
        if (host.hasAttribute("data-bowl-live")) return;
        b.golds.forEach(function (p) { p.style.strokeDashoffset = "0"; });
      });
      $$("[data-kintsugi-pct]", root).forEach(function (el) { el.textContent = "100"; });
    };
    window.NKMotion = { init: staticInit, destroy: function () {}, refresh: function () {} };
    staticInit(document.querySelector("main"));
    return;
  }

  var gsap = window.gsap;
  var ST = window.ScrollTrigger;
  gsap.registerPlugin(ST);
  ST.config({ ignoreMobileResize: true });
  if (window.lenis) {
    window.lenis.on("scroll", ST.update);
    gsap.ticker.add(function (t) { window.lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  var ctx = null, mm = null, tickers = [];

  function wordsIn(words, opts) {
    return gsap.fromTo(words, { yPercent: 70, opacity: 0, rotate: 4 }, Object.assign({ yPercent: 0, opacity: 1, rotate: 0, duration: 0.9, ease: "expo.out", stagger: 0.045, clearProps: "transform" }, opts || {}));
  }

  function init(root, mode) {
    root = root || document.querySelector("main") || document;
    destroy();
    mm = gsap.matchMedia();
    ctx = gsap.context(function () {

      /* ---------- Hero intro (home + inner page heroes) ---------- */
      var heroLines = $$("[data-hero-line]", root);
      var heroSplits = $$(".phero [data-split], .check-hero [data-split]", root);
      var heroBits = $$("[data-hero]", root);
      var portrait = $("[data-hero-portrait]", root);
      var phMedia = $$("[data-hero-media]", root);
      var crack = $$(".hero__crack path", root);
      var lineWords = [];
      heroLines.forEach(function (l) {
        var w = l.querySelector("em") ? [l.querySelector("em")] : splitLetters(l);
        lineWords = lineWords.concat(w);
      });
      var heroWords = [];
      heroSplits.forEach(function (h) { heroWords = heroWords.concat(splitWords(h)); });
      if (lineWords.length) gsap.set(lineWords, { yPercent: 60, opacity: 0, rotate: 6 });
      if (heroWords.length) gsap.set(heroWords, { yPercent: 70, opacity: 0, rotate: 4 });
      if (heroBits.length) gsap.set(heroBits, { opacity: 0, y: 26 });
      if (portrait) gsap.set(portrait, { opacity: 0, y: 60, scale: 1.04 });
      if (phMedia.length) gsap.set(phMedia, { clipPath: "inset(100% 0% 0% 0%)" });

      function playHero() {
        var tl = gsap.timeline({ defaults: { ease: "expo.out" } });
        if (portrait) tl.to(portrait, { opacity: 1, y: 0, scale: 1, duration: 1.6, clearProps: "transform" }, 0.1);
        if (lineWords.length) tl.to(lineWords, { yPercent: 0, opacity: 1, rotate: 0, duration: 1.2, stagger: 0.035, clearProps: "transform" }, 0.05);
        if (heroWords.length) tl.to(heroWords, { yPercent: 0, opacity: 1, rotate: 0, duration: 1.1, stagger: 0.05, clearProps: "transform" }, 0.1);
        if (phMedia.length) tl.to(phMedia, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.5, ease: "expo.inOut", stagger: 0.1, onComplete: function () { phMedia.forEach(function (m) { m.style.clipPath = "none"; }); } }, 0);
        if (heroBits.length) tl.to(heroBits, { opacity: 1, y: 0, duration: 1, stagger: 0.08, clearProps: "transform" }, 0.45);
        if (crack.length) tl.to(crack, { strokeDashoffset: 0, duration: 1.4, ease: "power2.inOut", stagger: 0.25 }, 0.95);
      }
      if (mode === "preloader") document.addEventListener("site:loaded", playHero, { once: true });
      else if (mode === "enter") gsap.delayedCall(0.55, playHero);
      else playHero();

      /* ---------- Split headings on scroll ---------- */
      $$("[data-split]", document).forEach(function (h) {
        if (heroSplits.indexOf(h) > -1) return;
        if (!root.contains(h) && !h.closest(".cta-final")) return;
        var words = splitWords(h);
        gsap.set(words, { yPercent: 70, opacity: 0, rotate: 4 });
        ST.create({ trigger: h, start: "top 92%", once: true, onEnter: function () { wordsIn(words); } });
      });

      /* ---------- Generic reveals ---------- */
      var reveals = $$("[data-reveal]", document).filter(function (el) { return !el.classList.contains("is-in"); });
      if (reveals.length) ST.batch(reveals, {
        start: "top 96%", once: true,
        onEnter: function (batch) {
          batch.forEach(function (el, i) {
            var d = parseFloat(el.getAttribute("data-delay") || 0);
            setTimeout(function () { el.classList.add("is-in"); }, (d * 0.6 + i * 0.05) * 1000);
          });
        }
      });

      /* ---------- Image wipes ---------- */
      $$("[data-clip]", root).forEach(function (el) {
        var img = el.querySelector("img");
        gsap.fromTo(el, { clipPath: "inset(14% 8% 14% 8% round 30px)" }, {
          clipPath: "inset(0% 0% 0% 0% round 0px)", duration: 1.4, ease: "expo.out",
          scrollTrigger: { trigger: el, start: "top 92%", once: true },
          onComplete: function () { el.style.clipPath = ""; }
        });
        if (img) gsap.fromTo(img, { scale: 1.18 }, { scale: 1, duration: 1.8, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 92%", once: true } });
      });

      /* ---------- Statement lights up word by word ---------- */
      $$("[data-words]", root).forEach(function (el) {
        splitStatement(el);
        gsap.to($$(".w", el), { opacity: 1, ease: "none", stagger: 0.1, scrollTrigger: { trigger: el, start: "top 82%", end: "bottom 50%", scrub: 0.5 } });
      });

      /* ---------- Counters ---------- */
      $$("[data-count]", root).forEach(function (el) {
        var end = parseFloat(el.getAttribute("data-count")), obj = { v: 0 };
        ST.create({ trigger: el, start: "top 92%", once: true, onEnter: function () {
          gsap.fromTo(obj, { v: 0 }, { v: end, duration: 1.8, ease: "power3.out", onUpdate: function () { el.textContent = Math.round(obj.v); } });
        } });
      });

      /* ---------- Strike-throughs + seams ---------- */
      $$("[data-strike]", root).forEach(function (el) {
        ST.create({ trigger: el, start: "top 80%", once: true, onEnter: function () { el.classList.add("is-struck"); } });
      });
      $$(".seam", document).forEach(function (s) {
        if (!root.contains(s) && !s.closest(".cta-final")) return;
        ST.create({ trigger: s, start: "top 92%", once: true, onEnter: function () { s.classList.add("is-drawn"); } });
      });

      /* ---------- Parallax ---------- */
      mm.add("(min-width: 900px)", function () {
        $$("[data-speed]", root).forEach(function (el) {
          var sp = parseFloat(el.getAttribute("data-speed"));
          gsap.fromTo(el, { yPercent: -sp * 10 }, { yPercent: sp * 10, ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
        });
        if (portrait) gsap.to(portrait, { yPercent: 6, ease: "none", scrollTrigger: { trigger: portrait.closest("section"), start: "top top", end: "bottom top", scrub: true } });
      });

      /* ---------- Bowls (non-interactive): gold seams draw in ---------- */
      $$("[data-bowl]", root).forEach(function (host) {
        if (!window.NKBowl || host.hasAttribute("data-bowl-live") || host.hasAttribute("data-bowl-shatter")) return;
        var b = window.NKBowl.build(host);
        var tl = gsap.timeline({ scrollTrigger: { trigger: host, start: "top 85%", once: true } });
        tl.fromTo(b.cracks, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.9, ease: "power2.out", stagger: 0.08 });
        tl.fromTo(b.golds, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.6, ease: "power2.inOut", stagger: 0.12 }, 0.6);
      });
      $$("[data-bowl-live]", root).forEach(function (host) { if (window.NKBowl) window.NKBowl.build(host); });

      /* ---------- Kintsugi: shards come back together, seams turn gold ---------- */
      var kin = $("[data-kintsugi]", root);
      if (kin && window.NKBowl) {
        var host = $("[data-bowl-shatter]", kin);
        var bowl = window.NKBowl.build(host);
        var pct = $("[data-kintsugi-pct]", kin);
        var from = $(".kintsugi__from", kin), to = $(".kintsugi__to", kin);
        var build = function (pin) {
          var tl = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: pin ? $(".kintsugi__pin", kin) : host, start: pin ? "top top" : "top 85%", end: pin ? "+=120%" : "bottom 40%",
              scrub: 0.6, pin: pin ? $(".kintsugi__pin", kin) : false, anticipatePin: 1, invalidateOnRefresh: true,
              onUpdate: function (self) { if (pct) pct.textContent = Math.round(self.progress * 100); }
            }
          });
          bowl.shards.forEach(function (s) {
            tl.fromTo(s.g, { x: s.dx * 64, y: s.dy * 64, rotate: s.rot, transformOrigin: "200px 200px" }, { x: 0, y: 0, rotate: 0, duration: 0.55 }, 0);
          });
          tl.fromTo(bowl.golds, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.4, stagger: 0.04 }, 0.5);
          if (from && to) {
            tl.fromTo(from, { opacity: 1 }, { opacity: 0.45, duration: 0.3 }, 0.5);
            tl.fromTo(to, { opacity: 0.25, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.3, transformOrigin: "left center" }, 0.6);
          }
          return tl;
        };
        mm.add("(min-width: 900px)", function () { build(true); });
        mm.add("(max-width: 899px)", function () { build(false); });
      }

      /* ---------- Pinned sideways chapters (desktop) ---------- */
      var hs = $("[data-hscroll]", root);
      if (hs) mm.add("(min-width: 1025px)", function () {
        var pin = $(".hs__pin", hs), track = $(".hs__track", hs), bar = $(".hs__bar i", hs);
        var dist = function () { return Math.max(0, track.scrollWidth - window.innerWidth); };
        gsap.to(track, {
          x: function () { return -dist(); }, ease: "none",
          scrollTrigger: { trigger: pin, start: "top top", end: function () { return "+=" + dist(); }, pin: true, scrub: 0.7, invalidateOnRefresh: true, anticipatePin: 1,
            onUpdate: function (self) { if (bar) bar.style.transform = "scaleX(" + self.progress + ")"; } }
        });
      });

      /* ---------- Stacking cards recede (desktop) ---------- */
      var stack = $$("[data-stack] > *", root);
      if (stack.length) mm.add("(min-width: 1025px)", function () {
        stack.forEach(function (card, i) {
          var nx = stack[i + 1]; if (!nx) return;
          gsap.fromTo(card, { scale: 1, "--dim": 0 }, { scale: 0.93, "--dim": 0.07, ease: "none", scrollTrigger: { trigger: nx, start: "top 85%", end: "top 25%", scrub: true } });
        });
      });

      /* ---------- Timeline fill ---------- */
      $$("[data-timeline]", root).forEach(function (tl) {
        var fill = $(".timeline__fill", tl);
        if (fill) gsap.fromTo(fill, { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: { trigger: tl, start: "top 70%", end: "bottom 60%", scrub: true } });
      });

      /* ---------- Staggered groups ---------- */
      $$("[data-stagger]", root).forEach(function (group) {
        gsap.fromTo(Array.prototype.slice.call(group.children), { y: 48, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: "expo.out", stagger: 0.07, clearProps: "transform", scrollTrigger: { trigger: group, start: "top 94%", once: true } });
      });

      /* ---------- Marquees that react to scroll speed ---------- */
      $$("[data-marquee]", root).forEach(function (m) {
        var track = $(".marquee__track", m);
        if (!track || track.dataset.cloned) return;
        track.dataset.cloned = "1";
        var orig = Array.prototype.slice.call(track.children);
        for (var c = 0; c < 2; c++) orig.forEach(function (n) { var k = n.cloneNode(true); k.setAttribute("aria-hidden", "true"); track.appendChild(k); });
        var dir = parseFloat(m.getAttribute("data-dir") || 1), x = 0, boost = 0, w = 0;
        var measure = function () { w = track.scrollWidth / 3; };
        measure();
        var vel = ST.create({ trigger: m, start: "top bottom", end: "bottom top", onUpdate: function (self) { boost = Math.min(8, Math.abs(self.getVelocity()) / 300); } });
        var tick = function () {
          if (!w) measure();
          boost *= 0.94;
          x -= (0.6 + boost) * dir;
          if (dir > 0 && x <= -w) x += w;
          if (dir < 0 && x >= 0) x -= w;
          track.style.transform = "translate3d(" + x + "px,0,0)";
        };
        if (dir < 0) x = -w;
        gsap.ticker.add(tick);
        window.addEventListener("resize", measure);
        tickers.push(function () { gsap.ticker.remove(tick); window.removeEventListener("resize", measure); vel.kill(); track.style.transform = ""; });
      });
    }, root);

    ST.refresh();
  }

  function splitLetters(el) {
    if (el.dataset.lettersDone) return $$(".hl", el);
    el.dataset.lettersDone = "1";
    var txt = el.textContent; el.textContent = "";
    txt.split("").forEach(function (ch) { var s = document.createElement("span"); s.className = "hl"; s.textContent = ch; s.style.display = "inline-block"; el.appendChild(s); });
    return $$(".hl", el);
  }

  function destroy() {
    tickers.splice(0).forEach(function (fn) { try { fn(); } catch (e) { /* ignore */ } });
    if (mm) { mm.revert(); mm = null; }
    if (ctx) { ctx.revert(); ctx = null; }
  }

  /* ---------- Footer wordmark + knight: re-arms on every visit ---------- */
  var mark = $("[data-footer-mark]");
  if (mark) {
    var letters = $$(".fw", mark), patches = $$(".footer__knight .kp", mark);
    var played = false;
    var setOff = function () {
      gsap.set(letters, { yPercent: 70, opacity: 0, rotate: 5 });
      gsap.set(patches, { x: function () { return (Math.random() - .5) * 240; }, y: function () { return 120 + Math.random() * 200; }, rotate: function () { return (Math.random() - .5) * 90; }, opacity: 0 });
    };
    var play = function () {
      if (played) return; played = true;
      gsap.to(letters, { yPercent: 0, opacity: 1, rotate: 0, duration: 1.3, ease: "expo.out", stagger: 0.12 });
      gsap.to(patches, { x: 0, y: 0, rotate: 0, opacity: 1, duration: 1.2, ease: "expo.out", stagger: { each: 0.03, from: "random" }, clearProps: "transform" });
    };
    setOff();
    ST.create({ trigger: mark, start: "top 95%", onEnter: play, onLeaveBack: function () { played = false; setOff(); } });
  }

  function refresh() { ST.refresh(); }
  window.NKMotion = { init: init, destroy: destroy, refresh: refresh };

  var html = document.documentElement;
  var firstMode = ($(".preloader") && !html.classList.contains("no-preloader")) ? "preloader" : (html.classList.contains("pt-enter") ? "enter" : "now");
  init(document.querySelector("main"), firstMode);
  window.addEventListener("load", refresh);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
  var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(refresh, 250); });
})();
