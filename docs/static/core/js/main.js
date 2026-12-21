(function () {
  document.documentElement.classList.add('js');
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  $('#year').textContent = new Date().getFullYear();

  // Nav: scrolled state, progress bar, active link, mobile menu
  var nav = $('#nav'), bar = $('#progress'), links = $('#links'), burger = $('#burger');
  var sections = $$('main section[id]');
  function onScroll() {
    var y = window.scrollY, max = document.documentElement.scrollHeight - window.innerHeight;
    nav.classList.toggle('scrolled', y > 30);
    bar.style.width = (max > 0 ? (y / max) * 100 : 0) + '%';
    var cur = '';
    sections.forEach(function (s) { if (s.getBoundingClientRect().top < window.innerHeight * 0.4) cur = s.id; });
    $$('.links a:not(.btn)').forEach(function (a) { a.classList.toggle('act', a.getAttribute('href') === '#' + cur); });
  }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  burger.addEventListener('click', function () {
    var open = links.classList.toggle('open');
    burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  $$('.links a').forEach(function (a) { a.addEventListener('click', function () { links.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); }); });

  // Scroll reveal
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    $$('.reveal').forEach(function (el, i) { el.style.transitionDelay = (i % 4) * 70 + 'ms'; io.observe(el); });
  } else { $$('.reveal').forEach(function (el) { el.classList.add('in'); }); }

  // Hero word rotator
  var words = ['websites', 'software', 'AI systems', 'industrial tools', 'real solutions'];
  var rot = $('#rotator'), wi = 0, ci = words[0].length, del = true;
  if (!reduce) {
    (function tick() {
      var w = words[wi];
      if (del) { ci--; } else { ci++; }
      rot.textContent = w.slice(0, ci);
      var d = del ? 45 : 90;
      if (!del && ci === w.length) { del = true; d = 1700; }
      else if (del && ci === 0) { del = false; wi = (wi + 1) % words.length; d = 250; }
      setTimeout(tick, d);
    })();
  }

  // Marquee: duplicate content for a seamless loop
  var track = $('#track'); track.innerHTML += track.innerHTML;

  // Card spotlight and 3D tilt
  var fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  $$('.card').forEach(function (c) {
    c.addEventListener('pointermove', function (e) {
      var r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      c.style.setProperty('--mx', x + 'px'); c.style.setProperty('--my', y + 'px');
      if (fine && c.classList.contains('svc') && !reduce) {
        c.style.setProperty('--ry', ((x / r.width - 0.5) * 7).toFixed(2) + 'deg');
        c.style.setProperty('--rx', ((0.5 - y / r.height) * 7).toFixed(2) + 'deg');
      }
    });
    c.addEventListener('pointerleave', function () { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
  });

  // Cursor glow
  var glow = $('#glow');
  if (fine) window.addEventListener('pointermove', function (e) {
    glow.style.opacity = 1; glow.style.left = e.clientX + 'px'; glow.style.top = e.clientY + 'px';
  }, { passive: true });

  // Portfolio filter
  $$('.chip').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('.chip').forEach(function (x) { x.classList.remove('on'); x.setAttribute('aria-selected', 'false'); });
      b.classList.add('on'); b.setAttribute('aria-selected', 'true');
      var f = b.dataset.f;
      $$('.work').forEach(function (w) { w.classList.toggle('hide', f !== 'all' && w.dataset.cat !== f); });
    });
  });

  // CTAs preselect the project type in the form
  var ptype = $('#ptype');
  $$('[data-type]').forEach(function (a) {
    a.addEventListener('click', function () { if (a.dataset.type) ptype.value = a.dataset.type; });
  });

  // Dialogs
  $$('[data-dialog]').forEach(function (b) {
    b.addEventListener('click', function () { var d = document.getElementById(b.dataset.dialog); if (d && d.showModal) d.showModal(); });
  });

  // Inquiry form
  var form = $('#inquiry'), status = $('#status'), send = $('#send'), file = $('#file');
  var mode = form.dataset.mode;
  var MAX = 10 * 1024 * 1024, OK = /\.(pdf|docx?|txt|png|jpe?g|zip|xlsx|pptx)$/i;
  function clearErrors() {
    $$('[data-err]', form).forEach(function (s) { s.textContent = ''; });
    $$('.bad', form).forEach(function (x) { x.classList.remove('bad'); });
  }
  function setErr(name, msg) {
    var s = $('[data-err="' + name + '"]', form), f = form.elements[name];
    if (s) s.textContent = msg; if (f && f.classList) f.classList.add('bad');
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault(); clearErrors(); status.className = 'status'; status.textContent = '';
    var bad = false, d = form.elements;
    if (!d.name.value.trim()) { setErr('name', 'Enter your name.'); bad = true; }
    if (!/^\S+@\S+\.\S+$/.test(d.email.value.trim())) { setErr('email', 'Enter a valid email address.'); bad = true; }
    if (!d.project_type.value) { setErr('project_type', 'Choose a project type.'); bad = true; }
    if (d.problem.value.trim().length < 10) { setErr('problem', 'Describe the problem in a few words.'); bad = true; }
    if (file && file.files[0]) {
      if (!OK.test(file.files[0].name)) { setErr('attachment', 'This file type is not allowed.'); bad = true; }
      else if (file.files[0].size > MAX) { setErr('attachment', 'File is larger than 10 MB.'); bad = true; }
    }
    if (bad) { status.className = 'status err'; status.textContent = 'Please fix the highlighted fields.'; return; }

    // Static hosting without a form service: hand the message to WhatsApp or email
    if (mode === 'compose') {
      var names = { name: 'Name', email: 'Email', phone: 'Phone', organization: 'Organization', project_type: 'Project type', industry: 'Industry', title: 'Title', problem: 'Problem', solution: 'Solution', timeline: 'Timeline', budget: 'Budget', additional: 'Additional' };
      var text = Object.keys(names).filter(function (k) { return d[k].value.trim(); }).map(function (k) { return names[k] + ': ' + d[k].value.trim(); }).join('\n');
      if (form.dataset.wa) window.open('https://wa.me/' + form.dataset.wa + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
      else location.href = 'mailto:' + form.dataset.email + '?subject=' + encodeURIComponent('Project inquiry') + '&body=' + encodeURIComponent(text);
      status.className = 'status ok'; status.textContent = 'Your message is ready. Press send in the app that opens. Nothing is sent until you do.';
      return;
    }
    send.disabled = true; var label = send.textContent; send.textContent = 'Sending...';
    fetch(form.action, { method: 'POST', body: new FormData(form), headers: { 'X-Requested-With': 'XMLHttpRequest', 'Accept': 'application/json' }, credentials: 'same-origin' })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (res.ok && res.j.ok) { form.reset(); status.className = 'status ok'; status.textContent = res.j.message || 'Thank you. Your inquiry was sent.'; }
        else {
          if (res.j.errors && !Array.isArray(res.j.errors)) Object.keys(res.j.errors).forEach(function (k) { setErr(k, res.j.errors[k]); });
          status.className = 'status err'; status.textContent = res.j.message || 'Something went wrong. Please try again.';
        }
      })
      .catch(function () { status.className = 'status err'; status.textContent = 'Network error. Check your connection and try again.'; })
      .finally(function () { send.disabled = false; send.textContent = label; });
  });
})();
