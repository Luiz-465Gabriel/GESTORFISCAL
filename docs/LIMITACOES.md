# Limitações conhecidas do MVP

- Um escritório por base; o modelo já tem `officeId`, mas não há tela de troca de tenant.
- OCR com Tesseract apenas para imagens PNG/JPEG. PDF digitalizado sem texto vai para conferência humana.
- Extratores cobrem **documentos fictícios de demonstração**, não layouts oficiais da Receita, eSocial ou PGFN.
- Alertas são internos (painel). E-mail e WhatsApp não estão integrados.
- Não há captura de comprovante bancário automático; pagamento de DARF é manual ou por arquivo associado.
- Calendário da agenda mostra o mês corrente; não há navegação mês a mês avançada.
- Worker único; sem alta disponibilidade.
- Auth.js com credenciais (e-mail/senha); sem SSO, 2FA ou recuperação de senha.
- Retenção de arquivos é configurável, mas a expurga automática não roda no MVP.
- Docker não é obrigatório em desenvolvimento, mas Redis e PostgreSQL são.
- Relatórios além de Excel/CSV da agenda não existem.
- Não há conciliação com sistemas da Receita Federal nem consulta a débito.
