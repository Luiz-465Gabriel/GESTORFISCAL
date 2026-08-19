# Modelo de dados

Todas as entidades de negócio pertencem a um **Escritório**. Exclusão lógica via `deletedAt`, salvo histórico (status, auditoria, comprovantes).

## Entidades

- **Office** — fuso, confiança mínima, pasta monitorada, retenção, política de feriado
- **User** — papéis Administrador, Gestor, Analista, Consulta; senha com hash
- **Company** — cadastro da empresa atendida; CNPJ único por escritório
- **User (responsável)** — `Company.internalResponsibleId` e `Delivery.responsibleUserId`
- **Obligation** — obrigação acessória (nome, sigla, esfera, periodicidade, tipo de recibo)
- **ObligationRule** — vencimento configurável, regimes, vigência
- **CompanyObligation** — empresas obrigadas / particularidade (`customDueDay`)
- **Holiday** — feriados do escritório
- **FiscalCompetence** — competência gerada (`year` + `month` + `quarter`; 0 = não se aplica)
- **Delivery** — obrigação × empresa × competência; prazos original e ajustado; status
- **DeliveryStatusHistory** — trilha de situação
- **Document** — arquivo, SHA-256 único por escritório, origem
- **ExtractionResult** — extrator, confiança, texto, payload
- **ClassificationPending** — fila humana, correções do usuário
- **Darf** — guia identificada; valores `DECIMAL(15,2)`
- **PaymentProof** — único caminho para situação Paga, além da confirmação manual
- **Alert** — alerta interno
- **AuditLog** — usuário, instante, operação, before/after, origem

## Relacionamentos principais

```
Office 1──* User
Office 1──* Company 1──* CompanyObligation *──1 Obligation 1──* ObligationRule
Company 1──* Delivery *──1 Obligation
Delivery *──1 FiscalCompetence
Document 1──1 ExtractionResult
Document 1──1 ClassificationPending
Document 1──* Delivery (recibo associado)
Document 1──* Darf
Darf 1──* PaymentProof
```

## Unicidade e índices

| Unicidade | Motivo |
| --- | --- |
| `(officeId, email)` em User | Login por escritório |
| `(officeId, cnpj)` em Company | Impede cadastro duplicado |
| `(officeId, acronym)` em Obligation | Sigla estável |
| `(companyId, obligationId)` | Vínculo único |
| `(officeId, year, month, quarter)` | Competência idempotente |
| `(companyId, obligationId, competenceId)` | Entrega idempotente |
| `(officeId, sha256)` | Recibo não duplica registro |
| `(officeId, date, name)` em Holiday | Feriado |

Índices de consulta: `Delivery(officeId, status, adjustedDueDate)`, `Darf(officeId, status, dueDate)`, `AuditLog(officeId, createdAt)`.

## Estados

**Entrega:** Não iniciada, Em andamento, Aguardando revisão, Pronta para transmissão, Transmitida, Transmitida em atraso, Dispensada, Não aplicável.

**DARF:** Identificada, A vencer, Vencida, Paga, Cancelada, Exige conferência.

## Estratégia de exclusão

A interface não apaga em definitivo. `deletedAt` marca o registro. Históricos e auditoria permanecem. Arquivos no disco são retidos pelo prazo configurado (`retentionDays`); a remoção física fica para rotina administrativa documentada, não para o clique do usuário.
