window.GF = window.GF || {};

GF.state = {
  db: null,
  user: null,
  flash: "",
  flashErr: "",
};

function $(id) { return document.getElementById(id); }

function pillEntrega(status) {
  var cls = {
    NAO_INICIADA: "s-nao", EM_ANDAMENTO: "s-andamento", AGUARDANDO_REVISAO: "s-revisao",
    PRONTA_PARA_TRANSMISSAO: "s-pronta", TRANSMITIDA: "s-ok", TRANSMITIDA_EM_ATRASO: "s-atraso",
    DISPENSADA: "s-off", NAO_APLICAVEL: "s-off",
  }[status] || "s-nao";
  return '<span class="pill ' + cls + '">' + GF.esc(GF.statusEntrega[status]) + "</span>";
}

function pillDarf(status) {
  var cls = { A_VENCER: "s-revisao", VENCIDA: "s-bad", PAGA: "s-ok", EXIGE_CONFERENCIA: "s-atraso", IDENTIFICADA: "s-nao", CANCELADA: "s-off" }[status] || "s-nao";
  return '<span class="pill ' + cls + '">' + GF.esc(GF.statusDarf[status]) + "</span>";
}

function companyName(id) {
  var c = GF.state.db.companies.find(function (x) { return x.id === id; });
  return c ? c.legalName : "—";
}
function obligationAcronym(id) {
  var o = GF.state.db.obligations.find(function (x) { return x.id === id; });
  return o ? o.acronym : "—";
}
function userName(id) {
  var u = GF.state.db.users.find(function (x) { return x.id === id; });
  return u ? u.name : "—";
}
function competenceLabel(id) {
  var c = GF.state.db.competences.find(function (x) { return x.id === id; });
  return c ? c.label : "—";
}

function header(title, sub, extra) {
  return '<div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-end;flex-wrap:wrap"><div><h1 class="page">' +
    GF.esc(title) + "</h1><p class=\"sub\">" + GF.esc(sub) + "</p></div>" + (extra || "") + "</div>" +
    (GF.state.flash ? '<div class="flash ok">' + GF.esc(GF.state.flash) + "</div>" : "") +
    (GF.state.flashErr ? '<div class="flash err">' + GF.esc(GF.state.flashErr) + "</div>" : "");
}

function setFlash(ok, err) {
  GF.state.flash = ok || "";
  GF.state.flashErr = err || "";
}

function persist() {
  GF.save(GF.state.db);
}

GF.route = function () {
  var hash = (location.hash || "#/painel").replace("#/", "");
  var parts = hash.split("/");
  return { name: parts[0] || "painel", id: parts[1] || "" };
};

function nav() {
  var pending = GF.state.db.pendings.filter(function (p) { return p.status === "PENDENTE"; }).length;
  var items = [
    ["painel", "Painel"], ["empresas", "Empresas"], ["obrigacoes", "Obrigações"], ["agenda", "Agenda fiscal"],
    ["competencias", "Competências"], ["recibos", "Recibos"], ["pendencias", "Pendências"], ["darfs", "DARFs"],
    ["usuarios", "Usuários"], ["configuracoes", "Configurações"], ["auditoria", "Auditoria"],
  ];
  var r = GF.route().name;
  return items.map(function (it) {
    var count = it[0] === "pendencias" && pending ? '<span class="badge-count">' + pending + "</span>" : "";
    return '<a href="#/' + it[0] + '" class="' + (r === it[0] ? "active" : "") + '"><span>' + it[1] + "</span>" + count + "</a>";
  }).join("");
}

function hideEl(el) {
  el.classList.add("hidden");
  el.setAttribute("hidden", "");
  el.style.display = "none";
}

function showEl(el, display) {
  el.classList.remove("hidden");
  el.removeAttribute("hidden");
  el.style.display = display;
}

function renderLogin() {
  hideEl($("app"));
  showEl($("login"), "grid");
  document.body.style.background = "#f4f4f5";
}

function renderShell() {
  hideEl($("login"));
  showEl($("app"), "grid");
  document.body.style.background = "#fafafa";
  $("officeName").textContent = GF.state.db.office.name;
  $("userName").textContent = GF.state.user.name;
  $("userRole").textContent = GF.roleLabel[GF.state.user.role];
  $("sideNav").innerHTML = nav();
  var r = GF.route();
  var html = "";
  if (r.name === "empresas" && r.id === "nova") html = viewEmpresaForm();
  else if (r.name === "empresas" && r.id) html = viewEmpresaForm(r.id);
  else if (r.name === "obrigacoes" && r.id) html = viewObrigacao(r.id);
  else {
    var views = {
      painel: viewPainel, empresas: viewEmpresas, obrigacoes: viewObrigacoes, agenda: viewAgenda,
      competencias: viewCompetencias, recibos: viewRecibos, pendencias: viewPendencias, darfs: viewDarfs,
      usuarios: viewUsuarios, configuracoes: viewConfig, auditoria: viewAuditoria,
    };
    html = (views[r.name] || viewPainel)();
  }
  $("content").innerHTML = html;
  bindView();
  GF.state.flash = "";
  GF.state.flashErr = "";
}

