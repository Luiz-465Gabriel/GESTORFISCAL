# Modelo de dados (navegador)

Objetos gravados em `localStorage` na chave `gestorfiscal-painel-v1`:

- Escritório, usuários, empresas, obrigações, regras, vínculos, feriados
- Competências e entregas (prazos original e ajustado, histórico)
- Documentos, extração, pendências
- DARFs (valores em centavos, não ponto flutuante)
- Alertas e auditoria

CNPJ único por empresa ativa. Entrega única por empresa + obrigação + competência. Documento único por SHA-256.
