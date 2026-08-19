# Sugestões para a próxima versão

1. **Notificações** — adaptadores de e-mail e WhatsApp sobre a tabela `Alert`, com opt-in do escritório e sem enviar o PDF a terceiros por padrão.
2. **OCR de PDF** — rasterização local de páginas (poppler/pdftoppm) antes do Tesseract.
3. **Mais extratores** — um módulo por modelo real, versionado, com fixtures próprios e limiar por extrator.
4. **S3 / storage objeto** — implementar o `StorageAdapter` já isolado; URLs pré-assinadas e ciclo de vida.
5. **Multiempresa SaaS** — convite de escritório, isolamento reforçado em queries e storage prefixado.
6. **2FA e SSO** — Auth.js já permite provedores adicionais.
7. **Agenda avançada** — navegação de meses, arrastar prazo com motivo obrigatório, carga do responsável.
8. **Comprovantes de pagamento** — upload vinculado ao DARF, leitura de autenticação bancária em PDF próprio (ainda sem internet banking).
9. **Rotina de retenção** — job que aplica `retentionDays` com relatório para o administrador.
10. **Painel de qualidade da extração** — taxa de auto-associação, correções humanas alimentando o extrator.
11. **API / webhooks** — para ERPs contábeis do escritório.
12. **Ambiente de homologação** com cópia mascarada, nunca produção fiscal real.
