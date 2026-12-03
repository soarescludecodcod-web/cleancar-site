/* Clean Car — flip card de orçamento (virada 3D, pagamento e agendamento) */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var SPRING = { k: 170, c: 20, tilt: 12, scale: 1.03 };
  var flips = [];

  var SVG_X = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  var SVG_ARROW = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var SVG_CAL = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 9.5h17M8 3.5v3M16 3.5v3"/></svg>';

  function node(tag, cls) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    return n;
  }

  function setInert(n, on) {
    if (!n) return;
    if (on) n.setAttribute("inert", "");
    else n.removeAttribute("inert");
  }

  function withPayment(url, method) {
    try {
      var u = new URL(url);
      var text = (u.searchParams.get("text") || "").replace(/\s+$/, "");
      text += (text ? "\n\n" : "") + "Forma de pagamento: " + method;
      u.searchParams.set("text", text);
      return u.toString();
    } catch (e) {
      return url;
    }
  }

  function buildBack(card, name) {
    var priceEl = card.querySelector(".price b");
    var timeEl = card.querySelector(".time");

    var back = node("div", "card card-back card-face");
    back.setAttribute("role", "group");
    back.setAttribute("aria-label", "Orçamento de " + name);

    var top = node("div", "card-back-top");
    var chip = node("span", "chip");
    chip.textContent = "Orçamento";
    var close = node("button", "card-back-close");
    close.type = "button";
    close.setAttribute("aria-label", "Voltar para " + name);
    close.innerHTML = SVG_X;
    top.appendChild(chip);
    top.appendChild(close);

    var title = node("h3", "card-back-title");
    title.textContent = name;
    title.tabIndex = -1;

    var price = node("div", "card-back-price");
    var block = node("div");
    var small = node("small");
    small.textContent = "A partir de";
    var value = node("b");
    var priceText = priceEl ? priceEl.textContent.trim() : "";
    value.textContent = priceText ? priceText.replace(/^R\$/, "R$ ") : "Sob consulta";
    block.appendChild(small);
    block.appendChild(value);
    var time = node("span", "card-back-time");
    time.textContent = timeEl ? timeEl.textContent.trim() : "";
    price.appendChild(block);
    price.appendChild(time);

    var label = node("span", "card-back-label");
    label.textContent = "Forma de pagamento";

    var pay = node("div", "card-back-pay");
    pay.setAttribute("role", "radiogroup");
    pay.setAttribute("aria-label", "Forma de pagamento");
    var payOpts = ["PIX", "Débito", "Crédito", "Dinheiro"].map(function (method) {
      var btn = node("button", "card-back-opt");
      btn.type = "button";
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", "false");
      btn.setAttribute("data-pay", method);
      var copy = node("span");
      copy.textContent = method;
      var dot = node("i", "card-back-dot");
      dot.setAttribute("aria-hidden", "true");
      btn.appendChild(copy);
      btn.appendChild(dot);
      pay.appendChild(btn);
      return btn;
    });

    var actions = node("div", "card-back-actions");
    var go = node("button", "btn btn--wa btn--sm card-back-go");
    go.type = "button";
    go.disabled = true;
    go.innerHTML = "Continuar no WhatsApp" + SVG_ARROW;
    var more = node("div", "card-back-more");
    var sched = node("button", "card-back-skip card-back-sched");
    sched.type = "button";
    sched.innerHTML = SVG_CAL + "Agendar";
    var skipBtn = node("button", "card-back-skip");
    skipBtn.type = "button";
    skipBtn.textContent = "Só orçamento";
    more.appendChild(sched);
    more.appendChild(skipBtn);
    actions.appendChild(go);
    actions.appendChild(more);

    back.appendChild(top);
    back.appendChild(title);
    back.appendChild(price);
    back.appendChild(label);
    back.appendChild(pay);
    back.appendChild(actions);
    back.setAttribute("aria-hidden", "true");
    setInert(back, true);

    return { back: back, title: title, close: close, pay: pay, payOpts: payOpts, go: go, skip: skipBtn, sched: sched };
  }

  function setup(card) {
    if (!card) return null;
    var existing = card.closest ? card.closest(".card-flip") : null;
    if (existing && existing.__flip) return existing.__flip;

    var name = card.getAttribute("data-service") || "Serviço";
    var href = card.getAttribute("href") || "";
    var wrap = node("div", "card-flip");
    var inner = node("div", "card-flip-inner");
    wrap.setAttribute("data-flip", "");
    card.classList.add("card-front", "card-face");
    card.setAttribute("aria-expanded", "false");

    card.parentNode.insertBefore(wrap, card);
    inner.appendChild(card);
    wrap.appendChild(inner);

    var parts = buildBack(card, name);
    inner.appendChild(parts.back);

    var glare = node("div", "card-glare");
    glare.setAttribute("aria-hidden", "true");
    card.appendChild(glare);

    var st = {
      angle: 0, target: 0, vel: 0, raf: null, lastT: 0,
      flipped: false, down: false, drag: false, moved: false,
      sx: 0, startAngle: 0, lastAngle: 0, pt: 0, focusTimer: null
    };
    var rec = { wrap: wrap, inner: inner, card: card, parts: parts, state: st, method: "" };
    wrap.__flip = rec;
    flips.push(rec);

    function paint() {
      inner.style.transform = "rotateY(" + st.angle.toFixed(2) + "deg)";
    }

    function startSpring() {
      if (st.raf) return;
      st.lastT = performance.now();
      st.raf = requestAnimationFrame(step);
    }

    function step(now) {
      st.raf = null;
      var dt = Math.min(0.032, Math.max(0.008, (now - st.lastT) / 1000));
      st.lastT = now;
      st.vel += (st.target - st.angle) * SPRING.k * dt;
      st.vel *= Math.exp(-SPRING.c * dt);
      st.angle += st.vel * dt;
      if (Math.abs(st.target - st.angle) < 0.2 && Math.abs(st.vel) < 0.8) {
        st.angle = st.target;
        st.vel = 0;
        paint();
        return;
      }
      paint();
      st.raf = requestAnimationFrame(step);
    }

    function stopSpring() {
      if (st.raf) cancelAnimationFrame(st.raf);
      st.raf = null;
    }

    function focusLater(target) {
      if (st.focusTimer) clearTimeout(st.focusTimer);
      var delay = reduceMotion ? 0 : 320;
      st.focusTimer = setTimeout(function () {
        if (target && document.contains(target)) target.focus({ preventScroll: true });
      }, delay);
    }

    function setFlipped(on, moveFocus) {
      if (st.focusTimer) {
        clearTimeout(st.focusTimer);
        st.focusTimer = null;
      }
      var changed = st.flipped !== on;
      st.flipped = on;
      st.target = on ? 180 : 0;
      wrap.classList.toggle("is-flipped", on);
      if (changed) {
        setInert(card, on);
        setInert(parts.back, !on);
        parts.back.setAttribute("aria-hidden", on ? "false" : "true");
        card.setAttribute("aria-expanded", on ? "true" : "false");
      }
      if (on && moveFocus) focusLater(parts.title);
      if (!on && moveFocus) {
        if (st.focusTimer) clearTimeout(st.focusTimer);
        card.focus({ preventScroll: true });
      }
      if (reduceMotion) {
        stopSpring();
        st.angle = st.target;
        st.vel = 0;
        paint();
      } else {
        startSpring();
      }
    }

    function choose(btn) {
      rec.method = btn.getAttribute("data-pay") || "";
      parts.payOpts.forEach(function (o) {
        o.setAttribute("aria-checked", o === btn ? "true" : "false");
      });
      parts.go.disabled = !rec.method;
    }

    parts.payOpts.forEach(function (btn) {
      btn.addEventListener("click", function () { choose(btn); });
    });

    parts.pay.addEventListener("keydown", function (e) {
      var i = parts.payOpts.indexOf(document.activeElement);
      if (i < 0) return;
      var dir = 0;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") dir = 1;
      else if (e.key === "ArrowUp" || e.key === "ArrowLeft") dir = -1;
      if (!dir) return;
      e.preventDefault();
      var next = parts.payOpts[(i + dir + parts.payOpts.length) % parts.payOpts.length];
      next.focus();
      choose(next);
    });

    parts.go.addEventListener("click", function () {
      if (!rec.method || !href) return;
      window.open(withPayment(href, rec.method), "_blank", "noopener");
    });

    parts.skip.addEventListener("click", function () {
      if (href) window.open(href, "_blank", "noopener");
    });

    parts.sched.addEventListener("click", function () {
      if (window.CleanCarSchedule) {
        window.CleanCarSchedule.open(name, rec.method, parts.sched);
      } else if (href) {
        window.open(href, "_blank", "noopener");
      }
    });

    parts.close.addEventListener("click", function () {
      setFlipped(false, true);
    });

    /* arrastar para virar */
    function onMove(e) {
      if (!st.down) return;
      var dx = e.clientX - st.sx;
      if (!st.drag && Math.abs(dx) < 5) return;
      if (!st.drag) {
        st.drag = true;
        st.moved = true;
        stopSpring();
        wrap.classList.add("is-dragging");
        wrap.style.transform = "";
        card.style.removeProperty("--gx");
        card.style.removeProperty("--gy");
      }
      e.preventDefault();
      var w = wrap.getBoundingClientRect().width || 320;
      var raw = st.startAngle + (dx / (w * 0.9)) * 180;
      st.angle = Math.max(-25, Math.min(205, raw));
      var now = performance.now();
      var dt = Math.max(0.008, (now - st.pt) / 1000);
      st.vel = (st.angle - st.lastAngle) / dt;
      st.lastAngle = st.angle;
      st.pt = now;
      paint();
    }

    function release() {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    }

    function onUp() {
      if (!st.down) return;
      st.down = false;
      release();
      if (!st.drag) return;
      st.drag = false;
      wrap.classList.remove("is-dragging");
      var now = performance.now();
      if (now - st.pt > 140) st.vel = 0;
      var projected = st.angle + Math.max(-50, Math.min(50, st.vel * 0.12));
      setFlipped(projected > 90, true);
      setTimeout(function () { st.moved = false; }, 350);
    }

    card.addEventListener("pointerdown", function (e) {
      if (st.flipped) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      st.down = true;
      st.drag = false;
      st.moved = false;
      st.sx = e.clientX;
      st.startAngle = st.angle;
      st.lastAngle = st.angle;
      st.pt = performance.now();
      st.vel = 0;
      window.addEventListener("pointermove", onMove, { passive: false });
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    });

    /* tilt + glare (só no desktop com mouse) */
    if (!reduceMotion && finePointer) {
      wrap.addEventListener("pointermove", function (e) {
        if (st.flipped || st.down || st.drag) return;
        var r = wrap.getBoundingClientRect();
        if (!r.width || !r.height) return;
        var px = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
        var py = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
        var ry = (px - 0.5) * 2 * SPRING.tilt;
        var rx = (0.5 - py) * 2 * SPRING.tilt;
        wrap.style.transform =
          "rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) +
          "deg) scale(" + SPRING.scale + ")";
        card.style.setProperty("--gx", (px * 100).toFixed(1) + "%");
        card.style.setProperty("--gy", (py * 100).toFixed(1) + "%");
      }, { passive: true });

      wrap.addEventListener("pointerleave", function () {
        if (st.down) return;
        wrap.style.transform = "";
      });
    }

    rec.setFlipped = setFlipped;

    return rec;
  }

  function anyDialogOpen() {
    return !!document.querySelector("dialog[open]");
  }

  function open(wrap) {
    var rec = wrap && wrap.__flip;
    if (!rec) return;
    if (anyDialogOpen()) {
      Array.prototype.forEach.call(document.querySelectorAll("dialog[open]"), function (d) {
        d.close();
      });
    }
    closeAll(wrap);
    wrap.style.transform = "";
    rec.setFlipped(true, true);
    var r = wrap.getBoundingClientRect();
    if (r.top < 12 || r.bottom > window.innerHeight - 12) {
      wrap.scrollIntoView({ block: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
    }
  }

  function closeAll(except) {
    flips.forEach(function (rec) {
      if (rec.wrap !== except && rec.state.target !== 0) {
        rec.setFlipped(false, false);
      }
    });
  }

  function init(selector) {
    Array.prototype.forEach.call(
      document.querySelectorAll(selector || "a.card[data-service]"),
      setup
    );
  }

  /* clique no card da frente vira para o verso */
  document.addEventListener("click", function (e) {
    var front = e.target && e.target.closest ? e.target.closest(".card-front") : null;
    if (!front) return;
    var wrap = front.closest(".card-flip");
    if (!wrap || !wrap.__flip) return;
    e.preventDefault();
    if (wrap.__flip.state.moved) {
      wrap.__flip.state.moved = false;
      return;
    }
    open(wrap);
  }, true);

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" || anyDialogOpen()) return;
    var opened = null;
    flips.forEach(function (rec) {
      if (rec.state.target === 180) opened = rec;
    });
    if (!opened) return;
    e.preventDefault();
    opened.setFlipped(false, true);
  });

  window.CleanCarFlip = {
    setup: setup,
    init: init,
    open: open,
    closeAll: closeAll,
    withPayment: withPayment,
    flips: flips
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { init(); });
  } else {
    init();
  }
})();
