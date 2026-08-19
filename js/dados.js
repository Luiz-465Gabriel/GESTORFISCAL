window.GF = window.GF || {};

GF.KEY = "gestorfiscal-painel-v1";

GF.blank = function () {
  return {
    office: {
      name: "Escritório Horizonte Contábil",
      timezone: "America/Sao_Paulo",
      minConfidence: 0.85,
      weekendHolidayPolicy: "PRORROGAR",
    },
    users: [],
    companies: [],
    obligations: [],
    links: [],
    holidays: [],
    competences: [],
    deliveries: [],
    documents: [],
    pendings: [],
    darfs: [],
    alerts: [],
    audit: [],
  };
};

GF.load = function () {
  try {
    var raw = localStorage.getItem(GF.KEY);
    if (raw) {
      var parsed = JSON.parse(raw);
      ["holidays", "competences", "deliveries", "documents", "pendings", "darfs", "alerts", "audit", "links"].forEach(function (k) {
        parsed[k] = parsed[k] || [];
      });
      return parsed;
    }
  } catch (e) {}
  var seeded = GF.seed();
  GF.save(seeded);
  return seeded;
};

GF.save = function (db) {
  localStorage.setItem(GF.KEY, JSON.stringify(db));
};

GF.audit = function (db, user, action, entity, before, after) {
  db.audit.unshift({
    id: GF.uid(),
    at: new Date().toISOString(),
    user: user ? user.name : "Sistema",
    action: action,
    entity: entity,
    before: before || null,
    after: after || null,
  });
  db.audit = db.audit.slice(0, 300);
};

