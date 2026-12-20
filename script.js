(function () {
  var root = document.documentElement;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Theme toggle (persisted)
  var toggle = document.getElementById("theme-toggle");
  function current() {
    var t = root.getAttribute("data-theme");
    if (t === "light" || t === "dark") return t;
    return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  function syncLabel() {
    var t = current();
    toggle.setAttribute("aria-label", t === "dark" ? "Switch to light theme" : "Switch to dark theme");
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", t === "dark" ? "#111110" : "#F5F3EE");
  }
  if (!root.getAttribute("data-theme")) root.setAttribute("data-theme", current());
  syncLabel();
  toggle.addEventListener("click", function () {
    var next = current() === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch (e) {}
    syncLabel();
  });

  // Copy email
  var copy = document.getElementById("copy-email");
  var live = document.getElementById("live");
  var timer;
  function done(ok) {
    var label = copy.querySelector(".copy-t");
    label.textContent = ok ? "Copied" : "Copy failed";
    copy.classList.toggle("is-done", ok);
    live.textContent = ok ? "Email copied to clipboard" : "Could not copy email";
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
  copy.addEventListener("click", function () {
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
  document.querySelectorAll('.ledger-rows a[href^="#"], .scale-list a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      var sel = a.getAttribute("href");
      history.replaceState(null, "", sel);
      goTo(sel);
    });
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
})();
