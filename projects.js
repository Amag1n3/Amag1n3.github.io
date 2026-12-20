/* Interactive models for project deep-dive pages. Illustrative simulations, not live runs. */
(function () {
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, reduce ? Math.min(ms, 40) : ms); }); };
  function logTo(el, text, cls, t) {
    var row = document.createElement("div");
    var a = document.createElement("span"); a.className = "t"; a.textContent = t || "";
    var b = document.createElement("span"); if (cls) b.className = cls; b.textContent = text;
    row.appendChild(a); row.appendChild(b);
    el.appendChild(row);
    while (el.children.length > 40) el.removeChild(el.firstChild);
    el.scrollTop = el.scrollHeight;
  }

  /* ================= tablediff: block/hash diff scanner ================= */
  (function () {
    var root = document.querySelector('[data-viz="tablediff"]');
    if (!root) return;
    var N = 6, R = 4;
    var colA = root.querySelector("#td-a"), colB = root.querySelector("#td-b"), mid = root.querySelector("#td-mid");
    var drill = root.querySelector("#td-drill"), drillBody = root.querySelector("#td-rows"), drillH = root.querySelector("#td-drill-h");
    var log = root.querySelector("#td-log");
    var statBlocks = root.querySelector("#td-stat-blocks"), statRows = root.querySelector("#td-stat-rows");
    var btnRun = root.querySelector("#td-run"), btnPlant = root.querySelector("#td-plant"), btnReset = root.querySelector("#td-reset");
    var A = [], B = [], diffs = [], running = false, planted = 0;

    function h32(s) { var h = 0x811c9dc5; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
    function hex(n) { return ("00000000" + n.toString(16)).slice(-8); }
    // range checksum: count + XOR of row hashes (as tablediff describes)
    function checksum(rows) { var x = 0; rows.forEach(function (r) { if (r) x ^= h32(r.id + "|" + r.v); }); return hex(x); }

    function seed() {
      A = []; B = []; diffs = []; planted = 0;
      for (var b = 0; b < N; b++) {
        var ra = [], rb = [];
        for (var i = 0; i < R; i++) {
          var id = 1000 + b * R + i;
          var v = "v" + ((id * 7919) % 1000);
          ra.push({ id: id, v: v }); rb.push({ id: id, v: v });
        }
        A.push(ra); B.push(rb);
      }
    }
    function block(side, b) {
      var d = document.createElement("div"); d.className = "blk"; d.dataset.b = b;
      d.innerHTML = '<span class="bi">r' + (b + 1) + '</span><span class="bh"></span><span class="bs"></span>';
      return d;
    }
    function render() {
      colA.innerHTML = ""; colB.innerHTML = ""; mid.innerHTML = "";
      for (var b = 0; b < N; b++) {
        var ea = block("a", b), eb = block("b", b);
        ea.querySelector(".bh").textContent = checksum(A[b]);
        eb.querySelector(".bh").textContent = checksum(B[b]);
        ea.querySelector(".bs").textContent = A[b].filter(Boolean).length + " rows";
        eb.querySelector(".bs").textContent = B[b].filter(Boolean).length + " rows";
        colA.appendChild(ea); colB.appendChild(eb);
        var m = document.createElement("span"); m.textContent = "·"; mid.appendChild(m);
      }
      drill.hidden = true; drillBody.innerHTML = "";
      statBlocks.textContent = "—"; statRows.textContent = "—";
    }
    function setBusy(v) { running = v; btnRun.disabled = v; btnPlant.disabled = v; btnReset.disabled = v; }

    async function run() {
      if (running) return;
      setBusy(true);
      render();
      log.innerHTML = "";
      logTo(log, "Pass 1: checksum each key range on both sides (count + XOR of 64-bit row hashes).", "", "p1");
      var mism = [];
      for (var b = 0; b < N; b++) {
        var ea = colA.children[b], eb = colB.children[b], m = mid.children[b];
        ea.classList.add("scan"); eb.classList.add("scan");
        await wait(260);
        var same = checksum(A[b]) === checksum(B[b]);
        ea.classList.remove("scan"); eb.classList.remove("scan");
        ea.classList.add(same ? "ok" : "bad"); eb.classList.add(same ? "ok" : "bad");
        ea.querySelector(".bs").textContent = same ? "match · skip" : "differs";
        eb.querySelector(".bs").textContent = same ? "match · skip" : "differs";
        m.textContent = same ? "=" : "≠"; m.className = same ? "ok" : "bad";
        logTo(log, "range r" + (b + 1) + ": " + checksum(A[b]) + " vs " + checksum(B[b]) + (same ? "  → match, skipped (no rows sent)" : "  → mismatch, bisect"), same ? "ok" : "acc", "r" + (b + 1));
        if (!same) mism.push(b);
        await wait(120);
      }
      // drill down
      var found = [];
      for (var k = 0; k < mism.length; k++) {
        var bi = mism[k];
        await wait(300);
        var ma = {}, mb = {}, ids = [];
        A[bi].forEach(function (r) { if (r) ma[r.id] = r; });
        B[bi].forEach(function (r) { if (r) mb[r.id] = r; });
        Object.keys(ma).concat(Object.keys(mb)).forEach(function (k) { if (ids.indexOf(+k) < 0) ids.push(+k); });
        ids.sort(function (x, y) { return x - y; });
        ids.forEach(function (k) {
          var ra = ma[k], rb = mb[k];
          if (ra && !rb) found.push({ id: k, kind: "missing", a: ra.v, b: "—", range: bi });
          else if (!ra && rb) found.push({ id: k, kind: "extra", a: "—", b: rb.v, range: bi });
          else if (ra.v !== rb.v) found.push({ id: k, kind: "changed", a: ra.v, b: rb.v, range: bi });
        });
        logTo(log, "bisect r" + (bi + 1) + " → compare rows by key inside the range", "", "r" + (bi + 1));
      }
      var mark = { missing: "-", extra: "+", changed: "~" };
      if (found.length) {
        drill.hidden = false;
        drillH.textContent = "Drill-down · rows that differ in " + mism.map(function (x) { return "r" + (x + 1); }).join(", ");
        found.forEach(function (f, i) {
          var tr = document.createElement("tr"); tr.className = "d-" + f.kind; tr.style.setProperty("--i", i);
          tr.innerHTML = '<td class="mk miss">' + mark[f.kind] + " " + f.id + '</td><td>' + f.a + '</td><td>' + f.b + '</td><td>' + f.kind + '</td>';
          drillBody.appendChild(tr);
        });
        logTo(log, found.length + (found.length === 1 ? " row differs: " : " rows differ: ") + found.map(function (f) { return mark[f.kind] + " " + f.id; }).join(", ") + "  → exit 1", "acc", "out");
      } else {
        drill.hidden = false; drillH.textContent = "Drill-down · nothing to drill into";
        drillBody.innerHTML = '<tr><td colspan="4">0 rows differ → exit 0</td></tr>';
        logTo(log, "tables match → exit 0", "ok", "out");
      }
      statBlocks.textContent = (N - mism.length) + " skipped / " + mism.length + " drilled";
      statRows.textContent = found.length + " found / " + planted + " planted";
      setBusy(false);
    }

    function plant() {
      if (running) return;
      // pick a random row not already touched
      var tries = 0, b, i, kind;
      do { b = Math.floor(Math.random() * N); i = Math.floor(Math.random() * R); tries++; }
      while ((!B[b][i] || !A[b][i] || A[b][i].v !== B[b][i].v) && tries < 50);
      if (!B[b][i] || !A[b][i] || A[b][i].v !== B[b][i].v) { seed(); render(); log.innerHTML = ""; logTo(log, "All rows already differ. Reset to a matching pair.", "", "—"); return; }
      kind = ["changed", "missing", "extra"][Math.floor(Math.random() * 3)];
      var id = A[b][i].id;
      if (kind === "changed") B[b][i] = { id: id, v: A[b][i].v + "*" };
      else if (kind === "missing") B[b][i] = null;
      else { // extra: a row that exists only in B
        B[b].push({ id: id + 50000, v: "new" });
        B[b].sort(function (x, y) { return x.id - y.id; });
      }
      planted++;
      render();
      log.innerHTML = "";
      logTo(log, "Planted a " + kind + " row (" + (kind === "extra" ? id + 50000 : id) + ") in range r" + (b + 1) + " of Table B. Press Run diff.", "acc", "plant");
    }

    btnRun.addEventListener("click", run);
    btnPlant.addEventListener("click", plant);
    btnReset.addEventListener("click", function () { if (running) return; seed(); render(); log.innerHTML = ""; logTo(log, "Both tables reset to identical rows.", "", "—"); });
    seed(); render();
    logTo(log, "Both tables start identical. Press Run diff, or plant a difference first.", "", "—");
  })();

  /* ================= whence: pre-edit reason tracker ================= */
  (function () {
    var root = document.querySelector('[data-viz="whence"]');
    if (!root) return;
    var code = root.querySelector("#wh-code");
    var st = root.querySelector("#wh-status"), ci = root.querySelector("#wh-ci"), anchor = root.querySelector("#wh-anchor"), note = root.querySelector("#wh-note");
    var log = root.querySelector("#wh-log");
    var btns = root.querySelectorAll("[data-edit]");
    var runs = 0;

    var head = ['package auth', '', 'import "net/http"'];
    var block = [
      'func writeSession(w http.ResponseWriter, s *Session) {',
      '\thttp.SetCookie(w, cookie("userToken", s.Token))',
      '\thttp.SetCookie(w, cookie("userId", s.UserID))',
      '\thttp.SetCookie(w, cookie("role", s.Role))',
      '}'
    ];
    var changed = [
      'func writeSession(w http.ResponseWriter, s *Session) {',
      '\thttp.SetCookie(w, cookie("session", s.Token))',
      '\thttp.SetCookie(w, cookie("userId", s.UserID))',
      '\thttp.SetCookie(w, cookie("role", s.Role))',
      '}'
    ];
    var tail = ['', 'func readSession(r *http.Request) *Session {', '\t// ...', '}'];
    var inserted = ['// added above: request logging', 'func logRequest(r *http.Request) {', '\t// ...', '}', ''];

    function line(n, text, cls) {
      var d = document.createElement("div"); d.className = "wl" + (cls ? " " + cls : "");
      var a = document.createElement("span"); a.className = "ln"; a.textContent = n;
      var b = document.createElement("span"); b.className = "lc"; b.textContent = text;
      d.appendChild(a); d.appendChild(b); return d;
    }
    function render(kind) {
      code.innerHTML = "";
      var lines = [], start = 0, body = block, cls = "anchor";
      if (kind === "moved") { lines = head.concat(inserted); start = inserted.length; cls = "anchor moved"; }
      else lines = head.slice();
      if (kind === "changed") { body = changed; cls = "anchor changed"; }
      if (kind === "deleted") body = [];
      var n = 1;
      lines.forEach(function (t, i) { code.appendChild(line(n++, t, kind === "moved" && i >= head.length ? "new" : "")); });
      var first = n;
      body.forEach(function (t) { code.appendChild(line(n++, t, cls)); });
      var last = n - 1;
      tail.forEach(function (t) { code.appendChild(line(n++, t, "")); });
      return body.length ? first + "-" + last : null;
    }
    var info = {
      intact:  { s: "INTACT", sc: "ok", ci: "PASS · exit 0", cc: "ok", note: "The recorded block hashes the same and sits where it was recorded. Nothing to report." },
      moved:   { s: "MOVED", sc: "ok", ci: "PASS · exit 0", cc: "ok", note: "Lines were inserted above. The per-line hashes still match, so the anchor followed the block. Position changed, content did not, and the record is still intact." },
      changed: { s: "CHANGED", sc: "acc", ci: "FAIL · exit 1", cc: "bad", note: "Part of the recorded block was rewritten, so its content hash no longer matches. whence check reports the record as damaged; re-point it with whence reanchor if the decision still holds, or retract it deliberately." },
      deleted: { s: "ORPHANED", sc: "bad", ci: "FAIL · exit 1", cc: "bad", note: "The code the record described is gone. An orphaned record claims no line number rather than pointing at the wrong one, and CI fails because the decision lost its anchor." }
    };
    async function apply(kind) {
      btns.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-edit") === kind ? "true" : "false"); });
      var range = render(kind);
      var d = info[kind];
      runs++;
      st.textContent = "checking…"; st.className = "s";
      await wait(320);
      st.textContent = d.s; st.className = "s " + d.sc;
      ci.textContent = d.ci; ci.className = "s " + d.cc;
      anchor.textContent = range ? "session.go:" + range + (kind === "moved" ? " (recorded at 4-8)" : "") : "no line claimed";
      note.textContent = d.note;
      logTo(log, "PreToolUse hook → record shown to the agent before the edit · " + d.s.toLowerCase() + " · fail-open", "", "6.3 ms");
      logTo(log, "whence check → " + d.ci + (d.cc === "bad" ? " · recorded reason damaged" : " · no recorded reason damaged"), d.cc === "bad" ? "bad" : "ok", "ci");
    }
    btns.forEach(function (b) { b.addEventListener("click", function () { apply(b.getAttribute("data-edit")); }); });
    apply("intact");
  })();

  /* ================= Coalesce: circuit breaker + exact cache ================= */
  (function () {
    var root = document.querySelector('[data-viz="coalesce"]');
    if (!root) return;
    var svg = root.querySelector("svg");
    var log = root.querySelector("#cb-log");
    var elState = root.querySelector("#cb-state"), elFail = root.querySelector("#cb-fails"), elProbe = root.querySelector("#cb-probe"), elCache = root.querySelector("#cb-cache");
    var latUp = root.querySelector("#lat-up i"), latUpV = root.querySelector("#lat-up .lv"), latHit = root.querySelector("#lat-hit i"), latHitV = root.querySelector("#lat-hit .lv");
    var THRESH = 3, COOLDOWN = 6000;
    var state = "closed", fails = 0, openedAt = 0, probeInFlight = false, cache = {}, tick = null, clock = 0;

    function node(name) { return svg.querySelector('.st-node[data-s="' + name + '"]'); }
    function setState(next, via) {
      if (via) {
        var e = svg.querySelector('.edge[data-e="' + via + '"]');
        if (e) { e.classList.add("fire"); setTimeout(function () { e.classList.remove("fire"); }, 900); }
      }
      state = next;
      ["closed", "open", "half"].forEach(function (s) { node(s).classList.toggle("on", s === state); });
      elState.textContent = state === "half" ? "HALF-OPEN" : state.toUpperCase();
      elState.className = state === "open" ? "s bad" : state === "half" ? "s acc" : "s ok";
    }
    function refresh() {
      elFail.textContent = fails + " / " + THRESH;
      elCache.textContent = Object.keys(cache).length + " entr" + (Object.keys(cache).length === 1 ? "y" : "ies");
      if (state === "open") {
        var left = Math.max(0, COOLDOWN - (Date.now() - openedAt));
        elProbe.textContent = "half-open in " + (left / 1000).toFixed(1) + " s";
        if (left === 0) { setState("half", "open-half"); logTo(log, "Cooldown elapsed → HALF-OPEN. The next request is the single recovery probe.", "acc", "cb"); }
      } else if (state === "half") elProbe.textContent = probeInFlight ? "probe in flight" : "1 probe allowed";
      else elProbe.textContent = "—";
    }
    tick = setInterval(refresh, 200);

    function fmt(ms) { return ms >= 1000 ? (ms / 1000).toFixed(1) + " s" : ms + " ms"; }
    function showLat(kind) {
      // bars on a log scale from 0.1 ms to 1000 ms
      function w(ms) { return Math.max(2, (Math.log10(ms) + 1) / 4 * 100); }
      if (kind === "hit") { latHit.style.setProperty("--w", w(0.6) + "%"); latHitV.textContent = "0.6 ms"; }
      if (kind === "miss") { latUp.style.setProperty("--w", w(380) + "%"); latUpV.textContent = "380 ms"; }
    }

    async function upstream(label, failing) {
      await wait(520);
      if (failing) return false;
      return true;
    }

    async function send(opts) {
      opts = opts || {};
      var key = opts.repeat ? "q:repeat" : "q:" + (++clock);
      refresh();
      if (cache[key]) {
        showLat("hit");
        logTo(log, "Exact cache HIT for the repeated query → served from cache in 0.6 ms (upstream was 380 ms). Breaker not consulted.", "ok", "cache");
        return;
      }
      if (state === "open") {
        logTo(log, "Breaker OPEN → request fails fast, provider not called. Check cost: 6.3 ns · 0 B/op.", "bad", "6.3 ns");
        return;
      }
      if (state === "half") {
        if (probeInFlight) { logTo(log, "HALF-OPEN with a probe already in flight → this request is not sent.", "acc", "cb"); return; }
        probeInFlight = true; refresh();
        logTo(log, "HALF-OPEN → sending one recovery probe to the provider.", "acc", "probe");
        var okp = await upstream();
        probeInFlight = false;
        if (opts.fail || !okp) { openedAt = Date.now(); setState("open", "half-open"); logTo(log, "Probe failed → back to OPEN.", "bad", "probe"); }
        else { fails = 0; setState("closed", "half-closed"); cache[key] = true; showLat("miss"); logTo(log, "Probe succeeded → CLOSED. Provider healthy again.", "ok", "probe"); }
        refresh();
        return;
      }
      logTo(log, "Breaker CLOSED (check 6.3 ns · 0 B/op) → cache miss → calling provider.", "", "6.3 ns");
      if (opts.bad) {
        await wait(300);
        logTo(log, "Provider returned 400 → fails right away, no retry, failure count unchanged.", "acc", "400");
        return;
      }
      var ok = !opts.fail;
      await upstream("", true);
      if (!ok) {
        fails++;
        logTo(log, "Provider failure " + fails + " / " + THRESH + " (transient 5xx).", "bad", "5xx");
        if (fails >= THRESH) { openedAt = Date.now(); setState("open", "closed-open"); logTo(log, THRESH + " failures → breaker OPEN for " + COOLDOWN / 1000 + " s. Further requests fail fast.", "bad", "cb"); }
      } else {
        fails = 0; cache[key] = true; showLat("miss");
        logTo(log, "Provider answered in 380 ms → response stored in the exact cache.", "ok", "380 ms");
      }
      refresh();
    }

    root.querySelector("#cb-send").addEventListener("click", function () { send({}); });
    root.querySelector("#cb-fail").addEventListener("click", function () { send({ fail: true }); });
    root.querySelector("#cb-bad").addEventListener("click", function () { send({ bad: true }); });
    var repeatBusy = false;
    root.querySelector("#cb-repeat").addEventListener("click", async function () {
      if (repeatBusy) return; repeatBusy = true;
      var key = "q:repeat";
      if (!cache[key]) {
        logTo(log, "Repeated query, first time: not cached.", "", "q");
        await send({ repeat: true });
        if (!cache[key]) { logTo(log, "The query was not served, so nothing was cached. Try again once the breaker is CLOSED.", "acc", "q"); repeatBusy = false; return; }
        await wait(700);
        logTo(log, "Sending the identical query again…", "", "q");
      }
      await send({ repeat: true });
      repeatBusy = false;
    });
    root.querySelector("#cb-reset").addEventListener("click", function () {
      fails = 0; cache = {}; probeInFlight = false; setState("closed");
      latUp.style.setProperty("--w", "0%"); latHit.style.setProperty("--w", "0%"); latUpV.textContent = "—"; latHitV.textContent = "—";
      log.innerHTML = ""; logTo(log, "Reset. Breaker CLOSED, cache empty.", "", "—"); refresh();
    });
    setState("closed"); refresh();
    logTo(log, "Breaker CLOSED. Send requests, inject failures, or repeat a query.", "", "—");
  })();

  /* ================= rate limiter: token bucket vs fixed window ================= */
  (function () {
    var root = document.querySelector('[data-viz="limiter"]');
    if (!root) return;
    var CAP = 10, REFILL_MS = 1000;       // bucket: 10 tokens, +1 per second
    var LIMIT = 6, WINDOW_MS = 10000;     // window: 6 requests per 10 s
    var mode = "both";
    var tb = { tokens: CAP, last: Date.now(), ok: 0, no: 0 };
    var fw = { count: 0, start: Date.now(), ok: 0, no: 0 };
    var panes = { tb: root.querySelector("#rl-tb"), fw: root.querySelector("#rl-fw") };
    var grid = root.querySelector(".rl");

    function refill() {
      var now = Date.now();
      var add = Math.floor((now - tb.last) / REFILL_MS);
      if (add > 0) { tb.tokens = Math.min(CAP, tb.tokens + add); tb.last += add * REFILL_MS; if (tb.tokens === CAP) tb.last = now; }
      if (now - fw.start >= WINDOW_MS) { fw.count = 0; fw.start = now; }
    }
    function renderTokens(usedIdx) {
      var box = panes.tb.querySelector(".tokens");
      if (!box.children.length) for (var i = 0; i < CAP; i++) { var t = document.createElement("span"); t.className = "tok"; box.appendChild(t); }
      for (var j = 0; j < CAP; j++) {
        var el = box.children[j], on = j < tb.tokens;
        if (on && !el.classList.contains("on") && !reduce) { el.classList.remove("fill"); void el.offsetWidth; el.classList.add("fill"); }
        el.classList.toggle("on", on);
      }
      panes.tb.querySelector(".lvl").textContent = tb.tokens + " / " + CAP + " tokens";
      var frac = tb.tokens === CAP ? 0 : (Date.now() - tb.last) / REFILL_MS;
      panes.tb.querySelector(".nxt").textContent = tb.tokens === CAP ? "full" : "next token in " + Math.max(0, (1 - frac)).toFixed(1) + " s";
    }
    function renderWindow() {
      var m = panes.fw.querySelector(".meter");
      if (!m.children.length) for (var i = 0; i < LIMIT; i++) m.appendChild(document.createElement("i"));
      for (var j = 0; j < LIMIT; j++) m.children[j].classList.toggle("on", j < Math.min(fw.count, LIMIT));
      panes.fw.querySelector(".lvl").textContent = Math.min(fw.count, LIMIT) + " / " + LIMIT + " used" + (fw.count > LIMIT ? " · " + (fw.count - LIMIT) + " rejected" : "");
      var left = Math.max(0, WINDOW_MS - (Date.now() - fw.start));
      panes.fw.querySelector(".nxt").textContent = "resets in " + (left / 1000).toFixed(1) + " s";
      panes.fw.querySelector(".track i").style.setProperty("--w", ((WINDOW_MS - left) / WINDOW_MS * 100) + "%");
    }
    function counts() {
      ["tb", "fw"].forEach(function (k) {
        var s = k === "tb" ? tb : fw;
        panes[k].querySelector(".c-ok").textContent = s.ok;
        panes[k].querySelector(".c-no").textContent = s.no;
      });
    }
    function chip(k, ok, n) {
      var box = panes[k].querySelector(".reqs");
      var c = document.createElement("span"); c.className = "rq " + (ok ? "ok" : "no");
      c.textContent = "#" + n + " " + (ok ? "200" : "429");
      box.appendChild(c);
      while (box.children.length > 16) box.removeChild(box.firstChild);
    }
    var seq = 0;
    function allowTB() { refill(); if (tb.tokens > 0) { tb.tokens--; tb.ok++; return true; } tb.no++; return false; }
    function allowFW() { refill(); fw.count++; if (fw.count <= LIMIT) { fw.ok++; return true; } fw.no++; return false; }
    function send(n) {
      for (var i = 0; i < n; i++) {
        seq++;
        if (mode !== "fw") chip("tb", allowTB(), seq);
        if (mode !== "tb") chip("fw", allowFW(), seq);
      }
      renderTokens(); renderWindow(); counts();
    }
    function setMode(m) {
      mode = m;
      root.querySelectorAll("[data-mode]").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-mode") === m ? "true" : "false"); });
      panes.tb.hidden = m === "fw"; panes.fw.hidden = m === "tb";
      grid.style.setProperty("--cols", m === "both" ? 2 : 1);
    }
    root.querySelectorAll("[data-mode]").forEach(function (b) { b.addEventListener("click", function () { setMode(b.getAttribute("data-mode")); }); });
    root.querySelector("#rl-one").addEventListener("click", function () { send(1); });
    root.querySelector("#rl-burst").addEventListener("click", function () { send(8); });
    root.querySelector("#rl-reset").addEventListener("click", function () {
      tb = { tokens: CAP, last: Date.now(), ok: 0, no: 0 }; fw = { count: 0, start: Date.now(), ok: 0, no: 0 }; seq = 0;
      panes.tb.querySelector(".reqs").innerHTML = ""; panes.fw.querySelector(".reqs").innerHTML = "";
      renderTokens(); renderWindow(); counts();
    });
    setInterval(function () { refill(); renderTokens(); renderWindow(); }, 100);
    setMode("both"); renderTokens(); renderWindow(); counts();
  })();
})();
