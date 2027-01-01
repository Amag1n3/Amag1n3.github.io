/* Amogh Tyagi — Portfolio Round 2 (motion-v2)
 * Zero external JS dependencies · 60fps · prefers-reduced-motion safe
 */
(function () {
  "use strict";

  var D = window.TENANTMOVE_DATA || {};
  var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia && window.matchMedia("(pointer: fine)").matches;
  var root = document.documentElement;

  if (reducedMotion) root.classList.remove("js-motion");

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function getByPath(obj, path) {
    return path.split(".").reduce(function (acc, k) { return acc && acc[k] !== undefined ? acc[k] : undefined; }, obj);
  }

  /* ---------- 1. Hydrate real numbers from TENANTMOVE_DATA ---------- */
  $$("[data-tm]").forEach(function (el) {
    var val = getByPath(D, el.getAttribute("data-tm"));
    if (val !== undefined && val !== null) el.textContent = String(val);
  });

  /* ---------- 2. Theme Toggle ---------- */
  var themeBtn = $("#theme-toggle");
  function setTheme(t) {
    root.setAttribute("data-theme", t);
    try { localStorage.setItem("theme", t); } catch (e) {}
    if (themeBtn) themeBtn.setAttribute("aria-label", t === "dark" ? "Switch to light theme" : "Switch to dark theme");
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", t === "dark" ? "#11100E" : "#F4F1EA");
  }
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var cur = root.getAttribute("data-theme") === "dark" ? "dark" : "light";
      setTheme(cur === "dark" ? "light" : "dark");
    });
  }

  /* ---------- 3. Copy Email ---------- */
  var copyBtn = $("#copy-email");
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var email = copyBtn.getAttribute("data-email") || "amoghtyagi22092005@gmail.com";
      var label = $(".copy-t", copyBtn);
      function done() {
        if (label) label.textContent = "Copied!";
        var live = $("#live");
        if (live) live.textContent = "Email address copied to clipboard.";
        setTimeout(function () { if (label) label.textContent = "Copy email"; }, 1800);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(done).catch(done);
      } else {
        done();
      }
    });
  }

  /* ---------- 4. Hash-free Smooth Scroll & Progress Rail ---------- */
  function smoothScrollToY(targetY) {
    window.scrollTo({ top: Math.max(0, targetY), behavior: reducedMotion ? "auto" : "smooth" });
  }

  $$("[data-scroll]").forEach(function (link) {
    link.addEventListener("click", function (e) {
      var id = link.getAttribute("data-scroll");
      if (!id) return;
      if (id === "top") {
        e.preventDefault();
        smoothScrollToY(0);
        return;
      }
      var target = document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      var bar = $("#site-bar");
      var offset = (bar ? bar.offsetHeight : 56) + 8;
      var y = target.getBoundingClientRect().top + window.scrollY - offset;
      smoothScrollToY(y);
    });
  });

  /* Top reading rail + active nav highlight */
  var railFill = $("#rail-fill");
  var navLinks = $$(".jump a[data-scroll]");
  var chapters = $$("[data-chapter]");
  function updateRail() {
    var maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    var p = clamp(window.scrollY / maxScroll, 0, 1);
    if (railFill) railFill.style.transform = "scaleX(" + p.toFixed(4) + ")";
    if (chapters.length && navLinks.length) {
      var mid = window.scrollY + window.innerHeight * 0.35;
      var activeId = chapters[0].id;
      for (var i = 0; i < chapters.length; i++) {
        if (chapters[i].offsetTop <= mid) activeId = chapters[i].id;
      }
      navLinks.forEach(function (a) {
        a.classList.toggle("is-active", a.getAttribute("data-scroll") === activeId);
      });
    }
  }
  window.addEventListener("scroll", updateRail, { passive: true });
  window.addEventListener("resize", updateRail, { passive: true });
  updateRail();

  /* ---------- 6. Split-Text Headline Reveals ---------- */
  if (!reducedMotion) {
    $$("[data-split-reveal]").forEach(function (h) {
      var nodes = Array.prototype.slice.call(h.childNodes);
      var idx = 0;
      h.innerHTML = "";
      nodes.forEach(function (node) {
        if (node.nodeType === 3) {
          node.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              h.appendChild(document.createTextNode(part));
            } else {
              var outer = document.createElement("span");
              outer.className = "sr-word";
              var inner = document.createElement("span");
              inner.textContent = part;
              inner.style.transitionDelay = (idx * 38) + "ms";
              idx++;
              outer.appendChild(inner);
              h.appendChild(outer);
            }
          });
        } else if (node.nodeType === 1) {
          var clone = node.cloneNode(false);
          node.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              clone.appendChild(document.createTextNode(part));
            } else {
              var outer = document.createElement("span");
              outer.className = "sr-word";
              var inner = document.createElement("span");
              inner.textContent = part;
              inner.style.transitionDelay = (idx * 38) + "ms";
              idx++;
              outer.appendChild(inner);
              clone.appendChild(outer);
            }
          });
          h.appendChild(clone);
        }
      });
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { h.classList.add("is-in"); });
      });
    });
  }

  /* ---------- 7. Section Clip-Path Reveals & Numeric Count-Ups ---------- */
  var revealEls = $$("[data-reveal]");
  if (!reducedMotion && "IntersectionObserver" in window && revealEls.length) {
    var revIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revIO.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach(function (el) { revIO.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
  }

  var countEls = $$("[data-count]");
  if (!reducedMotion && "IntersectionObserver" in window && countEls.length) {
    var cntIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        cntIO.unobserve(el);
        var target = parseFloat(el.getAttribute("data-count"));
        var dec = parseInt(el.getAttribute("data-decimals") || "0", 10);
        var suffix = el.getAttribute("data-suffix") || "";
        var dur = 900;
        var t0 = performance.now();
        function step(now) {
          var p = clamp((now - t0) / dur, 0, 1);
          var e = 1 - Math.pow(1 - p, 3);
          el.textContent = (target * e).toFixed(dec) + suffix;
          if (p < 1) requestAnimationFrame(step);
          else el.textContent = target.toFixed(dec) + suffix;
        }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.35 });
    countEls.forEach(function (el) { cntIO.observe(el); });
  }

  /* ---------- 8. Magnetic Buttons & Card Spotlight Sheen (Desktop fine pointer) ---------- */
  if (!reducedMotion && finePointer) {
    $$(".magnetic").forEach(function (btn) {
      btn.addEventListener("pointermove", function (e) {
        var r = btn.getBoundingClientRect();
        var dx = ((e.clientX - r.left) / r.width - 0.5) * 10;
        var dy = ((e.clientY - r.top) / r.height - 0.5) * 8;
        btn.style.transform = "translate3d(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px,0)";
      });
      btn.addEventListener("pointerleave", function () {
        btn.style.transform = "";
      });
    });

    $$(".pcard").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%");
        card.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100).toFixed(1) + "%");
      });
    });
  }

  /* ---------- 9. Scroll-Velocity Stack Marquee ---------- */
  var marqueeTrack = $("#marquee-track");
  if (marqueeTrack && !reducedMotion) {
    var mX = 0;
    var mVel = 0;
    var mLastY = window.scrollY;
    var mHover = false;
    var mVisible = true;
    var mRaf = 0;
    var mLastT = performance.now();

    marqueeTrack.parentElement.addEventListener("pointerenter", function () { mHover = true; });
    marqueeTrack.parentElement.addEventListener("pointerleave", function () { mHover = false; });

    window.addEventListener("scroll", function () {
      var dy = Math.abs(window.scrollY - mLastY);
      mLastY = window.scrollY;
      mVel = Math.min(mVel + dy * 0.14, 18);
    }, { passive: true });

    function marqueeTick(now) {
      var dt = Math.min((now - mLastT) / 1000, 0.05);
      mLastT = now;
      if (!mHover && !document.hidden) {
        var halfW = marqueeTrack.scrollWidth / 2;
        if (halfW > 0) {
          var speed = 44 + mVel * 18;
          mX -= speed * dt;
          if (mX <= -halfW) mX += halfW;
          marqueeTrack.style.transform = "translate3d(" + mX.toFixed(1) + "px,0,0)";
        }
      }
      mVel *= 0.92;
      mRaf = mVisible ? requestAnimationFrame(marqueeTick) : 0;
    }

    if ("IntersectionObserver" in window) {
      var mIO = new IntersectionObserver(function (entries) {
        mVisible = entries[0].isIntersecting;
        if (mVisible && !mRaf) { mLastT = performance.now(); mRaf = requestAnimationFrame(marqueeTick); }
      });
      mIO.observe(marqueeTrack.parentElement);
    } else {
      mRaf = requestAnimationFrame(marqueeTick);
    }
  }

  /* ---------- 10. Hero Auto-Cycling Migration Simulation ---------- */
  var canvas = $("#migration-canvas");
  var canvasShell = $("#canvas-shell");
  if (canvas && canvasShell) {
    var pauseTarget = (D.cutover && D.cutover.pauseMs) || 68.26;
    var stageStateEl = $("#stage-state");
    var stageSubEl = $("#stage-sub");
    var hudModeEl = $("#hud-mode");
    var hudTimerEl = $("#hud-timer");
    var tabs = $$(".stage-tab");
    var heroCutBtn = $("#hero-cutover-btn");

    var STAGES = [
      { id: "sync", dur: 4600 },
      { id: "cutover", dur: 5200 },
      { id: "verify", dur: 4400 }
    ];

    function setTabUI(stageId, pct) {
      tabs.forEach(function (btn) {
        var active = btn.getAttribute("data-stage") === stageId;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", active ? "true" : "false");
        var bar = $(".tab-bar", btn);
        if (bar) bar.style.transform = "scaleX(" + (active ? clamp(pct, 0, 1).toFixed(3) : "0") + ")";
      });
    }

    if (reducedMotion) {
      // Static resolved state
      if (stageStateEl) stageStateEl.textContent = "VERIFIED · " + pauseTarget.toFixed(2) + " ms";
      if (hudModeEl) hudModeEl.textContent = "STATIC";
      if (hudTimerEl) hudTimerEl.textContent = pauseTarget.toFixed(2) + " ms";
      setTabUI("verify", 1);
      canvasShell.classList.add("is-static");
    } else {
      canvasShell.classList.add("is-live");
      var ctx = canvas.getContext("2d");
      var cW = 540, cH = 260, dpr = 1;
      var stageIdx = 0;
      var stageStart = performance.now();
      var autoMode = true;
      var idleTimer = null;
      var inView = true;
      var rafId = 0;
      var lastT = performance.now();
      var ptr = { x: -999, y: -999, on: false };

      // Row packets (moving tenant = orange, other tenants = green)
      var movedPkts = Array.from({ length: 22 }, function (_, i) {
        return { t: i / 22, lane: (i % 3) - 1, speed: 0.24 + (i % 5) * 0.035, sz: 2.6 + (i % 3) * 0.6 };
      });
      var otherPkts = Array.from({ length: 14 }, function (_, i) {
        return { t: i / 14, lane: (i % 2) ? 1 : -1, speed: 0.34 + (i % 4) * 0.03 };
      });

      function resizeCanvas() {
        var r = canvasShell.getBoundingClientRect();
        cW = Math.max(260, Math.round(r.width));
        cH = Math.max(220, Math.round(r.height));
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(cW * dpr);
        canvas.height = Math.round(cH * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      resizeCanvas();
      if ("ResizeObserver" in window) {
        new ResizeObserver(resizeCanvas).observe(canvasShell);
      } else {
        window.addEventListener("resize", resizeCanvas, { passive: true });
      }

      if (finePointer) {
        canvasShell.addEventListener("pointermove", function (e) {
          var r = canvasShell.getBoundingClientRect();
          ptr.x = e.clientX - r.left;
          ptr.y = e.clientY - r.top;
          ptr.on = true;
        });
        canvasShell.addEventListener("pointerleave", function () { ptr.on = false; });
      }

      function enterStage(idx, isManual) {
        stageIdx = idx;
        stageStart = performance.now();
        if (isManual) {
          autoMode = false;
          if (hudModeEl) hudModeEl.textContent = "MANUAL";
          clearTimeout(idleTimer);
          idleTimer = setTimeout(function () {
            autoMode = true;
            stageStart = performance.now();
            if (hudModeEl) hudModeEl.textContent = "AUTO-CYCLE";
          }, 8000);
        }
      }

      tabs.forEach(function (btn, i) {
        btn.addEventListener("click", function () { enterStage(i, true); });
      });
      if (heroCutBtn) {
        heroCutBtn.addEventListener("click", function () {
          enterStage(1, true);
          var heroEl = $("#hero");
          if (heroEl && window.scrollY > heroEl.offsetHeight * 0.6) smoothScrollToY(0);
        });
      }

      function palette() {
        var dark = root.getAttribute("data-theme") === "dark";
        return {
          bg: dark ? "#161513" : "#ECE7DC",
          grid: dark ? "rgba(255,255,255,0.045)" : "rgba(20,20,18,0.055)",
          nodeBg: dark ? "#1F1D1A" : "#FAF8F3",
          nodeBorder: dark ? "rgba(255,255,255,0.14)" : "rgba(20,20,18,0.16)",
          ink: dark ? "#F2EEE6" : "#181715",
          muted: dark ? "#A59E92" : "#645E54",
          accent: "#D9441E",
          accentSoft: dark ? "rgba(217,68,30,0.22)" : "rgba(217,68,30,0.15)",
          ok: dark ? "#38B27A" : "#1C7C54",
          okSoft: dark ? "rgba(56,178,122,0.22)" : "rgba(28,124,84,0.14)"
        };
      }

      function drawRoundRect(x, y, w, h, r) {
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h);
      }

      function drawFrame(now) {
        var dt = Math.min((now - lastT) / 1000, 0.05);
        lastT = now;

        var st = STAGES[stageIdx];
        var elapsed = now - stageStart;
        var prog = clamp(elapsed / st.dur, 0, 1);

        if (autoMode && elapsed >= st.dur) {
          stageIdx = (stageIdx + 1) % STAGES.length;
          stageStart = now;
          st = STAGES[stageIdx];
          prog = 0;
        }

        setTabUI(st.id, autoMode ? prog : 1);

        var pal = palette();
        ctx.clearRect(0, 0, cW, cH);

        // Subtle grid
        ctx.strokeStyle = pal.grid;
        ctx.lineWidth = 1;
        for (var gx = 24; gx < cW; gx += 28) {
          ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, cH); ctx.stroke();
        }
        for (var gy = 24; gy < cH; gy += 28) {
          ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(cW, gy); ctx.stroke();
        }

        var pad = cW < 360 ? 12 : 20;
        var nodeW = clamp(cW * 0.25, 86, 126);
        var nodeH = 74;
        var srcX = pad;
        var dstX = cW - pad - nodeW;
        var topY = cH * 0.34 - nodeH / 2;
        var pipeX1 = srcX + nodeW;
        var pipeX2 = dstX;
        var pipeY = topY + nodeH * 0.5;
        var otherY = cH * 0.78;

        // Cutover phase sub-states: 0..0.20 pre-lock, 0.20..0.58 write pause (0->68.26ms), 0.58..1.0 routing flipped & resumed
        var cutPaused = st.id === "cutover" && prog >= 0.18 && prog < 0.56;
        var cutFlipped = (st.id === "cutover" && prog >= 0.56) || st.id === "verify";
        var cutTimerMs = 0;
        if (st.id === "sync") {
          cutTimerMs = 0;
          if (stageStateEl) stageStateEl.textContent = "STREAMING · 5,600 ops/s";
          if (stageSubEl) stageSubEl.textContent = "Backfilling 1.16M rows across 10 tables";
          if (hudTimerEl) hudTimerEl.textContent = "SYNC " + Math.round(prog * 100) + "%";
        } else if (st.id === "cutover") {
          if (prog < 0.18) {
            cutTimerMs = 0;
            if (stageStateEl) stageStateEl.textContent = "DRAINING FINAL CHANGES";
            if (stageSubEl) stageSubEl.textContent = "Preparing to pause the moving tenant";
            if (hudTimerEl) hudTimerEl.textContent = "0.00 ms";
          } else if (prog < 0.56) {
            var pPause = (prog - 0.18) / 0.38;
            cutTimerMs = pauseTarget * (1 - Math.pow(1 - pPause, 2));
            if (stageStateEl) stageStateEl.textContent = "WRITES PAUSED · " + cutTimerMs.toFixed(2) + " ms";
            if (stageSubEl) stageSubEl.textContent = "One tenant locked · others still writing";
            if (hudTimerEl) hudTimerEl.textContent = cutTimerMs.toFixed(2) + " ms";
          } else {
            cutTimerMs = pauseTarget;
            if (stageStateEl) stageStateEl.textContent = "ROUTING ON TARGET · 68.26 ms";
            if (stageSubEl) stageSubEl.textContent = "Unlocked · 0 failed · 2.95 ms other p99";
            if (hudTimerEl) hudTimerEl.textContent = pauseTarget.toFixed(2) + " ms";
          }
        } else {
          cutTimerMs = pauseTarget;
          var vPct = Math.round(clamp(prog / 0.65, 0, 1) * 100);
          if (stageStateEl) stageStateEl.textContent = prog < 0.65 ? "HASHING 10 TABLES · " + vPct + "%" : "VERIFIED · FULL HASH PASSED";
          if (stageSubEl) stageSubEl.textContent = prog < 0.65 ? "Comparing 128-bit source/target checksums" : "Full hash passed · 0 orphans · 0 failed";
          if (hudTimerEl) hudTimerEl.textContent = prog < 0.65 ? "VERIFY " + vPct + "%" : "0 ORPHANS";
        }

        // Main migration pipe
        ctx.strokeStyle = cutPaused ? pal.accent : (cutFlipped ? pal.ok : pal.nodeBorder);
        ctx.lineWidth = cutPaused ? 2.5 : 1.5;
        ctx.setLineDash(cutPaused ? [5, 5] : []);
        ctx.beginPath();
        ctx.moveTo(pipeX1, pipeY);
        ctx.lineTo(pipeX2, pipeY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Other tenants steady lane
        ctx.strokeStyle = pal.okSoft;
        ctx.lineWidth = 14;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(pad + 6, otherY);
        ctx.lineTo(cW - pad - 6, otherY);
        ctx.stroke();
        ctx.lineCap = "butt";

        // Update & draw other tenants packets (NEVER pause!)
        ctx.fillStyle = pal.ok;
        for (var j = 0; j < otherPkts.length; j++) {
          var op = otherPkts[j];
          op.t = (op.t + op.speed * dt) % 1;
          var ox = lerp(pad + 12, cW - pad - 12, op.t);
          var oy = otherY + op.lane * 2.5;
          ctx.beginPath();
          ctx.arc(ox, oy, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.font = "600 9.5px 'JetBrains Mono', monospace";
        ctx.fillStyle = pal.ok;
        ctx.textAlign = "left";
        ctx.fillText("OTHER TENANTS · 2.95 ms p99 · 0 FAILED", pad + 4, otherY - 13);

        // Update & draw moved-tenant packets
        for (var i = 0; i < movedPkts.length; i++) {
          var mp = movedPkts[i];
          var speedMult = cutPaused ? 0.04 : (st.id === "verify" ? 0.35 : 1);
          mp.t = (mp.t + mp.speed * speedMult * dt) % 1;
          var px = lerp(pipeX1 + 6, pipeX2 - 6, mp.t);
          var py = pipeY + mp.lane * 11 + Math.sin(now * 0.004 + i) * 2.5;

          // Pointer field deflection
          if (ptr.on) {
            var ddx = px - ptr.x;
            var ddy = py - ptr.y;
            var dist = Math.hypot(ddx, ddy);
            if (dist < 76 && dist > 1) {
              var push = (1 - dist / 76) * 14;
              px += (ddx / dist) * push;
              py += (ddy / dist) * push;
            }
          }

          ctx.fillStyle = st.id === "verify" ? pal.ok : (cutFlipped ? pal.ok : pal.accent);
          ctx.globalAlpha = cutPaused ? 0.45 : 0.92;
          ctx.beginPath();
          ctx.arc(px, py, mp.sz, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Cutover lock barrier pulse
        if (cutPaused) {
          var midX = (pipeX1 + pipeX2) * 0.5;
          var pulse = 0.5 + 0.5 * Math.sin(now * 0.014);
          ctx.strokeStyle = pal.accent;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(midX, pipeY - 26);
          ctx.lineTo(midX, pipeY + 26);
          ctx.stroke();

          ctx.fillStyle = pal.accentSoft;
          ctx.beginPath();
          ctx.arc(midX, pipeY, 18 + pulse * 8, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = pal.accent;
          ctx.font = "600 10px 'JetBrains Mono', monospace";
          ctx.textAlign = "center";
          ctx.fillText("LOCK · " + cutTimerMs.toFixed(2) + " ms", cW / 2, topY + nodeH + 27);
        } else if (st.id === "cutover" && cutFlipped) {
          var midX2 = (pipeX1 + pipeX2) * 0.5;
          ctx.fillStyle = pal.ok;
          ctx.font = "600 10px 'JetBrains Mono', monospace";
          ctx.textAlign = "center";
          ctx.fillText("ROUTING → TARGET · " + pauseTarget.toFixed(2) + " ms", cW / 2, topY + nodeH + 27);
        } else if (st.id === "verify") {
          var scanP = clamp(prog / 0.65, 0, 1);
          var scanY = lerp(topY + 4, topY + nodeH - 4, scanP);
          ctx.strokeStyle = pal.ok;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(srcX + 4, scanY); ctx.lineTo(srcX + nodeW - 4, scanY);
          ctx.moveTo(dstX + 4, scanY); ctx.lineTo(dstX + nodeW - 4, scanY);
          ctx.stroke();

          var midX3 = (pipeX1 + pipeX2) * 0.5;
          ctx.fillStyle = pal.ok;
          ctx.font = "600 10px 'JetBrains Mono', monospace";
          ctx.textAlign = "center";
          ctx.fillText(prog < 0.65 ? "128-BIT HASH CHECK" : "FULL HASH PASSED ✓", cW / 2, topY + nodeH + 27);
        }

        // Source & Target DB nodes
        function drawNode(x, tag, title, sub, highlight) {
          drawRoundRect(x, topY, nodeW, nodeH, 6);
          ctx.fillStyle = pal.nodeBg;
          ctx.fill();
          ctx.strokeStyle = highlight || pal.nodeBorder;
          ctx.lineWidth = highlight ? 1.8 : 1.1;
          ctx.stroke();

          ctx.textAlign = "left";
          ctx.font = "600 9px 'JetBrains Mono', monospace";
          ctx.fillStyle = highlight || pal.muted;
          ctx.fillText(tag, x + 10, topY + 20);

          ctx.font = "600 13px 'Inter', sans-serif";
          ctx.fillStyle = pal.ink;
          ctx.fillText(title, x + 10, topY + 42);

          ctx.font = "500 9.5px 'JetBrains Mono', monospace";
          ctx.fillStyle = pal.muted;
          ctx.fillText(sub, x + 10, topY + 60);
        }

        drawNode(srcX, "SOURCE · SHARED", "Multi-tenant", cutFlipped ? "others active" : "1.16M + others", cutPaused ? pal.accent : null);
        drawNode(dstX, "TARGET · NEW", "Dedicated DB", st.id === "verify" ? "hash matched" : (cutFlipped ? "writes live" : "backfilling"), (cutFlipped || st.id === "verify") ? pal.ok : null);

        // Subtle pointer reticle on desktop
        if (ptr.on) {
          ctx.strokeStyle = pal.accentSoft;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(ptr.x, ptr.y, 18, 0, Math.PI * 2);
          ctx.stroke();
        }

        rafId = (inView && !document.hidden) ? requestAnimationFrame(drawFrame) : 0;
      }

      function startHeroLoop() {
        if (!rafId && inView && !document.hidden) {
          lastT = performance.now();
          rafId = requestAnimationFrame(drawFrame);
        }
      }

      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (entries) {
          inView = entries[0].isIntersecting;
          if (inView) startHeroLoop();
          else if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
        }, { threshold: 0.05 }).observe(canvasShell);
      }
      document.addEventListener("visibilitychange", function () {
        if (!document.hidden && inView) startHeroLoop();
        else if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      });

      startHeroLoop();
    }
  }

  /* ---------- 11. Pinned Scroll-Scrubbed Story (#story) ---------- */
  var storyTrack = $("#story");
  if (storyTrack) {
    var beatCards = $$("[data-beat-card]", storyTrack);
    var beatPanels = $$("[data-beat-panel]", storyTrack);
    var beatPills = $$(".story-pill", storyTrack);
    var storyProgFill = $("#story-prog-fill");
    var svTables = $$("#sv-tables .sv-t i");
    var svStreamPct = $("#sv-stream-pct");
    var svCutMs = $("#sv-cut-ms");
    var svCutBadge = $("#sv-cut-badge");
    var svLaneState = $("#sv-lane-state");
    var svPlayhead = $("#sv-playhead");
    var svBars = $$(".sv-bar-t i", storyTrack);
    var pauseVal = (D.cutover && D.cutover.pauseMs) || 68.26;
    var activeBeat = -1;

    var beatPairs = $$("[data-beat-pair]", storyTrack);
    var pillsBox = $(".story-pills", storyTrack);
    var lastStacked = null;
    function isStacked() { return reducedMotion || window.innerWidth <= 860; }

    function setStoryBeat(idx) {
      if (idx === activeBeat) return;
      activeBeat = idx;
      beatCards.forEach(function (el, i) { el.classList.toggle("is-active", i === idx); });
      beatPanels.forEach(function (el, i) { el.classList.toggle("is-active", i === idx); });
      beatPills.forEach(function (el, i) {
        el.classList.toggle("is-active", i === idx);
        if (isStacked()) el.removeAttribute("aria-selected");
        else el.setAttribute("aria-selected", i === idx ? "true" : "false");
      });
      beatPairs.forEach(function (el, i) {
        el.classList.toggle("is-active", i === idx);
        el.inert = !isStacked() && i !== idx;
      });
    }

    function applyStoryProgress(p) {
      if (storyProgFill) storyProgFill.style.transform = "scaleX(" + p.toFixed(4) + ")";

      var idx = Math.min(3, Math.floor(p * 4));
      setStoryBeat(idx);

      // Beat 0: scrub 10 tables fill
      var b0 = clamp(p / 0.18, 0, 1);
      if (svStreamPct) svStreamPct.textContent = Math.round(b0 * 100) + "%";
      svTables.forEach(function (bar, i) {
        var tP = clamp((b0 * 10 - i * 0.72) / 2.2, 0, 1);
        bar.style.transform = "scaleX(" + tP.toFixed(3) + ")";
      });

      // Beat 1: scrub cutover timer & playhead
      var b1 = clamp((p - 0.25) / 0.18, 0, 1);
      var playP = b1;
      if (svPlayhead) svPlayhead.style.left = (playP * 100).toFixed(1) + "%";
      if (b1 < 0.34) {
        if (svCutMs) svCutMs.textContent = "0.00";
        if (svCutBadge) { svCutBadge.textContent = "SOURCE ACTIVE"; svCutBadge.className = "sv-badge"; }
        if (svLaneState) svLaneState.textContent = "Writing to original DB";
      } else if (b1 < 0.62) {
        var fp = (b1 - 0.34) / 0.28;
        if (svCutMs) svCutMs.textContent = (pauseVal * fp).toFixed(2);
        if (svCutBadge) { svCutBadge.textContent = "LOCKED · PAUSING"; svCutBadge.className = "sv-badge is-warn"; }
        if (svLaneState) svLaneState.textContent = "Moved tenant paused · draining";
      } else {
        if (svCutMs) svCutMs.textContent = pauseVal.toFixed(2);
        if (svCutBadge) { svCutBadge.textContent = "LOCK RELEASED"; svCutBadge.className = "sv-badge sv-badge-ok"; }
        if (svLaneState) svLaneState.textContent = "Target active · 0 failed";
      }

      // Beat 2: scrub comparison bars
      var b2 = clamp((p - 0.50) / 0.12, 0, 1);
      svBars.forEach(function (bar) {
        bar.style.transform = "scaleX(" + (0.15 + 0.85 * b2).toFixed(3) + ")";
      });
    }

    var storyDue = 0;

    var stackObserver = null;
    if (!reducedMotion && "IntersectionObserver" in window) {
      stackObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting || entry.boundingClientRect.top < 0) {
            entry.target.classList.remove("story-pending");
            stackObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.01 });
    }

    function onStoryScroll() {
      var stacked = isStacked();
      if (stacked !== lastStacked) {
        lastStacked = stacked;
        activeBeat = -1;
        storyTrack.classList.toggle("is-stacked", stacked);
        if (stacked) {
          pillsBox.removeAttribute("role");
        } else {
          pillsBox.setAttribute("role", "tablist");
        }
        beatPairs.forEach(function (el) {
          el.classList.remove("story-pending");
          if (stackObserver) stackObserver.unobserve(el);
          if (stacked && stackObserver && el.getBoundingClientRect().top > window.innerHeight) {
            el.classList.add("story-pending");
            stackObserver.observe(el);
          }
        });
        if (stacked) {
          applyStoryProgress(1);
          setStoryBeat(0);
        }
      }

      if (stacked) {
        var bar = $("#site-bar");
        var line = (bar ? bar.offsetHeight : 56) + 100;
        var current = 0;
        beatPairs.forEach(function (el, i) {
          if (el.getBoundingClientRect().top <= line) current = i;
          if (el.classList.contains("story-pending") && el.getBoundingClientRect().bottom < 0) {
            el.classList.remove("story-pending");
          }
        });
        setStoryBeat(current);
        return;
      }
      var rect = storyTrack.getBoundingClientRect();
      var stickyH = $(".story-sticky", storyTrack).offsetHeight;
      var storyTopOffset = parseFloat(getComputedStyle($(".story-sticky", storyTrack)).top) || 0;
      var travel = Math.max(1, storyTrack.offsetHeight - stickyH);
      var p = clamp((-rect.top + storyTopOffset) / travel, 0, 1);
      applyStoryProgress(p);
    }

    function reqStoryScroll() {
      if (!storyDue) {
        storyDue = requestAnimationFrame(function () { storyDue = 0; onStoryScroll(); });
      }
    }

    beatPills.forEach(function (pill, i) {
      pill.addEventListener("click", function () {
        if (isStacked()) {
          var target = beatPairs[i];
          target.classList.remove("story-pending");
          var bar = $("#site-bar");
          var offset = (bar ? bar.offsetHeight : 56) + 12;
          var targetY = 0;
          for (var node = target; node; node = node.offsetParent) targetY += node.offsetTop;
          smoothScrollToY(targetY - offset);
          return;
        }
        var stickyH = $(".story-sticky", storyTrack).offsetHeight;
        var storyTopOffset = parseFloat(getComputedStyle($(".story-sticky", storyTrack)).top) || 0;
        var travel = Math.max(1, storyTrack.offsetHeight - stickyH);
        var topY = storyTrack.getBoundingClientRect().top + window.scrollY - storyTopOffset + travel * (i + 0.8) / 4;
        smoothScrollToY(topY);
      });
    });

    window.addEventListener("scroll", reqStoryScroll, { passive: true });
    window.addEventListener("resize", reqStoryScroll, { passive: true });
    onStoryScroll();
  }

  /* ---------- 12. Cutover Console (/tenantmove/) ---------- */
  var ccConsole = $("#cutover-console");
  if (ccConsole) {
    var ccMs = $("#cc-ms");
    var ccState = $("#cc-state");
    var ccMoved = $("#lane-moved-status");
    var ccPlayhead = $("#cc-playhead");
    var ccScrub = $("#cc-scrub");
    var ccPhase = $("#cc-scrub-phase");
    var ccReplay = $("#replay-cutover");
    var pauseMs = (D.cutover && D.cutover.pauseMs) || 68.26;
    var ccRaf = 0;

    function renderCutover(pct) {
      var p = clamp(pct, 0, 100);
      if (ccScrub) ccScrub.value = String(Math.round(p));
      if (ccPlayhead) ccPlayhead.style.left = p + "%";
      if (p < 36) {
        if (ccMs) ccMs.textContent = "0.00";
        if (ccState) ccState.textContent = "PRE-CUTOVER · STREAMING TO TARGET";
        if (ccMoved) ccMoved.textContent = "ORIGINAL DB ACTIVE";
        if (ccPhase) ccPhase.textContent = "t-0 ms · Backfill tail";
      } else if (p < 56) {
        var frac = (p - 36) / 20;
        var ms = (pauseMs * frac).toFixed(2);
        if (ccMs) ccMs.textContent = ms;
        if (ccState) ccState.textContent = "WRITE LOCK HELD · DRAINING & FLIPPING";
        if (ccMoved) ccMoved.textContent = "WRITES PAUSED (" + ms + " ms)";
        if (ccPhase) ccPhase.textContent = "t+" + ms + " ms · Paused";
      } else {
        if (ccMs) ccMs.textContent = pauseMs.toFixed(2);
        if (ccState) ccState.textContent = "LOCK RELEASED · ROUTING ON TARGET · 0 FAILED QUERIES";
        if (ccMoved) ccMoved.textContent = "TARGET ACTIVE · 0 FAILED QUERIES";
        if (ccPhase) ccPhase.textContent = "t+" + pauseMs.toFixed(2) + " ms · Released";
      }
    }

    function playCutover() {
      if (ccRaf) cancelAnimationFrame(ccRaf);
      if (reducedMotion) { renderCutover(100); return; }
      var t0 = performance.now();
      var dur = 2400;
      function step(now) {
        var p = clamp((now - t0) / dur, 0, 1) * 100;
        renderCutover(p);
        if (p < 100) ccRaf = requestAnimationFrame(step);
        else ccRaf = 0;
      }
      ccRaf = requestAnimationFrame(step);
    }

    if (ccScrub) {
      ccScrub.addEventListener("input", function () {
        if (ccRaf) { cancelAnimationFrame(ccRaf); ccRaf = 0; }
        renderCutover(parseFloat(ccScrub.value));
      });
    }
    if (ccReplay) ccReplay.addEventListener("click", playCutover);
    renderCutover(100);
  }

  /* ---------- 13. Real Animated 10-Table Verify Panel (/tenantmove/) ---------- */
  var verifyCard = $("#verify-card");
  var vrunList = $("#vrun-list");
  if (verifyCard && vrunList) {
    var replayVerify = $("#replay-verify");
    var vcStamp = $("#vc-stamp");
    var vcStampText = $("#vc-stamp-text");
    var vrunProgLabel = $("#vrun-progress-label");
    var vrunRunId = $("#vrun-run-id");
    var vrunOverallFill = $("#vrun-overall-fill");
    var hashSrcEl = $("#hash-src");
    var hashDstEl = $("#hash-dst");
    var vRows = $$(".vrun-row", vrunList);
    var runCount = 1;
    var verifyTimers = [];
    var verifyRafs = [];

    function randomHex(bytes) {
      var arr = new Uint8Array(bytes);
      if (window.crypto && window.crypto.getRandomValues) {
        window.crypto.getRandomValues(arr);
      } else {
        for (var i = 0; i < bytes; i++) arr[i] = Math.floor(Math.random() * 256);
      }
      var out = "";
      for (var j = 0; j < arr.length; j++) out += arr[j].toString(16).padStart(2, "0");
      return out;
    }

    function shortHex(h) { return h.slice(0, 8) + "…" + h.slice(-4); }
    function fmt128(h) { return h.slice(0, 8) + " " + h.slice(8, 16) + " " + h.slice(16, 24) + " " + h.slice(24, 32); }

    function clearVerifyRun() {
      verifyTimers.forEach(clearTimeout);
      verifyRafs.forEach(cancelAnimationFrame);
      verifyTimers = [];
      verifyRafs = [];
    }

    function runVerifyAnimation() {
      clearVerifyRun();
      runCount++;
      var total = vRows.length;
      var tableDigests = vRows.map(function () { return randomHex(16); });
      var aggDigest = randomHex(16);

      if (vrunRunId) vrunRunId.textContent = "Run #" + runCount + " · fresh illustrative digests";

      if (reducedMotion) {
        vRows.forEach(function (row, i) {
          row.classList.remove("is-queued", "is-hashing");
          row.classList.add("is-match");
          var bar = $(".vr-prog i", row);
          if (bar) bar.style.width = "100%";
          var sh = shortHex(tableDigests[i]);
          var sEl = $('.vr-hash[data-side="src"]', row);
          var dEl = $('.vr-hash[data-side="dst"]', row);
          var stEl = $(".vr-st", row);
          if (sEl) sEl.textContent = sh;
          if (dEl) dEl.textContent = sh;
          if (stEl) stEl.textContent = "MATCH";
        });
        if (vrunOverallFill) vrunOverallFill.style.width = "100%";
        if (vrunProgLabel) vrunProgLabel.textContent = total + " / " + total + " tables matched · 0 orphans";
        if (hashSrcEl) hashSrcEl.textContent = fmt128(aggDigest);
        if (hashDstEl) hashDstEl.textContent = fmt128(aggDigest);
        if (vcStamp) vcStamp.classList.remove("is-running");
        if (vcStampText) vcStampText.textContent = "VERIFIED · FULL HASH PASSED";
        return;
      }

      // Reset all 10 tables to QUEUED
      if (vcStamp) vcStamp.classList.add("is-running");
      if (vcStampText) vcStampText.textContent = "HASHING 10 TABLES…";
      if (vrunOverallFill) vrunOverallFill.style.width = "0%";
      if (vrunProgLabel) vrunProgLabel.textContent = "0 / " + total + " tables matched · computing checksums…";
      if (hashSrcEl) hashSrcEl.textContent = "computing 128-bit snapshot…";
      if (hashDstEl) hashDstEl.textContent = "computing 128-bit snapshot…";

      vRows.forEach(function (row) {
        row.classList.remove("is-match", "is-hashing");
        row.classList.add("is-queued");
        var bar = $(".vr-prog i", row);
        if (bar) bar.style.width = "0%";
        var sEl = $('.vr-hash[data-side="src"]', row);
        var dEl = $('.vr-hash[data-side="dst"]', row);
        var stEl = $(".vr-st", row);
        if (sEl) sEl.textContent = "············";
        if (dEl) dEl.textContent = "············";
        if (stEl) stEl.textContent = "QUEUED";
      });

      var completed = 0;
      var staggerMs = 210;
      var rowDurMs = 360;

      vRows.forEach(function (row, i) {
        var tid = setTimeout(function () {
          row.classList.remove("is-queued");
          row.classList.add("is-hashing");
          var bar = $(".vr-prog i", row);
          var sEl = $('.vr-hash[data-side="src"]', row);
          var dEl = $('.vr-hash[data-side="dst"]', row);
          var stEl = $(".vr-st", row);
          if (stEl) stEl.textContent = "HASHING";

          var t0 = performance.now();
          function step(now) {
            var p = clamp((now - t0) / rowDurMs, 0, 1);
            if (bar) bar.style.width = Math.round(p * 100) + "%";
            if (p < 1) {
              if (sEl) sEl.textContent = shortHex(randomHex(8));
              if (dEl) dEl.textContent = shortHex(randomHex(8));
              verifyRafs.push(requestAnimationFrame(step));
            } else {
              var finalShort = shortHex(tableDigests[i]);
              if (sEl) sEl.textContent = finalShort;
              if (dEl) dEl.textContent = finalShort;
              row.classList.remove("is-hashing");
              row.classList.add("is-match");
              if (stEl) stEl.textContent = "MATCH";
              completed++;
              var overallPct = Math.round((completed / total) * 100);
              if (vrunOverallFill) vrunOverallFill.style.width = overallPct + "%";
              if (completed < total) {
                if (vrunProgLabel) vrunProgLabel.textContent = completed + " / " + total + " tables matched · computing checksums…";
                if (hashSrcEl) hashSrcEl.textContent = fmt128(randomHex(16));
                if (hashDstEl) hashDstEl.textContent = fmt128(randomHex(16));
              } else {
                if (vrunProgLabel) vrunProgLabel.textContent = total + " / " + total + " tables matched · 0 orphans";
                if (hashSrcEl) hashSrcEl.textContent = fmt128(aggDigest);
                if (hashDstEl) hashDstEl.textContent = fmt128(aggDigest);
                if (vcStamp) vcStamp.classList.remove("is-running");
                if (vcStampText) vcStampText.textContent = "VERIFIED · FULL HASH PASSED";
                var live = $("#live");
                if (live) live.textContent = "Illustrative 10-table hash check complete: full hash passed, 0 orphans.";
              }
            }
          }
          verifyRafs.push(requestAnimationFrame(step));
        }, i * staggerMs);
        verifyTimers.push(tid);
      });
    }

    if (replayVerify) replayVerify.addEventListener("click", runVerifyAnimation);

    // Auto-run once when scrolled into view (non-reduced motion)
    if (!reducedMotion && "IntersectionObserver" in window) {
      var vAutoDone = false;
      var vIO = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting && !vAutoDone) {
          vAutoDone = true;
          vIO.disconnect();
          runVerifyAnimation();
        }
      }, { threshold: 0.25 });
      vIO.observe(verifyCard);
    }
  }

  /* ---------- 14. Errata Filter ---------- */
  var filterBtns = $$(".err-tools [data-filter]");
  var errItems = $$(".err");
  if (filterBtns.length && errItems.length) {
    filterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var f = btn.getAttribute("data-filter");
        filterBtns.forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
        errItems.forEach(function (li) {
          var show = f === "all" || li.getAttribute("data-state") === f;
          li.hidden = !show;
        });
      });
    });
  }
  /* ---------- Mobile chapter navigation fade ---------- */
  $$(".jump-m:not(.pj)").forEach(function (nav) {
    function updateFade() {
      var remaining = nav.scrollWidth - nav.clientWidth - nav.scrollLeft;
      nav.classList.toggle("has-more", remaining > 2);
    }
    nav.addEventListener("scroll", updateFade, { passive: true });
    window.addEventListener("resize", updateFade, { passive: true });
    if ("ResizeObserver" in window) {
      var ro = new ResizeObserver(updateFade);
      ro.observe(nav);
    }
    updateFade();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(updateFade);
  });

})();