GF.seed = function () {
  var db = GF.blank();
  var today = GF.today();
  var month = today.getMonth() + 1;
  var year = today.getFullYear();
  var cnpjAurora = GF.buildCnpj("112223330001");
  var cnpjBrisa = GF.buildCnpj("445556660001");
  var cnpjNimbus = GF.buildCnpj("778889990001");
  var cnpjLitoral = GF.buildCnpj("223334440001");
  var cnpjOficina = GF.buildCnpj("556667770001");

  db.users = [
    { id: "u-admin", name: "Ana Admin", email: "admin@gestorfiscal.local", password: "Demo@123", role: "ADMINISTRADOR", active: true },
    { id: "u-gestor", name: "Gabriel Gestor", email: "gestor@gestorfiscal.local", password: "Demo@123", role: "GESTOR", active: true },
    { id: "u-analista", name: "Livia Analista", email: "analista@gestorfiscal.local", password: "Demo@123", role: "ANALISTA", active: true },
    { id: "u-consulta", name: "Carlos Consulta", email: "consulta@gestorfiscal.local", password: "Demo@123", role: "CONSULTA", active: true },
  ];

  db.companies = [
    { id: "c-aurora", legalName: "Aurora Alimentos LTDA", tradeName: "Aurora", cnpj: cnpjAurora, taxRegime: "LUCRO_REAL", responsibleId: "u-analista", email: "aurora@exemplo.local", phone: "(11) 4000-1000", status: "ATIVA", start: "2024-01-01", notes: "Empresa fictícia." },
    { id: "c-brisa", legalName: "Brisa Confecções ME", tradeName: "Brisa", cnpj: cnpjBrisa, taxRegime: "SIMPLES_NACIONAL", responsibleId: "u-analista", status: "ATIVA", start: "2025-03-01" },
    { id: "c-nimbus", legalName: "Nimbus Serviços Digitais LTDA", tradeName: "Nimbus", cnpj: cnpjNimbus, taxRegime: "LUCRO_PRESUMIDO", responsibleId: "u-gestor", status: "ATIVA", start: "2023-06-01" },
    { id: "c-litoral", legalName: "Litoral Serviços Municipais LTDA", tradeName: "Litoral ISS", cnpj: cnpjLitoral, taxRegime: "SIMPLES_NACIONAL", responsibleId: "u-analista", status: "ATIVA" },
    { id: "c-oficina", legalName: "Oficina Encerrada LTDA", tradeName: "", cnpj: cnpjOficina, taxRegime: "LUCRO_PRESUMIDO", status: "ENCERRADA", start: "2020-01-01", end: "2025-12-31" },
  ];

  var defs = [
    ["DCTFWEB", "DCTFWeb", "FEDERAL", "MENSAL", 15, 1, ["SIMPLES_NACIONAL", "LUCRO_PRESUMIDO", "LUCRO_REAL", "OUTROS"]],
    ["EFD-REINF", "EFD-Reinf", "FEDERAL", "MENSAL", 15, 1, ["LUCRO_PRESUMIDO", "LUCRO_REAL"]],
    ["ESOCIAL", "eSocial", "FEDERAL", "MENSAL", 15, 1, ["SIMPLES_NACIONAL", "LUCRO_PRESUMIDO", "LUCRO_REAL", "OUTROS"]],
    ["EFD-CONTRIB", "EFD-Contribuições", "FEDERAL", "MENSAL", 15, 1, ["LUCRO_PRESUMIDO", "LUCRO_REAL"]],
    ["EFD-ICMS", "EFD-ICMS/IPI", "ESTADUAL", "MENSAL", 15, 1, ["SIMPLES_NACIONAL", "LUCRO_PRESUMIDO", "LUCRO_REAL", "OUTROS"]],
    ["MIT", "MIT", "FEDERAL", "MENSAL", 20, 1, ["SIMPLES_NACIONAL", "LUCRO_PRESUMIDO", "LUCRO_REAL", "OUTROS"]],
    ["PGDAS-D", "PGDAS-D", "FEDERAL", "MENSAL", 20, 1, ["SIMPLES_NACIONAL"]],
    ["DEFIS", "DEFIS", "FEDERAL", "ANUAL", 31, 1, ["SIMPLES_NACIONAL"]],
    ["DESTDA", "DESTDA", "ESTADUAL", "MENSAL", 20, 1, ["SIMPLES_NACIONAL"]],
    ["GIA", "GIA", "ESTADUAL", "MENSAL", 18, 1, ["LUCRO_PRESUMIDO", "LUCRO_REAL"]],
    ["ISS-MUN", "ISS municipal", "MUNICIPAL", "MENSAL", 10, 1, ["SIMPLES_NACIONAL", "LUCRO_PRESUMIDO", "LUCRO_REAL", "OUTROS"]],
  ];
  db.obligations = defs.map(function (d, i) {
    return {
      id: "o-" + i,
      acronym: d[0], name: d[1], sphere: d[2], periodicity: d[3], expectedReceiptType: "RECIBO_" + d[0],
      active: true,
      rule: { dueDayOfMonth: d[4], dueMonthOffset: d[5], dueMonthOfYear: d[0] === "DEFIS" ? 3 : null, dueDayOfYearMonth: d[0] === "DEFIS" ? 31 : null, regimes: d[6], notes: "Regra ilustrativa do escritório. Não é prazo legal embutido." },
    };
  });

  function ob(acronym) {
    return db.obligations.find(function (o) { return o.acronym === acronym; });
  }
  var links = [
    ["c-aurora", ["DCTFWEB", "EFD-REINF", "ESOCIAL", "EFD-CONTRIB", "EFD-ICMS", "GIA"]],
    ["c-nimbus", ["DCTFWEB", "EFD-REINF", "ESOCIAL", "EFD-CONTRIB"]],
    ["c-brisa", ["PGDAS-D", "DEFIS", "DESTDA", "ESOCIAL"]],
    ["c-litoral", ["PGDAS-D", "ISS-MUN", "ESOCIAL"]],
  ];
  links.forEach(function (pair) {
    pair[1].forEach(function (acronym) {
      db.links.push({ companyId: pair[0], obligationId: ob(acronym).id, applicable: true });
    });
  });

  db.holidays = [{ date: year + "-01-01", name: "Confraternização Universal (configurado pelo escritório)" }];

  var compId = "k-" + year + "-" + month;
  db.competences = [{ id: compId, year: year, month: month, quarter: 0, label: GF.competenceLabel(year, month) }];

  db.links.forEach(function (link) {
    var company = db.companies.find(function (c) { return c.id === link.companyId; });
    var obligation = db.obligations.find(function (o) { return o.id === link.obligationId; });
    if (!company || company.status !== "ATIVA" || !obligation.active) return;
    if (obligation.rule.regimes.indexOf(company.taxRegime) < 0) return;
    if (obligation.periodicity === "ANUAL" && month !== 12) return;
    var original = GF.calculateDue(year, month, obligation.periodicity, obligation.rule);
    var adjusted = GF.adjustDue(original, db.holidays, db.office.weekendHolidayPolicy);
    db.deliveries.push({
      id: GF.uid(),
      companyId: company.id,
      obligationId: obligation.id,
      competenceId: compId,
      status: "NAO_INICIADA",
      originalDue: GF.toDateKey(original),
      adjustedDue: GF.toDateKey(adjusted),
      responsibleId: company.responsibleId,
      notes: "",
      history: [{ at: new Date().toISOString(), to: "NAO_INICIADA", reason: "Geração da competência" }],
    });
  });

  function findDel(companyId, acronym) {
    var obligation = ob(acronym);
    return db.deliveries.find(function (d) { return d.companyId === companyId && d.obligationId === obligation.id; });
  }
  var auroraDctf = findDel("c-aurora", "DCTFWEB");
  var brisaPgdas = findDel("c-brisa", "PGDAS-D");
  var nimbusReinf = findDel("c-nimbus", "EFD-REINF");
  var litoralIss = findDel("c-litoral", "ISS-MUN");
  if (auroraDctf) {
    auroraDctf.adjustedDue = GF.toDateKey(today);
    auroraDctf.originalDue = GF.toDateKey(today);
    auroraDctf.status = "TRANSMITIDA";
    auroraDctf.transmittedAt = new Date(today.getFullYear(), today.getMonth(), Math.max(today.getDate() - 2, 1), 14, 32).toISOString();
    auroraDctf.history.push({ at: auroraDctf.transmittedAt, to: "TRANSMITIDA", reason: "Recibo identificado automaticamente" });
  }
  if (brisaPgdas) {
    brisaPgdas.status = "EM_ANDAMENTO";
    brisaPgdas.adjustedDue = GF.toDateKey(GF.addDays(today, -8));
  }
  if (nimbusReinf) nimbusReinf.adjustedDue = GF.toDateKey(GF.addDays(today, 5));
  if (litoralIss) litoralIss.status = "AGUARDANDO_REVISAO";

  db.documents.push({
    id: "doc-auto",
    filename: "recibo-dctfweb-aurora.txt",
    kind: "RECIBO",
    source: "Demonstração",
    sha256: "demo-auto",
    confidence: 0.99,
    extractorId: "recibo-dctfweb-demo",
    text: "DOCUMENTO FICTICIO\nRECIBO DE ENTREGA - DCTFWEB\nCNPJ: " + GF.formatCnpj(cnpjAurora) + "\nRazao social: Aurora Alimentos LTDA\nPeriodo de apuracao: " + GF.pad(month) + "/" + year + "\nNumero do recibo: 90.10.0.5.000001",
    at: new Date().toISOString(),
  });
  db.documents.push({
    id: "doc-pend",
    filename: "recibo-indefinido.txt",
    kind: "OUTRO",
    source: "Demonstração",
    sha256: "demo-pend",
    confidence: 0.42,
    extractorId: "generico",
    text: "DOCUMENTO FICTICIO\nCOMPROVANTE DE TRANSMISSAO\nCNPJ: 00.000.000/0001-91\nRazao social: Empresa Nao Cadastrada LTDA\nPeriodo de apuracao: 07/2026",
    at: new Date().toISOString(),
  });
  db.pendings.push({
    id: "p1",
    documentId: "doc-pend",
    status: "PENDENTE",
    reason: "Confiança abaixo do mínimo; empresa não cadastrada.",
    suggestedCompanyId: "",
    suggestedObligationId: "",
  });

  db.darfs = [
    { id: "d1", companyId: "c-nimbus", cnpj: cnpjNimbus, revenueCode: "2089", taxDescription: "IRPJ estimativa (texto demonstrativo)", period: "07/2026", due: year + "-08-31", principal: 125040, fine: 0, interest: 0, total: 125040, status: "A_VENCER", origin: "documento fictício" },
    { id: "d2", companyId: "c-brisa", cnpj: cnpjBrisa, revenueCode: "1708", taxDescription: "DAS demonstrativo", period: "06/2026", due: year + "-07-20", principal: 89015, fine: 0, interest: 0, total: 89015, status: "VENCIDA", origin: "documento fictício" },
    { id: "d3", companyId: "c-aurora", cnpj: cnpjAurora, revenueCode: "2484", taxDescription: "CSLL demonstrativa", period: "05/2026", due: year + "-06-30", principal: 320000, fine: 0, interest: 0, total: 320000, status: "PAGA", origin: "confirmação manual fictícia", paidNote: "Pago só após confirmação. A guia não comprova pagamento." },
  ];

  db.alerts = [
    { id: "a1", title: "Prazo próximo", message: "Há obrigações com vencimento na janela imediata." },
    { id: "a2", title: "DARF vencido", message: "Existe guia vencida sem comprovação de pagamento." },
    { id: "a3", title: "Documento em conferência", message: "Um recibo foi enviado para classificação humana." },
  ];

  GF.audit(db, db.users[0], "sistema.seed", "Office", null, { ok: true });
  return db;
};