function viewPainel() {
  var today = GF.today();
  var deliveries = GF.state.db.deliveries.filter(function (d) { return !d.deleted; });
  var open = deliveries.filter(function (d) { return GF.isOpen(d.status); });
  function dueIn(days) {
    var limit = GF.addDays(today, days);
    return open.filter(function (d) {
      var dt = GF.fromDateKey(d.adjustedDue);
      return dt > today && dt <= limit;
    }).length;
  }
  var dueToday = open.filter(function (d) { return GF.sameDay(GF.fromDateKey(d.adjustedDue), today); }).length;
  var overdue = open.filter(function (d) { return GF.fromDateKey(d.adjustedDue) < today; }).length;
  var transmitted = deliveries.filter(function (d) { return d.status === "TRANSMITIDA" || d.status === "TRANSMITIDA_EM_ATRASO"; });
  var onTime = transmitted.filter(function (d) { return d.status === "TRANSMITIDA"; }).length;
  var pending = GF.state.db.pendings.filter(function (p) { return p.status === "PENDENTE"; }).length;
  var darfsDue = GF.state.db.darfs.filter(function (d) { return d.status === "A_VENCER" || d.status === "IDENTIFICADA"; }).length;
  var darfsOver = GF.state.db.darfs.filter(function (d) { return d.status === "VENCIDA"; }).length;
  var darfsRev = GF.state.db.darfs.filter(function (d) { return d.status === "EXIGE_CONFERENCIA"; }).length;
  var rate = transmitted.length ? Math.round(onTime * 100 / transmitted.length) : 0;
  var attention = open.filter(function (d) {
    var dt = GF.fromDateKey(d.adjustedDue);
    return dt <= today;
  }).slice(0, 8).map(function (d) {
    return "<div style=\"display:flex;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid #ececec\"><div><b>" +
      GF.esc(obligationAcronym(d.obligationId)) + "</b> · " + GF.esc(companyName(d.companyId)) +
      "<div class=\"muted\">Vencimento " + GF.esc(GF.formatBrDate(GF.fromDateKey(d.adjustedDue))) + "</div></div>" + pillEntrega(d.status) + "</div>";
  }).join("") || "<p class=\"muted\">Nada vencido ou vencendo hoje.</p>";
  var alerts = GF.state.db.alerts.slice(0, 6).map(function (a) {
    return "<div style=\"padding:8px 0;border-bottom:1px solid #ececec\"><b>" + GF.esc(a.title) + "</b><div class=\"muted\">" + GF.esc(a.message) + "</div></div>";
  }).join("");
  return header("Painel", "Situação das obrigações e DARFs. Cores acompanham o texto da situação.") +
    '<div class="grid g-4">' +
    metric("Vencem hoje", dueToday, "Ação imediata") +
    metric("Vencidas", overdue, "Fora do prazo") +
    metric("Recibos em conferência", pending, "Revisão humana") +
    metric("DARFs vencidos", darfsOver, "Pagamento não comprovado") +
    "</div><div class=\"grid g-4\" style=\"margin-top:14px\">" +
    metric("A vencer em 3 dias", dueIn(3), "") + metric("7 dias", dueIn(7), "") + metric("15 dias", dueIn(15), "") + metric("30 dias", dueIn(30), "") +
    "</div><div class=\"grid g-3\" style=\"margin-top:14px\">" +
    '<div class="card"><div class="muted">Entregues no prazo</div><div class="metric">' + rate + '%</div><p class="muted">' + transmitted.length + " já transmitidas nesta base.</p></div>" +
    '<div class="card"><div class="muted">DARFs a vencer</div><div class="metric">' + darfsDue + '</div><p class="muted">Guia emitida não comprova pagamento.</p></div>' +
    '<div class="card"><div class="muted">DARFs em conferência</div><div class="metric">' + darfsRev + "</div></div></div>" +
    '<div class="grid g-2" style="margin-top:14px"><div class="card"><h3>Obrigações que exigem atenção</h3>' + attention +
    '</div><div class="card"><h3>Alertas internos</h3>' + alerts + "</div></div>";
}

function metric(label, value, hint) {
  return '<div class="card"><div class="muted">' + GF.esc(label) + '</div><div class="metric">' + value + '</div><p class="muted">' + GF.esc(hint || "") + "</p></div>";
}

function viewEmpresas() {
  var rows = GF.state.db.companies.filter(function (c) { return !c.deleted; }).map(function (c) {
    return "<tr data-search=\"" + GF.esc((c.legalName + " " + c.cnpj).toLowerCase()) + "\"><td><a href=\"#/empresas/" + c.id + "\">" + GF.esc(c.legalName) + "</a><div class=\"muted\">" + GF.esc(c.tradeName || "") +
      "</div></td><td class=\"tabular\">" + GF.esc(GF.formatCnpj(c.cnpj)) + "</td><td>" + GF.esc(GF.regimeLabel[c.taxRegime]) +
      "</td><td>" + GF.esc(userName(c.responsibleId)) + "</td><td>" + GF.esc(GF.statusEmpresa[c.status]) + "</td></tr>";
  }).join("");
  var btn = GF.can(GF.state.user.role, "all") ? '<a class="btn" href="#/empresas/nova">Nova empresa</a>' : "";
  return header("Empresas", "Cadastro das empresas atendidas. O CNPJ é validado e não pode se repetir.", btn) +
    '<input id="qSearch" placeholder="Pesquisar razão social ou CNPJ" style="max-width:420px;margin-bottom:12px">' +
    '<div class="card"><table><thead><tr><th>Empresa</th><th>CNPJ</th><th>Regime</th><th>Responsável</th><th>Situação</th></tr></thead><tbody>' +
    rows + "</tbody></table></div>";
}

