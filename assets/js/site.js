/* ==========================================================================
   Naomi Knight: interface behaviour
   Global (once): smooth scroll, header, menu, cursor, preloader, in-place
   page transitions, notes mode. Per page: initPage(root) wires up <main>;
   it runs on load and again after every in-place page swap.
   ========================================================================== */
(function () {
  "use strict";

  var CFG = window.SITE_CONFIG || {};
  var doc = document.documentElement;
  var body = document.body;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var store = {
    get: function (k) { try { return window.sessionStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { window.sessionStorage.setItem(k, v); } catch (e) { /* storage unavailable */ } },
    del: function (k) { try { window.sessionStorage.removeItem(k); } catch (e) { /* storage unavailable */ } }
  };
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";

  var cleanups = [];
  function onCleanup(fn) { cleanups.push(fn); }
  function runCleanups() { cleanups.splice(0).forEach(function (fn) { try { fn(); } catch (e) { /* ignore */ } }); }
  window.NKSite = { onCleanup: onCleanup };

  /* ---------- Smooth scroll (Lenis) ---------- */
  var lenis = null;
  if (!reduced && window.Lenis && finePointer) {
    lenis = new window.Lenis({ duration: 1.1, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true });
    window.lenis = lenis;
    if (!window.gsap) {
      var raf = function (time) { lenis.raf(time); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }
  function scrollToEl(target) {
    var offset = -90;
    /* Measure from the real scroll position, so a jump Lenis hasn't seen yet (keyboard focus, find-in-page) can't make it stop short */
    if (lenis) lenis.scrollTo(target === document.body ? 0 : target.getBoundingClientRect().top + window.pageYOffset + offset);
    else window.scrollTo({ top: target.getBoundingClientRect().top + window.pageYOffset + offset, behavior: reduced ? "auto" : "smooth" });
  }
  function jumpTop() {
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
    window.scrollTo(0, 0);
  }
  window.NKScrollTo = scrollToEl;

  /* ---------- Booking links ---------- */
  function wireBooking(root) {
    if (!CFG.bookingUrl) return;
    $$("[data-book]", root).forEach(function (el) {
      el.setAttribute("href", CFG.bookingUrl);
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener");
    });
  }
  wireBooking(document);

  /* ---------- Header + mobile bar ---------- */
  var header = $("[data-header]");
  var mbar = $("[data-mbar]");
  var lastY = 0, ticking = false;
  function onScroll() {
    var y = window.pageYOffset || doc.scrollTop;
    if (header) {
      header.classList.toggle("is-solid", y > 30);
      if (!body.classList.contains("menu-open")) header.classList.toggle("is-hidden", y > 260 && y > lastY + 2);
      if (y < lastY - 2) header.classList.remove("is-hidden");
    }
    if (mbar) {
      var nearEnd = (window.innerHeight + y) > (doc.scrollHeight - 140);
      mbar.classList.toggle("is-on", y > window.innerHeight * 0.6 && !nearEnd && !body.classList.contains("no-mbar"));
    }
    lastY = y;
    ticking = false;
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* ---------- Menu ---------- */
  var menu = $("[data-menu]");
  var toggle = $("[data-menu-toggle]");
  var lastFocus = null, keyboardOpen = false;
  document.addEventListener("keydown", function () { keyboardOpen = true; });
  document.addEventListener("pointerdown", function () { keyboardOpen = false; });
  function openMenu() {
    if (!menu) return;
    lastFocus = document.activeElement;
    menu.classList.remove("is-closing");
    body.classList.add("menu-open");
    menu.setAttribute("aria-hidden", "false");
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "Close menu");
    if (lenis) lenis.stop();
    if (keyboardOpen) setTimeout(function () { var f = $(".menu__link", menu); if (f) f.focus(); }, 400);
  }
  function closeMenu(instant) {
    if (!menu || !body.classList.contains("menu-open")) return;
    if (instant) menu.classList.add("no-anim"); else menu.classList.add("is-closing");
    body.classList.remove("menu-open");
    menu.setAttribute("aria-hidden", "true");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Open menu");
    if (lenis) lenis.start();
    if (instant) requestAnimationFrame(function () { requestAnimationFrame(function () { menu.classList.remove("no-anim"); }); });
    else setTimeout(function () { menu.classList.remove("is-closing"); }, 900);
    if (keyboardOpen && lastFocus && lastFocus.focus) lastFocus.focus();
  }
  if (toggle) toggle.addEventListener("click", function () { body.classList.contains("menu-open") ? closeMenu() : openMenu(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });

  /* ---------- Cursor (fine pointers only) ---------- */
  var cursor = $(".cursor");
  if (cursor && finePointer && !reduced) {
    doc.classList.add("has-cursor");
    var label = $(".cursor__label", cursor);
    var mx = -100, my = -100, cx = -100, cy = -100;
    window.addEventListener("mousemove", function (e) { mx = e.clientX; my = e.clientY; }, { passive: true });
    (function loop() {
      cx += (mx - cx) * 0.22; cy += (my - cy) * 0.22;
      cursor.style.transform = "translate3d(" + cx + "px," + cy + "px,0)";
      requestAnimationFrame(loop);
    })();
    document.addEventListener("mouseover", function (e) {
      var t = e.target.closest && e.target.closest("[data-cursor], a, button, input, select, textarea, label");
      var lab = t && t.getAttribute("data-cursor");
      cursor.classList.toggle("is-label", !!lab);
      cursor.classList.toggle("is-link", !!t && !lab);
      cursor.classList.toggle("is-hidden", !!(t && /INPUT|TEXTAREA|SELECT/.test(t.tagName)));
      if (lab) label.textContent = lab;
    });
    document.addEventListener("mouseleave", function () { cursor.style.opacity = "0"; });
    document.addEventListener("mouseenter", function () { cursor.style.opacity = "1"; });
  }

  /* ---------- Preloader: the knight assembles from its patches ---------- */
  var pre = $(".preloader");
  function finishPreloader() {
    store.set("nk:intro", "1");
    document.dispatchEvent(new CustomEvent("site:loaded"));
    if (!pre) return;
    pre.classList.add("is-done");
    setTimeout(function () { if (pre.parentNode) pre.parentNode.removeChild(pre); }, 1300);
  }
  if (pre && !doc.classList.contains("no-preloader")) {
    var slot = $("[data-pre-knight]", pre);
    var src = $(".footer__knight .knight-svg");
    var count = $("[data-pre-count]", pre);
    if (slot && src) slot.appendChild(src.cloneNode(true));
    var patches = slot ? $$(".kp", slot) : [];
    var t0 = performance.now(), DUR = 1900;
    var tick = function (now) {
      var p = Math.min(1, (now - t0) / DUR);
      if (count) count.textContent = String(Math.round(p * 100)).padStart(2, "0");
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    if (window.gsap && patches.length) {
      window.gsap.set(patches, { x: function () { return (Math.random() - .5) * 900; }, y: function () { return (Math.random() - .5) * 900; }, rotate: function () { return (Math.random() - .5) * 160; }, opacity: 0, scale: .6 });
      window.gsap.to(patches, { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1, duration: 1.3, ease: "expo.out", stagger: { each: 0.035, from: "random" }, delay: 0.15 });
      window.gsap.fromTo($$(".preloader__word, .preloader__line", pre), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 1, ease: "expo.out", stagger: 0.1, delay: 0.7 });
    }
    var ready = new Promise(function (r) { if (document.readyState === "complete") r(); else window.addEventListener("load", r, { once: true }); });
    var minTime = new Promise(function (r) { setTimeout(r, DUR + 250); });
    var maxTime = new Promise(function (r) { setTimeout(r, 4200); });
    Promise.race([Promise.all([ready, minTime]), maxTime]).then(finishPreloader);
  } else {
    store.set("nk:intro", "1");
    if (pre && pre.parentNode) pre.parentNode.removeChild(pre);
  }

  /* ==========================================================================
     IN-PLACE PAGE TRANSITIONS
     The browser never loads a new document: the patchwork curtain covers the
     screen, the next page's <main> is fetched and swapped in underneath, then
     the curtain lifts. No document swap = no iPhone toolbar/resize jump.
     ========================================================================== */
  var curtain = $(".curtain");
  var ctTitle = curtain ? $(".curtain__title", curtain) : null;
  var TITLES = window.NK_PAGES || {};
  function titleFor(path) {
    var key = (path.split("/").pop() || "index").replace(/\.html$/, "") || "index";
    return TITLES[key] || "Naomi <em>Knight</em>";
  }
  function resetCurtain() {
    if (!curtain) return;
    curtain.classList.add("no-anim");
    doc.classList.remove("pt-enter", "pt-covered");
    curtain.classList.remove("is-leaving", "is-covering", "is-covered");
    void curtain.offsetHeight;
    requestAnimationFrame(function () { requestAnimationFrame(function () { curtain.classList.remove("no-anim"); }); });
  }
  function liftCurtain() {
    if (!curtain) return;
    doc.classList.remove("pt-covered");
    curtain.classList.add("is-leaving");
    curtain.classList.remove("is-covering", "is-covered");
    setTimeout(function () { resetCurtain(); onScroll(); }, 1300);
  }
  if (curtain && doc.classList.contains("pt-enter")) {
    if (ctTitle) ctTitle.innerHTML = titleFor(location.pathname);
    requestAnimationFrame(function () { requestAnimationFrame(liftCurtain); });
  }

  var pageCache = {};
  function fetchPage(path) {
    if (!pageCache[path]) {
      pageCache[path] = fetch(path, { credentials: "same-origin" }).then(function (r) {
        if (!r.ok && r.status !== 404) throw new Error("HTTP " + r.status);
        return r.text();
      }).catch(function (err) { delete pageCache[path]; throw err; });
    }
    return pageCache[path];
  }
  function isPageLink(url) {
    return url.origin === location.origin && (/\.html$/.test(url.pathname) || /\/$/.test(url.pathname));
  }
  function cover(path) {
    return new Promise(function (resolve) {
      if (ctTitle) ctTitle.innerHTML = titleFor(path);
      curtain.classList.add("is-covering");
      var done = false;
      var fin = function () {
        if (done) return; done = true;
        curtain.classList.add("is-covered"); doc.classList.add("pt-covered");
        setTimeout(resolve, 380);
      };
      var ink = $(".curtain__ink", curtain);
      if (ink) ink.addEventListener("transitionend", function (ev) { if (ev.propertyName === "transform") fin(); }, { once: true });
      setTimeout(fin, 1200);
    });
  }
  var navigating = false;
  function navigate(url, push) {
    if (navigating) return;
    navigating = true;
    closeMenu();
    var path = url.pathname;
    Promise.all([fetchPage(path), cover(path)]).then(function (res) {
      swapPage(res[0], url, push);
      navigating = false;
    }).catch(function () {
      store.set("nk:pt", "1");
      location.href = url.href;
    });
  }
  function swapPage(html, url, push) {
    var next = new DOMParser().parseFromString(html, "text/html");
    var newMain = next.querySelector("main");
    if (!newMain) { location.href = url.href; return; }
    /* A new deploy changed the shell: do a normal load instead */
    var curCss = $('link[href^="assets/css/main.css"]'), nextCss = next.querySelector('link[href^="assets/css/main.css"]');
    if (curCss && nextCss && curCss.getAttribute("href") !== nextCss.getAttribute("href")) { store.set("nk:pt", "1"); location.href = url.href; return; }

    if (window.NKMotion) window.NKMotion.destroy();
    runCleanups();
    closeMenu(true);

    var oldMain = $("main");
    oldMain.replaceWith(document.importNode(newMain, true));
    document.title = next.title;
    ["description", "robots"].forEach(function (n) {
      var a = $('meta[name="' + n + '"]'), b = next.querySelector('meta[name="' + n + '"]');
      if (a && b) a.setAttribute("content", b.getAttribute("content"));
    });
    var canon = $('link[rel="canonical"]'), nCanon = next.querySelector('link[rel="canonical"]');
    if (canon && nCanon) canon.setAttribute("href", nCanon.getAttribute("href"));
    body.setAttribute("data-page", next.body.getAttribute("data-page") || "");
    body.setAttribute("style", next.body.getAttribute("style") || "");
    body.className = next.body.className;
    [".site-header .nav", ".menu__list"].forEach(function (sel) {
      var a = $(sel), b = next.querySelector(sel);
      if (a && b) a.innerHTML = b.innerHTML;
    });
    /* The final CTA is page-specific: swap it too */
    var cta = $(".cta-final"), nCta = next.querySelector(".cta-final");
    if (cta && nCta) cta.replaceWith(document.importNode(nCta, true));

    if (push) history.pushState({ nk: 1 }, "", url.href);
    jumpTop();
    if (header) header.classList.remove("is-hidden");

    var main = $("main");
    wireBooking(main);
    initPage(main);
    if (window.NKMotion) window.NKMotion.init(main, "enter");
    lastY = 0; onScroll();
    if (url.hash) {
      var t = document.getElementById(url.hash.slice(1));
      if (t) setTimeout(function () { scrollToEl(t); }, 1000);
    }
    liftCurtain();
  }

  document.addEventListener("click", function (e) {
    var a = e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (a.target && a.target !== "_self") return;
    if (a.hasAttribute("download")) return;
    var href = a.getAttribute("href");
    if (!href || /^(mailto:|tel:|javascript:)/i.test(href)) return;
    if (href.charAt(0) === "#") {
      if (href.length < 2) return;
      var target = document.getElementById(href.slice(1));
      if (!target) return;
      e.preventDefault();
      closeMenu();
      scrollToEl(target);
      return;
    }
    var url = new URL(a.href, location.href);
    if (!isPageLink(url)) return;
    if (url.pathname === location.pathname && url.search === location.search) {
      e.preventDefault();
      closeMenu();
      if (url.hash) { var t = document.getElementById(url.hash.slice(1)); if (t) scrollToEl(t); }
      else scrollToEl(body);
      return;
    }
    if (!curtain || reduced) return;
    e.preventDefault();
    navigate(url, true);
  });

  if (curtain && !reduced) {
    history.replaceState({ nk: 1 }, "", location.href);
    window.addEventListener("popstate", function () {
      var url = new URL(location.href);
      if (!isPageLink(url)) return;
      navigate(url, false);
    });
  }
  window.addEventListener("pageshow", function (e) { if (e.persisted) { closeMenu(true); resetCurtain(); } });

  function warmPath(path) { if (path !== location.pathname) fetchPage(path).catch(function () {}); }
  var warm = function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a) return;
    var href = a.getAttribute("href");
    if (!href || href.charAt(0) === "#" || /^(mailto:|tel:)/i.test(href) || a.target === "_blank") return;
    var u = new URL(a.href, location.href);
    if (isPageLink(u)) warmPath(u.pathname);
  };
  document.addEventListener("touchstart", warm, { passive: true });
  document.addEventListener("mouseover", warm, { passive: true });
  var idle = window.requestIdleCallback || function (f) { return setTimeout(f, 1800); };
  idle(function () { $$(".site-header .nav a").forEach(function (a) { var u = new URL(a.href, location.href); if (isPageLink(u)) warmPath(u.pathname); }); });

  /* ==========================================================================
     FORMS: one submit pipeline for every form on the site
     ========================================================================== */
  function toLines(obj) {
    return Object.keys(obj).filter(function (k) { return obj[k] !== "" && obj[k] != null; }).map(function (k) {
      var v = obj[k];
      if (Array.isArray(v)) v = v.join(", ");
      return k.replace(/_/g, " ").replace(/^\w/, function (c) { return c.toUpperCase(); }) + ": " + v;
    }).join("\n");
  }
  function send(kind, subject, payload, endpoint) {
    endpoint = endpoint || CFG.formEndpoint;
    var data = Object.assign({ form: kind, page: location.pathname, sent_at: new Date().toISOString(), source: store.get("nk:source") || "direct" }, payload);
    if (endpoint) {
      return fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(data) })
        .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return "sent"; });
    }
    var to = CFG.email || "naomi@naomiknight.co";
    var mail = "mailto:" + to + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(toLines(payload) + "\n\n(Sent from naomiknight.co: " + kind + ")");
    window.location.href = mail;
    return Promise.resolve("mail");
  }
  window.NKSend = send;

  /* First-touch source (UTM or referrer), carried with every enquiry */
  (function () {
    if (store.get("nk:source")) return;
    var q = new URLSearchParams(location.search);
    var src = q.get("utm_source") || q.get("ref");
    if (!src && document.referrer) { try { var h = new URL(document.referrer).hostname; if (h !== location.hostname) src = h; } catch (e) { /* ignore */ } }
    store.set("nk:source", src || "direct");
  })();

  /* ==========================================================================
     NOTES MODE (?notes=1): explains each section for Naomi
     ========================================================================== */
  function initNotes(root) {
    if (!doc.classList.contains("notes-on")) return;
    var tog = $(".notes-toggle");
    if (tog) tog.hidden = false;
    var n = 0;
    $$("[data-note]", root.parentNode || document).forEach(function (sec) {
      if (sec.querySelector(":scope > .note-pin")) return;
      n += 1;
      var pin = document.createElement("aside");
      pin.className = "note-pin";
      pin.innerHTML = "<b>" + n + "</b><span></span>";
      pin.lastChild.textContent = sec.getAttribute("data-note");
      if (getComputedStyle(sec).position === "static") sec.style.position = "relative";
      sec.appendChild(pin);
    });
  }
  document.addEventListener("click", function (e) {
    if (!e.target.closest("[data-notes-off]")) return;
    store.del("nk:notes");
    doc.classList.remove("notes-on");
    $$(".note-pin").forEach(function (p) { p.remove(); });
    var tog = $(".notes-toggle"); if (tog) tog.hidden = true;
  });

  /* ==========================================================================
     PER-PAGE INITIALISATION
     ========================================================================== */
  function initPage(root) {
    /* Magnetic buttons */
    if (finePointer && !reduced) {
      $$("[data-magnetic]", root.parentNode || document).forEach(function (el) {
        if (el.dataset.magDone) return; el.dataset.magDone = "1";
        el.addEventListener("mousemove", function (e) {
          var r = el.getBoundingClientRect();
          el.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * 0.18) + "px," + ((e.clientY - r.top - r.height / 2) * 0.28) + "px)";
        });
        el.addEventListener("mouseleave", function () { el.style.transform = ""; });
      });
    }

    /* Accordions */
    $$("[data-acc]", root).forEach(function (item) {
      var btn = $("[data-acc-btn]", item), panel = $("[data-acc-panel]", item);
      if (!btn || !panel) return;
      btn.addEventListener("click", function () {
        var open = item.classList.toggle("is-open");
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        panel.style.height = open ? panel.scrollHeight + "px" : "0px";
        setTimeout(function () { if (window.NKMotion) window.NKMotion.refresh(); }, 600);
      });
    });

    /* Folding long text ("Read more") */
    $$("[data-fold]", root).forEach(function (fold) {
      var btn = $("[data-fold-btn]", fold), panel = $("[data-fold-panel]", fold);
      if (!btn || !panel) return;
      btn.addEventListener("click", function () {
        var open = fold.classList.toggle("is-open");
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        var lab = $("[data-fold-label]", btn);
        if (lab) lab.textContent = open ? (btn.getAttribute("data-less") || "Show less") : (btn.getAttribute("data-more") || "Read more");
        panel.style.height = open ? panel.scrollHeight + "px" : "0px";
        setTimeout(function () { if (window.NKMotion) window.NKMotion.refresh(); }, 700);
      });
    });

    /* Tabs */
    $$("[data-tabs]", root).forEach(function (tabs) {
      var btns = $$("[role=tab]", tabs), panels = $$("[role=tabpanel]", tabs);
      function show(i) {
        btns.forEach(function (b, k) { b.setAttribute("aria-selected", k === i ? "true" : "false"); b.tabIndex = k === i ? 0 : -1; });
        panels.forEach(function (p, k) { p.hidden = k !== i; });
        if (window.NKMotion) window.NKMotion.refresh();
      }
      btns.forEach(function (b, i) {
        b.addEventListener("click", function () { show(i); });
        b.addEventListener("keydown", function (e) {
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); var n = (i + (e.key === "ArrowRight" ? 1 : -1) + btns.length) % btns.length; show(n); btns[n].focus(); }
        });
      });
    });

    /* Newsletter forms (footer + insights page) */
    $$('form[data-form="newsletter"]', document).forEach(function (form) {
      if (form.dataset.wired) return; form.dataset.wired = "1";
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var status = $(".form-status", form);
        var fd = new FormData(form);
        var email = (fd.get("email") || "").toString().trim();
        if (!form.checkValidity() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          if (status) status.textContent = "Please add your first name and a valid email address.";
          var bad = form.querySelector(":invalid"); if (bad) bad.focus();
          return;
        }
        var payload = { first_name: fd.get("first_name"), last_name: fd.get("last_name") || "", email: email, list: "Fort(k)nightly Insight Report" };
        send("newsletter", "Please add me to the fort(k)nightly Insight Report", payload, CFG.newsletterEndpoint).then(function (how) {
          if (status) status.textContent = how === "sent" ? "Thank you for signing up to the latest musings and thought leadership from Naomi. Enjoy the read!" : "Your email app should now be open with your sign-up ready to send.";
          if (how === "sent") form.reset();
        }).catch(function () { if (status) status.textContent = "That didn't go through. Please email " + (CFG.email || "naomi@naomiknight.co") + "."; });
      });
    });

    if (window.NKTools) window.NKTools.init(root);
    initNotes(root);
  }

  $$("[data-to-top]").forEach(function (a) { a.addEventListener("click", function (e) { e.preventDefault(); scrollToEl(body); }); });

  /* Footer knight: patches lift apart under the cursor */
  var fk = $(".footer__knight");
  if (fk && finePointer && !reduced) {
    var kps = $$(".kp", fk);
    fk.addEventListener("mouseenter", function () { kps.forEach(function (p) { p.style.transform = "translate(" + ((Math.random() - .5) * 60) + "px," + ((Math.random() - .5) * 60) + "px) rotate(" + ((Math.random() - .5) * 24) + "deg)"; }); });
    fk.addEventListener("mouseleave", function () { kps.forEach(function (p) { p.style.transform = ""; }); });
  }

  initPage($("main"));
  window.NKSite.initPage = initPage;
})();
