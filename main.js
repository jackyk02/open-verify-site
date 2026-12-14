/* OpenVerify site script. No dependencies; every feature degrades to the static HTML. */
(function () {
  "use strict";

  var SVG = "http://www.w3.org/2000/svg";
  function el(name, attrs, text) {
    var node = document.createElementNS(SVG, name);
    for (var k in attrs) node.setAttribute(k, attrs[k]);
    if (text != null) node.textContent = text;
    return node;
  }

  /* ---------------------------------------------------------------- GitHub stars and forks */
  function compact(n) {
    if (n < 1000) return String(n);
    return (Math.floor(n / 100) / 10).toFixed(1).replace(/\.0$/, "") + "k";
  }

  function readCache(key) {
    try {
      var hit = JSON.parse(localStorage.getItem(key) || "null");
      return hit && Date.now() - hit.at < 300e3 ? hit : null;       // five minutes: near real-time, within GitHub's rate limit
    } catch (e) { return null; }
  }
  function writeCache(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode */ }
  }

  function paintRepos() {
    var chips = document.querySelectorAll("[data-repo]");
    var totals = { stars: 0, forks: 0 };
    chips.forEach(function (chip) {
      ["stars", "forks"].forEach(function (field) {
        var n = Number(chip.dataset[field]) || 0;
        totals[field] += n;
        var out = chip.querySelector('[data-field="' + field + '"]');
        if (out) out.textContent = compact(n);
      });
    });
    ["stars", "forks"].forEach(function (field) {
      document.querySelectorAll('[data-total="' + field + '"]').forEach(function (out) {
        if (totals[field]) out.textContent = compact(totals[field]);
      });
    });
  }

  function loadRepos() {
    paintRepos();                                   // the numbers baked into the page
    if (!window.fetch) return;
    document.querySelectorAll("[data-repo]").forEach(function (chip) {
      var repo = chip.dataset.repo, key = "openverify:gh:" + repo;
      var apply = function (d) { chip.dataset.stars = d.stars; chip.dataset.forks = d.forks; paintRepos(); };
      var cached = readCache(key);
      if (cached) return apply(cached);
      fetch("https://api.github.com/repos/" + repo, { headers: { Accept: "application/vnd.github+json" } })
        .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
        .then(function (d) {
          if (typeof d.stargazers_count !== "number") return;
          var fresh = { stars: d.stargazers_count, forks: d.forks_count, at: Date.now() };
          writeCache(key, fresh);
          apply(fresh);
        })
        .catch(function () { /* offline or rate-limited: keep the baked numbers */ });
    });
  }

  function liveRepos() { setInterval(loadRepos, 300e3); }   // refresh while the page stays open

  // header dropdowns (Docs, GitHub stars): one open at a time; outside click or Escape closes
  function initGhMenu() {
    var menus = Array.prototype.slice.call(document.querySelectorAll(".hdr-menu"));
    menus.forEach(function (menu) {
      menu.addEventListener("toggle", function () {
        if (menu.open) menus.forEach(function (m) { if (m !== menu) m.open = false; });
      });
    });
    document.addEventListener("click", function (e) {
      menus.forEach(function (m) { if (m.open && !m.contains(e.target)) m.open = false; });
    });
    // the "GitHub stars" number in the proof row opens the stars menu in the header
    document.querySelectorAll("[data-open-gh]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        var gh = document.querySelector(".gh-menu");
        if (!gh || !gh.offsetParent) return;
        e.preventDefault(); e.stopPropagation();
        gh.open = true;
        gh.querySelector("summary").focus({ preventScroll: true });
      });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      menus.forEach(function (m) { if (m.open) { m.open = false; m.querySelector("summary").focus(); } });
    });
  }

  /* ---------------------------------------------------------------- community links */
  // TENTATIVE addresses. Change them here and every Discord / X link on every page follows.
  var SOCIAL = {
    discord: "https://discord.gg/vjCyAQb4rh",
    x: "https://x.com/jackyk02"
  };
  function initSocial() {
    document.querySelectorAll("[data-social]").forEach(function (link) {
      var url = SOCIAL[link.dataset.social];
      if (url) link.href = url;
    });
  }

  /* ---------------------------------------------------------------- copy buttons */
  function initCopy() {
    document.querySelectorAll("[data-copy]").forEach(function (btn) {
      var label = btn.textContent;
      btn.addEventListener("click", function () {
        var done = function () {
          btn.textContent = "Copied";
          btn.setAttribute("data-done", "");
          setTimeout(function () { btn.textContent = label; btn.removeAttribute("data-done"); }, 1600);
        };
        var fallback = function () {              // select the command so Ctrl/Cmd+C works
          var code = btn.parentNode.querySelector("code");
          if (!code) return;
          var range = document.createRange();
          range.selectNodeContents(code);
          var sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(range);
          btn.textContent = "Press Ctrl+C";
          setTimeout(function () { btn.textContent = label; }, 2200);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(btn.dataset.copy).then(done, fallback);
        } else {
          fallback();
        }
      });
    });
  }

  /* ---------------------------------------------------------------- tabs */
  function initTabs() {
    document.querySelectorAll("[data-tabs]").forEach(function (root) {
      var tabs = Array.prototype.slice.call(root.querySelectorAll('[role="tab"]'));
      function select(tab, focus) {
        tabs.forEach(function (t) {
          var on = t === tab;
          t.setAttribute("aria-selected", on ? "true" : "false");
          t.tabIndex = on ? 0 : -1;
          document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
        });
        if (focus) tab.focus();
      }
      tabs.forEach(function (tab, i) {
        tab.addEventListener("click", function () { select(tab, false); });
        tab.addEventListener("keydown", function (e) {
          var step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
          if (!step) return;
          e.preventDefault();
          select(tabs[(i + step + tabs.length) % tabs.length], true);
        });
      });
    });
  }

  /* ---------------------------------------------------------------- syntax colouring */
  var KEYWORDS = /^(import|from|as|def|return|for|in|if|else|print|None|True|False|lambda)$/;
  function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

  function highlight(text, lang) {
    // comments | strings | words | numbers; everything else passes through escaped
    var re = /(#[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|([A-Za-z_][A-Za-z0-9_]*)|(\b\d+(?:\.\d+)?\b)/g;
    var out = "", last = 0, m;
    while ((m = re.exec(text))) {
      out += esc(text.slice(last, m.index));
      last = re.lastIndex;
      if (m[1]) out += '<span class="tok-c">' + esc(m[1]) + "</span>";
      else if (m[2]) out += '<span class="tok-s">' + esc(m[2]) + "</span>";
      else if (m[3]) out += lang === "python" && KEYWORDS.test(m[3]) ? '<span class="tok-k">' + m[3] + "</span>" : m[3];
      else out += '<span class="tok-n">' + m[4] + "</span>";
    }
    return out + esc(text.slice(last));
  }

  window.OpenVerifySite = { highlight: highlight };     // the blog colours code in posts with it

  function initCode() {
    document.querySelectorAll("pre.code").forEach(function (pre) {
      var code = pre.querySelector("code");
      if (code) code.innerHTML = highlight(code.textContent, pre.dataset.lang);
    });
  }

  /* ---------------------------------------------------------------- marquee */
  function initMarquee() {
    document.querySelectorAll("[data-marquee] .marquee-track").forEach(function (track) {
      // Duplicate the list once so translateX(-50%) loops without a seam.
      Array.prototype.slice.call(track.children).forEach(function (item) {
        var copy = item.cloneNode(true);
        copy.setAttribute("aria-hidden", "true");
        track.appendChild(copy);
      });
    });
  }

  /* ---------------------------------------------------------------- figure: verification scaling */
  // Source: LLM-as-a-Verifier (arXiv 2607.05391), Figure 4. Verifier: Gemini 2.5 Flash.
  // Pairwise verification accuracy (%) on Terminal-Bench V2; each panel scales one axis.
  var SCALING = [
    { title: "Granularity", note: "at K = 16", axis: "score levels G", unit: "G = ", line: true,
      points: [["1", 73.1], ["2", 73.3], ["4", 75.1], ["8", 75.9], ["16", 77.2], ["20", 77.5]] },
    { title: "Repetition", note: "at G = 20", axis: "evaluations K", unit: "K = ", line: true,
      points: [["1", 74.7], ["2", 76.1], ["4", 77.1], ["8", 77.3], ["16", 77.5]] },
    { title: "Decomposition", note: "at G = 20, K = 16", axis: "criteria", unit: "", line: false,
      points: [["Spec.", 75.2, "Specification only"], ["Error", 76.0, "Errors only"],
               ["Output", 76.4, "Output only"], ["All 3", 78.3, "All three combined"]] }
  ];

  function drawScaling(fig) {
    var svg = fig.querySelector(".scaling-chart"), tip = fig.querySelector(".tooltip"), view = svg.parentNode;
    var W = Math.max(260, Math.round(view.clientWidth));
    var wide = W >= 440, cols = wide ? 3 : 1;
    var padL = 38, padR = 14, gap = 18, head = 44, plotH = wide ? 112 : 92, foot = 44;
    var blockH = head + plotH + foot;
    var pw = (W - padL - padR - (cols - 1) * gap) / cols;
    var H = (wide ? blockH : blockH * SCALING.length) + 6;
    var lo = 70, hi = 80;
    while (svg.lastChild && svg.lastChild.nodeName !== "title" && svg.lastChild.nodeName !== "desc") svg.removeChild(svg.lastChild);
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("height", H);

    SCALING.forEach(function (panel, i) {
      var x0 = wide ? padL + i * (pw + gap) : padL, y0 = (wide ? 0 : i * blockH) + 6;
      var top = y0 + head, bottom = top + plotH;
      var y = function (v) { return top + (hi - v) / (hi - lo) * plotH; };
      var n = panel.points.length, inset = 14;
      var x = function (j) { return x0 + inset + j * (pw - 2 * inset) / (n - 1); };

      svg.appendChild(el("text", { class: "p-title", x: x0, y: y0 + 14 }, panel.title));
      svg.appendChild(el("text", { class: "p-note", x: x0, y: y0 + 30 }, panel.note));
      [70, 75, 80].forEach(function (t) {
        svg.appendChild(el("line", { class: "grid", x1: x0, x2: x0 + pw, y1: y(t) + 0.5, y2: y(t) + 0.5 }));
        if (i === 0 || !wide) {
          svg.appendChild(el("text", { class: "y-label", x: x0 - 8, y: y(t) + 4, "text-anchor": "end" }, t + (t === hi ? "%" : "")));
        }
      });
      svg.appendChild(el("line", { class: "axis", x1: x0, x2: x0 + pw, y1: bottom + 0.5, y2: bottom + 0.5 }));
      svg.appendChild(el("text", { class: "x-title", x: x0 + pw / 2, y: bottom + 36, "text-anchor": "middle" }, panel.axis));

      if (panel.line) {
        var d = panel.points.map(function (pt, j) { return (j ? "L" : "M") + x(j).toFixed(1) + " " + y(pt[1]).toFixed(1); }).join(" ");
        svg.appendChild(el("path", { class: "line", d: d }));
      }
      panel.points.forEach(function (pt, j) {
        var last = j === n - 1, cx = x(j), cy = y(pt[1]);
        svg.appendChild(el("text", { class: "x-label", x: cx, y: bottom + 16, "text-anchor": "middle" }, pt[0]));
        svg.appendChild(el("circle", { class: "dot" + (!panel.line && !last ? " single" : ""), cx: cx, cy: cy, r: last ? 5 : 4 }));
        // direct labels: every point of the four-criteria panel, the two ends of a line
        if (!panel.line || j === 0 || last) {
          var below = panel.line && j === 0;
          svg.appendChild(el("text", { class: "val" + (last ? " strong" : ""), x: cx, y: below ? cy + 17 : cy - 9 }, pt[1].toFixed(1)));
        }
        var hit = el("circle", { class: "hit", cx: cx, cy: cy, r: 13 });
        var show = function () {
          tip.innerHTML = "<span><b>" + (pt[2] || panel.unit + pt[0]) + "</b> <i>" + panel.note + "</i></span><span>" +
            pt[1].toFixed(1) + "% pairwise accuracy</span>";
          tip.hidden = false;
          var tw = tip.offsetWidth, th = tip.offsetHeight;
          tip.style.left = Math.min(Math.max(0, cx - tw / 2), W - tw) + "px";
          tip.style.top = (cy - th - 12 >= 0 ? cy - th - 12 : cy + 14) + "px";
        };
        hit.addEventListener("pointerenter", show);
        hit.addEventListener("pointerleave", function () { tip.hidden = true; });
        svg.appendChild(hit);
      });
    });
  }

  function initScaling() {
    var fig = document.getElementById("scaling");
    if (!fig) return;
    // The same numbers as a table, for screen readers.
    var holder = document.createElement("div");     // a table ignores width: 1px, so the wrapper is what hides it
    holder.className = "sr-only";
    var table = holder.appendChild(document.createElement("table"));
    table.innerHTML = "<caption>Pairwise verification accuracy, Gemini 2.5 Flash on Terminal-Bench V2</caption>" +
      "<thead><tr><th>Axis</th><th>Setting</th><th>Accuracy</th></tr></thead><tbody>" +
      SCALING.map(function (panel) {
        return panel.points.map(function (pt) {
          return "<tr><th>" + panel.title + " (" + panel.note + ")</th><td>" + (pt[2] || panel.unit + pt[0]) +
            "</td><td>" + pt[1].toFixed(1) + "%</td></tr>";
        }).join("");
      }).join("") + "</tbody>";
    fig.insertBefore(holder, fig.querySelector("figcaption"));

    var redraw = function () { drawScaling(fig); };
    redraw();
    if (window.ResizeObserver) {
      var lastW = 0;
      new ResizeObserver(function (entries) {
        var w = Math.round(entries[0].contentRect.width);
        if (w && w !== lastW) { lastW = w; redraw(); }
      }).observe(fig.querySelector(".scaling-view"));
    } else {
      window.addEventListener("resize", redraw);
    }
  }

  /* ---------------------------------------------------------------- chart: NVIDIA Nemotron 3.5 Super */
  // Source: NVIDIA Nemotron 3.5 Super and Lightning Technical Report, section 3.11.
  var NVIDIA = [
    { name: "Terminal-Bench 2.1", n: 5, before: 62.7, after: 71.9 },
    { name: "DeepSWE", n: 5, before: 24.6, after: 34.5 },
    { name: "BrowseComp", n: 3, before: 71.5, after: 79.8 }
  ];
  function gain(d) { return (d.after - d.before).toFixed(1); }

  function drawDumbbell(card) {
    var svg = card.querySelector(".dumbbell"), tip = card.querySelector(".tooltip"), view = svg.parentNode;
    var W = Math.max(280, Math.round(view.clientWidth));
    var narrow = W < 500;
    var left = narrow ? 6 : 162, right = 58, rowH = narrow ? 74 : 58, top = 6, axisH = 28;
    var H = top + NVIDIA.length * rowH + axisH;
    var x = function (v) { return left + (v / 100) * (W - left - right); };

    while (svg.lastChild && svg.lastChild.nodeName !== "title") svg.removeChild(svg.lastChild);
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("height", H);

    [0, 25, 50, 75, 100].forEach(function (t) {
      svg.appendChild(el("line", { class: "grid", x1: x(t) + 0.5, x2: x(t) + 0.5, y1: top, y2: H - axisH + 4 }));
      svg.appendChild(el("text", { class: "axis-label", x: x(t), y: H - 8, "text-anchor": "middle" }, t + (t === 100 ? "%" : "")));
    });

    NVIDIA.forEach(function (d, i) {
      var y0 = top + i * rowH, cy = narrow ? y0 + 50 : y0 + rowH / 2;
      var row = el("g", { class: "row", tabindex: "0", role: "img",
        "aria-label": d.name + ": " + d.before + "% pass at 1, " + d.after + "% with LLM-as-a-Verifier, best of " + d.n });
      if (narrow) {
        row.appendChild(el("text", { class: "row-label", x: left, y: y0 + 22 }, d.name));
        row.appendChild(el("text", { class: "row-sub", x: W - 2, y: y0 + 22, "text-anchor": "end" }, "best of " + d.n));
      } else {
        row.appendChild(el("text", { class: "row-label", x: 0, y: cy - 2 }, d.name));
        row.appendChild(el("text", { class: "row-sub", x: 0, y: cy + 15 }, "best of " + d.n));
      }
      row.appendChild(el("line", { class: "link", x1: x(d.before), x2: x(d.after), y1: cy, y2: cy }));
      row.appendChild(el("circle", { class: "dot before", cx: x(d.before), cy: cy, r: 7 }));
      row.appendChild(el("circle", { class: "dot after", cx: x(d.after), cy: cy, r: 7 }));
      row.appendChild(el("text", { class: "val", x: x(d.before) - 13, y: cy + 4.5, "text-anchor": "end" }, d.before.toFixed(1)));
      row.appendChild(el("text", { class: "val after", x: x(d.after) + 13, y: cy + 4.5 }, d.after.toFixed(1)));
      row.appendChild(el("text", { class: "gain", x: W - 2, y: cy + 4.5, "text-anchor": "end" }, "+" + gain(d)));
      row.appendChild(el("rect", { class: "hit", x: 0, y: y0, width: W, height: rowH }));
      svg.appendChild(row);

      var show = function () {
        tip.innerHTML = "<span><b>" + d.name + "</b> <i>best of " + d.n + "</i></span>" +
          "<span>" + d.before.toFixed(1) + "% → " + d.after.toFixed(1) + "% <i>(+" + gain(d) + " pts)</i></span>";
        tip.hidden = false;
        var tw = tip.offsetWidth, tx = Math.min(Math.max(0, x((d.before + d.after) / 2) - tw / 2), W - tw);
        var above = cy - tip.offsetHeight - 14;      // above the row; the first row has no room, so below
        tip.style.left = tx + "px";
        tip.style.top = (above >= 0 ? above : cy + 16) + "px";
        row.classList.add("is-active");
      };
      var hide = function () { tip.hidden = true; row.classList.remove("is-active"); };
      row.addEventListener("pointerenter", show);
      row.addEventListener("pointerleave", hide);
      row.addEventListener("focus", show);
      row.addEventListener("blur", hide);
    });
  }

  function initChart() {
    var card = document.getElementById("nvidia-chart");
    if (!card) return;
    var body = card.querySelector('[data-view="table"] tbody');
    NVIDIA.forEach(function (d) {
      var tr = document.createElement("tr");
      tr.innerHTML = '<th scope="row">' + d.name + "</th><td>" + d.n + '</td><td class="n">' + d.before.toFixed(1) +
        '%</td><td class="n strong">' + d.after.toFixed(1) + '%</td><td class="n">+' + gain(d) + " pts</td>";
      body.appendChild(tr);
    });

    var redraw = function () { drawDumbbell(card); };
    redraw();
    if (window.ResizeObserver) {
      var lastW = 0;
      new ResizeObserver(function (entries) {
        var w = Math.round(entries[0].contentRect.width);
        if (w && w !== lastW) { lastW = w; redraw(); }
      }).observe(card.querySelector('[data-view="chart"]'));
    } else {
      window.addEventListener("resize", redraw);
    }

    var toggle = card.querySelector("[data-toggle-view]");
    toggle.addEventListener("click", function () {
      var toTable = toggle.getAttribute("aria-pressed") !== "true";
      card.querySelector('[data-view="table"]').hidden = !toTable;
      card.querySelector('[data-view="chart"]').hidden = toTable;
      card.querySelector(".legend").hidden = toTable;
      toggle.setAttribute("aria-pressed", toTable ? "true" : "false");
      toggle.textContent = toTable ? "View as chart" : "View as table";
      if (!toTable) redraw();
    });
  }

  /* ---------------------------------------------------------------- cost · accuracy · speed triangle */
  // Comparisons in a Probabilistic Pivot Tournament: N (ring pass) + k(N - k) + C(k, 2) (pivot rounds),
  // as in openverify/pivot_tournament.py. Each comparison costs K verifier calls per criterion.
  // Accuracy at K comes from the Repetition panel of SCALING (paper, Figure 4).
  /* Latest blog posts under the hero: the newest three from blog/posts.json. */
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function shortDate(iso) {
    var m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(iso || "");
    if (!m || !MON[+m[2] - 1]) return iso || "";
    return MON[+m[2] - 1] + (m[3] ? " " + +m[3] + "," : "") + " " + m[1];
  }
  function attr(s) { return esc(String(s == null ? "" : s)).replace(/"/g, "&quot;"); }
  function initLatest() {
    var list = document.getElementById("latest-posts");
    if (!list || !window.fetch) return;
    fetch("blog/posts.json", { cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
      .then(function (posts) {
        var shown = posts.filter(function (p) { return !p.draft && p.title && (p.url || p.slug); })
          .sort(function (a, b) { return String(b.date || "").localeCompare(String(a.date || "")); })
          .slice(0, 3);
        if (!shown.length) return;
        list.innerHTML = shown.map(function (p) {
          // "Title: subtitle" shows the subtitle on its own smaller line, unless a blurb takes its place
          // an optional "card_title" replaces the title on the home card only
          var cut = p.card_title ? -1 : String(p.title).indexOf(": ");
          var head = p.card_title || (cut > 0 ? p.title.slice(0, cut) : p.title);
          var sub = cut > 0 && !p.blurb ? p.title.slice(cut + 2) : "";
          var href = p.url ? (/^(https?:|\/)/.test(p.url) ? p.url : "blog/" + p.url) : "blog/post.html?p=" + encodeURIComponent(p.slug);
          // the logo when there is one (as on the blog page), else the cover image
          var cover = p.logo
            ? '<span class="latest-cover is-logo"><img src="blog/' + attr(p.logo) + '" alt="' + attr(p.logo_alt || p.source || "") + '"></span>'
            : p.image
              ? '<span class="latest-cover"><img src="blog/' + attr(p.image) + '" alt="" loading="lazy"></span>'
              : "";
          return '<li><a class="latest-card" href="' + attr(href) + '">' + cover +
            '<span class="latest-body">' +
            (p.date ? '<time class="latest-date" datetime="' + attr(p.date) + '">' + esc(shortDate(p.date)) + "</time>" : "") +
            '<span class="latest-title">' + esc(head) + "</span>" +
            '<span class="latest-sub">' +
              (sub ? '<span class="latest-blurb">' + esc(sub) + "</span>" : "") +
              (p.blurb ? '<span class="latest-blurb">' + esc(p.blurb) + "</span>" : "") +
            "</span>" +
            '<span class="latest-authors">' + esc(p.authors || "") + "</span>" +
            "</span></a></li>";
        }).join("");
      })
      .catch(function () { /* keep the card in the HTML */ });
  }

  var TRI = { acc: [260, 52], cost: [48, 410], speed: [472, 410] };
  var WORKERS = 50;                                   // llm_verifier's default concurrency off DeepSeek

  function zeroShot(n, K, k) {
    k = Math.min(k, n);
    var ring = n, pivot = k * (n - k) + k * (k - 1) / 2;
    var acc = null;
    SCALING[1].points.forEach(function (pt) { if (+pt[0] === K) acc = pt[1]; });
    return {
      acc: acc,
      calls: (ring + pivot) * K,
      allPairs: n * (n - 1) / 2 * K,
      waves: Math.ceil(ring * K / WORKERS) + Math.ceil(pivot * K / WORKERS)
    };
  }

  function clamp01(v) { return Math.max(0, Math.min(1, v)); }
  // How good a setting is on each corner (0..1); the dot sits at their weighted mean.
  function place(g) {
    var w = { acc: .12 + g.acc, cost: .12 + g.cost, speed: .12 + g.speed };
    var sum = w.acc + w.cost + w.speed, x = 0, y = 0;
    for (var c in w) { x += TRI[c][0] * w[c] / sum; y += TRI[c][1] * w[c] / sum; }
    return [x, y];
  }
  function placeZeroShot(r) {
    var maxCalls = zeroShot(32, 16, 4).calls, maxWaves = zeroShot(32, 16, 4).waves;
    return place({
      acc: clamp01((r.acc - 73) / (78.5 - 73)),
      cost: clamp01(1 - Math.log(r.calls / 6) / Math.log(maxCalls / 6)),
      speed: clamp01(1 - Math.log(r.waves / 2) / Math.log(maxWaves / 2))
    });
  }
  var CLM_SPOT = place({ acc: .3, cost: 1, speed: .75 });   // no generation: the cheapest corner

  function initBalance() {
    var root = document.querySelector("[data-balance]");
    if (!root) return;
    var state = { mode: "llm", n: 8, k: 4, p: 2 };
    var out = {};
    root.querySelectorAll("[data-out]").forEach(function (node) { out[node.dataset.out] = node; });
    var dots = { llm: root.querySelector('[data-dot="llm"]'), clm: root.querySelector('[data-dot="clm"]') };
    var track = root.querySelector("[data-track]");

    function move(dot, xy) {
      dot.style.transform = "translate(" + xy[0].toFixed(1) + "px," + xy[1].toFixed(1) + "px)";
    }
    function fmt(n) { return n.toLocaleString("en-US"); }

    function render() {
      var r = zeroShot(state.n, state.k, state.p);
      move(dots.llm, placeZeroShot(r));
      move(dots.clm, CLM_SPOT);
      track.setAttribute("d", SCALING[1].points.map(function (pt, i) {
        var xy = placeZeroShot(zeroShot(state.n, +pt[0], state.p));
        return (i ? "L" : "M") + xy[0].toFixed(1) + " " + xy[1].toFixed(1);
      }).join(" "));
      var llm = state.mode === "llm";
      dots.llm.classList.toggle("is-active", llm);
      dots.clm.classList.toggle("is-active", !llm);
      track.style.visibility = llm ? "visible" : "hidden";
      root.querySelectorAll("[data-only]").forEach(function (node) { node.hidden = node.dataset.only !== state.mode; });

      if (llm) {
        var pivots = Math.min(state.p, state.n);
        out.acc.textContent = r.acc.toFixed(1) + "%";
        out["acc-note"].textContent = "pairwise, at K = " + state.k + " (paper)";
        out.cost.textContent = fmt(r.calls) + " calls";
        out["cost-note"].textContent = "per criterion; all pairs would take " + fmt(r.allPairs);
        out.speed.textContent = r.waves + (r.waves === 1 ? " wave" : " waves");
        out["speed-note"].textContent = "of up to " + WORKERS + " parallel calls";
        out.code.textContent = "llm_verifier.select(problem, candidates, criteria=..., n_evaluations=" +
          state.k + ", pivots=" + pivots + ")";
      } else {
        out.acc.textContent = "Learned";
        out["acc-note"].textContent = "from your labelled data";
        out.cost.textContent = fmt(state.n + 1) + " embeds";
        out["cost-note"].textContent = "the state and " + state.n + " candidates; no generation";
        out.speed.textContent = "1 pass";
        out["speed-note"].textContent = "one embedding batch, then " + state.n + " dot products";
        out.code.textContent = "engine.rank(problem, candidates)   # " + state.n + " candidates";
      }
    }

    function radio(group, onPick) {
      var buttons = Array.prototype.slice.call(group.querySelectorAll('[role="radio"]'));
      function pick(btn, focus) {
        buttons.forEach(function (b) {
          var on = b === btn;
          b.setAttribute("aria-checked", on ? "true" : "false");
          b.tabIndex = on ? 0 : -1;
        });
        if (focus) btn.focus();
        onPick(btn);
        render();
      }
      buttons.forEach(function (btn, i) {
        btn.tabIndex = btn.getAttribute("aria-checked") === "true" ? 0 : -1;
        btn.addEventListener("click", function () { pick(btn, false); });
        btn.addEventListener("keydown", function (e) {
          var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
          if (!d) return;
          e.preventDefault();
          pick(buttons[(i + d + buttons.length) % buttons.length], true);
        });
      });
    }

    radio(root.querySelector(".seg-mode"), function (btn) { state.mode = btn.dataset.mode; });
    root.querySelectorAll("[data-knob]").forEach(function (group) {
      radio(group, function (btn) { state[group.dataset.knob] = +btn.value; });
    });
    // the dots are also buttons for the mode
    ["llm", "clm"].forEach(function (mode) {
      dots[mode].style.cursor = "pointer";
      dots[mode].addEventListener("click", function () {
        root.querySelector('.seg-mode [data-mode="' + mode + '"]').click();
      });
    });
    render();
  }

  /* ---------------------------------------------------------------- boot */
  function boot() {
    [loadRepos, liveRepos, initGhMenu, initSocial, initCopy, initTabs, initCode, initMarquee, initScaling, initChart, initBalance, initLatest].forEach(function (fn) {
      try { fn(); } catch (e) { if (window.console) console.error(e); }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