function viewEmpresaForm(id) {
  var c = id ? GF.state.db.companies.find(function (x) { return x.id === id; }) : {};
  var users = GF.state.db.users.map(function (u) {
    return '<option value="' + u.id + '"' + (c.responsibleId === u.id ? " selected" : "") + ">" + GF.esc(u.name) + "</option>";
  }).join("");
  return header(id ? c.legalName : "Nova empresa", "O CNPJ é validado. Não há exclusão definitiva.") +
    '<form id="formEmpresa" class="card"><input type="hidden" name="id" value="' + GF.esc(c.id || "") + '">' +
    '<div class="row"><label><span>Razão social</span><input name="legalName" required value="' + GF.esc(c.legalName || "") + '"></label>' +
    '<label><span>Nome fantasia</span><input name="tradeName" value="' + GF.esc(c.tradeName || "") + '"></label></div>' +
    '<div class="row"><label><span>CNPJ</span><input name="cnpj" required value="' + GF.esc(c.cnpj ? GF.formatCnpj(c.cnpj) : "") + '"></label>' +
    '<label><span>Regime</span><select name="taxRegime">' + options(GF.regimeLabel, c.taxRegime) + "</select></label></div>" +
    '<div class="row"><label><span>Responsável interno</span><select name="responsibleId"><option value="">Não definido</option>' + users +
    '</select></label><label><span>Situação</span><select name="status">' + options(GF.statusEmpresa, c.status || "ATIVA") + "</select></label></div>" +
    '<div class="row"><label><span>E-mail</span><input name="email" value="' + GF.esc(c.email || "") + '"></label>' +
    '<label><span>Telefone</span><input name="phone" value="' + GF.esc(c.phone || "") + '"></label></div>' +
    '<label><span>Observações</span><textarea name="notes" rows="3">' + GF.esc(c.notes || "") + "</textarea></label>" +
    '<div class="actions"><button class="btn" type="submit">Salvar</button>' +
    (id ? '<button class="btn danger" type="button" id="btnDelEmpresa">Desativar (exclusão lógica)</button>' : "") +
    "</div></form>";
}

function options(map, selected) {
  return Object.keys(map).map(function (k) {
    return '<option value="' + k + '"' + (selected === k ? " selected" : "") + ">" + GF.esc(map[k]) + "</option>";
  }).join("");
}

function viewObrigacoes() {
  var rows = GF.state.db.obligations.filter(function (o) { return !o.deleted; }).map(function (o) {
    return "<tr><td><a href=\"#/obrigacoes/" + o.id + "\">" + GF.esc(o.acronym) + "</a></td><td>" + GF.esc(o.name) +
      "</td><td>" + GF.esc(GF.esfera[o.sphere]) + "</td><td>" + GF.esc(GF.periodicidade[o.periodicity]) +
      "</td><td>" + (o.active ? "Ativa" : "Inativa") + "</td></tr>";
  }).join("");
  var form = GF.can(GF.state.user.role, "all") ? '<form id="formObrigacao" class="card"><h3>Nova obrigação</h3>' +
    '<label><span>Nome</span><input name="name" required></label><label><span>Sigla</span><input name="acronym" required></label>' +
    '<label><span>Esfera</span><select name="sphere">' + options(GF.esfera) + "</select></label>" +
    '<label><span>Periodicidade</span><select name="periodicity">' + options(GF.periodicidade) + "</select></label>" +
    '<label><span>Tipo de recibo esperado</span><input name="expectedReceiptType"></label>' +
    '<label><span>Dia do vencimento (regra do escritório)</span><input name="dueDay" value="15"></label>' +
    '<label><span>Meses após a competência</span><input name="offset" value="1"></label>' +
    '<button class="btn" type="submit">Cadastrar</button></form>' : "";
  return header("Obrigações acessórias", "Prazos e aplicabilidade vêm destas regras. Nada de calendário legal no código.") +
    '<div class="grid g-2"><div class="card"><table><thead><tr><th>Sigla</th><th>Nome</th><th>Esfera</th><th>Periodicidade</th><th></th></tr></thead><tbody>' +
    rows + "</tbody></table></div>" + form + "</div>";
}

function viewObrigacao(id) {
  var o = GF.state.db.obligations.find(function (x) { return x.id === id; });
  var companies = GF.state.db.links.filter(function (l) { return l.obligationId === id && l.applicable; }).map(function (l) {
    return "<li>" + GF.esc(companyName(l.companyId)) + "</li>";
  }).join("");
  return header(o.acronym, o.name + " · " + GF.esfera[o.sphere] + " · " + GF.periodicidade[o.periodicity]) +
    '<div class="grid g-2"><div class="card"><h3>Regra de vencimento</h3><p>Dia ' + (o.rule.dueDayOfMonth || "—") +
    " / mês +" + o.rule.dueMonthOffset + "</p><p class=\"muted\">" + GF.esc(o.rule.notes) + "</p></div>" +
    "<div class=\"card\"><h3>Empresas obrigadas</h3><ul>" + companies + "</ul></div></div>";
}

