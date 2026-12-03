/* Clean Car — etapa de pagamento dos CTAs genéricos + foco animado do título */
(function () {
  "use strict";

  var dlg = document.getElementById("payDialog");
  if (!dlg || typeof dlg.showModal !== "function") return;

  var opts = Array.prototype.slice.call(dlg.querySelectorAll(".pay-opt"));
  var cont = document.getElementById("payContinue");
  var skip = document.getElementById("paySkip");
  var pendingUrl = null;
  var selected = "";
  var lastTrigger = null;

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- intercepta cliques em links de orçamento ---------- */
  function isQuoteLink(a) {
    if (!a || !a.href || a.href.indexOf("wa.me") === -1) return false;
    if (a.hasAttribute("data-no-pay")) return false;
    var m = a.href.match(/[?&]text=([^&]*)/);
    if (!m) return false;
    var text = "";
    try {
      text = decodeURIComponent(m[1].replace(/\+/g, " ")).toLowerCase();
    } catch (e) {
      return false;
    }
    return text.indexOf("orçamento") !== -1 || text.indexOf("orcamento") !== -1;
  }

  /* nome do serviço: vem do card clicado (data-service) ou do texto do orçamento */
  function serviceName(a) {
    var holder = a.closest ? a.closest("[data-service]") : null;
    if (holder) {
      var direct = holder.getAttribute("data-service");
      if (direct) return direct.trim();
    }
    var text = "";
    try {
      text = new URL(a.href).searchParams.get("text") || "";
    } catch (e) {
      return "";
    }
    var m = text.match(/orçamento de (.+?)\.(?:\s|$)/i);
    return m ? m[1].trim() : "";
  }

  function openDialog(a) {
    pendingUrl = a.href;
    lastTrigger = a;
    selected = "";
    opts.forEach(function (o) { o.setAttribute("aria-checked", "false"); });
    cont.disabled = true;

    /* o título passa a ser o serviço escolhido (ou a forma de pagamento) */
    var chosen = serviceName(a);
    setSentence(chosen || "Como prefere pagar?", !!chosen);

    /* mantém apenas uma camada de modal aberta */
    Array.prototype.forEach.call(document.querySelectorAll("dialog[open]"), function (d) {
      if (d !== dlg) d.close();
    });

    if (window.CleanCarFlip) window.CleanCarFlip.closeAll();

    dlg.showModal();
    document.body.classList.add("no-scroll");
    requestAnimationFrame(function () {
      document.body.classList.add("no-scroll");
      if (opts[0]) opts[0].focus({ preventScroll: true });
      startFocus();
    });
  }

  function closeDialog() {
    if (dlg.open) dlg.close();
    stopFocus();
    if (!document.querySelector("dialog[open]")) {
      document.body.classList.remove("no-scroll");
    }
  }

  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href*="wa.me"]') : null;
    if (!a) return;

    /* cards de serviço: quem trata a virada é o flip.js */
    if (a.closest(".card-flip")) return;

    if (!isQuoteLink(a)) return;
    e.preventDefault();
    openDialog(a);
  }, true);

  /* ---------- seleção ---------- */
  function select(btn) {
    selected = btn.getAttribute("data-pay") || "";
    opts.forEach(function (o) {
      o.setAttribute("aria-checked", o === btn ? "true" : "false");
    });
    cont.disabled = !selected;
  }

  opts.forEach(function (btn) {
    btn.addEventListener("click", function () { select(btn); });
  });

  var group = dlg.querySelector(".pay-options");
  if (group) {
    group.addEventListener("keydown", function (e) {
      var i = opts.indexOf(document.activeElement);
      if (i < 0) return;
      var dir = 0;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") dir = 1;
      else if (e.key === "ArrowUp" || e.key === "ArrowLeft") dir = -1;
      if (!dir) return;
      e.preventDefault();
      var next = opts[(i + dir + opts.length) % opts.length];
      next.focus();
      select(next);
    });
  }

  /* ---------- ações ---------- */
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

  cont.addEventListener("click", function () {
    if (!pendingUrl || !selected) return;
    window.open(withPayment(pendingUrl, selected), "_blank", "noopener");
    closeDialog();
  });

  if (skip) {
    skip.addEventListener("click", function () {
      if (pendingUrl) window.open(pendingUrl, "_blank", "noopener");
      closeDialog();
    });
  }

  dlg.addEventListener("click", function (e) {
    if (e.target === dlg) closeDialog();
  });

  var closeBtn = dlg.querySelector("[data-pay-close]");
  if (closeBtn) closeBtn.addEventListener("click", closeDialog);

  dlg.addEventListener("close", function () {
    stopFocus();
    if (!document.querySelector("dialog[open]")) {
      document.body.classList.remove("no-scroll");
    }
    if (lastTrigger && document.contains(lastTrigger)) lastTrigger.focus({ preventScroll: true });
  });

  /* ---------- TrueFocus: foco sequencial com colchetes ---------- */
  var tf = dlg.querySelector(".true-focus");
  var titleEl = tf ? tf.closest("h3") || tf : null;
  var words = tf ? Array.prototype.slice.call(tf.querySelectorAll(".tf-word")) : [];
  var frame = tf ? tf.querySelector(".tf-frame") : null;
  var tfTimer = null;
  var tfIndex = 0;
  var tfCurrent = 0;

  /* troca a frase do título e recria as palavras animadas */
  function setSentence(sentence, isService) {
    if (!tf) return;
    stopFocus();
    tf.classList.remove("tf-ready", "is-service");
    words.forEach(function (w) {
      if (w.parentNode) w.parentNode.removeChild(w);
    });
    words = [];

    sentence.split(/\s+/).filter(Boolean).forEach(function (word) {
      var el = document.createElement("span");
      el.className = "tf-word";
      el.textContent = word;
      el.setAttribute("aria-hidden", "true");
      tf.insertBefore(el, frame);
      words.push(el);
    });

    if (isService) tf.classList.add("is-service");
    if (titleEl) titleEl.setAttribute("aria-label", sentence);
    tfStyleReset();
  }

  function tfStyleReset() {
    if (!frame) return;
    frame.style.left = "";
    frame.style.top = "";
    frame.style.width = "";
    frame.style.height = "";
  }

  function placeFrame(i) {
    if (!tf || !frame || !words[i]) return;
    var r = words[i].getBoundingClientRect();
    var host = tf.getBoundingClientRect();
    var padX = 10;
    var padY = 7;
    frame.style.left = r.left - host.left - padX + "px";
    frame.style.top = r.top - host.top - padY + "px";
    frame.style.width = r.width + padX * 2 + "px";
    frame.style.height = r.height + padY * 2 + "px";
  }

  function setFocus(i) {
    tfCurrent = i;
    words.forEach(function (w, j) {
      w.classList.toggle("is-on", j === i);
    });
    placeFrame(i);
  }

  function tick() {
    setFocus(tfIndex);
    tfIndex = (tfIndex + 1) % words.length;
    tfTimer = setTimeout(tick, 1000);
  }

  function startFocus() {
    if (!tf || !words.length || reduceMotion) return;
    tf.classList.add("tf-ready");
    tfIndex = 0;
    tick();
  }

  function stopFocus() {
    if (tfTimer) clearTimeout(tfTimer);
    tfTimer = null;
  }

  if (tf) {
    window.addEventListener("resize", function () {
      if (dlg.open && tf.classList.contains("tf-ready")) placeFrame(tfCurrent);
    });
  }
})();
