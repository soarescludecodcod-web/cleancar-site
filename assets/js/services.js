/* Clean Car — catálogo completo de serviços */
(function () {
  "use strict";

  var data = window.CLEAN_CAR || {};
  var services = data.all || [];
  var grid = document.getElementById("svcGrid");
  if (!grid || !services.length) return;

  var WA = "https://wa.me/" + (data.whatsapp || "5511947140781");
  var countEl = document.getElementById("svcCount");
  var emptyEl = document.getElementById("svcEmpty");
  var searchEl = document.getElementById("svcSearch");
  var clearBtn = document.getElementById("svcClear");
  var filterWrap = document.getElementById("svcFilters");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var CATS = [
    {
      label: "Higienização",
      key: "higienizacao",
      desc: "Estofados, carpetes, teto e ar-condicionado. Remove manchas, sujeira e odores."
    },
    {
      label: "Estética",
      key: "estetica",
      desc: "Insulfilm, faróis, plásticos e rodas. Acabamento, proteção e presença."
    },
    {
      label: "Lavagens",
      key: "lavagens",
      desc: "Da lavagem essencial à técnica, de chassi e de motor. Por dentro e por fora."
    },
    {
      label: "Polimentos",
      key: "polimentos",
      desc: "Correção de pintura para devolver brilho, profundidade e uniformidade."
    },
    {
      label: "Geral",
      key: "geral",
      desc: "Manutenção rápida do dia a dia: óleo, freios e mão de obra."
    }
  ];

  var CLOCK = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  var ARROW = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var groups = [];
  var state = { cat: "Todos", q: "" };

  function node(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function moneyValue(value) {
    return Number(value).toFixed(2).replace(".", ",");
  }

  function sentence(text) {
    var s = String(text || "");
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  }

  function normalize(text) {
    var s = String(text || "");
    try {
      return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    } catch (e) {
      return s.toLowerCase();
    }
  }

  function fullName(service) {
    return service.note ? service.name + " (" + service.note + ")" : service.name;
  }

  /* o diálogo de agendamento desta página lista o catálogo inteiro */
  data.scheduleServices = services.map(fullName);

  function quoteHref(name) {
    return WA + "?text=" + encodeURIComponent(
      "Olá! Vim pelo site e quero um orçamento de " + name + ". Vou mandar uma foto do carro."
    );
  }

  function makeCard(service, catDesc) {
    var name = fullName(service);
    var card = node("a", "card svc-card");
    card.href = quoteHref(name);
    card.target = "_blank";
    card.rel = "noopener";
    card.setAttribute("data-service", name);
    card.setAttribute("aria-label", "Ver orçamento e pagamento de " + name);

    var top = node("div", "card-top");
    top.appendChild(node("span", "chip", service.cat));
    card.appendChild(top);

    card.appendChild(node("h3", "", service.name));
    card.appendChild(node("p", "", service.note ? sentence(service.note) : catDesc));

    var price = node("div", "price");
    var block = node("div");
    block.appendChild(node("small", "", "A partir de"));
    var value = node("b");
    value.appendChild(node("sup", "", "R$"));
    value.appendChild(document.createTextNode(moneyValue(service.price)));
    block.appendChild(value);

    var time = node("span", "time");
    time.innerHTML = CLOCK;
    time.appendChild(document.createTextNode(service.time || ""));
    price.appendChild(block);
    price.appendChild(time);
    card.appendChild(price);

    var cta = node("div", "card-cta");
    cta.appendChild(document.createTextNode("Orçamento e agendamento"));
    var circle = node("span", "circle");
    circle.setAttribute("aria-hidden", "true");
    circle.innerHTML = ARROW;
    cta.appendChild(circle);
    card.appendChild(cta);

    card.setAttribute(
      "data-search",
      normalize([service.name, service.note || "", service.cat, service.time || ""].join(" "))
    );

    return card;
  }

  function build() {
    services.forEach(function (service) {
      var cat = CATS.find(function (c) { return c.label === service.cat; });
      if (!cat) return;

      var group = groups.find(function (g) { return g.cat === cat.label; });
      if (!group) {
        var section = node("section", "svc-group");
        section.setAttribute("data-cat", cat.label);

        var head = node("div", "svc-group-head");
        var copy = node("div");
        copy.appendChild(node("h3", "svc-group-title", cat.label));
        copy.appendChild(node("p", "svc-group-desc", cat.desc));

        var count = node("span", "svc-group-count", "");
        head.appendChild(copy);
        head.appendChild(count);

        var cards = node("div", "svc-cards");
        section.appendChild(head);
        section.appendChild(cards);
        grid.appendChild(section);

        group = { el: section, cat: cat.label, cards: cards, count: count, total: 0 };
        groups.push(group);
      }

      var card = makeCard(service, cat.desc);
      group.cards.appendChild(card);
      if (window.CleanCarFlip) window.CleanCarFlip.setup(card);
      group.total++;
    });
  }

  function apply() {
    var q = normalize(state.q);
    var shown = 0;

    if (window.CleanCarFlip) window.CleanCarFlip.closeAll();

    groups.forEach(function (group) {
      var catMatch = state.cat === "Todos" || state.cat === group.cat;
      var visible = 0;
      Array.prototype.forEach.call(group.cards.children, function (item) {
        var card = item.__flip ? item.__flip.card : item;
        var ok = catMatch && (!q || card.getAttribute("data-search").indexOf(q) !== -1);
        item.hidden = !ok;
        if (ok) visible++;
      });
      group.el.hidden = visible === 0;
      group.count.textContent = visible + (visible === 1 ? " serviço" : " serviços");
      shown += visible;
    });

    if (countEl) {
      if (q) {
        countEl.textContent = shown + (shown === 1 ? " resultado" : " resultados") + " para “" + state.q + "”";
      } else if (state.cat === "Todos") {
        countEl.textContent = shown + " serviços em " + groups.length + " categorias";
      } else {
        countEl.textContent = shown + (shown === 1 ? " serviço" : " serviços") + " em " + state.cat;
      }
    }

    if (emptyEl) emptyEl.hidden = shown !== 0;

    if (clearBtn) clearBtn.hidden = !q && state.cat === "Todos";

    if (filterWrap) {
      Array.prototype.forEach.call(filterWrap.querySelectorAll(".svc-filter"), function (btn) {
        var on = (btn.getAttribute("data-filter") || "Todos") === state.cat;
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }
  }

  function setCat(cat, scroll) {
    state.cat = cat || "Todos";
    apply();
    if (scroll) {
      var target = document.getElementById("catalogo");
      if (target) {
        target.scrollIntoView({
          block: "start",
          behavior: reduceMotion ? "auto" : "smooth"
        });
      }
    }
  }

  build();

  if (filterWrap) {
    filterWrap.addEventListener("click", function (e) {
      var btn = e.target && e.target.closest ? e.target.closest(".svc-filter") : null;
      if (!btn) return;
      setCat(btn.getAttribute("data-filter") || "Todos");
    });
  }

  if (searchEl) {
    searchEl.addEventListener("input", function () {
      state.q = searchEl.value.trim();
      apply();
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener("click", function () {
      state.cat = "Todos";
      state.q = "";
      if (searchEl) searchEl.value = "";
      apply();
      if (searchEl) searchEl.focus();
    });
  }

  /* Agendar: abre o diálogo; sem JS o link cai no WhatsApp */
  document.addEventListener("click", function (e) {
    var btn = e.target && e.target.closest ? e.target.closest("[data-schedule]") : null;
    if (!btn) return;
    if (!window.CleanCarSchedule || typeof window.CleanCarSchedule.open !== "function") return;
    e.preventDefault();
    window.CleanCarSchedule.open(btn.getAttribute("data-schedule"), "", btn);
  });

  var emptyClear = document.getElementById("svcEmptyClear");
  if (emptyClear) {
    emptyClear.addEventListener("click", function () {
      state.cat = "Todos";
      state.q = "";
      if (searchEl) searchEl.value = "";
      apply();
      if (searchEl) searchEl.focus();
    });
  }

  /* links do rodapé: ?cat=higienizacao */
  var params = new URLSearchParams(window.location.search);
  var catParam = params.get("cat");
  var qParam = params.get("q");
  var found = CATS.find(function (c) { return c.key === catParam; });

  if (qParam && searchEl) {
    state.q = qParam;
    searchEl.value = qParam;
  }
  if (found) state.cat = found.label;

  apply();

  if (found || qParam) {
    var anchor = document.getElementById("catalogo");
    if (anchor) {
      setTimeout(function () {
        anchor.scrollIntoView({ block: "start", behavior: "auto" });
      }, 40);
    }
  }
})();
