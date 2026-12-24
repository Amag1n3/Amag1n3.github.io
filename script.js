(function () {
  var root = document.documentElement;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Theme toggle (persisted across pages)
  var toggle = document.getElementById("theme-toggle");
  function current() {
    var t = root.getAttribute("data-theme");
    if (t === "light" || t === "dark") return t;
    return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  function syncLabel() {
    if (!toggle) return;
    var t = current();
    toggle.setAttribute("aria-label", t === "dark" ? "Switch to light theme" : "Switch to dark theme");
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", t === "dark" ? "#111110" : "#F5F3EE");
  }
  if (!root.getAttribute("data-theme")) root.setAttribute("data-theme", current());
  syncLabel();
  if (toggle) toggle.addEventListener("click", function () {
    var next = current() === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch (e) {}
    syncLabel();
  });
  // Keep tabs in sync if the theme changes elsewhere
  window.addEventListener("storage", function (e) {
    if (e.key === "theme" && (e.newValue === "light" || e.newValue === "dark")) {
      root.setAttribute("data-theme", e.newValue);
      syncLabel();
    }
  });

  // Copy email
  var copy = document.getElementById("copy-email");
  var live = document.getElementById("live");
  var timer;
  function done(ok) {
    var label = copy.querySelector(".copy-t");
    label.textContent = ok ? "Copied" : "Copy failed";
    copy.classList.toggle("is-done", ok);
    if (live) live.textContent = ok ? "Email copied to clipboard" : "Could not copy email";
    clearTimeout(timer);
    timer = setTimeout(function () { label.textContent = "Copy email"; copy.classList.remove("is-done"); }, 1800);
  }
  function fallback(text) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
    return ok;
  }
  if (copy) copy.addEventListener("click", function () {
    var email = copy.getAttribute("data-email");
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(email).then(function () { done(true); }, function () { done(fallback(email)); });
    } else {
      done(fallback(email));
    }
  });

  // Jump + highlight
  function goTo(sel) {
    var el = document.querySelector(sel);
    if (!el) return;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    el.classList.remove("flash");
    void el.offsetWidth;
    el.classList.add("flash");
    setTimeout(function () { el.classList.remove("flash"); }, 1900);
  }
  // In-page jumps scroll without writing a hash to the URL.
  // href="#..." is kept so the links still work when JS is off; an existing hash on load is left alone.
  function focusTarget(el) {
    if (!el.hasAttribute("tabindex")) {
      el.setAttribute("tabindex", "-1");
      el.addEventListener("blur", function () { el.removeAttribute("tabindex"); }, { once: true });
    }
    try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
  }
  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!a || a.hasAttribute("download") || (a.target && a.target !== "_self")) return;
    var sel = a.getAttribute("href");
    if (sel.length < 2) return;
    var id;
    try { id = decodeURIComponent(sel.slice(1)); } catch (err) { id = sel.slice(1); }
    var el = document.getElementById(id);
    if (!el && id !== "top") return;
    e.preventDefault();
    if (id === "top") {
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      focusTarget(document.body);
      return;
    }
    if (a.closest(".ledger-rows, .scale-list")) goTo(sel);
    else el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    focusTarget(el);
  });
  document.querySelectorAll(".pt[data-href]").forEach(function (b) {
    b.addEventListener("click", function () { goTo(b.getAttribute("data-href")); });
  });

  // Errata filter
  var chips = document.querySelectorAll(".chip[data-filter]");
  var errs = document.querySelectorAll(".err");
  chips.forEach(function (c) {
    c.addEventListener("click", function () {
      var f = c.getAttribute("data-filter");
      chips.forEach(function (x) { x.setAttribute("aria-pressed", x === c ? "true" : "false"); });
      errs.forEach(function (li) {
        li.hidden = !(f === "all" || li.getAttribute("data-state") === f);
      });
    });
  });

  // Scroll reveal (staggered). Only hidden when JS runs and motion is allowed.
  var groups = [
    ".hero-l > *", ".hero .ledger",
    ".sec-h", ".grid2 > .cell", ".scale", ".role-bar",
    ".errata", ".two",
    ".phero .crumb", ".ptitle-l", ".pmeta", ".bstrip",
    ".psec-h", ".viz", ".prose", ".pn"
  ];
  if (!reduce && "IntersectionObserver" in window) {
    var items = [];
    groups.forEach(function (sel) {
      var els = document.querySelectorAll(sel);
      els.forEach(function (el, i) {
        if (el.hasAttribute("data-rv")) return;
        el.setAttribute("data-rv", "");
        // stagger siblings
        var sib = 0;
        if (els.length > 1) sib = Math.min(i, 5);
        el.style.setProperty("--rv-d", (sib * 70) + "ms");
        items.push(el);
      });
    });
    root.classList.add("rv");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
    // Safety: reveal anything left hidden after load (e.g. print, anchors)
    window.addEventListener("beforeprint", function () { items.forEach(function (el) { el.classList.add("in"); }); });
  }

  // Latency scale needle
  var plot = document.querySelector(".scale-plot");
  var needle = plot && plot.querySelector(".needle");
  if (plot && needle) {
    var pts = Array.prototype.slice.call(plot.querySelectorAll(".pt[data-v]"));
    var roV = document.getElementById("scale-readout");
    var roD = document.getElementById("scale-readout-d");
    var tag = needle.querySelector(".needle-tag");
    var active = null, sweepTimers = [], swept = false;
    function xOf(p) { return parseFloat(p.style.getPropertyValue("--x")); }
    function show(p, persist) {
      var x = xOf(p);
      needle.style.setProperty("--nx", x + "%");
      needle.classList.toggle("flip", x > 70);
      needle.classList.add("on");
      tag.textContent = p.getAttribute("data-v");
      if (roV) roV.textContent = p.getAttribute("data-v");
      if (roD) roD.textContent = p.getAttribute("data-d");
      pts.forEach(function (q) { q.classList.toggle("is-active", q === p); });
      if (persist) active = p;
    }
    function rest() {
      if (active) show(active, false);
      else { needle.classList.remove("on"); pts.forEach(function (q) { q.classList.remove("is-active"); }); if (roV) roV.textContent = "hover a point"; if (roD) roD.textContent = "7 measured times on a log scale"; }
    }
    function stopSweep() { sweepTimers.forEach(clearTimeout); sweepTimers = []; }
    pts.forEach(function (p) {
      ["mouseenter", "focus"].forEach(function (ev) { p.addEventListener(ev, function () { stopSweep(); show(p, false); }); });
      ["mouseleave", "blur"].forEach(function (ev) { p.addEventListener(ev, function () { rest(); }); });
      p.addEventListener("click", function () { stopSweep(); show(p, true); });
    });
    function sweep() {
      if (swept) return; swept = true;
      if (reduce) { show(pts[0], true); return; }
      pts.forEach(function (p, i) {
        sweepTimers.push(setTimeout(function () { show(p, false); }, 250 + i * 420));
      });
      sweepTimers.push(setTimeout(function () { if (!active) { active = pts[0]; } rest(); }, 250 + pts.length * 420 + 300));
    }
    if ("IntersectionObserver" in window) {
      var so = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { sweep(); so.disconnect(); } }, { threshold: 0.4 });
      so.observe(plot);
    } else { show(pts[0], true); }
  }

  // Mobile scale list: highlight row on tap
  document.querySelectorAll(".scale-list li").forEach(function (li) {
    li.addEventListener("click", function () {
      document.querySelectorAll(".scale-list li").forEach(function (x) { x.classList.toggle("is-active", x === li); });
    });
  });
})();