GF.generateMonth = function (db, year, month, user) {
  var created = 0;
  var skipped = 0;
  var label = GF.competenceLabel(year, month);
  var existing = db.competences.find(function (c) { return c.year === year && c.month === month; });
  if (!existing) {
    existing = { id: GF.uid(), year: year, month: month, quarter: 0, label: label };
    db.competences.push(existing);
  }
  db.links.forEach(function (link) {
    var company = db.companies.find(function (c) { return c.id === link.companyId && !c.deleted; });
    var obligation = db.obligations.find(function (o) { return o.id === link.obligationId && o.active && !o.deleted; });
    if (!company || company.status !== "ATIVA" || !obligation) { skipped += 1; return; }
    if (obligation.rule.regimes.indexOf(company.taxRegime) < 0) { skipped += 1; return; }
    if (obligation.periodicity === "EVENTUAL") { skipped += 1; return; }
    var dup = db.deliveries.find(function (d) { return d.companyId === company.id && d.obligationId === obligation.id && d.competenceId === existing.id && !d.deleted; });
    if (dup) { skipped += 1; return; }
    var original = GF.calculateDue(year, month, obligation.periodicity, obligation.rule);
    var adjusted = GF.adjustDue(original, db.holidays, db.office.weekendHolidayPolicy);
    db.deliveries.push({
      id: GF.uid(),
      companyId: company.id,
      obligationId: obligation.id,
      competenceId: existing.id,
      status: "NAO_INICIADA",
      originalDue: GF.toDateKey(original),
      adjustedDue: GF.toDateKey(adjusted),
      responsibleId: company.responsibleId,
      notes: "",
      history: [{ at: new Date().toISOString(), to: "NAO_INICIADA", reason: "Geração da competência" }],
    });
    created += 1;
  });
  GF.audit(db, user, "competence.generate", "Competencia", null, { year: year, month: month, created: created, skipped: skipped });
  return { created: created, skipped: skipped };
};

