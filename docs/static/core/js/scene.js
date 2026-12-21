/* Qualation 3D background: one particle field that changes shape as you scroll.
   Q mark (hero) -> neural network (services) -> machine grid (demos) -> globe (contact).
   Does nothing if WebGL or Three.js is unavailable. */
(function () {
  var canvas = document.getElementById('scene');
  if (!canvas || !window.THREE) return;
  var renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, alpha: true }); }
  catch (e) { canvas.style.display = 'none'; return; }

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = window.matchMedia('(max-width: 760px)').matches;
  var N = small ? 3500 : 9000, TAU = Math.PI * 2;
  var dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
  renderer.setPixelRatio(dpr);
  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.z = 8;

  function rnd(a) { return (Math.random() - 0.5) * a; }
  function build(fn) {
    var a = new Float32Array(N * 3);
    for (var i = 0; i < N; i++) { var p = fn(i, i / N); a[i * 3] = p[0]; a[i * 3 + 1] = p[1]; a[i * 3 + 2] = p[2]; }
    return new THREE.BufferAttribute(a, 3);
  }
  // 1. The Q: a thick ring plus a tail
  var qShape = build(function (i, f) {
    if (f < 0.82) {
      var t = Math.random() * TAU, v = Math.random() * TAU, r = 0.42 * Math.sqrt(Math.random()) + 0.05;
      var R = 1.75 + r * Math.cos(v);
      return [R * Math.cos(t), R * Math.sin(t), r * Math.sin(v) + 0.25 * Math.sin(t * 2)];
    }
    var u = Math.random();
    return [0.25 + u * 2.1 + rnd(0.22), -0.35 - u * 1.75 + Math.sin(u * Math.PI) * 0.3 + rnd(0.22), 0.55 + rnd(0.2)];
  });
  // 2. Neural network: layered nodes and the links between them
  var layers = [4, 6, 6, 3], nodes = layers.map(function (n, l) {
    var out = [];
    for (var k = 0; k < n; k++) out.push([(l - 1.5) * 1.6, (k - (n - 1) / 2) * 0.82, rnd(0.8)]);
    return out;
  });
  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  var netShape = build(function (i, f) {
    var l = (Math.random() * 3) | 0;
    if (f < 0.45) { var n = pick(nodes[(Math.random() * 4) | 0]); return [n[0] + rnd(0.2), n[1] + rnd(0.2), n[2] + rnd(0.2)]; }
    var a = pick(nodes[l]), b = pick(nodes[l + 1]), u = Math.random();
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  });
  // 3. A grid of blocks, like machines on a floor
  var gridShape = build(function (i) {
    var c = i % 25, x = (c % 5 - 2) * 0.95, z = (Math.floor(c / 5) - 2) * 0.95;
    var h = 0.35 + ((c * 7) % 5) * 0.28;
    return [x + rnd(0.5), -1.1 + Math.random() * h, z + rnd(0.5)];
  });
  // 4. Globe
  var globeShape = build(function (i, f) {
    var y = 1 - 2 * f, r = Math.sqrt(1 - y * y), t = i * 2.399963;
    return [2.2 * r * Math.cos(t), 2.2 * y, 2.2 * r * Math.sin(t)];
  });

  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', qShape);
  geo.setAttribute('p1', netShape);
  geo.setAttribute('p2', gridShape);
  geo.setAttribute('p3', globeShape);
  geo.setAttribute('seed', new THREE.BufferAttribute(new Float32Array(N).map(Math.random), 1));
  var uni = { uMix: { value: 0 }, uTime: { value: 0 }, uMouse: { value: new THREE.Vector2(9, 9) }, uAlpha: { value: 1 },
              uSize: { value: (small ? 22 : 26) * dpr } };
  var mat = new THREE.ShaderMaterial({
    uniforms: uni, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: [
      'attribute vec3 p1,p2,p3; attribute float seed;',
      'uniform float uMix,uTime,uSize; uniform vec2 uMouse;',
      'varying float vS;',
      'void main(){',
      ' float m=clamp(uMix+(seed-.5)*.25,0.,3.);',
      ' vec3 p=mix(position,p1,smoothstep(0.,1.,m));',
      ' p=mix(p,p2,smoothstep(1.,2.,m)); p=mix(p,p3,smoothstep(2.,3.,m));',
      ' float burst=sin(fract(m)*3.14159);',
      ' p+=vec3(sin(seed*91.),cos(seed*57.),sin(seed*33.))*burst*.55;',
      ' p+=.025*vec3(sin(uTime+seed*40.),cos(uTime*.8+seed*70.),0.);',
      ' vec4 mv=modelViewMatrix*vec4(p,1.);',
      ' gl_Position=projectionMatrix*mv;',
      ' vec2 d=gl_Position.xy/gl_Position.w-uMouse; float k=smoothstep(.28,0.,length(d));',
      ' gl_Position.xy+=normalize(d+.0001)*k*.09*gl_Position.w;',
      ' gl_PointSize=uSize*(.45+seed*.9)/-mv.z;',
      ' vS=seed;',
      '}'].join('\n'),
    fragmentShader: [
      'uniform float uAlpha; varying float vS;',
      'void main(){',
      ' float d=length(gl_PointCoord-.5); if(d>.5) discard;',
      ' vec3 c=mix(vec3(.92,.94,1.),vec3(.35,.62,1.),step(.6,vS)); c=mix(c,vec3(.66,.55,.98),step(.85,vS));',
      ' gl_FragColor=vec4(c,smoothstep(.5,.1,d)*.75*uAlpha);',
      '}'].join('\n')
  });
  var cloud = new THREE.Points(geo, mat);
  cloud.frustumCulled = false;
  scene.add(cloud);

  var w = 0, h = 0, mx = 0, my = 0, tmx = 0, tmy = 0, queued = false;
  function resize() {
    w = window.innerWidth; h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    draw();
  }
  function target() {
    var marks = ['home', 'services', 'lab', 'contact'], mid = window.scrollY + h * 0.5, prev = 0;
    for (var i = 1; i < marks.length; i++) {
      var el = document.getElementById(marks[i]);
      if (!el) continue;
      var top = el.getBoundingClientRect().top + window.scrollY;
      if (mid < top) return prev + Math.max(0, 1 - (top - mid) / (h * 0.7));
      prev = i;
    }
    return prev;
  }
  var clock = new THREE.Clock();
  function draw() {
    var t = reduce ? 0 : clock.getElapsedTime();
    var goal = target();
    uni.uMix.value = reduce ? Math.round(goal) : uni.uMix.value + (goal - uni.uMix.value) * 0.07;
    mx += (tmx - mx) * 0.05; my += (tmy - my) * 0.05;
    uni.uTime.value = t;
    var wide = w > 900, m = uni.uMix.value;
    var x = wide ? (m < 0.5 ? 2.5 : 2.9 * Math.cos(m * Math.PI)) : 0;
    cloud.position.x += (x - cloud.position.x) * 0.05;
    cloud.position.y = wide ? 0 : 1.5;
    cloud.scale.setScalar(wide ? 1 : 0.62);
    cloud.rotation.y = Math.sin(t * 0.25) * 0.35 + mx * 0.35 + Math.max(0, m - 2) * t * 0.08;
    cloud.rotation.x = my * 0.2 + (m > 1 && m < 3 ? (1 - Math.abs(m - 2)) * 0.5 : 0);
    uni.uAlpha.value = window.scrollY < h * 0.5 ? (wide ? 1 : 0.6) : 0.34;
    renderer.render(scene, camera);
  }
  function loop() { queued = false; if (document.hidden) return; draw(); start(); }
  function start() { if (!queued && !reduce) { queued = true; requestAnimationFrame(loop); } }
  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', function (e) {
    tmx = e.clientX / w * 2 - 1; tmy = e.clientY / h * 2 - 1;
    uni.uMouse.value.set(tmx, -tmy);
  }, { passive: true });
  document.addEventListener('visibilitychange', start);
  if (reduce) window.addEventListener('scroll', draw, { passive: true });
  resize(); start();
})();
