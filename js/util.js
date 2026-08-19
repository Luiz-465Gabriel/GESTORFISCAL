window.GF = window.GF || {};

GF.esc = function (value) {
  return String(value ?? "").replace(/[&<>"']/g, function (char) {
    return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char];
  });
};

GF.uid = function () {
  return "id-" + Math.random().toString(16).slice(2) + Date.now().toString(16);
};

GF.onlyDigits = function (value) {
  return String(value || "").replace(/\D/g, "");
};

GF.checkDigit = function (base, weights) {
  var sum = 0;
  for (var i = 0; i < weights.length; i += 1) sum += Number(base[i]) * weights[i];
  var rest = sum % 11;
  return rest < 2 ? 0 : 11 - rest;
};

GF.isValidCnpj = function (value) {
  var cnpj = GF.onlyDigits(value);
  if (cnpj.length !== 14 || /^(\d)\1{13}$/.test(cnpj)) return false;
  var d1 = GF.checkDigit(cnpj.slice(0, 12), [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  var d2 = GF.checkDigit(cnpj.slice(0, 12) + d1, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return cnpj === cnpj.slice(0, 12) + String(d1) + String(d2);
};

GF.formatCnpj = function (value) {
  var d = GF.onlyDigits(value);
  if (d.length !== 14) return value || "";
  return d.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
};

GF.buildCnpj = function (base12) {
  var base = GF.onlyDigits(base12).padStart(12, "0").slice(0, 12);
  var d1 = GF.checkDigit(base, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  var d2 = GF.checkDigit(base + d1, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return base + String(d1) + String(d2);
};

GF.pad = function (n) {
  return String(n).padStart(2, "0");
};

GF.today = function () {
  var d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};

GF.parseBrDate = function (value) {
  var m = String(value || "").match(/(\d{2})\/(\d{2})\/(\d{4})/);
  if (!m) return null;
  var dt = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  return isNaN(dt.getTime()) ? null : dt;
};

GF.formatBrDate = function (value) {
  if (!value) return "—";
  var d = value instanceof Date ? value : new Date(value);
  if (isNaN(d.getTime())) return "—";
  return GF.pad(d.getDate()) + "/" + GF.pad(d.getMonth() + 1) + "/" + d.getFullYear();
};

GF.formatBrDateTime = function (value) {
  if (!value) return "—";
  var d = value instanceof Date ? value : new Date(value);
  if (isNaN(d.getTime())) return "—";
  return GF.formatBrDate(d) + " " + GF.pad(d.getHours()) + ":" + GF.pad(d.getMinutes());
};

GF.addDays = function (date, amount) {
  var d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() + amount);
  return d;
};

GF.lastDay = function (year, month) {
  return new Date(year, month, 0).getDate();
};

GF.sameDay = function (a, b) {
  return a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
};

GF.toDateKey = function (date) {
  var d = date instanceof Date ? date : new Date(date);
  return d.getFullYear() + "-" + GF.pad(d.getMonth() + 1) + "-" + GF.pad(d.getDate());
};

GF.fromDateKey = function (key) {
  var p = String(key).split("-");
  return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
};

GF.formatBRL = function (cents) {
  return (Number(cents || 0) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
};

GF.parseBRLToCents = function (value) {
  var raw = String(value || "").replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", ".");
  if (!raw) return 0;
  return Math.round(Number(raw) * 100);
};

GF.roleLabel = {
  ADMINISTRADOR: "Administrador",
  GESTOR: "Gestor",
  ANALISTA: "Analista",
  CONSULTA: "Consulta",
};

GF.regimeLabel = {
  SIMPLES_NACIONAL: "Simples Nacional",
  LUCRO_PRESUMIDO: "Lucro Presumido",
  LUCRO_REAL: "Lucro Real",
  MEI: "MEI",
  OUTROS: "Outros",
};

GF.statusEmpresa = { ATIVA: "Ativa", SUSPENSA: "Suspensa", ENCERRADA: "Encerrada" };
GF.esfera = { FEDERAL: "Federal", ESTADUAL: "Estadual", MUNICIPAL: "Municipal" };
GF.periodicidade = { MENSAL: "Mensal", TRIMESTRAL: "Trimestral", ANUAL: "Anual", EVENTUAL: "Eventual" };
GF.statusEntrega = {
  NAO_INICIADA: "Não iniciada",
  EM_ANDAMENTO: "Em andamento",
  AGUARDANDO_REVISAO: "Aguardando revisão",
  PRONTA_PARA_TRANSMISSAO: "Pronta para transmissão",
  TRANSMITIDA: "Transmitida",
  TRANSMITIDA_EM_ATRASO: "Transmitida em atraso",
  DISPENSADA: "Dispensada",
  NAO_APLICAVEL: "Não aplicável",
};
GF.statusDarf = {
  IDENTIFICADA: "Identificada",
  A_VENCER: "A vencer",
  VENCIDA: "Vencida",
  PAGA: "Paga",
  CANCELADA: "Cancelada",
  EXIGE_CONFERENCIA: "Exige conferência",
};
