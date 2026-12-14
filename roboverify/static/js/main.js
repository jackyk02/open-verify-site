// RoboVerify project page: ambient diagram motion, hover highlights, interactive compounding plot,
// cost-success plots, simulation gallery, takeover walkthrough, lazy autoplay videos, reveal-on-scroll,
// section nav, BibTeX copy
(() => {
  const C = { ds: '#a9a9a9', dsd: '#7a7a7a', rv: '#11454A', as: '#3d3d3d', ink: '#1a1a1a', mut: '#6b6b6b', grid: '#e2e2e2', green: '#2e9d5b' };
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };

  // ---------- chain of rounds (why section): drawn once, a soft wave runs along it ----------
  const xs = Array.from({ length: 12 }, (_, i) => 250 + i * 60);
  const cs = document.getElementById('chain-single'), cr = document.getElementById('chain-rv');
  if (cs) xs.forEach((x, i) => {
    if (i < 6) el('circle', { class: 'k', cx: x, cy: 98, r: 13, fill: '#fff', stroke: C.dsd, 'stroke-width': 3, style: `animation-delay:${i * 0.28}s` }, cs);
    else if (i === 6) { const g = el('g', { class: 'blink' }, cs); el('circle', { cx: x, cy: 98, r: 16, fill: C.rv }, g); const t = el('text', { x, y: 104, 'text-anchor': 'middle', 'font-size': 17, 'font-weight': 700, fill: '#fff' }, g); t.textContent = '✗'; }
    else el('circle', { cx: x, cy: 98, r: 11, fill: '#fff', stroke: '#e4e4e4', 'stroke-width': 2, 'stroke-dasharray': '3 3' }, cs);
  });
  if (cr) xs.forEach((x, i) => el('circle', { class: 'k', cx: x, cy: 206, r: 13, fill: '#fff', stroke: cr.dataset.col || C.rv, 'stroke-width': 3, style: `animation-delay:${i * 0.28}s` }, cr));

  // ---------- hover / tap highlights on the round diagram ----------
  document.querySelectorAll('.hl-fig').forEach(fig => {
    const cap = fig.querySelector('.figcap'), txt = JSON.parse(fig.querySelector('script[type="application/json"]').textContent);
    const def = cap.dataset.default; cap.innerHTML = def;
    const grps = fig.querySelectorAll('[data-grp]'), btns = fig.querySelectorAll('.chips button');
    let sticky = null;
    const show = g => {
      grps.forEach(e => e.classList.toggle('dimmed', !!g && !e.dataset.grp.split(' ').includes(g)));
      btns.forEach(b => b.classList.toggle('on', b.dataset.g === g));
      cap.innerHTML = g ? txt[g] : def;
    };
    btns.forEach(b => {
      b.addEventListener('mouseenter', () => show(b.dataset.g));
      b.addEventListener('mouseleave', () => show(sticky));
      b.addEventListener('click', () => { sticky = sticky === b.dataset.g ? null : b.dataset.g; show(sticky); });
    });
  });

  // ---------- interactive compounding plot ----------
  const cp = document.getElementById('compound-plot');
  if (cp) {
    const W = 520, H = 300, L = 46, R = 14, T = 14, B = 40, N = 40;
    const X = n => L + (W - L - R) * (n - 1) / (N - 1), Y = v => T + (H - T - B) * (1 - v);
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Task success versus number of rounds' }, cp);
    for (let v = 0; v <= 1.0001; v += 0.25) {
      el('line', { x1: L, x2: W - R, y1: Y(v), y2: Y(v), stroke: C.grid, 'stroke-width': v ? 1 : 1.6 }, svg);
      const t = el('text', { x: L - 8, y: Y(v) + 5, 'text-anchor': 'end', 'font-size': 13, fill: C.mut }, svg); t.textContent = Math.round(v * 100) + '%';
    }
    [1, 10, 20, 30, 40].forEach(n => { const t = el('text', { x: X(n), y: H - B + 22, 'text-anchor': 'middle', 'font-size': 13, fill: C.mut }, svg); t.textContent = n; });
    const xl = el('text', { x: (L + W - R) / 2, y: H - 4, 'text-anchor': 'middle', 'font-size': 13.5, fill: C.mut }, svg); xl.textContent = 'rounds per recovery, n';
    const curve = q => { let d = ''; for (let n = 1; n <= N; n++) d += (n === 1 ? 'M' : 'L') + X(n).toFixed(1) + ',' + Y(Math.pow(q, n)).toFixed(1); return d; };
    const q1 = +(cp.dataset.q1 || 0.943), q2 = +(cp.dataset.q2 || 0.983);
    el('path', { d: curve(q1), fill: 'none', stroke: C.ds, 'stroke-width': 3 }, svg);
    el('path', { d: curve(q2), fill: 'none', stroke: C.as, 'stroke-width': 3.5 }, svg);
    const guide = el('line', { y1: T, y2: H - B, stroke: '#bdbdbd', 'stroke-dasharray': '4 4' }, svg);
    const d1 = el('circle', { r: 6.5, fill: C.dsd }, svg), d2 = el('circle', { r: 7, fill: C.as }, svg);
    const s = document.getElementById('nslider'), nv = document.getElementById('nval'), rs = document.getElementById('rs'), rr = document.getElementById('rr');
    const upd = () => {
      const n = +s.value, a = Math.pow(q1, n), b = Math.pow(q2, n);
      guide.setAttribute('x1', X(n)); guide.setAttribute('x2', X(n));
      d1.setAttribute('cx', X(n)); d1.setAttribute('cy', Y(a)); d2.setAttribute('cx', X(n)); d2.setAttribute('cy', Y(b));
      nv.textContent = n; rs.textContent = Math.round(a * 100) + '%'; rr.textContent = Math.round(b * 100) + '%';
    };
    s.addEventListener('input', upd); upd();
  }

  // ---------- bar charts ----------
  const SUITES = [
    { name: 'RoboDojo', s: [25.0, 50.5, 55.0], c: [0.19, 1.09, 11.18], x: '10.3×', gap: '85% of the gap closed' },
    { name: 'RoboCasa', s: [9.4, 33.3, 38.3], c: [0.25, 1.69, 13.76], x: '8.1×', gap: '83% of the gap closed' },
    { name: 'PolaRiS', s: [25.8, 56.7, 64.2], c: [0.14, 0.87, 6.45], x: '7.4×', gap: '80% of the gap closed' },
  ];
  const star = (cx, cy, r) => { let p = ''; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r; p += (k ? 'L' : 'M') + (cx + rr * Math.cos(a)).toFixed(1) + ',' + (cy + rr * Math.sin(a)).toFixed(1); } return p + 'Z'; };
  function scatter(S) {
    const W = 340, H = 330, L = 44, R = 12, T = 50, B = 46, lo = Math.log10(0.08), hi = Math.log10(30);
    const X = c => L + (W - L - R) * (Math.log10(c) - lo) / (hi - lo), Y = v => T + (H - T - B) * (1 - v / 70);
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${S.name}: recovery success versus cost">`;
    s += `<defs><marker id="ar-${S.name}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0L10,5L0,10z" fill="${C.rv}"/></marker>
      <marker id="ag-${S.name}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="#8a8a8a"/></marker></defs>`;
    for (let v = 0; v <= 60; v += 20) s += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="${C.grid}" stroke-width="${v ? 1 : 1.6}"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end" font-size="12" fill="${C.mut}">${v}%</text>`;
    [0.1, 1, 10].forEach(c => { s += `<text x="${X(c)}" y="${H - B + 20}" text-anchor="middle" font-size="12" fill="${C.mut}">$${c}</text><line x1="${X(c)}" x2="${X(c)}" y1="${H - B}" y2="${H - B + 5}" stroke="#bdbdbd"/>`; });
    s += `<text x="${(L + W - R) / 2}" y="${H - 6}" text-anchor="middle" font-size="12.5" fill="${C.mut}">cost per episode (USD, log scale)</text>`;
    const [x0, x1, x2] = S.c.map(X), [y0, y1, y2] = S.s.map(Y);
    const ya = Math.min(y1, y2) - 26;
    s += `<line x1="${x1}" y1="${y1 - 14}" x2="${x1}" y2="${ya}" stroke="#cfcfcf" stroke-dasharray="3 3"/><line x1="${x2}" y1="${y2 - 12}" x2="${x2}" y2="${ya}" stroke="#cfcfcf" stroke-dasharray="3 3"/>
      <line x1="${x1 + 4}" y1="${ya}" x2="${x2 - 4}" y2="${ya}" stroke="#8a8a8a" stroke-width="2" marker-start="url(#ag-${S.name})" marker-end="url(#ag-${S.name})"/>
      <text x="${(x1 + x2) / 2}" y="${ya - 8}" text-anchor="middle" font-size="14" font-weight="700" fill="${C.ink}">${S.x} cheaper</text>`;
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
    s += `<line x1="${x0 + ux * 11}" y1="${y0 + uy * 11}" x2="${x1 - ux * 16}" y2="${y1 - uy * 16}" stroke="${C.rv}" stroke-width="2.6" marker-end="url(#ar-${S.name})"/>
      <text x="${(x0 + x1) / 2 - 8}" y="${(y0 + y1) / 2 - 6}" text-anchor="end" font-size="13.5" font-weight="700" fill="${C.rv}">+${(S.s[1] - S.s[0]).toFixed(1)} pts</text>`;
    s += `<circle cx="${x0}" cy="${y0}" r="8" fill="${C.ds}"/><text x="${x0}" y="${y0 + 24}" text-anchor="middle" font-size="12.5" fill="${C.dsd}">${S.s[0].toFixed(1)}%</text>`;
    s += `<path d="${star(x1, y1, 14)}" fill="${C.rv}"/><text x="${x1 + 18}" y="${y1 + 5}" text-anchor="start" font-size="13" font-weight="700" fill="${C.rv}">${S.s[1].toFixed(1)}%</text>`;
    s += `<rect x="${x2 - 8}" y="${y2 - 8}" width="16" height="16" fill="${C.as}" transform="rotate(45 ${x2} ${y2})"/><text x="${x2}" y="${y2 + 26}" text-anchor="middle" font-size="12.5" fill="${C.as}">${S.s[2].toFixed(1)}%</text>`;
    return s + '</svg>';
  }
  const charts = document.getElementById('charts');
  if (charts) charts.innerHTML = SUITES.map(S => `<div class="chart rv-in"><h4>${S.name}</h4><div class="gap">${S.gap}</div>${scatter(S)}</div>`).join('');

  const real = document.getElementById('realchart');
  if (real) {
    const T = ['Build roof', 'Fold cloth', 'Tidy into basket', 'All'];
    const V = { ds: [25.0, 12.5, 25.0, 20.8], rv: [62.5, 87.5, 75.0, 75.0], as: [75.0, 100.0, 62.5, 79.2] };
    const W = 520, H = 270, top = 24, bot = 40, max = 100, gw = (W - 20) / 4, bw = 30;
    const y = v => top + (H - top - bot) * (1 - v / max);
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img">`;
    for (let g = 0; g <= max; g += 25) s += `<line x1="10" x2="${W - 10}" y1="${y(g)}" y2="${y(g)}" stroke="${C.grid}" stroke-width="${g ? 1 : 1.6}"/>`;
    T.forEach((t, j) => {
      const cx = 10 + gw * (j + 0.5);
      ['ds', 'rv', 'as'].forEach((m, i) => {
        const v = V[m][j], x = cx + (i - 1) * (bw + 5);
        s += `<rect class="bar" x="${x - bw / 2}" y="${y(v)}" width="${bw}" height="${y(0) - y(v)}" rx="3" fill="${C[m]}" style="transition-delay:${j * 0.1 + i * 0.08}s"/>`;
        if (m === 'rv') s += `<text x="${x}" y="${y(v) - 6}" text-anchor="middle" font-size="13" font-weight="700" fill="${C.rv}">${v.toFixed(1)}</text>`;
      });
      s += `<text x="${cx}" y="${H - bot + 24}" text-anchor="middle" font-size="14.5" font-weight="${j === 3 ? 700 : 400}" fill="${C.ink}">${t}</text>`;
    });
    real.innerHTML = s + '</svg>';
  }

  const abl = document.getElementById('ablation');
  if (abl) {
    const rows = [['RoboVerify', 44.2, C.rv], ['no geometric check table', 32.5, '#7FA9AC'], ['no verification (random pick)', 20.0, C.ds], ['single sample', 17.5, C.dsd]];
    const W = 520, rh = 46, L = 210, max = 50, H = rows.length * rh + 26;
    const x = v => L + (W - L - 50) * v / max;
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img">`;
    rows.forEach(([n, v, col], i) => {
      const yy = 8 + i * rh;
      s += `<text x="${L - 12}" y="${yy + 22}" text-anchor="end" font-size="15" font-weight="${i ? 400 : 700}" fill="${i ? C.ink : C.rv}">${n}</text>`;
      s += `<rect class="hbar" x="${L}" y="${yy + 6}" width="${x(v) - L}" height="24" rx="3" fill="${col}" style="transition-delay:${i * 0.12}s"/>`;
      s += `<text x="${x(v) + 8}" y="${yy + 23}" font-size="15" font-weight="700" fill="${i ? C.ink : C.rv}">${v.toFixed(1)}%</text>`;
    });
    abl.innerHTML = s + '</svg>';
  }

  // ---------- simulation gallery ----------
  const GAL = {
    dojo: [
      { k: 'dojo_pack', t: 'Pack objects into a box', i: 'Place all the objects into the box with their front sides facing left.' },
      { k: 'dojo_tower', t: 'Build tower', i: 'Build a tower using the wooden blocks and wooden boards.' },
    ],
    casa: [
      { k: 'casa_drawer', t: 'Open drawer', i: 'Open the right drawer.', sq: 1 },
      { k: 'casa_toaster', t: 'Close toaster oven door', i: 'Close the toaster oven door.', sq: 1 },
    ],
    pol: [
      { k: 'pol_food', t: 'Bus food into a bowl', i: 'Put all the foods in the bowl.' },
      { k: 'pol_scissors', t: 'Scissors into container', i: 'Put the scissor into the large container.' },
    ],
  };
  const CAP = { dojo: 'One camera view.', casa: 'One camera view.', pol: 'One camera view.' };
  const gal = document.getElementById('gallery'), galcap = document.getElementById('galcap');
  const vio = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.isIntersecting) { if (v.preload === 'none') v.preload = 'auto'; v.play().catch(() => {}); } else v.pause();
  }), { threshold: 0.3 });

  // ---------- synced groups: every clip in a group (all rows on screen) is time-scaled to the same
  //            length CLIP, so all start together, end together on their last motion frame (a held end
  //            frame baked into a clip, data-hold seconds, is not counted), freeze together with their
  //            outcomes for PAUSE ms, and restart together ----------
  const PAUSE = 2600, CLIP = 8;
  function syncRow(row) {
    const tiles = [...row.querySelectorAll('.tile')], vids = tiles.map(t => t.querySelector('video'));
    let timer = null, raf = 0, running = false, seen = false;
    const ready = v => new Promise(res => {
      if (v.readyState >= 3) return res();
      v.addEventListener('canplay', res, { once: true });
      if (v.preload !== 'auto') { v.preload = 'auto'; v.load(); }
    });
    const stopAll = () => { clearTimeout(timer); cancelAnimationFrame(raf); running = false; vids.forEach(v => v.pause()); };
    const start = async () => {
      stopAll(); running = true;
      tiles.forEach(t => t.classList.remove('done', 'ok', 'no'));
      await Promise.all(vids.map(ready));
      if (!seen || !row.isConnected) { running = false; return; }
      // motion length of each clip; every clip plays for the same length T, its rate set to fit
      const ends = vids.map(v => Math.max(0.2, (v.duration || 1) - (+v.dataset.hold || 0)));
      const T = CLIP;
      vids.forEach((v, i) => { const r = Math.min(8, Math.max(0.25, ends[i] / T)); v.defaultPlaybackRate = r; v.playbackRate = r; v.currentTime = 0; });
      await Promise.all(vids.map(v => v.play().catch(() => {})));
      const t0 = performance.now();
      const tick = now => {
        if (!running || !row.isConnected) return;
        if ((now - t0) / 1000 >= T) {
          // the shared clock ends the row: every clip stops on its last motion frame at the same moment
          vids.forEach((v, i) => { v.pause(); v.currentTime = Math.max(0, ends[i] - 0.05); });
          tiles.forEach(t => t.classList.add('done', t.querySelector('.badge.ok') ? 'ok' : 'no'));
          timer = setTimeout(() => { if (seen && row.isConnected) start(); }, PAUSE);
          return;
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    new IntersectionObserver(es => es.forEach(e => {
      seen = e.isIntersecting;
      if (seen && !running) start();
      if (!seen) stopAll();
    }), { threshold: 0.12 }).observe(row);
  }
  document.querySelectorAll('#real .syncgroup').forEach(syncRow);
  function showTab(name) {
    document.querySelectorAll('.tab').forEach(b => b.classList.toggle('on', b.dataset.tab === name));
    gal.innerHTML = '<div class="syncgroup">' + GAL[name].map(c =>
      `<div class="vgrid sync"><div class="rowh">${c.t}<small>“${c.i}”</small></div>` +
      [['single', 'no', '✗ failure'], ['k5', 'ok', '✓ success'], ['astra', 'ok', '✓ success']].map(([m, b, l]) =>
        `<div class="tile${c.sq ? ' sq' : ''}"><video class="sv" muted playsinline preload="none" poster="static/poster/sim_${c.k}_${m}.jpg" src="static/video/sim_${c.k}_${m}.mp4"></video><span class="badge ${b}">${l}</span></div>`).join('') +
      '</div>').join('') + '</div>';
    galcap.textContent = 'Every clip runs from the takeover to the end of the run, time-scaled to the same 8 s, so all runs start and end together; their outcomes are marked at the end. ' + CAP[name];
    gal.querySelectorAll('.syncgroup').forEach(syncRow);
  }
  document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));
  if (gal) showTab('dojo');
  document.querySelectorAll('video.auto').forEach(v => vio.observe(v));

  // ---------- takeover walkthrough: steps follow the video ----------
  const wv = document.getElementById('walkv');
  if (wv) {
    const steps = [...document.querySelectorAll('#walk .wsteps li')], fill = document.querySelector('#walk .wfill');  // fill is optional
    const sync = () => {
      const t = wv.currentTime, d = wv.duration || 14.6;
      steps.forEach(li => { li.classList.toggle('on', t >= +li.dataset.t0 && t < +li.dataset.t1); li.classList.toggle('done', t >= +li.dataset.t1); });
      if (fill) fill.style.width = (100 * t / d).toFixed(2) + '%';
      if (!wv.paused) requestAnimationFrame(sync);
    };
    wv.addEventListener('play', () => requestAnimationFrame(sync));
    wv.addEventListener('seeked', sync);
    wv.addEventListener('ended', () => setTimeout(() => { wv.currentTime = 0; wv.play().catch(() => {}); }, 1200));
    steps.forEach(li => li.addEventListener('click', () => { wv.currentTime = +li.dataset.t0 + 0.05; wv.play().catch(() => {}); }));
    new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) wv.play().catch(() => {}); else wv.pause(); }), { threshold: 0.4 }).observe(wv);
    sync();
  }

  // ---------- reveal on scroll; key numbers count up once ----------
  const countUp = n => {
    const to = parseFloat(n.dataset.to), dec = +n.dataset.dec || 0, t0 = performance.now(), D = 1300;
    const step = now => { const p = Math.min(1, (now - t0) / D); n.textContent = (to * (1 - Math.pow(1 - p, 3))).toFixed(dec); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    if (!still) e.target.querySelectorAll('.count').forEach(countUp);
    rio.unobserve(e.target);
  }), { threshold: 0.15 });
  document.querySelectorAll('.rv-in').forEach(n => rio.observe(n));

  // ---------- section nav: always shown, marks the current section ----------
  const nav = document.getElementById('topnav');
  if (nav) {
    nav.classList.add('show');
    const links = [...nav.querySelectorAll('.navlinks a')], secs = links.map(a => document.querySelector(a.getAttribute('href')));
    const onScroll = () => {
      let cur = -1;
      secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight * 0.35) cur = i; });
      links.forEach((a, i) => a.classList.toggle('on', i === cur));
    };
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }

  // ---------- side table of contents: built from sections and their h3s, marks where the reader is ----------
  {
    const toc = document.createElement('nav');
    toc.className = 'toc'; toc.setAttribute('aria-label', 'Contents');
    const ul = document.createElement('ul'), items = [];
    const slug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    document.querySelectorAll('main section[id]').forEach(sec => {
      const k = sec.querySelector('.kicker');
      if (!k) return;
      const add = (el, label, sub) => {
        const li = document.createElement('li'), a = document.createElement('a');
        if (sub) li.className = 'sub';
        a.href = '#' + el.id; a.textContent = label;
        li.appendChild(a); ul.appendChild(li); items.push({ el, li });
      };
      add(sec, [...k.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim(), false);
      sec.querySelectorAll('h3').forEach(h => {
        const label = [...h.childNodes].filter(n => !(n.classList && n.classList.contains('n'))).map(n => n.textContent).join('').trim();
        if (!h.id) h.id = sec.id + '-' + slug(label);
        add(h, label, true);
      });
    });
    toc.appendChild(ul); document.body.appendChild(toc);
    const onToc = () => {
      toc.classList.toggle('show', scrollY > 420);
      let cur = -1;
      items.forEach((it, i) => { if (it.el.getBoundingClientRect().top < innerHeight * 0.3) cur = i; });
      items.forEach((it, i) => it.li.classList.toggle('on', i === cur));
    };
    addEventListener('scroll', onToc, { passive: true }); onToc();
  }

  // ---------- overview video: autoplays muted on load; the "Video" button scrolls to it and turns sound on ----------
  const ov = document.querySelector('#video video');
  if (ov) {
    ov.play().catch(() => {});
    document.querySelectorAll('a[href="#video"]').forEach(a => a.addEventListener('click', () => {
      ov.muted = false;
      ov.play().catch(() => { ov.muted = true; ov.play().catch(() => {}); });
    }));
  }

  // ---------- BibTeX copy ----------
  const btn = document.querySelector('.copy');
  if (btn) btn.addEventListener('click', () => navigator.clipboard.writeText(document.querySelector('pre.bib code').textContent)
    .then(() => { btn.textContent = 'Copied'; setTimeout(() => (btn.textContent = 'Copy'), 1500); }));
})();
