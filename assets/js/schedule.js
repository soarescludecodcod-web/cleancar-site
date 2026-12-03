/* Clean Car — pedido de agendamento com validação de horário e envio no WhatsApp */
(function () {
  "use strict";

  var dlg = document.getElementById("scheduleDialog");
  if (!dlg || typeof dlg.showModal !== "function") return;

  var form = document.getElementById("schedForm");
  var serviceSel = document.getElementById("schedService");
  var dateInput = document.getElementById("schedDate");
  var timeSel = document.getElementById("schedTime");
  var nameInput = document.getElementById("schedName");
  var carInput = document.getElementById("schedCar");
  var noteInput = document.getElementById("schedNote");
  var alertEl = document.getElementById("schedAlert");
  var closeBtn = dlg.querySelector("[data-sched-close]");

  var lastTrigger = null;
  var currentMethod = "";

  /* 0 = domingo ... 6 = sábado. null = fechado. */
  var WEEK_HOURS = { 0: null, 1: [9, 18], 2: [9, 18], 3: [9, 18], 4: [9, 18], 5: [9, 18], 6: [9, 15] };
  var LEAD_MINUTES = 90;
  var MAX_DAYS = 60;
  var FALLBACK = [
    "Higienização de estofado",
    "Polimento comercial",
    "Insulfilm nano carbono",
    "Lavagem técnica detalhada",
    "Lavagem de chassi",
    "Lavagem de motor"
  ];

  function pad2(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function isoOf(d) {
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  function parseISO(s) {
    var p = (s || "").split("-");
    if (p.length !== 3) return new Date(NaN);
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    if (isoOf(d) !== s) return new Date(NaN);
    return d;
  }

  function minutesNow() {
    var n = new Date();
    return n.getHours() * 60 + n.getMinutes();
  }

  function todayISO() {
    return isoOf(new Date());
  }

  function maxISO() {
    var d = new Date();
    d.setDate(d.getDate() + MAX_DAYS);
    return isoOf(d);
  }

  /* horários de 1h; no dia de hoje exige 1h30 de antecedência */
  function slotsFor(iso) {
    var d = parseISO(iso);
    if (isNaN(d.getTime())) return [];
    var hours = WEEK_HOURS[d.getDay()];
    if (!hours) return [];
    var limit = iso === todayISO() ? minutesNow() + LEAD_MINUTES : -1;
    var out = [];
    for (var h = hours[0]; h < hours[1]; h++) {
      if (h * 60 >= limit) out.push(pad2(h) + ":00");
    }
    return out;
  }

  function dateIssue(iso) {
    if (!iso) return "Escolha a data.";
    var d = parseISO(iso);
    if (isNaN(d.getTime())) return "Escolha uma data válida.";
    if (iso < todayISO()) return "Escolha uma data a partir de hoje.";
    if (iso > maxISO()) return "Escolha uma data nos próximos " + MAX_DAYS + " dias.";
    if (!WEEK_HOURS[d.getDay()]) return "Domingo a loja está fechada. Escolha de segunda a sábado.";
    if (!slotsFor(iso).length) return "Não há mais horários nesse dia. Escolha outra data.";
    return "";
  }

  function nextOpenDate() {
    var d = new Date();
    for (var i = 0; i < 14; i++) {
      var iso = isoOf(d);
      if (!dateIssue(iso)) return iso;
      d.setDate(d.getDate() + 1);
    }
    return "";
  }

  function prettyDate(iso) {
    var d = parseISO(iso);
    var wd = new Intl.DateTimeFormat("pt-BR", { weekday: "long" }).format(d);
    var dm = new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit", month: "2-digit", year: "numeric"
    }).format(d);
    return wd.charAt(0).toUpperCase() + wd.slice(1) + ", " + dm;
  }

  function showAlert(msg) {
    alertEl.textContent = msg;
    alertEl.hidden = false;
  }

  function hideAlert() {
    alertEl.textContent = "";
    alertEl.hidden = true;
  }

  function clearInvalid() {
    [serviceSel, dateInput, timeSel, nameInput, carInput].forEach(function (el) {
      if (el) el.removeAttribute("aria-invalid");
    });
  }

  function markInvalid(el) {
    clearInvalid();
    if (el) el.setAttribute("aria-invalid", "true");
  }

  function addOption(select, value, label, placeholder) {
    var o = document.createElement("option");
    o.value = value;
    o.textContent = label;
    if (placeholder) o.disabled = true;
    select.appendChild(o);
    return o;
  }

  function ensureService(name) {
    if (!name) return;
    var found = false;
    for (var i = 0; i < serviceSel.options.length; i++) {
      if (serviceSel.options[i].value === name) { found = true; break; }
    }
    if (!found) addOption(serviceSel, name, name);
    serviceSel.value = name;
  }

  function fillTimes(preferred) {
    var iso = dateInput.value;
    var issue = dateIssue(iso);
    timeSel.innerHTML = "";

    if (issue) {
      timeSel.appendChild(addOption(timeSel, "", "Escolha a data", true));
      timeSel.disabled = true;
      if (iso) showAlert(issue);
      else hideAlert();
      return;
    }

    hideAlert();
    timeSel.appendChild(addOption(timeSel, "", "Escolha o horário", true));
    slotsFor(iso).forEach(function (slot) {
      addOption(timeSel, slot, slot);
    });
    timeSel.disabled = false;
    if (preferred) timeSel.value = preferred;
  }

  /* preenche o serviço uma única vez, a partir do catálogo real */
  function buildServiceOptions() {
    if (serviceSel.options.length) return;
    var data = window.CLEAN_CAR;
    var names = [];

    var source = data && data.scheduleServices && data.scheduleServices.length
      ? data.scheduleServices
      : data && data.services;

    if (source && source.length) {
      source.forEach(function (s) {
        var name = typeof s === "string" ? s : (s && s.name);
        if (name && names.indexOf(name) === -1) names.push(name);
      });
    }
    if (!names.length) {
      FALLBACK.forEach(function (name) { names.push(name); });
    }

    var placeholder = addOption(serviceSel, "", "Escolha o serviço", true);
    placeholder.selected = true;

    names.forEach(function (name) { addOption(serviceSel, name, name); });
  }

  function open(service, method, trigger) {
    lastTrigger = trigger || null;
    currentMethod = method || "";

    form.reset();
    hideAlert();
    clearInvalid();

    buildServiceOptions();
    ensureService(service || serviceSel.value);

    dateInput.min = todayISO();
    dateInput.max = maxISO();
    dateInput.value = nextOpenDate();
    fillTimes();

    /* mantém apenas uma camada de modal aberta */
    Array.prototype.forEach.call(document.querySelectorAll("dialog[open]"), function (d) {
      if (d !== dlg) d.close();
    });

    dlg.showModal();
    document.body.classList.add("no-scroll");

    requestAnimationFrame(function () {
      document.body.classList.add("no-scroll");
      var target = service ? dateInput : serviceSel;
      if (target) target.focus({ preventScroll: true });
    });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    var issue = dateIssue(dateInput.value);
    if (issue) {
      showAlert(issue);
      markInvalid(dateInput);
      dateInput.focus();
      return;
    }

    if (!timeSel.value) {
      showAlert("Escolha o horário.");
      markInvalid(timeSel);
      timeSel.focus();
      return;
    }

    var name = nameInput.value.trim();
    if (name.length < 2) {
      showAlert("Informe seu nome.");
      markInvalid(nameInput);
      nameInput.focus();
      return;
    }

    var car = carInput.value.trim();
    if (car.length < 2) {
      showAlert("Informe o modelo e o ano do carro.");
      markInvalid(carInput);
      carInput.focus();
      return;
    }

    var service = serviceSel.value.trim();
    if (!service) {
      showAlert("Escolha o serviço.");
      markInvalid(serviceSel);
      serviceSel.focus();
      return;
    }

    var lines = [
      "Olá! Vim pelo site e quero agendar um serviço.",
      "",
      "Serviço: " + service,
      "Data: " + prettyDate(dateInput.value),
      "Horário: " + timeSel.value,
      "Nome: " + name,
      "Carro: " + car
    ];

    if (currentMethod) lines.push("Forma de pagamento: " + currentMethod);

    var note = noteInput.value.trim();
    if (note) lines.push("Observação: " + note);

    lines.push("", "Pode confirmar a disponibilidade?");

    var phone = (window.CLEAN_CAR && window.CLEAN_CAR.whatsapp) || "5511947140781";
    var url = "https://wa.me/" + phone + "?text=" + encodeURIComponent(lines.join("\n"));
    window.open(url, "_blank", "noopener");
    dlg.close();
  });

  dateInput.addEventListener("change", function () {
    hideAlert();
    clearInvalid();
    fillTimes();
  });

  [serviceSel, timeSel, nameInput, carInput, noteInput].forEach(function (el) {
    el.addEventListener("input", function () {
      hideAlert();
      el.removeAttribute("aria-invalid");
    });
  });

  if (closeBtn) closeBtn.addEventListener("click", function () { dlg.close(); });

  dlg.addEventListener("click", function (e) {
    if (e.target === dlg) dlg.close();
  });

  dlg.addEventListener("close", function () {
    if (!document.querySelector("dialog[open]")) {
      document.body.classList.remove("no-scroll");
    }
    if (lastTrigger && document.contains(lastTrigger)) {
      lastTrigger.focus({ preventScroll: true });
    }
    lastTrigger = null;
    currentMethod = "";
  });

  window.CleanCarSchedule = { open: open };
})();
