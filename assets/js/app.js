/* Clean Car — interações do site */
(function () {
  "use strict";

  var DATA = window.CLEAN_CAR || {};
  var WA = "https://wa.me/" + (DATA.whatsapp || "5511947140781");
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function waLink(message) {
    return WA + "?text=" + encodeURIComponent(message);
  }

  /* ---------------- Header, progress, active nav ---------------- */
  var head = $("#siteHead");
  var progress = $("#progress");
  var navLinks = $$("#nav a");

  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (head) head.classList.toggle("scrolled", y > 24);
    if (progress) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.transform = "scaleX(" + (max > 0 ? Math.min(1, y / max) : 0) + ")";
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if ("IntersectionObserver" in window && navLinks.length) {
    var sections = navLinks
      .map(function (a) { return document.querySelector(a.getAttribute("href")); })
      .filter(Boolean);
    var navObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = "#" + entry.target.id;
        navLinks.forEach(function (a) {
          a.classList.toggle("active", a.getAttribute("href") === id);
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });
    sections.forEach(function (s) { navObs.observe(s); });
  }

  /* ---------------- Mobile menu ---------------- */
  var burger = $("#burger");
  var mobileMenu = $("#mobileMenu");
  var menuOpen = false;

  function setMenu(open) {
    menuOpen = open;
    document.body.classList.toggle("menu-open", open);
    document.body.classList.toggle("no-scroll", open);
    if (burger) {
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    }
    if (mobileMenu) mobileMenu.setAttribute("aria-hidden", String(!open));
  }

  if (burger) {
    burger.addEventListener("click", function () { setMenu(!menuOpen); });
  }
  if (mobileMenu) {
    $$("a", mobileMenu).forEach(function (a) {
      a.addEventListener("click", function () { setMenu(false); });
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && menuOpen) setMenu(false);
  });

  /* ---------------- Hero spotlight ---------------- */
  var hero = $(".hero");
  if (hero && !reduceMotion && window.matchMedia("(hover: hover)").matches) {
    var raf = null;
    hero.addEventListener("pointermove", function (e) {
      if (raf) return;
      raf = requestAnimationFrame(function () {
        var r = hero.getBoundingClientRect();
        hero.style.setProperty("--mx", ((e.clientX - r.left) / r.width) * 100 + "%");
        hero.style.setProperty("--my", ((e.clientY - r.top) / r.height) * 100 + "%");
        raf = null;
      });
    });
  }

  /* ---------------- Serviço -> WhatsApp ---------------- */
  $$("[data-service]").forEach(function (el) {
    var name = el.getAttribute("data-service");
    el.href = waLink("Olá! Vim pelo site e quero um orçamento de " + name + ". Vou mandar uma foto do carro.");
    el.target = "_blank";
    el.rel = "noopener";
  });

  /* ---------------- Antes e depois ---------------- */
  var compare = $("#compare");
  var range = $("#compareRange");
  var cases = [
    { before: "assets/img/ba1-before.jpg", after: "assets/img/ba1-after.jpg", title: "Lavagem essencial" },
    { before: "assets/img/ba2-before.jpg", after: "assets/img/ba2-after.jpg", title: "Lavagem essencial" }
  ];

  function setPos(value) {
    if (!compare) return;
    compare.style.setProperty("--pos", value + "%");
  }

  if (compare && range) {
    setPos(range.value);
    range.addEventListener("input", function () {
      setPos(range.value);
      compare.classList.add("touched");
    });
    range.addEventListener("pointerdown", function () {
      compare.classList.add("touched");
    });

    cases.forEach(function (c) {
      var img = new Image();
      img.src = c.after;
    });

    $$(".case-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var i = parseInt(btn.getAttribute("data-case"), 10) || 0;
        var c = cases[i];
        if (!c) return;
        var before = $(".layer-before", compare);
        var after = $(".layer-after", compare);
        if (before) before.src = c.before;
        if (after) after.src = c.after;
        if (before) before.alt = "Carro antes de " + c.title.toLowerCase();
        if (after) after.alt = "Carro depois de " + c.title.toLowerCase();
        var title = $("#caseTitle");
        if (title) title.textContent = c.title;
        range.value = 50;
        setPos(50);
        compare.classList.remove("touched");
        $$(".case-btn").forEach(function (b) {
          var active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
      });
    });
  }

  /* ---------------- Horário de funcionamento ---------------- */
  var HOURS = { 0: null, 1: [9, 18], 2: [9, 18], 3: [9, 18], 4: [9, 18], 5: [9, 18], 6: [9, 15] };
  var DAY_NAMES = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

  function localNow() {
    try {
      var parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Sao_Paulo",
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
      }).formatToParts(new Date());
      var map = {};
      parts.forEach(function (p) { map[p.type] = p.value; });
      var days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      return {
        day: days[map.weekday] != null ? days[map.weekday] : new Date().getDay(),
        minutes: (parseInt(map.hour, 10) % 24) * 60 + parseInt(map.minute, 10)
      };
    } catch (e) {
      var d = new Date();
      return { day: d.getDay(), minutes: d.getHours() * 60 + d.getMinutes() };
    }
  }

  function statusInfo() {
    var now = localNow();
    var today = HOURS[now.day];
    if (today && now.minutes >= today[0] * 60 && now.minutes < today[1] * 60) {
      return { open: true, short: "Fecha às " + today[1] + "h", long: "Aberto agora · até " + today[1] + "h" };
    }
    var nextDay = now.day;
    var nextHour = today && now.minutes < today[0] * 60 ? today[0] : null;
    if (nextHour === null) {
      for (var i = 1; i <= 7; i++) {
        var d = (now.day + i) % 7;
        if (HOURS[d]) { nextDay = d; nextHour = HOURS[d][0]; break; }
      }
    }
    var label = nextDay === now.day ? "hoje" : nextDay === (now.day + 1) % 7 ? "amanhã" : DAY_NAMES[nextDay];
    return { open: false, short: "Abre " + label + " às " + nextHour + "h", long: "Fechado · abre " + label + " às " + nextHour + "h" };
  }

  function paintStatus() {
    var st = statusInfo();
    var heroText = $("#heroStatusText");
    var heroSub = $("#heroStatusSub");
    var heroCard = $("#heroStatus");
    var studioPill = $("#studioStatus");
    var studioText = $("#studioStatusText");

    if (heroText) heroText.textContent = st.open ? "Aberto agora" : "Fechado agora";
    if (heroSub) heroSub.textContent = st.short;
    if (heroCard) heroCard.classList.toggle("closed", !st.open);
    if (studioText) studioText.textContent = st.long;
    if (studioPill) studioPill.classList.toggle("is-closed", !st.open);

    var now = localNow();
    $$("#hours [data-days]").forEach(function (row) {
      var days = row.getAttribute("data-days").split(",").map(Number);
      row.classList.toggle("today", days.indexOf(now.day) > -1);
    });
  }
  paintStatus();
  setInterval(paintStatus, 60000);

  /* ---------------- Reveal on scroll ---------------- */
  var revealItems = $$("[data-reveal]");

  function revealVisible() {
    var vh = window.innerHeight;
    revealItems.forEach(function (el) {
      if (el.classList.contains("in")) return;
      var top = el.getBoundingClientRect().top;
      if (top < vh * 0.96) el.classList.add("in");
    });
  }

  if (!("IntersectionObserver" in window) || reduceMotion) {
    revealItems.forEach(function (el) { el.classList.add("in"); });
  } else {
    var revealObs = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          obs.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0 });
    revealItems.forEach(function (el) { revealObs.observe(el); });

    // rede de segurança: rolagem rápida pode pular itens entre dois quadros
    var revealTick = false;
    function queueReveal() {
      if (revealTick) return;
      revealTick = true;
      requestAnimationFrame(function () {
        revealVisible();
        revealTick = false;
      });
    }
    window.addEventListener("scroll", queueReveal, { passive: true });
    window.addEventListener("resize", queueReveal);
    setTimeout(revealVisible, 400);
  }

  /* ---------------- Tabela de serviços ---------------- */
  var dialog = $("#servicesDialog");
  var list = $("#svcList");
  var filters = $("#svcFilters");
  var services = DATA.all || [];

  function money(n) {
    return "R$ " + Number(n).toFixed(2).replace(".", ",");
  }

  function renderServices(cat) {
    if (!list) return;
    var rows = services.filter(function (s) { return cat === "Todos" || s.cat === cat; });
    list.innerHTML = rows.map(function (s) {
      return (
        '<div class="svc-row">' +
          "<div><b>" + s.name + "</b>" +
          (s.note ? "<small>" + s.note + "</small>" : "<small>" + s.cat + "</small>") +
          "</div>" +
          '<div class="val"><b>' + money(s.price) + "</b><span>" + s.time + "</span></div>" +
        "</div>"
      );
    }).join("");
  }

  function openServices(e) {
    if (e) e.preventDefault();
    if (!dialog) {
      window.location.href = WA;
      return;
    }
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    document.body.classList.add("no-scroll");
    renderServices("Todos");
    if (filters) {
      $$("button", filters).forEach(function (b, i) {
        b.classList.toggle("is-active", i === 0);
      });
    }
  }

  function closeServices() {
    if (!dialog) return;
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
    document.body.classList.remove("no-scroll");
  }

  ["#openServices", "#openServicesFoot"].forEach(function (sel) {
    var el = $(sel);
    if (el) el.addEventListener("click", openServices);
  });

  if (dialog) {
    dialog.addEventListener("click", function (e) {
      if (e.target === dialog) closeServices();
    });
    dialog.addEventListener("close", function () {
      document.body.classList.remove("no-scroll");
    });
    var closeBtn = $("[data-close]", dialog);
    if (closeBtn) closeBtn.addEventListener("click", closeServices);
  }

  if (filters) {
    $$("button", filters).forEach(function (btn) {
      btn.addEventListener("click", function () {
        $$("button", filters).forEach(function (b) { b.classList.remove("is-active"); });
        btn.classList.add("is-active");
        renderServices(btn.getAttribute("data-filter") || "Todos");
      });
    });
  }

  /* ---------------- Ano no rodapé ---------------- */
  var year = $("#year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
