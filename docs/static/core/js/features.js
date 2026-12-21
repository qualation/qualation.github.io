/* Interactive extras: live demos, solution finder, command palette. */
(function () {
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function fit(cv) {
    var r = cv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
    if (!r.width) return null;
    if (cv.width !== Math.round(r.width * d)) { cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); }
    var c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, r.width, r.height);
    return { c: c, w: r.width, h: r.height };
  }

  /* ---------- Demo tabs ---------- */
  var tabs = $$('[data-demo]'), active = 'factory';
  tabs.forEach(function (b) {
    b.addEventListener('click', function () {
      active = b.dataset.demo;
      tabs.forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); });
      $$('.demo').forEach(function (p) { p.hidden = p.id !== 'demo-' + active; });
      render();
    });
  });

  /* ---------- Factory monitor (simulated data) ---------- */
  var machines = ['Press 01', 'CNC 02', 'Mixer 03', 'Packer 04'].map(function (n) { return { name: n, temp: 52 + Math.random() * 12, down: 0 }; });
  var series = [], units = 1240, stops = 0;
  for (var i = 0; i < 60; i++) series.push(78 + Math.random() * 10);
  function step() {
    var running = 0;
    machines.forEach(function (m) {
      if (m.down) { m.down--; m.temp += (48 - m.temp) * 0.15; }
      else { running++; m.temp = Math.max(45, Math.min(72, m.temp + (Math.random() - 0.5) * 3)); }
    });
    var rate = running / 4 * (82 + Math.random() * 10);
    series.push(rate); series.shift();
    units += Math.round(rate / 14);
  }
  var grid = $('#machines');
  machines.forEach(function () { var d = el('div', 'machine'); d.append(el('b'), el('span'), el('em')); grid.appendChild(d); });
  function drawFactory() {
    machines.forEach(function (m, k) {
      var d = grid.children[k];
      d.classList.toggle('down', m.down > 0);
      d.children[0].textContent = m.name;
      d.children[1].textContent = m.down ? 'Stopped: check sensor' : 'Running';
      d.children[2].textContent = m.temp.toFixed(1) + ' \u00b0C';
    });
    $('#kpi-units').textContent = units.toLocaleString('en-US');
    $('#kpi-rate').textContent = Math.round(series[series.length - 1]) + '%';
    $('#kpi-stops').textContent = stops;
    var f = fit($('#chart')); if (!f) return;
    var c = f.c;
    c.strokeStyle = 'rgba(255,255,255,.08)';
    for (var g = 1; g < 4; g++) { c.beginPath(); c.moveTo(0, f.h * g / 4); c.lineTo(f.w, f.h * g / 4); c.stroke(); }
    c.beginPath();
    series.forEach(function (v, k) { var x = k / 59 * f.w, y = f.h - v / 100 * (f.h - 8) - 2; k ? c.lineTo(x, y) : c.moveTo(x, y); });
    c.strokeStyle = '#f5a524'; c.lineWidth = 2; c.stroke();
    c.lineTo(f.w, f.h); c.lineTo(0, f.h);
    var gr = c.createLinearGradient(0, 0, 0, f.h); gr.addColorStop(0, 'rgba(245,165,36,.28)'); gr.addColorStop(1, 'rgba(245,165,36,0)');
    c.fillStyle = gr; c.fill();
  }
  $('#fault').addEventListener('click', function () {
    var ok = machines.filter(function (m) { return !m.down; });
    if (!ok.length) return;
    var m = ok[(Math.random() * ok.length) | 0]; m.down = 8; stops++;
    step(); drawFactory();
    $('#alert').textContent = 'Alert: ' + m.name + ' stopped. A real system could message the shift supervisor here.';
  });

  /* ---------- Vision inspection (simulated) ---------- */
  var parts = [], seen = 0, flagged = 0, spawn = 0;
  function newPart(x) { return { x: x, bad: Math.random() < 0.28, a: Math.random() * 6.28, done: false }; }
  for (var p = 0; p < 5; p++) parts.push(newPart(p * 0.22));
  function moveParts(dt) {
    spawn += dt;
    if (spawn > 1.35) { spawn = 0; parts.push(newPart(-0.1)); }
    parts.forEach(function (q) {
      q.x += dt * 0.16;
      if (!q.done && q.x >= 0.62) { q.done = true; seen++; if (q.bad) flagged++; }
    });
    parts = parts.filter(function (q) { return q.x < 1.15; });
  }
  function drawVision() {
    var f = fit($('#belt')); if (!f) return;
    var c = f.c, y = f.h * 0.52, s = Math.min(58, f.w * 0.11), line = f.w * 0.62;
    c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(0, y - s * 0.8, f.w, s * 1.6);
    parts.forEach(function (q) {
      var x = q.x * f.w;
      c.fillStyle = '#aab3c5'; c.beginPath(); c.arc(x, y, s / 2, 0, 7); c.fill();
      c.fillStyle = '#10131a'; c.beginPath(); c.arc(x, y, s / 6, 0, 7); c.fill();
      if (q.bad) { c.strokeStyle = '#10131a'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + Math.cos(q.a) * s * 0.2, y + Math.sin(q.a) * s * 0.2); c.lineTo(x + Math.cos(q.a + 0.3) * s * 0.48, y + Math.sin(q.a + 0.3) * s * 0.48); c.stroke(); }
      if (q.done) {
        c.strokeStyle = q.bad ? '#ff6b7a' : '#5ef0a8'; c.lineWidth = 2; c.strokeRect(x - s * 0.62, y - s * 0.62, s * 1.24, s * 1.24);
        c.fillStyle = c.strokeStyle; c.font = '600 12px DM Sans, sans-serif'; c.textAlign = 'center'; c.fillText(q.bad ? 'DEFECT' : 'PASS', x, y - s * 0.62 - 7);
      }
    });
    c.strokeStyle = '#22d3ee'; c.lineWidth = 2; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(line, 12); c.lineTo(line, f.h - 12); c.stroke(); c.setLineDash([]);
    $('#v-seen').textContent = seen; $('#v-bad').textContent = flagged; $('#v-ok').textContent = seen - flagged;
  }

  function render() { if (active === 'factory') drawFactory(); else drawVision(); }
  var visible = false, last = 0, acc = 0, raf = 0;
  function tick(t) {
    var dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    if (active === 'factory') { acc += dt; if (acc > 1) { acc = 0; step(); drawFactory(); } }
    else { moveParts(dt); drawVision(); }
    raf = visible ? requestAnimationFrame(tick) : 0;
  }
  function watch(v) { visible = v; if (v && !raf && !reduce) { last = 0; raf = requestAnimationFrame(tick); } if (v) render(); }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { watch(e[0].isIntersecting); }).observe($('#lab'));
  else watch(true);
  window.addEventListener('resize', render);
  moveParts(0.05); render();

  /* ---------- Solution finder ---------- */
  var plans = {
    factory: ['Industrial Software', 'A monitoring and reporting system', ['Python', 'MQTT', 'PostgreSQL'], 'List your machines and what you record about them today.'],
    website: ['Website', 'A fast, search-friendly website', ['Django', 'Next.js', 'PostgreSQL'], 'Gather your content, logo and two or three sites you like.'],
    manage: ['Custom Software', 'An internal management system', ['Django', 'React', 'REST APIs'], 'Write down the steps your team repeats every day.'],
    predict: ['AI / ML', 'A machine learning or vision system', ['PyTorch', 'OpenCV', 'Docker'], 'Collect sample data and define what a correct result looks like.'],
    academic: ['Thesis / Practicum', 'Guided implementation and documentation support', ['Python', 'UML / ERD', 'Git'], 'Bring your proposal, supervisor requirements and deadline.']
  };
  var out = $('#plan');
  $$('[data-need]').forEach(function (b) {
    b.addEventListener('click', function () {
      var p = plans[b.dataset.need];
      $$('[data-need]').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
      out.textContent = '';
      var stack = el('div', 'stack'); p[2].forEach(function (s) { stack.appendChild(el('span', '', s)); });
      var go = el('a', 'btn btn-solid sm', 'Use this in my inquiry'); go.href = '#contact';
      go.addEventListener('click', function () {
        $('#ptype').value = p[0];
        var s = $('#inquiry').elements.solution; if (!s.value.trim()) s.value = p[1] + '.';
      });
      out.append(el('span', 'tag', p[0]), el('h3', '', p[1]), stack, el('p', '', 'Good first step: ' + p[3]), go);
    });
  });

  /* ---------- Command palette (Ctrl/Cmd + K) ---------- */
  var pal = $('#palette'), input = $('#pal-input'), list = $('#pal-list'), sel = 0, shown = [];
  var cmds = [['Services', '#services'], ['Live demos', '#lab'], ['Solution finder', '#finder'], ['Work and concepts', '#work'],
              ['Process', '#process'], ['About', '#about'], ['Questions', '#faq'], ['Start a project', '#contact']];
  if (!pal || !pal.showModal) { var o = $('#pal-open'); if (o) o.hidden = true; return; }
  function paint() {
    var q = input.value.toLowerCase();
    shown = cmds.filter(function (c) { return c[0].toLowerCase().indexOf(q) > -1; });
    sel = Math.max(0, Math.min(sel, shown.length - 1));
    list.textContent = '';
    shown.forEach(function (c, k) {
      var li = el('li'), b = el('button', k === sel ? 'on' : '', c[0]); b.type = 'button';
      b.addEventListener('click', function () { run(k); }); li.appendChild(b); list.appendChild(li);
    });
    if (!shown.length) list.appendChild(el('li', 'none', 'No match'));
  }
  function run(k) { var c = shown[k]; if (!c) return; pal.close(); location.hash = ''; location.hash = c[1]; }
  function open() { if (pal.open) return; input.value = ''; sel = 0; paint(); pal.showModal(); input.focus(); }
  $('#pal-open').addEventListener('click', open);
  document.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); open(); } });
  input.addEventListener('input', function () { sel = 0; paint(); });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); sel++; paint(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel--; paint(); }
    else if (e.key === 'Enter') { e.preventDefault(); run(sel); }
  });
  pal.addEventListener('click', function (e) { if (e.target === pal) pal.close(); });
})();
