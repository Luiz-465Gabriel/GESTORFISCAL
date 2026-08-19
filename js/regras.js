window.GF = window.GF || {};

GF.can = function (role, action) {
  var map = {
    ADMINISTRADOR: ["all"],
    GESTOR: ["all"],
    ANALISTA: ["entregas", "upload", "classificar", "darfs"],
    CONSULTA: [],
  };
  if (!role) return false;
  if (map[role].indexOf("all") >= 0) return true;
  return map[role].indexOf(action) >= 0;
};

GF.isOpen = function (status) {
  return ["TRANSMITIDA", "TRANSMITIDA_EM_ATRASO", "DISPENSADA", "NAO_APLICAVEL"].indexOf(status) < 0;
};

GF.canTransition = function (from, to) {
  var t = {
    NAO_INICIADA: ["EM_ANDAMENTO", "AGUARDANDO_REVISAO", "PRONTA_PARA_TRANSMISSAO", "DISPENSADA", "NAO_APLICAVEL"],
    EM_ANDAMENTO: ["AGUARDANDO_REVISAO", "PRONTA_PARA_TRANSMISSAO", "DISPENSADA", "NAO_APLICAVEL", "NAO_INICIADA"],
    AGUARDANDO_REVISAO: ["EM_ANDAMENTO", "PRONTA_PARA_TRANSMISSAO", "DISPENSADA"],
    PRONTA_PARA_TRANSMISSAO: ["EM_ANDAMENTO", "TRANSMITIDA", "TRANSMITIDA_EM_ATRASO", "DISPENSADA"],
    TRANSMITIDA: ["TRANSMITIDA_EM_ATRASO"],
    TRANSMITIDA_EM_ATRASO: ["TRANSMITIDA"],
    DISPENSADA: ["NAO_INICIADA", "NAO_APLICAVEL"],
    NAO_APLICAVEL: ["NAO_INICIADA", "DISPENSADA"],
  };
  return from === to || (t[from] || []).indexOf(to) >= 0;
};

GF.transmittedStatus = function (when, due) {
  var end = new Date(due.getFullYear(), due.getMonth(), due.getDate(), 23, 59, 59);
  return when.getTime() <= end.getTime() ? "TRANSMITIDA" : "TRANSMITIDA_EM_ATRASO";
};

GF.calculateDue = function (year, month, periodicity, rule) {
  if (periodicity === "EVENTUAL") return new Date(year, (month || 1) - 1, 1);
  if (periodicity === "ANUAL") {
    var dueYear = year + (rule.dueMonthOffset || 1);
    var m = rule.dueMonthOfYear || 3;
    var d = Math.min(rule.dueDayOfYearMonth || 31, GF.lastDay(dueYear, m));
    return new Date(dueYear, m - 1, d);
  }
  var dueMonth = (month || 1) + (rule.dueMonthOffset || 1);
  var dueYear2 = year;
  while (dueMonth > 12) { dueMonth -= 12; dueYear2 += 1; }
  var day = Math.min(rule.dueDayOfMonth || 15, GF.lastDay(dueYear2, dueMonth));
  return new Date(dueYear2, dueMonth - 1, day);
};

GF.adjustDue = function (original, holidays, policy) {
  var keys = {};
  (holidays || []).forEach(function (h) { keys[h.date] = true; });
  var current = new Date(original.getFullYear(), original.getMonth(), original.getDate());
  var guard = 0;
  function blocked(dt) {
    var week = dt.getDay();
    return week === 0 || week === 6 || keys[GF.toDateKey(dt)];
  }
  while (blocked(current) && guard < 15) {
    current = GF.addDays(current, policy === "ANTECIPAR" ? -1 : 1);
    guard += 1;
  }
  return current;
};

GF.competenceLabel = function (year, month, quarter) {
  if (quarter) return quarter + "º trim/" + year;
  if (month) return GF.pad(month) + "/" + year;
  return String(year);
};

GF.shouldAutoClassify = function (input) {
  return input.kind === "RECIBO" &&
    input.confidence >= input.minConfidence &&
    Boolean(input.companyId && input.obligationId && input.deliveryId) &&
    !input.divergence;
};
