/* Clean Car — fios animados no fundo do hero (canvas 2D, sem dependências) */
(function () {
  "use strict";

  var canvas = document.getElementById("heroThreads");
  if (!canvas) return;

  var ctx = canvas.getContext("2d");
  if (!ctx) return;

  var hero = canvas.parentElement;

  /* Configuração — equivalente ao componente WebThreads */
  var CFG = {
    colors: ["#ff3927", "#ffffff"],
    coreColor: "#FFFFFF",
    threadCount: 6,
    spread: 0.18,
    lightMode: false,
    speed: 0.2,
    frequency: 5,
    taper: 1,
    position: 0.5,
    pinch: 0.5,
    nodes: 1,
    angle: 0,
    glow: 0.02,
    falloff: 0.6,
    thickness: 1.1,
    brightness: 0.6,
    opacity: 1,
    depth: 0,
    pulses: 0,
    mirror: true,
    shimmer: false,
    fade: 0,
    grain: 0.05,
    intro: true,
    mouseInteraction: true,
    mouseStrength: 0.5,
    pulseOnClick: true,
    paused: false
  };

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  var W = 0, H = 0, DPR = 1;
  var raf = null, running = false;
  var lastFrame = 0, elapsed = 0;
  var introStart = null;
  var visible = true;

  var mouse = { x: 0, y: 0, tx: 0, ty: 0, energy: 0 };
  var clickPulses = [];

  var noiseTile = null;
  var gradients = null;

  /* ---------- utilidades ---------- */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function hexToRgb(hex) {
    var h = hex.replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16)
    };
  }

  function rgba(hex, a) {
    var c = hexToRgb(hex);
    return "rgba(" + c.r + "," + c.g + "," + c.b + "," + a + ")";
  }

  function makeNoise() {
    var size = 110;
    var c = document.createElement("canvas");
    c.width = c.height = size;
    var nctx = c.getContext("2d");
    var img = nctx.createImageData(size, size);
    for (var i = 0; i < img.data.length; i += 4) {
      var v = Math.random() < 0.5 ? 0 : 255;
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = Math.random() * 46;
    }
    nctx.putImageData(img, 0, 0);
    return c;
  }

  function makeGradients() {
    var a = CFG.colors[0];
    var b = CFG.colors[1] || "#ffffff";
    var g1 = ctx.createLinearGradient(0, 0, W, 0);
    g1.addColorStop(0, rgba(a, 0));
    g1.addColorStop(0.13, rgba(a, 0.42));
    g1.addColorStop(0.5, rgba(b, 0.9));
    g1.addColorStop(0.87, rgba(a, 0.42));
    g1.addColorStop(1, rgba(a, 0));

    var g2 = ctx.createLinearGradient(0, 0, W, 0);
    g2.addColorStop(0, rgba(b, 0));
    g2.addColorStop(0.13, rgba(b, 0.3));
    g2.addColorStop(0.5, rgba(a, 0.85));
    g2.addColorStop(0.87, rgba(b, 0.3));
    g2.addColorStop(1, rgba(b, 0));

    return [g1, g2];
  }

  /* ---------- dimensionamento ---------- */
  function resize() {
    var rect = hero.getBoundingClientRect();
    W = Math.max(1, Math.round(rect.width));
    H = Math.max(1, Math.round(rect.height));
    DPR = Math.min(window.devicePixelRatio || 1, finePointer ? 2 : 1.5);

    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    gradients = makeGradients();

    if (reduceMotion) drawFrame(performance.now(), 0, 1);
  }

  /* ---------- desenho ---------- */
  function smoothPath(pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length - 2; i += 2) {
      var xc = (pts[i] + pts[i + 2]) / 2;
      var yc = (pts[i + 1] + pts[i + 3]) / 2;
      ctx.quadraticCurveTo(pts[i], pts[i + 1], xc, yc);
    }
    ctx.lineTo(pts[pts.length - 2], pts[pts.length - 1]);
  }

  function paint(pts, style, width, alpha) {
    if (alpha <= 0.002) return;
    ctx.globalAlpha = clamp(alpha * CFG.opacity, 0, 1);
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    smoothPath(pts);
    ctx.stroke();
  }

  function buildPoints(baseY, amp, phase, k, time) {
    var pts = [];
    var step = W > 900 ? 7 : 5;
    var centerY = H * CFG.position;
    var pinchK = CFG.pinch * 0.45;

    for (var x = 0; x <= W; x += step) {
      var xn = x / W;

      /* taper nas pontas + cintura no centro (pinch) */
      var env = Math.pow(Math.sin(Math.PI * xn), Math.max(0.35, 1 / Math.max(0.25, CFG.taper)));
      var waist = 1 - pinchK * Math.exp(-Math.pow((xn - 0.5) / 0.16, 2));

      var y = centerY + (baseY - centerY) * waist;
      y += Math.sin(x * k + phase) * amp * env;
      y += Math.sin(x * k * 0.5 - phase * 0.6 + 1.7) * amp * 0.35 * env;

      if (CFG.shimmer) {
        y += Math.sin(x * 0.11 + time * 3.2) * amp * 0.08;
      }

      /* interação com o mouse: os fios se afastam do cursor */
      if (CFG.mouseInteraction && mouse.energy > 0.01) {
        var dx = x - mouse.x;
        var dy = y - mouse.y;
        var d2 = dx * dx + dy * dy;
        var near = Math.exp(-d2 / 24200); /* ~155px */
        if (near > 0.01) {
          var push = (dy >= 0 ? 1 : -1) * near * 26 * CFG.mouseStrength * mouse.energy;
          y += push;
        }
      }

      /* pulsos de clique atravessando os fios */
      for (var p = 0; p < clickPulses.length; p++) {
        var pulse = clickPulses[p];
        var age = (time - pulse.t) / 1000;
        if (age < 0 || age > 1.5) continue;
        var radius = age * 380;
        var pdx = x - pulse.x;
        var pdy = y - pulse.y;
        var dist = Math.sqrt(pdx * pdx + pdy * pdy);
        var band = Math.exp(-Math.pow((dist - radius) / 62, 2)) * (1 - age / 1.5);
        if (band > 0.01) {
          y += (pdy >= 0 ? 1 : -1) * band * 24;
        }
      }

      pts.push(x, y);
    }

    return pts;
  }

  function drawFrame(now, time, intro) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    var w = W, h = H;
    if (!w || !h) return;

    ctx.save();
    if (CFG.angle) {
      ctx.translate(w / 2, h / 2);
      ctx.rotate((CFG.angle * Math.PI) / 180);
      ctx.translate(-w / 2, -h / 2);
    }
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    var centerY = h * CFG.position;
    var gap = h * CFG.spread * 0.52;
    var k = (Math.PI * 2 * CFG.frequency) / w;
    var ampBase = h * 0.022;
    var introEase = 1 - Math.pow(1 - intro, 3);
    var phaseBase = time * (0.18 + CFG.speed * 1.4);

    for (var i = 0; i < CFG.threadCount; i++) {
      var baseY = centerY + (i - (CFG.threadCount - 1) / 2) * gap;
      var amp = ampBase * (0.75 + (i % 3) * 0.18) * introEase;
      var phase = phaseBase + i * 0.9;
      var pts = buildPoints(baseY, amp, phase, k, now);

      var grad = gradients[i % gradients.length];
      var strength = (i % 2 === 0 ? 1 : 0.78) * introEase;

      /* halo (glow) */
      paint(pts, grad, 9 * CFG.thickness, (0.035 + CFG.glow * 1.6) * strength);
      paint(pts, grad, 4.2 * CFG.thickness, (0.075 + CFG.glow * 2.2) * strength);
      /* linha */
      paint(pts, grad, 1.25 * CFG.thickness, 0.5 * CFG.brightness * strength);
      /* núcleo branco */
      paint(pts, rgba(CFG.coreColor, 0.62), 0.7 * CFG.thickness, 0.5 * CFG.brightness * strength);

      if (CFG.mirror) {
        var mpts = [];
        for (var j = 0; j < pts.length; j += 2) {
          mpts.push(pts[j], h - pts[j + 1]);
        }
        paint(mpts, grad, 5.4 * CFG.thickness, (0.03 + CFG.glow) * strength * 0.75);
        paint(mpts, grad, 1.25 * CFG.thickness, 0.34 * CFG.brightness * strength);
        paint(mpts, rgba(CFG.coreColor, 0.55), 0.65 * CFG.thickness, 0.3 * CFG.brightness * strength);
      }

      /* nós discretos no meio do fio */
      if (CFG.nodes > 0) {
        var mid = pts[Math.floor(pts.length / 4) * 2] !== undefined
          ? Math.floor(pts.length / 4) * 2
          : 0;
        var nx = pts[mid], ny = pts[mid + 1];
        ctx.globalAlpha = 0.5 * introEase;
        ctx.fillStyle = rgba(CFG.coreColor, 0.9);
        ctx.beginPath();
        ctx.arc(nx, ny, 1.4, 0, Math.PI * 2);
        ctx.fill();

        if (CFG.mirror) {
          ctx.beginPath();
          ctx.arc(nx, h - ny, 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.globalCompositeOperation = "source-over";

    /* grão sutil */
    if (CFG.grain > 0 && noiseTile) {
      var pattern = ctx.createPattern(noiseTile, "repeat");
      if (pattern) {
        ctx.globalAlpha = CFG.grain * 0.8;
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, w, h);
      }
    }

    ctx.globalAlpha = 1;
    ctx.restore();
  }

  /* ---------- loop ---------- */
  function frame(now) {
    raf = null;
    if (!running) return;

    if (!lastFrame) lastFrame = now;
    var dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    elapsed += dt;

    if (introStart === null) introStart = now;
    var intro = CFG.intro ? clamp((now - introStart) / 1500, 0, 1) : 1;

    /* suaviza o mouse */
    mouse.x += (mouse.tx - mouse.x) * 0.09;
    mouse.y += (mouse.ty - mouse.y) * 0.09;

    /* limpa pulsos antigos */
    if (clickPulses.length) {
      clickPulses = clickPulses.filter(function (p) {
        return now - p.t < 1600;
      });
    }

    drawFrame(now, elapsed, intro);
    raf = requestAnimationFrame(frame);
  }

  function start() {
    if (reduceMotion || CFG.paused) return;
    if (running) return;
    running = true;
    lastFrame = 0;
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = null;
    lastFrame = 0;
  }

  /* ---------- eventos ---------- */
  if (CFG.mouseInteraction && finePointer) {
    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      mouse.tx = e.clientX - r.left;
      mouse.ty = e.clientY - r.top;
      mouse.energy = 1;
    }, { passive: true });

    hero.addEventListener("pointerleave", function () {
      mouse.energy = 0;
      mouse.tx = W * 0.5;
      mouse.ty = H * CFG.position;
    });
  }

  if (CFG.pulseOnClick) {
    hero.addEventListener("pointerdown", function (e) {
      var r = hero.getBoundingClientRect();
      var x = e.clientX - r.left;
      var y = e.clientY - r.top;
      if (x < 0 || y < 0 || x > W || y > H) return;
      clickPulses.push({ x: x, y: y, t: performance.now() });
    }, { passive: true });
  }

  if ("ResizeObserver" in window) {
    new ResizeObserver(function () {
      resize();
      if (reduceMotion) drawFrame(performance.now(), 0, 1);
    }).observe(hero);
  } else {
    window.addEventListener("resize", function () {
      resize();
      if (reduceMotion) drawFrame(performance.now(), 0, 1);
    });
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      stop();
    } else if (visible) {
      start();
    }
  });

  if ("IntersectionObserver" in window && !reduceMotion) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        visible = entry.isIntersecting;
        if (visible && !document.hidden) start();
        else stop();
      });
    }, { threshold: 0 }).observe(hero);
  }

  /* ---------- init ---------- */
  noiseTile = makeNoise();
  resize();
  mouse.tx = W * 0.5;
  mouse.ty = H * CFG.position;

  if (reduceMotion) {
    drawFrame(performance.now(), 0, 1);
  } else {
    start();
  }
})();