function viewAgenda() {
  var visao = ($("visao") && $("visao").value) || "lista";
  var rows = GF.state.db.deliveries.filter(function (d) { return !d.deleted; }).map(function (d) {
    var opts = Object.keys(GF.statusEntrega).map(function (k) {
      return '<option value="' + k + '"' + (d.status === k ? " selected" : "") + ">" + GF.statusEntrega[k] + "</option>";
    }).join("");
    var form = GF.can(GF.state.user.role, "entregas") || GF.can(GF.state.user.role, "all")
      ? '<form class="formStatus" data-id="' + d.id + '"><select name="status">' + opts + '</select><input name="due" value="' +
        GF.formatBrDate(GF.fromDateKey(d.adjustedDue)) + '"><input name="notes" placeholder="Motivo do ajuste"><button class="btn sec" type="submit">Atualizar</button></form>'
      : "";
    return "<tr><td>" + GF.esc(companyName(d.companyId)) + "</td><td>" + GF.esc(obligationAcronym(d.obligationId)) +
      "</td><td>" + GF.esc(competenceLabel(d.competenceId)) + "</td><td>" + GF.esc(GF.formatBrDate(GF.fromDateKey(d.originalDue))) +
      "</td><td>" + GF.esc(GF.formatBrDate(GF.fromDateKey(d.adjustedDue))) + "</td><td>" + GF.esc(userName(d.responsibleId)) +
      "</td><td>" + pillEntrega(d.status) + form + "</td></tr>";
  }).join("");
  var today = GF.today();
  var year = today.getFullYear();
  var month = today.getMonth() + 1;
  var first = new Date(year, month - 1, 1);
  var offset = (first.getDay() + 6) % 7;
  var last = GF.lastDay(year, month);
  var cells = "";
  var i;
  for (i = 0; i < offset; i += 1) cells += "<div class=\"cal-day\"></div>";
  for (i = 1; i <= last; i += 1) {
    var key = GF.toDateKey(new Date(year, month - 1, i));
    var items = GF.state.db.deliveries.filter(function (d) { return d.adjustedDue === key && !d.deleted; }).slice(0, 3)
      .map(function (d) { return "<div>" + GF.esc(obligationAcronym(d.obligationId)) + "</div>"; }).join("");
    cells += '<div class="cal-day"><b>' + i + "</b>" + items + "</div>";
  }
  return header("Agenda fiscal", "Lista e calendário. Exportação em CSV no botão ao lado.", '<button class="btn sec" id="btnCsv">Exportar CSV</button>') +
    '<div class="card" style="margin-bottom:14px"><label><span>Visão</span><select id="visaoAgenda"><option value="lista">Lista</option><option value="calendario">Calendário</option></select></label></div>' +
    '<div id="agendaLista" class="card"><table><thead><tr><th>Empresa</th><th>Obrigação</th><th>Competência</th><th>Prazo original</th><th>Prazo ajustado</th><th>Responsável</th><th>Situação</th></tr></thead><tbody>' +
    rows + '</tbody></table></div><div id="agendaCal" class="card hidden"><h3>Calendário ' + GF.pad(month) + "/" + year +
    '</h3><div class="cal">' + cells + "</div></div>";
}

function viewCompetencias() {
  var groups = GF.state.db.competences.map(function (c) {
    var items = GF.state.db.deliveries.filter(function (d) { return d.competenceId === c.id && !d.deleted; }).map(function (d) {
      return "<div style=\"display:flex;justify-content:space-between;padding:6px 0\"><span>" + GF.esc(companyName(d.companyId)) +
        " · " + GF.esc(obligationAcronym(d.obligationId)) + "</span>" + pillEntrega(d.status) + "</div>";
    }).join("");
    return '<div class="card"><h3>' + GF.esc(c.label) + "</h3>" + items + "</div>";
  }).join("");
  var form = GF.can(GF.state.user.role, "all") ? '<form id="formGerar" class="card"><h3>Gerar competências</h3><div class="row">' +
    '<label><span>Ano</span><input name="year" value="' + GF.today().getFullYear() + '"></label>' +
    '<label><span>Mês</span><input name="month" value="' + (GF.today().getMonth() + 1) + '"></label></div>' +
    '<button class="btn" type="submit">Gerar</button><p class="muted">A operação não duplica entregas já existentes.</p></form>' : "";
  return header("Controle por competência", "Gera as entregas a partir das regras cadastradas.") + form + '<div class="grid" style="margin-top:14px">' + groups + "</div>";
}

