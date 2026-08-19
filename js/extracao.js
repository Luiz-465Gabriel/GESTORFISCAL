window.GF = window.GF || {};

GF.findCnpj = function (text) {
  var m = text.replace(/\s/g, "").match(/\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}/);
  return m ? GF.onlyDigits(m[0]) : "";
};

GF.findCompetence = function (text) {
  var labeled = text.match(/(?:compet[eê]ncia|per[ií]odo(?:\s+de\s+apura[cç][aã]o)?)\s*[:\-]?\s*(\d{2}\/\d{4})/i);
  if (labeled) return labeled[1];
  var loose = text.match(/\b(0[1-9]|1[0-2])\/(20\d{2})\b/);
  return loose ? loose[1] + "/" + loose[2] : "";
};

GF.findLabeled = function (text, labels) {
  var stop = "\\s+(?:CNPJ|Raz[aã]o social|Nome|Per[ií]odo|N[uú]mero|Data|Identificador|C[oó]digo|Valor|Vencimento|Multa|Juros)";
  for (var i = 0; i < labels.length; i += 1) {
    var re = new RegExp(labels[i] + "\\s*[:\\-]?\\s*(.+?)(?=" + stop + "|$)", "i");
    var m = text.match(re);
    if (m) return m[1].trim();
  }
  return "";
};

GF.runExtractors = function (text, filename) {
  var body = String(text || "");
  if (/DCTFWEB/i.test(body) && /RECIBO/i.test(body)) {
    var cnpj = GF.findCnpj(body);
    var competence = GF.findCompetence(body);
    var receipt = GF.findLabeled(body, ["n[uú]mero do recibo", "recibo"]);
    var when = GF.findLabeled(body, ["data e hora da transmiss[aã]o"]);
    var score = (cnpj ? 0.35 : 0) + (competence ? 0.25 : 0) + (receipt ? 0.2 : 0) + (when ? 0.1 : 0) + 0.1;
    return { extractorId: "recibo-dctfweb-demo", confidence: Math.min(score, 0.99), fields: {
      documentKind: "RECIBO", obligationAcronym: "DCTFWEB", cnpj: cnpj, competence: competence,
      receiptNumber: receipt, transmittedAt: when, legalName: GF.findLabeled(body, ["raz[aã]o social"]),
    }};
  }
  var models = [
    [/EFD[-\s]?REINF/i, "EFD-REINF"], [/ESOCIAL|E-SOCIAL/i, "ESOCIAL"], [/PGDAS/i, "PGDAS-D"],
    [/DEFIS/i, "DEFIS"], [/\bGIA\b/i, "GIA"], [/ISS/i, "ISS-MUN"],
  ];
  for (var i = 0; i < models.length; i += 1) {
    if (models[i][0].test(body) && /RECIBO|PROTOCOLO|TRANSMISS/i.test(body)) {
      return { extractorId: "recibo-acessorias-demo", confidence: 0.9, fields: {
        documentKind: "RECIBO", obligationAcronym: models[i][1], cnpj: GF.findCnpj(body),
        competence: GF.findCompetence(body), receiptNumber: GF.findLabeled(body, ["recibo", "protocolo"]),
      }};
    }
  }
  if (/DARF|DOCUMENTO DE ARRECADA/i.test(body)) {
    var due = GF.findLabeled(body, ["vencimento", "data de vencimento"]);
    var total = GF.findLabeled(body, ["valor total", "valor principal"]);
    var code = (GF.findLabeled(body, ["c[oó]digo da receita", "receita"]).match(/\d{3,6}/) || [])[0] || "";
    var score2 = 0.25 + (GF.findCnpj(body) ? 0.2 : 0) + (code ? 0.2 : 0) + (due ? 0.15 : 0) + (total ? 0.15 : 0);
    return { extractorId: "darf-demo", confidence: Math.min(score2, 0.98), fields: {
      documentKind: "DARF", cnpj: GF.findCnpj(body), revenueCode: code, dueDate: due,
      totalAmount: total, taxDescription: GF.findLabeled(body, ["descri[cç][aã]o", "tributo"]) || "Tributo (texto do documento)",
      apurationPeriod: GF.findCompetence(body),
    }};
  }
  var genericCnpj = GF.findCnpj(body);
  var genericComp = GF.findCompetence(body);
  if (genericCnpj || genericComp) {
    return { extractorId: "generico", confidence: genericCnpj && genericComp ? 0.42 : 0.28, fields: {
      documentKind: "OUTRO", cnpj: genericCnpj, competence: genericComp,
    }};
  }
  return { extractorId: "nenhum", confidence: 0, fields: { documentKind: "OUTRO", filename: filename || "" } };
};

GF.sha256 = async function (buffer) {
  var hash = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(hash)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
};
