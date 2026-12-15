(function () {
  const leads = Array.isArray(window.PROSPECTION_LEADS) ? window.PROSPECTION_LEADS : [];
  const STORAGE_KEY = "shiftads_cg_prospeccao_55_v1";

  let trackerState = loadState();
  let activeLeadId = null;

  const searchInput = document.getElementById("searchInput");
  const nicheFilter = document.getElementById("nicheFilter");
  const siteStatusFilter = document.getElementById("siteStatusFilter");
  const scoreFilter = document.getElementById("scoreFilter");
  const progressFilter = document.getElementById("progressFilter");
  const resetFiltersBtn = document.getElementById("resetFiltersBtn");
  const visibleCountEl = document.getElementById("visibleCount");
  const tableBody = document.getElementById("leadsTableBody");

  const statTotal = document.getElementById("statTotal");
  const statHot = document.getElementById("statHot");
  const statActive = document.getElementById("statActive");
  const statMeetings = document.getElementById("statMeetings");

  const leadDialog = document.getElementById("leadDialog");
  const dialogTitle = document.getElementById("dialogTitle");
  const dialogSubtitle = document.getElementById("dialogSubtitle");
  const dialogMetaList = document.getElementById("dialogMetaList");
  const dialogStatusSelect = document.getElementById("dialogStatusSelect");
  const dialogNotesInput = document.getElementById("dialogNotesInput");
  const dialogWhatsappLink = document.getElementById("dialogWhatsappLink");
  const dialogScriptsList = document.getElementById("dialogScriptsList");
  const dialogObjectionsList = document.getElementById("dialogObjectionsList");
  const closeDialogBtn = document.getElementById("closeDialogBtn");
  const exportCsvBtn = document.getElementById("exportCsvBtn");
  const toastEl = document.getElementById("toast");

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trackerState));
    } catch (_) {
      // Ignore storage quota errors
    }
  }

  function getLeadProgress(id) {
    return trackerState[id] || { status: "Novo", notes: "" };
  }

  function setLeadProgress(id, patch) {
    const current = getLeadProgress(id);
    trackerState[id] = { ...current, ...patch };
    saveState();
    updateStats();
  }

  function normalizePhoneDigits(phone) {
    const digits = String(phone || "").replace(/\D/g, "");
    if (!digits) return "";
    return digits.startsWith("55") ? digits : "55" + digits;
  }

  function buildWhatsappUrl(phone, prefillText) {
    const digits = normalizePhoneDigits(phone);
    if (!digits) return "#";
    const textParam = prefillText ? "?text=" + encodeURIComponent(prefillText) : "";
    return "https://wa.me/" + digits + textParam;
  }

  function populateSelectOptions() {
    const niches = [...new Set(leads.map((l) => l.niche))].sort();
    niches.forEach((niche) => {
      const opt = document.createElement("option");
      opt.value = niche;
      opt.textContent = niche;
      nicheFilter.appendChild(opt);
    });

    const statuses = [...new Set(leads.map((l) => l.website_status))].sort();
    statuses.forEach((st) => {
      const opt = document.createElement("option");
      opt.value = st;
      opt.textContent = st;
      siteStatusFilter.appendChild(opt);
    });
  }

  function updateStats() {
    statTotal.textContent = String(leads.length);
    statHot.textContent = String(leads.filter((l) => l.score === "Hot").length);
    const activeCount = leads.filter((l) => {
      const st = getLeadProgress(l.id).status;
      return st === "Etapa 1 enviada" || st === "Respondeu";
    }).length;
    const meetingsCount = leads.filter((l) => getLeadProgress(l.id).status === "Reunião marcada").length;
    statActive.textContent = String(activeCount);
    statMeetings.textContent = String(meetingsCount);
  }

  function getFilteredLeads() {
    const q = searchInput.value.trim().toLowerCase();
    const niche = nicheFilter.value;
    const siteStatus = siteStatusFilter.value;
    const score = scoreFilter.value;
    const progress = progressFilter.value;

    return leads.filter((lead) => {
      if (niche && lead.niche !== niche) return false;
      if (siteStatus && lead.website_status !== siteStatus) return false;
      if (score && lead.score !== score) return false;
      if (progress && getLeadProgress(lead.id).status !== progress) return false;
      if (q) {
        const haystack = [
          lead.id,
          lead.business,
          lead.category,
          lead.area,
          lead.whatsapp_phone,
          lead.owner_or_contact,
          lead.why_potential,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }

  function renderTable() {
    const filtered = getFilteredLeads();
    const hasFilter = Boolean(
      searchInput.value.trim() ||
      nicheFilter.value ||
      siteStatusFilter.value ||
      scoreFilter.value ||
      progressFilter.value
    );
    resetFiltersBtn.hidden = !hasFilter;
    visibleCountEl.textContent = `Exibindo ${filtered.length} de ${leads.length} leads`;

    tableBody.innerHTML = "";
    const fragment = document.createDocumentFragment();

    filtered.forEach((lead) => {
      const prog = getLeadProgress(lead.id);
      const tr = document.createElement("tr");

      const th = document.createElement("th");
      const nameSpan = document.createElement("span");
      nameSpan.className = "biz-name";
      nameSpan.textContent = `${lead.id} · ${lead.business}`;
      const subSpan = document.createElement("span");
      subSpan.className = "biz-sub";
      subSpan.textContent = `${lead.area} · ${lead.score}`;
      th.appendChild(nameSpan);
      th.appendChild(subSpan);
      tr.appendChild(th);

      const tdNiche = document.createElement("td");
      tdNiche.textContent = lead.niche;
      tr.appendChild(tdNiche);

      const tdGoogle = document.createElement("td");
      tdGoogle.className = "rating-cell";
      tdGoogle.textContent = `${lead.google_rating} ★`;
      const countSpan = document.createElement("span");
      countSpan.className = "rating-count";
      countSpan.textContent = `${lead.google_reviews_count} avaliações`;
      tdGoogle.appendChild(countSpan);
      tr.appendChild(tdGoogle);

      const tdSite = document.createElement("td");
      const siteBadge = document.createElement("span");
      siteBadge.className = "status-text";
      siteBadge.textContent = lead.website_status;
      tdSite.appendChild(siteBadge);
      tr.appendChild(tdSite);

      const tdWhy = document.createElement("td");
      tdWhy.className = "why-cell";
      tdWhy.textContent = lead.why_potential;
      tr.appendChild(tdWhy);

      const tdPhone = document.createElement("td");
      tdPhone.className = "phone-cell";
      tdPhone.textContent = lead.whatsapp_phone;
      tr.appendChild(tdPhone);

      const tdStatus = document.createElement("td");
      const select = document.createElement("select");
      select.className = "row-status-select";
      select.setAttribute("aria-label", `Status de ${lead.business}`);
      ["Novo", "Etapa 1 enviada", "Respondeu", "Reunião marcada", "Descartado"].forEach((optVal) => {
        const opt = document.createElement("option");
        opt.value = optVal;
        opt.textContent = optVal;
        if (prog.status === optVal) opt.selected = true;
        select.appendChild(opt);
      });
      select.addEventListener("change", () => {
        setLeadProgress(lead.id, { status: select.value });
      });
      tdStatus.appendChild(select);
      tr.appendChild(tdStatus);

      const tdActions = document.createElement("td");
      tdActions.className = "actions-cell";
      const stack = document.createElement("div");
      stack.className = "actions-stack";

      const openBtn = document.createElement("button");
      openBtn.type = "button";
      openBtn.className = "btn-secondary";
      openBtn.textContent = "Roteiro e detalhes";
      openBtn.addEventListener("click", () => openLeadDialog(lead.id));

      const waLink = document.createElement("a");
      waLink.className = "btn-primary";
      waLink.href = buildWhatsappUrl(lead.whatsapp_phone, lead.etapa1_message);
      waLink.target = "_blank";
      waLink.rel = "noopener noreferrer";
      waLink.textContent = "WhatsApp";

      stack.appendChild(openBtn);
      stack.appendChild(waLink);
      tdActions.appendChild(stack);
      tr.appendChild(tdActions);

      fragment.appendChild(tr);
    });

    tableBody.appendChild(fragment);
  }

  function addMetaRow(dl, label, value, isUrl) {
    const wrap = document.createElement("div");
    wrap.className = "meta-row";
    const dt = document.createElement("dt");
    dt.textContent = label;
    const dd = document.createElement("dd");
    if (isUrl && value && value.startsWith("http")) {
      const a = document.createElement("a");
      a.href = value;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = value;
      dd.appendChild(a);
    } else {
      dd.textContent = value || "Não informado";
    }
    wrap.appendChild(dt);
    wrap.appendChild(dd);
    dl.appendChild(wrap);
  }

  function createScriptRow(title, text) {
    const row = document.createElement("div");
    row.className = "script-row";

    const top = document.createElement("div");
    top.className = "script-top";
    const label = document.createElement("span");
    label.className = "script-title";
    label.textContent = title;

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "btn-copy";
    copyBtn.textContent = "Copiar texto";
    copyBtn.addEventListener("click", () => copyText(text, copyBtn));

    top.appendChild(label);
    top.appendChild(copyBtn);

    const p = document.createElement("p");
    p.className = "script-text";
    p.textContent = text;

    row.appendChild(top);
    row.appendChild(p);
    return row;
  }

  function getPersonalObjections(lead) {
    const portfolioUrl = lead.niche === "Solar e Elétrica"
      ? "https://shiftads.com.br"
      : "https://shiftads.com.br";

    return [
      {
        title: "Se responderem: 'Como funciona / O que você faz?'",
        text: `Que bom saber! Eu faço sites sob medida para empresas aqui de Campo Grande, cuidando de toda a parte técnica e das atualizações para vocês não terem dor de cabeça. Se fizer sentido, podemos fazer uma conversa bem rápida de 15 minutos por vídeo ou WhatsApp essa semana só para eu entender o momento da ${lead.business} e te mostrar como funciona?`,
      },
      {
        title: "Se perguntarem: 'Qual é o valor?'",
        text: "Como cada projeto é montado sob medida de acordo com o que a empresa precisa apresentar, o valor varia um pouco. Mas em uma conversa rápida de 15 minutos eu entendo o que vocês precisam e já te passo uma proposta bem clara e transparente. Qual período costuma ser melhor para vocês, manhã ou tarde?",
      },
      {
        title: "Se disserem: 'Vou passar para o responsável'",
        text: "Muito obrigado pela atenção! Se ficar mais fácil, posso te mandar uma mensagem curtinha resumindo os pontos para você encaminhar, ou aguardo o retorno por aqui mesmo. Ótimo dia!",
      },
      {
        title: "Se pedirem exemplos ou portfólio (só enviar se pedirem)",
        text: `Claro! Aqui estão alguns projetos e nosso site para você conhecer o padrão do nosso trabalho: ${portfolioUrl}. Se gostar da linha visual, me avisa para marcarmos 15 minutinhos e alinharmos como ficaria para a ${lead.business}.`,
      },
      {
        title: "Para fechar a reunião de 15 min (Google Meet ou WhatsApp)",
        text: "Perfeito! Fica ótimo assim. Você prefere que a gente faça uma chamada rápida de 15 minutos pelo Google Meet ou por aqui mesmo no WhatsApp? Tenho horário amanhã de manhã ou à tarde.",
      },
    ];
  }

  function openLeadDialog(id) {
    const lead = leads.find((l) => l.id === id);
    if (!lead) return;
    activeLeadId = id;
    const prog = getLeadProgress(id);

    dialogTitle.textContent = `${lead.id} · ${lead.business}`;
    dialogSubtitle.textContent = `${lead.niche} · ${lead.area} · Nota ${lead.google_rating} (${lead.google_reviews_count} avaliações)`;

    dialogMetaList.innerHTML = "";
    addMetaRow(dialogMetaList, "Responsável", lead.owner_or_contact, false);
    addMetaRow(dialogMetaList, "Categoria", lead.category, false);
    addMetaRow(dialogMetaList, "WhatsApp", lead.whatsapp_phone, false);
    addMetaRow(dialogMetaList, "Situação do site", lead.website_status, false);
    addMetaRow(dialogMetaList, "Site listado", lead.website_url, true);
    addMetaRow(dialogMetaList, "Redes sociais", lead.social_urls, true);
    addMetaRow(dialogMetaList, "Por que prospectar", lead.why_potential, false);
    addMetaRow(dialogMetaList, "Dica de portfólio", lead.portfolio_hint, false);

    dialogStatusSelect.value = prog.status;
    dialogNotesInput.value = prog.notes || "";
    dialogWhatsappLink.href = buildWhatsappUrl(lead.whatsapp_phone, lead.etapa1_message);

    dialogScriptsList.innerHTML = "";
    dialogScriptsList.appendChild(createScriptRow("Etapa 1 (Quebra-gelo curto)", lead.etapa1_message));
    dialogScriptsList.appendChild(createScriptRow("Etapa 2 (Confirmar responsável)", lead.etapa2_message));
    dialogScriptsList.appendChild(createScriptRow("Etapa 3 (Abordagem personalizada)", lead.etapa3_message));

    dialogObjectionsList.innerHTML = "";
    getPersonalObjections(lead).forEach((obj) => {
      dialogObjectionsList.appendChild(createScriptRow(obj.title, obj.text));
    });

    leadDialog.showModal();
  }

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 1800);
  }

  async function copyText(text, btn) {
    try {
      await navigator.clipboard.writeText(text);
    } catch (_) {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    const prev = btn.textContent;
    btn.textContent = "Copiado";
    showToast("Mensagem copiada");
    setTimeout(() => {
      btn.textContent = prev;
    }, 1400);
  }

  function exportCsv() {
    const headers = [
      "id",
      "score",
      "niche",
      "business",
      "owner_or_contact",
      "area",
      "google_rating",
      "google_reviews_count",
      "website_status",
      "whatsapp_phone",
      "meu_status",
      "anotacoes",
    ];
    const escapeCell = (v) => `"${String(v || "").replace(/"/g, '""')}"`;
    const lines = [headers.join(",")];
    leads.forEach((l) => {
      const p = getLeadProgress(l.id);
      lines.push(
        [
          l.id,
          l.score,
          l.niche,
          l.business,
          l.owner_or_contact,
          l.area,
          l.google_rating,
          l.google_reviews_count,
          l.website_status,
          l.whatsapp_phone,
          p.status,
          p.notes,
        ]
          .map(escapeCell)
          .join(",")
      );
    });
    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "prospeccao-55-leads-cg-progresso.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  dialogStatusSelect.addEventListener("change", () => {
    if (!activeLeadId) return;
    setLeadProgress(activeLeadId, { status: dialogStatusSelect.value });
    renderTable();
  });

  dialogNotesInput.addEventListener("input", () => {
    if (!activeLeadId) return;
    setLeadProgress(activeLeadId, { notes: dialogNotesInput.value });
  });

  closeDialogBtn.addEventListener("click", () => leadDialog.close());

  if (!("closedBy" in HTMLDialogElement.prototype)) {
    leadDialog.addEventListener("click", (event) => {
      if (event.target !== leadDialog) return;
      const rect = leadDialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) leadDialog.close();
    });
  }

  [searchInput, nicheFilter, siteStatusFilter, scoreFilter, progressFilter].forEach((el) => {
    el.addEventListener("input", renderTable);
    el.addEventListener("change", renderTable);
  });

  resetFiltersBtn.addEventListener("click", () => {
    searchInput.value = "";
    nicheFilter.value = "";
    siteStatusFilter.value = "";
    scoreFilter.value = "";
    progressFilter.value = "";
    renderTable();
  });

  exportCsvBtn.addEventListener("click", exportCsv);

  populateSelectOptions();
  updateStats();
  renderTable();
})();