function viewRecibos() {
  var rows = GF.state.db.documents.map(function (d) {
    return "<tr><td>" + GF.esc(d.filename) + "</td><td>" + GF.esc(d.source) + "</td><td>" + GF.esc(d.kind) +
      "</td><td>" + Number(d.confidence).toFixed(2) + "</td><td>" + GF.esc(GF.formatBrDateTime(d.at)) + "</td></tr>";
  }).join("");
  var form = GF.can(GF.state.user.role, "upload") || GF.can(GF.state.user.role, "all")
    ? '<form id="formUpload" class="card"><p>Envie um PDF digital, TXT ou cole o texto. O nome do arquivo <b>não</b> conclui a obrigação.</p>' +
      '<label><span>Arquivo</span><input type="file" name="file" accept=".pdf,.txt,.png,.jpg,.jpeg"></label>' +
      '<label><span>Ou cole o texto do recibo/DARF</span><textarea name="texto" rows="6" placeholder="RECIBO DE ENTREGA - DCTFWEB..."></textarea></label>' +
      '<button class="btn" type="submit">Processar</button></form>' : "";
  return header("Recibos processados", "A associação usa CNPJ, competência e identificadores do conteúdo.") +
    form + '<div class="card" style="margin-top:14px"><table><thead><tr><th>Arquivo</th><th>Origem</th><th>Tipo</th><th>Confiança</th><th>Quando</th></tr></thead><tbody>' +
    rows + "</tbody></table></div>";
}

function viewPendencias() {
  var items = GF.state.db.pendings.filter(function (p) { return p.status === "PENDENTE"; }).map(function (p) {
    var doc = GF.state.db.documents.find(function (d) { return d.id === p.documentId; }) || {};
    var companies = GF.state.db.companies.map(function (c) { return '<option value="' + c.id + '"' + (p.suggestedCompanyId === c.id ? " selected" : "") + ">" + GF.esc(c.legalName) + "</option>"; }).join("");
    var obs = GF.state.db.obligations.map(function (o) { return '<option value="' + o.id + '"' + (p.suggestedObligationId === o.id ? " selected" : "") + ">" + GF.esc(o.acronym) + "</option>"; }).join("");
    var comps = GF.state.db.competences.map(function (c) { return '<option value="' + c.id + '">' + GF.esc(c.label) + "</option>"; }).join("");
    return '<div class="card"><h3>' + GF.esc(doc.filename || "Documento") + "</h3><p class=\"muted\">" + GF.esc(p.reason) +
      "</p><pre class=\"extract\">" + GF.esc(doc.text || "") + "</pre>" +
      (GF.can(GF.state.user.role, "classificar") || GF.can(GF.state.user.role, "all")
        ? '<form class="formPend" data-id="' + p.id + '"><div class="row"><label><span>Empresa</span><select name="companyId"><option value="">Selecione</option>' + companies +
          '</select></label><label><span>Obrigação</span><select name="obligationId"><option value="">Selecione</option>' + obs +
          '</select></label></div><label><span>Competência</span><select name="competenceId">' + comps +
          '</select></label><input name="notes" placeholder="Correção / observação"><div class="actions">' +
          '<button class="btn" name="decision" value="approve" type="submit">Aprovar</button>' +
          '<button class="btn sec" name="decision" value="reject" type="submit">Rejeitar</button></div></form>'
        : "") + "</div>";
  }).join("") || '<div class="card">Nenhuma pendência no momento.</div>';
  return header("Pendências de classificação", "Documentos cuja identificação automática não foi suficientemente confiável.") + items;
}

function viewDarfs() {
  var rows = GF.state.db.darfs.filter(function (d) { return !d.deleted; }).map(function (d) {
    var form = GF.can(GF.state.user.role, "darfs") || GF.can(GF.state.user.role, "all")
      ? '<form class="formDarf" data-id="' + d.id + '"><select name="status">' + options(GF.statusDarf, d.status) +
        '</select><label class="muted"><input type="checkbox" name="confirm"> Confirmo o pagamento manualmente</label><button class="btn sec" type="submit">Atualizar</button></form>'
      : "";
    return "<tr><td>" + GF.esc(companyName(d.companyId)) + "<div class=\"muted\">" + GF.esc(GF.formatCnpj(d.cnpj)) +
      "</div></td><td>" + GF.esc(d.revenueCode) + "<div class=\"muted\">" + GF.esc(d.taxDescription) + "</div></td><td>" +
      GF.esc(d.period) + "</td><td>" + GF.esc(GF.formatBrDate(GF.fromDateKey(d.due))) + "</td><td>" + GF.formatBRL(d.total) +
      "</td><td>" + pillDarf(d.status) + form + "</td></tr>";
  }).join("");
  return header("DARFs", "Identificar a guia não comprova pagamento. Não há internet banking.") +
    '<div class="card"><table><thead><tr><th>Empresa</th><th>Receita</th><th>Período</th><th>Vencimento</th><th>Total</th><th>Situação</th></tr></thead><tbody>' +
    rows + "</tbody></table></div>";
}

function viewUsuarios() {
  if (!GF.can(GF.state.user.role, "all")) return header("Usuários", "Seu perfil não gerencia usuários.");
  var rows = GF.state.db.users.filter(function (u) { return !u.deleted; }).map(function (u) {
    return "<tr><td>" + GF.esc(u.name) + "</td><td>" + GF.esc(u.email) + "</td><td>" + GF.esc(GF.roleLabel[u.role]) +
      "</td><td>" + (u.active ? "Ativo" : "Inativo") + "</td></tr>";
  }).join("");
  return header("Usuários e permissões", "Perfis: Administrador, Gestor, Analista e Consulta.") +
    '<div class="grid g-2"><div class="card"><table><thead><tr><th>Nome</th><th>E-mail</th><th>Perfil</th><th></th></tr></thead><tbody>' +
    rows + '</tbody></table></div><form id="formUser" class="card"><h3>Novo usuário</h3>' +
    '<label><span>Nome</span><input name="name" required></label><label><span>E-mail</span><input name="email" required></label>' +
    '<label><span>Senha</span><input name="password" type="password" required></label>' +
    '<label><span>Perfil</span><select name="role">' + options(GF.roleLabel) + "</select></label>" +
    '<button class="btn" type="submit">Cadastrar</button></form></div>';
}

