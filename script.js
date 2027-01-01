/* Amogh Tyagi · Portfolio — Live Migration Story & Interactions */
(function () {
  document.documentElement.classList.add("js");

  var TM = window.TENANTMOVE_DATA || {
    scale: { movedRowsLabel: "1.16M", opsPerSecLabel: "5,600 ops/s", totalMoveLabel: "16,368.2 ms" },
    cutover: { pauseMs: 68.26, pauseLabel: "68.26 ms", lokadbSwitchMs: 1336.24, lokadbSwitchLabel: "1,336 ms", offlineMs: 15768, offlineLabel: "15,768.0 ms", otherP99Label: "2.95 ms", lokadbOtherP99Label: "14.8 ms", failedQueriesLabel: "0", lokadbFailedQueriesLabel: "3,938" },
    verify: { hashMatchLabel: "Full hash passed", orphanRowsLabel: "0 orphans", failedQueriesLabel: "0 failed queries" },
    tables: [
      { name: "organizations" }, { name: "users" }, { name: "accounts" }, { name: "subscriptions" },
      { name: "invoices" }, { name: "invoice_lines" }, { name: "payments" }, { name: "refunds" },
      { name: "ledger_entries" }, { name: "audit_events" }
    ]
  };

  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var live = document.getElementById("live");
  function announce(msg) { if (live) live.textContent = msg; }

  // 1. Hydrate all [data-tm] bindings from window.TENANTMOVE_DATA
  function getPath(obj, path) {
    return path.split(".").reduce(function (acc, k) { return acc && acc[k] !== undefined ? acc[k] : undefined; }, obj);
  }
  document.querySelectorAll("[data-tm]").forEach(function (el) {
    var val = getPath(TM, el.getAttribute("data-tm"));
    if (val !== undefined) el.textContent = String(val);
  });

  // Logarithmic comparison bars: 1 ms is the baseline, offline move is full width.
  var barFills = document.querySelectorAll(".bar-fill[data-bar-pct]");
  if (barFills.length === 3 && TM.cutover && TM.cutover.offlineMs) {
    var maxMs = TM.cutover.offlineMs;
    var pcts = [TM.cutover.pauseMs, TM.cutover.lokadbSwitchMs, maxMs].map(function (ms) {
      return Math.min(100, Math.max(3, Math.log10(Math.max(1, ms)) / Math.log10(maxMs) * 100));
    });
    barFills.forEach(function (el, i) { el.style.setProperty("--pct", pcts[i].toFixed(2) + "%"); });
  }

  function formatPause(ms) {
    return Number(ms).toFixed(2);
  }
  document.querySelectorAll("[data-tm-scale]").forEach(function (el) {
    var path = el.getAttribute("data-tm-scale");
    var ms = getPath(TM, path);
    if (!ms) return;
    var label = getPath(TM, path.replace("Ms", "Label"));
    el.style.setProperty("--x", (Math.log10(ms * 1e6) / 11 * 100).toFixed(1) + "%");
    el.setAttribute("data-v", label);
    var strong = el.querySelector(".pt-l b");
    if (strong) strong.textContent = label;
  });

  // 2. Theme toggle (persisted in localStorage)
  var themeBtn = document.getElementById("theme-toggle");
  var themeMeta = document.querySelector('meta[name="theme-color"]');
  function syncThemeUI() {
    var t = document.documentElement.getAttribute("data-theme") || "light";
    if (themeBtn) themeBtn.setAttribute("aria-label", t === "dark" ? "Switch to light theme" : "Switch to dark theme");
    if (themeMeta) themeMeta.setAttribute("content", t === "dark" ? "#0E0E0D" : "#F4F1EA");
  }
  syncThemeUI();
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var cur = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
      var next = cur === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try { localStorage.setItem("theme", next); } catch (e) {}
      syncThemeUI();
      announce("Switched to " + next + " theme");
    });
  }

  // 3. Smooth in-page navigation WITHOUT adding URL hashes
  document.querySelectorAll("[data-scroll]").forEach(function (el) {
    el.addEventListener("click", function (e) {
      var id = el.getAttribute("data-scroll");
      var target = document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    });
  });

  // 4. Copy email
  var copyBtn = document.getElementById("copy-email");
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var email = copyBtn.getAttribute("data-email") || "amoghtyagi22092005@gmail.com";
      var label = copyBtn.querySelector(".copy-t");
      function done() {
        if (label) label.textContent = "Copied";
        announce("Email copied to clipboard");
        setTimeout(function () { if (label) label.textContent = "Copy email"; }, 1800);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(done).catch(done);
      } else {
        done();
      }
    });
  }

  // 5. Scroll progress rail + Active chapter phase pill
  var railFill = document.getElementById("rail-fill");
  var phasePill = document.getElementById("phase-pill");
  var phaseText = document.getElementById("phase-text");
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".jump a[data-scroll]"));
  var phaseLabels = {
    hero: "STREAMING",
    sync: "SYNCING " + TM.scale.movedRowsLabel,
    cutover: "PAUSED " + TM.cutover.pauseLabel,
    verify: "HASH MATCH",
    systems: "GO SYSTEMS",
    sama: "SAMA EXPERIENCE",
    issues: "ERRATA",
    contact: "READY"
  };

  var scrollTicking = false;
  function updateScrollRail() {
    scrollTicking = false;
    var doc = document.documentElement;
    var maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    var p = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    if (railFill) railFill.style.transform = "scaleX(" + p.toFixed(4) + ")";
  }
  window.addEventListener("scroll", function () {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(updateScrollRail);
    }
  }, { passive: true });
  updateScrollRail();

  var chapters = document.querySelectorAll("[data-chapter]");
  if (chapters.length && "IntersectionObserver" in window) {
    var chObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var ch = entry.target.getAttribute("data-chapter");
        if (phasePill && phaseText && phaseLabels[ch]) {
          phasePill.setAttribute("data-phase", ch);
          phaseText.textContent = phaseLabels[ch];
        }
        navLinks.forEach(function (a) {
          a.classList.toggle("is-current", a.getAttribute("data-scroll") === ch);
        });
      });
    }, { rootMargin: "-30% 0px -55% 0px", threshold: 0 });
    chapters.forEach(function (s) { chObs.observe(s); });
  }

  // 6. Hero Live Migration Canvas (60fps, DPR <= 2, pauses offscreen & when tab hidden)
  var canvas = document.getElementById("migration-canvas");
  var canvasShell = document.getElementById("canvas-shell");
  var stageStateEl = document.getElementById("stage-state");
  var stagePauseEl = document.getElementById("stage-pause-live");
  var packetTip = document.getElementById("packet-tip");
  var ptTable = document.getElementById("pt-table");
  var ptMeta = document.getElementById("pt-meta");
  var phaseBtns = Array.prototype.slice.call(document.querySelectorAll("[data-sim-phase]"));

  var sim = {
    phase: "sync",       // "sync" | "cutover" | "verify"
    cutoverT: 0,         // 0..1 during cutover
    verifyT: 0,          // 0..1 during verify
    visible: true,
    rafId: null,
    lastTime: 0,
    mouseX: -999,
    mouseY: -999,
    hovered: null,
    packets: [],
    otherPackets: [],
    lsn: 0x80001000
  };

  function setSimPhase(nextPhase) {
    sim.phase = nextPhase;
    if (nextPhase === "cutover") {
      sim.cutoverT = 0;
      if (stageStateEl) stageStateEl.textContent = "WRITES PAUSED";
    } else if (nextPhase === "verify") {
      sim.verifyT = 0;
      if (stageStateEl) stageStateEl.textContent = "VERIFYING HASH";
    } else {
      if (stageStateEl) stageStateEl.textContent = "STREAMING";
      if (stagePauseEl) stagePauseEl.textContent = TM.cutover.pauseLabel;
    }
    phaseBtns.forEach(function (b) {
      var active = b.getAttribute("data-sim-phase") === nextPhase;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", active ? "true" : "false");
    });
    if (reduce) drawCanvasFrame(0);
  }

  phaseBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      setSimPhase(btn.getAttribute("data-sim-phase"));
    });
  });

  var heroCutoverBtn = document.getElementById("hero-cutover-btn");
  if (heroCutoverBtn) {
    heroCutoverBtn.addEventListener("click", function () {
      setSimPhase("cutover");
      announce("Triggered live cutover simulation: " + TM.cutover.pauseLabel + " write pause");
    });
  }

  var ctx = canvas ? canvas.getContext("2d") : null;
  var cw = 520, ch = 310;

  function seedPackets() {
    sim.packets = [];
    sim.otherPackets = [];
    var tables = TM.tables || [{ name: "ledger_entries" }];
    for (var i = 0; i < 18; i++) {
      sim.packets.push({
        t: i / 18,
        speed: 0.16 + (i % 4) * 0.025,
        lane: i % 3,
        table: tables[i % tables.length].name,
        lsnOffset: i * 0x40,
        size: 3.2 + (i % 3) * 0.7
      });
    }
    for (var j = 0; j < 10; j++) {
      sim.otherPackets.push({
        t: j / 10,
        speed: 0.24 + (j % 3) * 0.04,
        row: j % 2
      });
    }
  }
  seedPackets();

  function resizeCanvas() {
    if (!canvas || !canvasShell) return;
    var rect = canvasShell.getBoundingClientRect();
    cw = Math.max(280, Math.floor(rect.width));
    ch = Math.max(220, Math.floor(rect.height));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(cw * dpr);
    canvas.height = Math.floor(ch * dpr);
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (reduce) drawCanvasFrame(0);
  }

  function getPalette() {
    var dark = document.documentElement.getAttribute("data-theme") === "dark";
    return {
      bg: dark ? "#0E0E0D" : "#F4F1EA",
      panel: dark ? "#161614" : "#FAF8F3",
      panelBorder: dark ? "rgba(242,239,232,0.22)" : "rgba(18,17,15,0.22)",
      ink: dark ? "#F2EFE8" : "#12110F",
      muted: dark ? "#989388" : "#58534A",
      line: dark ? "rgba(242,239,232,0.12)" : "rgba(18,17,15,0.13)",
      accent: dark ? "#EE5A34" : "#D9441E",
      accentSoft: dark ? "rgba(238,90,52,0.18)" : "rgba(217,68,30,0.14)",
      pass: dark ? "#35C47C" : "#1B7A4A",
      passSoft: dark ? "rgba(53,196,124,0.18)" : "rgba(27,122,74,0.14)",
      warn: dark ? "#E5A530" : "#9E6208"
    };
  }

  function bezierPt(p0x, p0y, c1x, c1y, c2x, c2y, p1x, p1y, t) {
    var u = 1 - t;
    var tt = t * t, uu = u * u, uuu = uu * u, ttt = tt * t;
    return {
      x: uuu * p0x + 3 * uu * t * c1x + 3 * u * tt * c2x + ttt * p1x,
      y: uuu * p0y + 3 * uu * t * c1y + 3 * u * tt * c2y + ttt * p1y
    };
  }

  function drawCanvasFrame(dt) {
    if (!ctx) return;
    var p = getPalette();
    ctx.clearRect(0, 0, cw, ch);

    var padX = Math.max(14, Math.floor(cw * 0.04));
    var boxW = Math.min(168, Math.floor(cw * 0.30));
    var boxH = ch - 46;
    var boxY = 23;
    var srcX = padX;
    var dstX = cw - padX - boxW;
    var midX = (srcX + boxW + dstX) / 2;

    // Advance phase timers
    if (!reduce && dt > 0) {
      if (sim.phase === "cutover") {
        sim.cutoverT = Math.min(1, sim.cutoverT + dt * 0.38);
        var msNow = formatPause(Math.min(1, sim.cutoverT / 0.62) * TM.cutover.pauseMs);
        if (stagePauseEl) stagePauseEl.textContent = msNow + " ms";
        if (sim.cutoverT >= 0.62 && stageStateEl) {
          stageStateEl.textContent = "ROUTED TO TARGET";
        }
        if (sim.cutoverT >= 1) {
          setTimeout(function () {
            if (sim.phase === "cutover") setSimPhase("verify");
          }, 900);
        }
      } else if (sim.phase === "verify") {
        sim.verifyT = Math.min(1, sim.verifyT + dt * 0.55);
        if (sim.verifyT >= 1 && stageStateEl) {
          stageStateEl.textContent = "HASH MATCHED";
        }
      }
    }

    // Draw SOURCE & TARGET database chambers
    function drawChamber(x, title, sub, rowsLabel, accentHighlight) {
      ctx.fillStyle = p.panel;
      ctx.strokeStyle = accentHighlight ? p.pass : p.panelBorder;
      ctx.lineWidth = accentHighlight ? 1.5 : 1;
      ctx.fillRect(x, boxY, boxW, boxH);
      ctx.strokeRect(x + 0.5, boxY + 0.5, boxW - 1, boxH - 1);

      // Header band
      ctx.fillStyle = p.line;
      ctx.fillRect(x + 1, boxY + 1, boxW - 2, 26);
      ctx.fillStyle = p.ink;
      ctx.font = "600 10.5px 'JetBrains Mono', monospace";
      ctx.fillText(title, x + 10, boxY + 17, boxW - 14);

      ctx.fillStyle = p.muted;
      ctx.font = "400 10px 'JetBrains Mono', monospace";
      ctx.fillText(sub, x + 10, boxY + 42, boxW - 14);

      ctx.fillStyle = p.ink;
      ctx.font = "600 13px 'JetBrains Mono', monospace";
      ctx.fillText(rowsLabel, x + 10, boxY + 60, boxW - 14);
    }

    var isVerified = sim.phase === "verify" && (reduce || sim.verifyT >= 0.95);
    drawChamber(srcX, "SOURCE · SHARED", "PostgreSQL", "Multi-tenant", false);
    drawChamber(dstX, "TARGET · DEDICATED", "PostgreSQL", TM.scale.movedRowsLabel + " rows", isVerified);

    // Source tenant blocks inside SOURCE chamber
    var laneTopY = boxY + 76;
    var laneH = 44;
    // tenant_x block
    ctx.fillStyle = p.accentSoft;
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 1;
    ctx.fillRect(srcX + 10, laneTopY, boxW - 20, laneH);
    ctx.strokeRect(srcX + 10.5, laneTopY + 0.5, boxW - 21, laneH - 1);
    ctx.fillStyle = p.accent;
    ctx.font = "600 10px 'JetBrains Mono', monospace";
    ctx.fillText("moving tenant", srcX + 16, laneTopY + 18, boxW - 28);
    ctx.fillStyle = p.ink;
    ctx.font = "400 10px 'JetBrains Mono', monospace";
    ctx.fillText(TM.scale.movedRowsLabel + " rows", srcX + 16, laneTopY + 34, boxW - 28);

    // other tenants block (README: kept reading and writing)
    var otherY = laneTopY + laneH + 14;
    var otherH = boxH - (otherY - boxY) - 12;
    ctx.fillStyle = p.passSoft;
    ctx.strokeStyle = p.pass;
    ctx.fillRect(srcX + 10, otherY, boxW - 20, otherH);
    ctx.strokeRect(srcX + 10.5, otherY + 0.5, boxW - 21, otherH - 1);
    ctx.fillStyle = p.pass;
    ctx.font = "600 10px 'JetBrains Mono', monospace";
    ctx.fillText("other tenants", srcX + 16, otherY + 18, boxW - 28);
    ctx.fillStyle = p.muted;
    ctx.font = "400 9.5px 'JetBrains Mono', monospace";
    ctx.fillText("kept reading & writing", srcX + 16, otherY + 34, boxW - 28);

    // Illustrative local write ticks inside "other tenants"
    sim.otherPackets.forEach(function (op) {
      if (!reduce && dt > 0) op.t = (op.t + op.speed * dt) % 1;
      var ox = srcX + 18 + op.t * (boxW - 36);
      var oy = otherY + 48 + op.row * 14;
      if (oy < otherY + otherH - 8) {
        ctx.fillStyle = p.pass;
        ctx.fillRect(ox, oy, 8, 3);
      }
    });

    // Target tenant_x fill progress inside TARGET chamber
    var fillRatio = sim.phase === "sync" ? 0.84 : 1.0;
    var dstBlockH = boxH - 88;
    ctx.fillStyle = isVerified ? p.passSoft : p.accentSoft;
    ctx.strokeStyle = isVerified ? p.pass : p.accent;
    ctx.fillRect(dstX + 10, laneTopY, boxW - 20, dstBlockH);
    ctx.strokeRect(dstX + 10.5, laneTopY + 0.5, boxW - 21, dstBlockH - 1);

    // Subtle row bars inside target
    var rowCount = 7;
    for (var r = 0; r < rowCount; r++) {
      var ry = laneTopY + 38 + r * 16;
      if (ry > laneTopY + dstBlockH - 14) break;
      var barW = (boxW - 36) * (r < rowCount * fillRatio ? 1 : 0.45);
      ctx.fillStyle = isVerified ? p.pass : p.accent;
      ctx.globalAlpha = 0.24 + (r % 2) * 0.12;
      ctx.fillRect(dstX + 18, ry, barW, 5);
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = isVerified ? p.pass : p.accent;
    ctx.font = "600 10px 'JetBrains Mono', monospace";
    ctx.fillText(isVerified ? "VERIFIED · MATCH" : "moved tenant", dstX + 16, laneTopY + 18, boxW - 28);

    // Draw 3 Bezier conduits between SOURCE and TARGET
    var startX = srcX + boxW;
    var endX = dstX;
    var laneOffsets = [-18, 0, 18];
    var baseY = laneTopY + laneH * 0.5;
    var dstCenterY = laneTopY + dstBlockH * 0.42;

    var isFenced = sim.phase === "cutover" && !reduce && sim.cutoverT < 0.62;
    laneOffsets.forEach(function (off) {
      ctx.beginPath();
      ctx.moveTo(startX, baseY + off * 0.45);
      ctx.bezierCurveTo(
        midX - 24, baseY + off * 1.4,
        midX + 24, dstCenterY + off * 1.4,
        endX, dstCenterY + off * 0.6
      );
      ctx.strokeStyle = isVerified ? p.pass : (isFenced ? p.warn : p.line);
      ctx.lineWidth = isFenced ? 1.5 : 1.25;
      ctx.stroke();
    });

    // Subtle live WAL stream telemetry in the conduit zone during sync
    if (sim.phase === "sync") {
      if (!reduce && dt > 0) sim.lsn = (sim.lsn + Math.round(dt * 420)) >>> 0;
      ctx.save();
      ctx.textAlign = "center";
      ctx.fillStyle = p.muted;
      ctx.font = "600 9.5px 'JetBrains Mono', monospace";
      var gapW = Math.max(40, endX - startX - 12);
      if (cw < 480) {
        ctx.fillText("LIVE LOAD", midX, boxY + 13, gapW);
        ctx.fillText(TM.scale.opsPerSecLabel, midX, boxY + 26, gapW);
        ctx.font = "400 9.5px 'JetBrains Mono', monospace";
        ctx.fillText("illustration", midX, boxY + 39, gapW);
      } else {
        ctx.fillText("LIVE LOAD · " + TM.scale.opsPerSecLabel, midX, boxY + 20, gapW);
        ctx.font = "400 9.5px 'JetBrains Mono', monospace";
        ctx.fillText("sample log position", midX, boxY + 34, gapW);
      }
      ctx.restore();
    }

    // Draw advisory-lock fence gate in the middle during cutover
    if (sim.phase === "cutover") {
      ctx.save();
      ctx.strokeStyle = isFenced ? p.accent : p.pass;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(midX, boxY + 34);
      ctx.lineTo(midX, boxY + boxH - 18);
      ctx.stroke();
      ctx.setLineDash([]);

      // Pill label at top of fence
      var gateText = isFenced ? "PAUSE · " + formatPause(Math.min(1, sim.cutoverT / 0.62) * TM.cutover.pauseMs) + " ms" : "RELEASED · " + TM.cutover.pauseLabel;
      ctx.font = "600 10px 'JetBrains Mono', monospace";
      var tw = ctx.measureText(gateText).width + 14;
      ctx.fillStyle = isFenced ? p.accent : p.pass;
      ctx.fillRect(midX - tw / 2, boxY + 8, tw, 20);
      ctx.fillStyle = "#FAF8F3";
      ctx.fillText(gateText, midX - tw / 2 + 7, boxY + 21);
      ctx.restore();
    }

    // Draw verify scan beam during verify phase
    if (sim.phase === "verify") {
      var scanProgress = reduce ? 1 : sim.verifyT;
      if (scanProgress < 1) {
        var scanY = boxY + 30 + scanProgress * (boxH - 40);
        ctx.fillStyle = p.pass;
        ctx.globalAlpha = 0.25;
        ctx.fillRect(srcX + 1, scanY - 6, boxW - 2, 12);
        ctx.fillRect(dstX + 1, scanY - 6, boxW - 2, 12);
        ctx.globalAlpha = 1;
        ctx.fillRect(srcX + 1, scanY, boxW - 2, 2);
        ctx.fillRect(dstX + 1, scanY, boxW - 2, 2);
      } else {
        var badge = "CHECKSUMS MATCH";
        ctx.font = "600 10px 'JetBrains Mono', monospace";
        var bw = ctx.measureText(badge).width + 16;
        ctx.fillStyle = p.pass;
        ctx.fillRect(midX - bw / 2, boxY + 8, bw, 20);
        ctx.fillStyle = "#FAF8F3";
        ctx.fillText(badge, midX - bw / 2 + 8, boxY + 21);
      }
    }

    // Update & render streaming row packets + hover hit test
    var closest = null;
    var closestDist = 28;
    sim.packets.forEach(function (pkt) {
      if (!reduce && dt > 0) {
        if (isFenced) {
          // Pause packets cleanly behind the advisory lock fence at midX (t ~ 0.45)
          if (pkt.t < 0.42 || pkt.t > 0.56) {
            pkt.t = (pkt.t + pkt.speed * 0.45 * dt) % 1;
          }
        } else {
          pkt.t = (pkt.t + pkt.speed * dt) % 1;
        }
      }
      var off = laneOffsets[pkt.lane];
      var pt = bezierPt(
        startX, baseY + off * 0.45,
        midX - 24, baseY + off * 1.4,
        midX + 24, dstCenterY + off * 1.4,
        endX, dstCenterY + off * 0.6,
        pkt.t
      );
      var dx = pt.x - sim.mouseX;
      var dy = pt.y - sim.mouseY;
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < closestDist) {
        closestDist = dist;
        closest = { pkt: pkt, x: pt.x, y: pt.y };
      }

      // Motion trail along bezier conduit
      for (var tr = 1; tr <= 3; tr++) {
        var tt = pkt.t - tr * 0.022;
        if (tt > 0) {
          var tpt = bezierPt(
            startX, baseY + off * 0.45,
            midX - 24, baseY + off * 1.4,
            midX + 24, dstCenterY + off * 1.4,
            endX, dstCenterY + off * 0.6,
            tt
          );
          ctx.beginPath();
          ctx.arc(tpt.x, tpt.y, Math.max(1.2, pkt.size - tr * 0.65), 0, Math.PI * 2);
          ctx.fillStyle = isVerified ? p.pass : p.accent;
          ctx.globalAlpha = 0.34 - tr * 0.09;
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pkt.size, 0, Math.PI * 2);
      ctx.fillStyle = isVerified ? p.pass : p.accent;
      ctx.fill();
    });

    if (closest) {
      ctx.beginPath();
      ctx.arc(closest.x, closest.y, closest.pkt.size + 4.5, 0, Math.PI * 2);
      ctx.strokeStyle = p.ink;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      if (packetTip && ptTable && ptMeta) {
        packetTip.hidden = false;
        ptTable.textContent = closest.pkt.table;
        var lsnHex = (sim.lsn + closest.pkt.lsnOffset).toString(16).toUpperCase();
        ptMeta.textContent = "simulated row from the moving tenant · sample log position";
      }
    } else if (packetTip) {
      packetTip.hidden = true;
    }
  }

  function loop(now) {
    if (!sim.visible || document.hidden || reduce) {
      sim.rafId = null;
      return;
    }
    var dt = sim.lastTime ? Math.min(0.05, (now - sim.lastTime) / 1000) : 0.016;
    sim.lastTime = now;
    drawCanvasFrame(dt);
    sim.rafId = requestAnimationFrame(loop);
  }

  function startCanvas() {
    if (!canvas || reduce) return;
    if (!sim.rafId && sim.visible && !document.hidden) {
      sim.lastTime = 0;
      sim.rafId = requestAnimationFrame(loop);
    }
  }

  if (canvas) {
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    canvas.addEventListener("mousemove", function (e) {
      var r = canvas.getBoundingClientRect();
      sim.mouseX = e.clientX - r.left;
      sim.mouseY = e.clientY - r.top;
      if (reduce) drawCanvasFrame(0);
    });
    canvas.addEventListener("mouseleave", function () {
      sim.mouseX = -999;
      sim.mouseY = -999;
      if (packetTip) packetTip.hidden = true;
      if (reduce) drawCanvasFrame(0);
    });

    if ("IntersectionObserver" in window) {
      var cObs = new IntersectionObserver(function (entries) {
        sim.visible = entries[0].isIntersecting;
        if (sim.visible) startCanvas();
      }, { threshold: 0.05 });
      cObs.observe(canvas);
    }
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && sim.visible) startCanvas();
    });
    if (typeof MutationObserver !== "undefined") {
      new MutationObserver(function () {
        if (reduce || !sim.rafId) drawCanvasFrame(0);
      }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    }
    if (reduce) {
      drawCanvasFrame(0);
    } else {
      startCanvas();
    }
  }

  // 7. Chapter 01 Schema rows staggered reveal on scroll
  var schemaRows = Array.prototype.slice.call(document.querySelectorAll("#schema-rows .s-row"));
  if (schemaRows.length && !reduce && "IntersectionObserver" in window) {
    schemaRows.forEach(function (r) { r.classList.remove("is-done"); });
    var sObs = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      sObs.disconnect();
      schemaRows.forEach(function (r, idx) {
        setTimeout(function () { r.classList.add("is-done"); }, idx * 55);
      });
    }, { threshold: 0.2 });
    sObs.observe(document.getElementById("schema-rows"));
  }

  // 8. Chapter 02 Cutover Console (live ms counter + scrubber + replay)
  var cc = document.getElementById("cutover-console");
  var ccMs = document.getElementById("cc-ms");
  var ccState = document.getElementById("cc-state");
  var ccPlayhead = document.getElementById("cc-playhead");
  var ccScrub = document.getElementById("cc-scrub");
  var ccScrubPhase = document.getElementById("cc-scrub-phase");
  var laneMovedStatus = document.getElementById("lane-moved-status");
  var replayCutoverBtn = document.getElementById("replay-cutover");
  var ccRaf = null;

  function renderCutoverProgress(pct) {
    var pauseTarget = TM.cutover.pauseMs;
    if (ccPlayhead) ccPlayhead.style.left = pct + "%";
    if (ccScrub) ccScrub.value = String(Math.round(pct));

    if (pct < 36) {
      if (cc) cc.setAttribute("data-state", "syncing");
      if (ccMs) ccMs.textContent = "0";
      if (ccState) ccState.textContent = "COPYING CHANGES FROM SOURCE · READY TO PAUSE";
      if (laneMovedStatus) laneMovedStatus.textContent = "WRITING ON SOURCE · CHANGES BEING COPIED";
      if (ccScrubPhase) ccScrubPhase.textContent = "Pre-cutover sync";
    } else if (pct < 56) {
      var frac = (pct - 36) / 20;
      var ms = formatPause(frac * pauseTarget);
      if (cc) cc.setAttribute("data-state", "fenced");
      if (ccMs) ccMs.textContent = String(ms);
      if (ccState) ccState.textContent = "MOVING TENANT'S WRITES PAUSED · COPYING FINAL CHANGES";
      if (laneMovedStatus) laneMovedStatus.textContent = "PAUSED (" + ms + " ms) · OTHERS KEPT WRITING";
      if (ccScrubPhase) ccScrubPhase.textContent = "t+" + ms + " ms · Fenced";
    } else {
      if (cc) cc.setAttribute("data-state", "released");
      if (ccMs) ccMs.textContent = formatPause(pauseTarget);
      if (ccState) ccState.textContent = "LOCK RELEASED · ROUTING ON TARGET · " + TM.verify.failedQueriesLabel.toUpperCase();
      if (laneMovedStatus) laneMovedStatus.textContent = "TARGET ACTIVE · " + TM.verify.failedQueriesLabel.toUpperCase();
      if (ccScrubPhase) ccScrubPhase.textContent = "t+" + formatPause(pauseTarget) + " ms · Released";
    }
  }

  function playCutoverSequence() {
    if (ccRaf) cancelAnimationFrame(ccRaf);
    if (reduce) {
      renderCutoverProgress(100);
      return;
    }
    var start = performance.now();
    var dur = 2100;
    function step(now) {
      var t = Math.min(1, (now - start) / dur);
      renderCutoverProgress(t * 100);
      if (t < 1) {
        ccRaf = requestAnimationFrame(step);
      } else {
        ccRaf = null;
      }
    }
    ccRaf = requestAnimationFrame(step);
  }

  if (ccScrub) {
    ccScrub.addEventListener("input", function () {
      if (ccRaf) { cancelAnimationFrame(ccRaf); ccRaf = null; }
      renderCutoverProgress(Number(ccScrub.value));
    });
  }
  if (replayCutoverBtn) {
    replayCutoverBtn.addEventListener("click", function () {
      playCutoverSequence();
      announce("Replaying cutover timeline: " + TM.cutover.pauseLabel + " pause");
    });
  }
  if (cc && !reduce && "IntersectionObserver" in window) {
    var ccObs = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      ccObs.disconnect();
      playCutoverSequence();
    }, { threshold: 0.35 });
    ccObs.observe(cc);
  } else {
    renderCutoverProgress(100);
  }

  // 9. Chapter 03 Hash Match Verification Scramble Finale
  var verifyCard = document.getElementById("verify-card");
  var hashSrc = document.getElementById("hash-src");
  var hashDst = document.getElementById("hash-dst");
  var vcStamp = document.getElementById("vc-stamp");
  var vcStampText = document.getElementById("vc-stamp-text");
  var replayVerifyBtn = document.getElementById("replay-verify");
  var FINAL_HASH = "9f4c81e2 3a07d5b1 6c2e940a d18f3b74";
  var HEX = "0123456789abcdef";
  var hashTimer = null;

  function runHashCheck() {
    if (hashTimer) clearInterval(hashTimer);
    if (reduce || !hashSrc || !hashDst) {
      if (hashSrc) hashSrc.textContent = FINAL_HASH;
      if (hashDst) hashDst.textContent = FINAL_HASH;
      return;
    }
    var step = 0;
    var total = FINAL_HASH.length;
    if (vcStamp) vcStamp.classList.add("is-scanning");
    if (vcStampText) vcStampText.textContent = "COMPUTING 128-BIT CHECKSUMS…";

    hashTimer = setInterval(function () {
      step += 2;
      var sOut = "", dOut = "";
      for (var i = 0; i < total; i++) {
        if (FINAL_HASH[i] === " ") { sOut += " "; dOut += " "; continue; }
        if (i < step) {
          sOut += FINAL_HASH[i];
          dOut += FINAL_HASH[i];
        } else {
          sOut += HEX[(i * 7 + step) % 16];
          dOut += HEX[(i * 11 + step + 3) % 16];
        }
      }
      hashSrc.textContent = sOut;
      hashDst.textContent = dOut;
      if (step >= total) {
        clearInterval(hashTimer);
        hashTimer = null;
        hashSrc.textContent = FINAL_HASH;
        hashDst.textContent = FINAL_HASH;
        if (vcStamp) vcStamp.classList.remove("is-scanning");
        if (vcStampText) vcStampText.textContent = "VERIFIED · FULL HASH PASSED";
      }
    }, 38);
  }

  if (replayVerifyBtn) {
    replayVerifyBtn.addEventListener("click", function () {
      runHashCheck();
      announce("Re-running 128-bit checksum verification");
    });
  }
  if (verifyCard && !reduce && "IntersectionObserver" in window) {
    var vObs = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      vObs.disconnect();
      runHashCheck();
    }, { threshold: 0.35 });
    vObs.observe(verifyCard);
  }

  // 10. Errata filter chips
  var chips = document.querySelectorAll(".err-tools .chip");
  var errs = document.querySelectorAll(".err-list .err");
  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      var filter = chip.getAttribute("data-filter");
      chips.forEach(function (c) { c.setAttribute("aria-pressed", c === chip ? "true" : "false"); });
      errs.forEach(function (item) {
        var st = item.getAttribute("data-state");
        item.hidden = filter !== "all" && st !== filter;
      });
    });
  });

  // 11. Latency scale needle readout
  var plot = document.querySelector(".scale-plot");
  if (plot) {
    var pts = plot.querySelectorAll(".pt");
    var needle = plot.querySelector(".needle");
    var roV = document.getElementById("scale-readout");
    var roD = document.getElementById("scale-readout-d");
    function showPt(pt) {
      pts.forEach(function (x) { x.classList.toggle("is-active", x === pt); });
      if (needle) {
        needle.style.left = pt.style.getPropertyValue("--x");
        needle.classList.add("is-on");
      }
      if (roV) roV.textContent = pt.getAttribute("data-v") || "";
      if (roD) roD.textContent = pt.getAttribute("data-d") || "";
    }
    pts.forEach(function (pt) {
      pt.addEventListener("mouseenter", function () { showPt(pt); });
      pt.addEventListener("focus", function () { showPt(pt); });
    });
    if (pts.length) showPt(pts[5] || pts[0]);
  }
})();