GF.companyByCnpj = function (db, cnpj) {
  return db.companies.find(function (c) { return c.cnpj === GF.onlyDigits(cnpj) && !c.deleted; });
};

GF.associate = function (db, doc, extraction, user) {
  var fields = extraction.fields;
  var min = db.office.minConfidence;
  var company = fields.cnpj ? GF.companyByCnpj(db, fields.cnpj) : null;
  if (fields.documentKind === "DARF") {
    var due = GF.parseBrDate(fields.dueDate) || GF.today();
    var today = GF.today();
    var auto = extraction.confidence >= min && fields.revenueCode && fields.dueDate;
    var status = auto ? (due < today ? "VENCIDA" : "A_VENCER") : "EXIGE_CONFERENCIA";
    db.darfs.unshift({
      id: GF.uid(),
      companyId: company ? company.id : "",
      cnpj: fields.cnpj || "",
      revenueCode: fields.revenueCode || "0000",
      taxDescription: fields.taxDescription || "Não informado",
      period: fields.apurationPeriod || "",
      due: GF.toDateKey(due),
      principal: GF.parseBRLToCents(fields.totalAmount),
      fine: 0,
      interest: 0,
      total: GF.parseBRLToCents(fields.totalAmount),
      status: status,
      origin: "upload no painel",
    });
    doc.kind = "DARF";
    return auto ? "DARF registrado. A guia não comprova pagamento." : "DARF enviado para conferência.";
  }

  var obligation = fields.obligationAcronym
    ? db.obligations.find(function (o) { return o.acronym === fields.obligationAcronym; })
    : null;
  var monthYear = fields.competence ? fields.competence.split("/") : [];
  var competence = monthYear.length === 2
    ? db.competences.find(function (c) { return c.month === Number(monthYear[0]) && c.year === Number(monthYear[1]); })
    : null;
  var delivery = company && obligation && competence
    ? db.deliveries.find(function (d) { return d.companyId === company.id && d.obligationId === obligation.id && d.competenceId === competence.id && !d.deleted; })
    : null;
  var autoRecibo = GF.shouldAutoClassify({
    kind: fields.documentKind,
    confidence: extraction.confidence,
    minConfidence: min,
    companyId: company && company.id,
    obligationId: obligation && obligation.id,
    deliveryId: delivery && delivery.id,
  });
  if (autoRecibo) {
    var when = GF.parseBrDate(fields.transmittedAt) || new Date();
    delivery.status = GF.transmittedStatus(when, GF.fromDateKey(delivery.adjustedDue));
    delivery.transmittedAt = when.toISOString();
    delivery.documentId = doc.id;
    delivery.history.push({ at: delivery.transmittedAt, to: delivery.status, reason: "Associação automática por recibo" });
    doc.kind = "RECIBO";
    GF.audit(db, user, "delivery.auto_transmit", "Entrega", null, { id: delivery.id, status: delivery.status });
    return "Obrigação atualizada automaticamente para " + GF.statusEntrega[delivery.status] + ".";
  }
  var reasons = [];
  if (extraction.confidence < min) reasons.push("Confiança abaixo do mínimo");
  if (!company) reasons.push("Empresa não identificada");
  if (!obligation) reasons.push("Obrigação não identificada");
  if (!competence) reasons.push("Competência não encontrada");
  if (company && obligation && competence && !delivery) reasons.push("Entrega da competência não gerada");
  db.pendings.unshift({
    id: GF.uid(),
    documentId: doc.id,
    status: "PENDENTE",
    reason: reasons.join("; ") || "Revisão humana exigida",
    suggestedCompanyId: company ? company.id : "",
    suggestedObligationId: obligation ? obligation.id : "",
    suggestedCompetence: fields.competence || "",
  });
  db.alerts.unshift({ id: GF.uid(), title: "Documento em conferência", message: reasons[0] || "Recibo aguardando classificação." });
  return "Enviado para Pendências de classificação.";
};