function viewConfig() {
  var o = GF.state.db.office;
  var hol = GF.state.db.holidays.map(function (h) { return "<li>" + GF.esc(GF.formatBrDate(GF.fromDateKey(h.date))) + " — " + GF.esc(h.name) + "</li>"; }).join("");
  return header("Configurações", "Fuso, confiança mínima e feriados do escritório. Dados ficam neste navegador.") +
    '<div class="grid g-2"><form id="formCfg" class="card">' +
    '<label><span>Nome do escritório</span><input name="name" value="' + GF.esc(o.name) + '"></label>' +
    '<label><span>Confiança mínima (0 a 1)</span><input name="minConfidence" value="' + o.minConfidence + '"></label>' +
    '<label><span>Fim de semana / feriado</span><select name="weekendHolidayPolicy"><option value="PRORROGAR"' +
    (o.weekendHolidayPolicy === "PRORROGAR" ? " selected" : "") + ">Prorrogar</option>" +
    '<option value="ANTECIPAR"' + (o.weekendHolidayPolicy === "ANTECIPAR" ? " selected" : "") + ">Antecipar</option></select></label>" +
    '<button class="btn" type="submit">Salvar</button></form>' +
    '<div class="card"><h3>Feriados</h3><ul>' + hol + '</ul><form id="formHoliday">' +
    '<label><span>Data dd/mm/aaaa</span><input name="date"></label><label><span>Nome</span><input name="name"></label>' +
    '<button class="btn" type="submit">Adicionar</button></form>' +
    '<hr><button class="btn danger" type="button" id="btnReset">Restaurar dados de demonstração</button></div></div>';
}

function viewAuditoria() {
  var rows = GF.state.db.audit.map(function (a) {
    return "<tr><td>" + GF.esc(GF.formatBrDateTime(a.at)) + "</td><td>" + GF.esc(a.user) + "</td><td>" + GF.esc(a.action) +
      "</td><td>" + GF.esc(a.entity) + "</td></tr>";
  }).join("");
  return header("Auditoria", "Operações relevantes neste navegador. Senhas não são exibidas na tabela.") +
    '<div class="card"><table><thead><tr><th>Quando</th><th>Usuário</th><th>Operação</th><th>Entidade</th></tr></thead><tbody>' +
    rows + "</tbody></table></div>";
}

function formData(form) {
  var o = {};
  new FormData(form).forEach(function (v, k) { o[k] = String(v); });
  return o;
}

function bindView() {
  var q = $("qSearch");
  if (q) q.addEventListener("input", function () {
    var raw = q.value.toLowerCase();
    var digits = GF.onlyDigits(raw);
    document.querySelectorAll("#content tbody tr").forEach(function (tr) {
      var hay = tr.getAttribute("data-search") || "";
      tr.style.display = !raw || hay.indexOf(raw) >= 0 || (digits && hay.indexOf(digits) >= 0) ? "" : "none";
    });
  });

  var fe = $("formEmpresa");
  if (fe) fe.addEventListener("submit", function (ev) {
    ev.preventDefault();
    if (!GF.can(GF.state.user.role, "all")) return setFlash("", "Sem permissão.") || renderShell();
    var f = formData(fe);
    if (!GF.isValidCnpj(f.cnpj)) { setFlash("", "CNPJ inválido."); return renderShell(); }
    var cnpj = GF.onlyDigits(f.cnpj);
    var dup = GF.state.db.companies.find(function (c) { return c.cnpj === cnpj && c.id !== f.id && !c.deleted; });
    if (dup) { setFlash("", "Já existe empresa com este CNPJ."); return renderShell(); }
    if (f.id) {
      var cur = GF.state.db.companies.find(function (c) { return c.id === f.id; });
      Object.assign(cur, { legalName: f.legalName, tradeName: f.tradeName, cnpj: cnpj, taxRegime: f.taxRegime, responsibleId: f.responsibleId, status: f.status, email: f.email, phone: f.phone, notes: f.notes });
      GF.audit(GF.state.db, GF.state.user, "company.update", "Empresa", null, { id: f.id });
    } else {
      GF.state.db.companies.push({ id: GF.uid(), legalName: f.legalName, tradeName: f.tradeName, cnpj: cnpj, taxRegime: f.taxRegime, responsibleId: f.responsibleId, status: f.status, email: f.email, phone: f.phone, notes: f.notes });
      GF.audit(GF.state.db, GF.state.user, "company.create", "Empresa", null, { cnpj: cnpj });
    }
    persist(); setFlash("Empresa salva."); location.hash = "#/empresas"; renderShell();
  });
  var delE = $("btnDelEmpresa");
  if (delE) delE.addEventListener("click", function () {
    var id = fe.querySelector("[name=id]").value;
    var cur = GF.state.db.companies.find(function (c) { return c.id === id; });
    cur.deleted = true; cur.status = "ENCERRADA";
    GF.audit(GF.state.db, GF.state.user, "company.soft_delete", "Empresa", { id: id }, { deleted: true });
    persist(); setFlash("Empresa desativada (exclusão lógica)."); location.hash = "#/empresas"; renderShell();
  });

  var fo = $("formObrigacao");
  if (fo) fo.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var f = formData(fo);
    GF.state.db.obligations.push({
      id: GF.uid(), acronym: f.acronym.toUpperCase(), name: f.name, sphere: f.sphere, periodicity: f.periodicity,
      expectedReceiptType: f.expectedReceiptType || "RECIBO", active: true,
      rule: { dueDayOfMonth: Number(f.dueDay || 15), dueMonthOffset: Number(f.offset || 1), regimes: ["SIMPLES_NACIONAL", "LUCRO_PRESUMIDO", "LUCRO_REAL", "OUTROS"], notes: "Regra cadastrada no painel." },
    });
    persist(); setFlash("Obrigação cadastrada."); renderShell();
  });

  document.querySelectorAll(".formStatus").forEach(function (form) {
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var f = formData(form);
      var d = GF.state.db.deliveries.find(function (x) { return x.id === form.getAttribute("data-id"); });
      if (!GF.canTransition(d.status, f.status)) { setFlash("", "Transição de situação não permitida."); return renderShell(); }
      var before = d.status;
      d.status = f.status;
      var parsed = GF.parseBrDate(f.due);
      if (parsed) d.adjustedDue = GF.toDateKey(parsed);
      d.notes = f.notes;
      d.history.push({ at: new Date().toISOString(), from: before, to: f.status, reason: f.notes || "Atualização manual" });
      GF.audit(GF.state.db, GF.state.user, "delivery.update", "Entrega", { status: before }, { status: d.status });
      persist(); setFlash("Entrega atualizada. O prazo original foi preservado."); renderShell();
    });
  });

  var vis = $("visaoAgenda");
  if (vis) vis.addEventListener("change", function () {
    $("agendaLista").classList.toggle("hidden", vis.value === "calendario");
    $("agendaCal").classList.toggle("hidden", vis.value !== "calendario");
  });
  var csv = $("btnCsv");
  if (csv) csv.addEventListener("click", exportCsv);

  var fg = $("formGerar");
  if (fg) fg.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var f = formData(fg);
    var r = GF.generateMonth(GF.state.db, Number(f.year), Number(f.month), GF.state.user);
    persist(); setFlash("Geração concluída: " + r.created + " criadas, " + r.skipped + " ignoradas."); renderShell();
  });

  var fu = $("formUpload");
  if (fu) fu.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var file = fu.file.files[0];
    var pasted = fu.texto.value;
    if (file) {
      var reader = new FileReader();
      reader.onload = async function () {
        var text = "";
        if (file.name.toLowerCase().match(/\.txt$/)) text = String(reader.result);
        else if (file.name.toLowerCase().match(/\.pdf$/) && window.pdfjsLib) {
          try {
            var pdf = await pdfjsLib.getDocument({ data: new Uint8Array(reader.result) }).promise;
            var pages = [];
            for (var i = 1; i <= pdf.numPages; i += 1) {
              var pg = await pdf.getPage(i);
              var content = await pg.getTextContent();
              pages.push(content.items.map(function (it) { return it.str; }).join(" "));
            }
            text = pages.join("\n");
          } catch (e) { text = ""; }
        } else text = pasted;
        await ingest(file.name, text, reader.result);
      };
      if (file.name.toLowerCase().match(/\.txt$/)) reader.readAsText(file);
      else reader.readAsArrayBuffer(file);
    } else if (pasted.trim()) {
      ingest("texto-colado.txt", pasted, pasted);
    } else {
      setFlash("", "Selecione um arquivo ou cole o texto.");
      renderShell();
    }
  });

  document.querySelectorAll(".formPend").forEach(function (form) {
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var f = formData(form);
      var p = GF.state.db.pendings.find(function (x) { return x.id === form.getAttribute("data-id"); });
      var decision = ev.submitter && ev.submitter.value;
      if (decision === "reject") {
        p.status = "REJEITADA"; p.reviewedAt = new Date().toISOString();
        GF.audit(GF.state.db, GF.state.user, "classification.reject", "Pendencia", null, { id: p.id });
        persist(); setFlash("Pendência rejeitada."); return renderShell();
      }
      var delivery = GF.state.db.deliveries.find(function (d) {
        return d.companyId === f.companyId && d.obligationId === f.obligationId && d.competenceId === f.competenceId && !d.deleted;
      });
      if (!delivery) { setFlash("", "Não há entrega para essa combinação. Gere a competência antes."); return renderShell(); }
      var when = new Date();
      delivery.status = GF.transmittedStatus(when, GF.fromDateKey(delivery.adjustedDue));
      delivery.transmittedAt = when.toISOString();
      delivery.documentId = p.documentId;
      delivery.history.push({ at: delivery.transmittedAt, to: delivery.status, reason: f.notes || "Classificação manual" });
      p.status = "APROVADA"; p.userCorrection = f;
      GF.audit(GF.state.db, GF.state.user, "classification.approve", "Pendencia", null, { deliveryId: delivery.id });
      persist(); setFlash("Associação aprovada e obrigação atualizada."); renderShell();
    });
  });

  document.querySelectorAll(".formDarf").forEach(function (form) {
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var f = formData(form);
      var d = GF.state.db.darfs.find(function (x) { return x.id === form.getAttribute("data-id"); });
      if (f.status === "PAGA" && f.confirm !== "on") {
        setFlash("", "Marcar como paga exige confirmação. A guia identificada não comprova pagamento.");
        return renderShell();
      }
      d.status = f.status;
      GF.audit(GF.state.db, GF.state.user, "darf.update", "DARF", null, { id: d.id, status: d.status });
      persist(); setFlash("DARF atualizado."); renderShell();
    });
  });

  var fuu = $("formUser");
  if (fuu) fuu.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var f = formData(fuu);
    GF.state.db.users.push({ id: GF.uid(), name: f.name, email: f.email.toLowerCase(), password: f.password, role: f.role, active: true });
    GF.audit(GF.state.db, GF.state.user, "user.create", "Usuario", null, { email: f.email, password: "[redacted]" });
    persist(); setFlash("Usuário cadastrado."); renderShell();
  });

  var fc = $("formCfg");
  if (fc) fc.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var f = formData(fc);
    GF.state.db.office.name = f.name;
    GF.state.db.office.minConfidence = Number(f.minConfidence);
    GF.state.db.office.weekendHolidayPolicy = f.weekendHolidayPolicy;
    persist(); setFlash("Configurações salvas."); renderShell();
  });
  var fh = $("formHoliday");
  if (fh) fh.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var f = formData(fh);
    var dt = GF.parseBrDate(f.date);
    if (!dt) { setFlash("", "Data inválida."); return renderShell(); }
    GF.state.db.holidays.push({ date: GF.toDateKey(dt), name: f.name || "Feriado" });
    persist(); setFlash("Feriado cadastrado."); renderShell();
  });
  var rst = $("btnReset");
  if (rst) rst.addEventListener("click", function () {
    if (!confirm("Isso substitui os dados deste navegador pelos dados fictícios de demonstração.")) return;
    GF.state.db = GF.seed();
    persist();
    setFlash("Demonstração restaurada.");
    renderShell();
  });
}

async function ingest(filename, text, raw) {
  var buf = typeof raw === "string" ? new TextEncoder().encode(raw) : raw;
  var hash = await GF.sha256(buf);
  if (GF.state.db.documents.some(function (d) { return d.sha256 === hash; })) {
    setFlash("Arquivo já processado. O mesmo conteúdo não gera registro duplicado.");
    return renderShell();
  }
  var extraction = GF.runExtractors(text, filename);
  var doc = {
    id: GF.uid(), filename: filename, kind: extraction.fields.documentKind, source: "Upload no painel",
    sha256: hash, confidence: extraction.confidence, extractorId: extraction.extractorId, text: String(text || "").slice(0, 8000),
    at: new Date().toISOString(),
  };
  GF.state.db.documents.unshift(doc);
  var msg = GF.associate(GF.state.db, doc, extraction, GF.state.user);
  persist();
  setFlash(msg);
  renderShell();
}

function exportCsv() {
  var lines = ["Empresa;CNPJ;Obrigacao;Competencia;PrazoOriginal;PrazoAjustado;Responsavel;Situacao"];
  GF.state.db.deliveries.filter(function (d) { return !d.deleted; }).forEach(function (d) {
    var c = GF.state.db.companies.find(function (x) { return x.id === d.companyId; }) || {};
    lines.push([c.legalName, c.cnpj, obligationAcronym(d.obligationId), competenceLabel(d.competenceId), d.originalDue, d.adjustedDue, userName(d.responsibleId), d.status].join(";"));
  });
  var blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "agenda-fiscal.csv";
  a.click();
}

GF.start = function () {
  GF.state.db = GF.load();
  var saved = sessionStorage.getItem("gf-user");
  if (saved) GF.state.user = GF.state.db.users.find(function (u) { return u.email === saved && u.active && !u.deleted; });
  $("formLogin").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var email = $("email").value.toLowerCase().trim();
    var password = $("password").value;
    var user = GF.state.db.users.find(function (u) { return u.email === email && u.password === password && u.active && !u.deleted; });
    if (!user) {
      $("loginError").textContent = "E-mail ou senha inválidos.";
      $("loginError").classList.remove("hidden");
      $("loginError").removeAttribute("hidden");
      $("loginError").style.display = "block";
      return;
    }
    GF.state.user = user;
    sessionStorage.setItem("gf-user", user.email);
    location.hash = "#/painel";
    renderShell();
  });
  $("btnSair").addEventListener("click", function () {
    sessionStorage.removeItem("gf-user");
    GF.state.user = null;
    renderLogin();
  });
  window.addEventListener("hashchange", function () {
    if (GF.state.user) renderShell();
  });
  if (GF.state.user) renderShell();
  else renderLogin();
};

document.addEventListener("DOMContentLoaded", GF.start);
