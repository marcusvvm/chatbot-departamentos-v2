# Testes e Validação

## Validação de Tipagem (Type Checking)

### Propósito
Valida toda a tipagem TypeScript do projeto, detectando erros de compilação antes da execução.

### Como Executar

```bash
npm run type-check
```

### O Que Valida

- ✅ Erros de tipagem em todo o projeto
- ✅ Interfaces e types corretos
- ✅ Props de componentes compatíveis
- ✅ Imports e exports válidos
- ✅ Compatibilidade de funções

### Saída Esperada

**Sucesso (sem erros):**
```bash
> my-v0-project@0.1.0 type-check
> tsc --noEmit
```

**Falha (com erros):**
```bash
error TS2322: Type 'string' is not assignable to type 'number'.
  src/components/example.tsx:15:5
```

### Quando Executar

- ✅ Antes de cada commit
- ✅ Antes de criar Pull Request
- ✅ Após adicionar novas dependências
- ✅ Após refatorações grandes

**Benefício:** Detecta ~70% dos bugs antes de runtime com custo zero.

---

## Script de Validação Integral

### Propósito
O script `scripts/validate_system.ts` valida o fluxo completo CRUD + Chat contra a API Python real.

### Cobertura

Este script testa o ciclo de vida completo de um departamento e seus arquivos:

1. ✅ **Criação de Departamento** - Cria corpus no Vertex AI
2. ✅ **Upload de Arquivo** - Envia documento para indexação
3. ✅ **Interação de Chat** - Testa RAG (pergunta com grounding)
4. ✅ **Exclusão de Arquivo** - Remove documento do corpus
5. ✅ **Exclusão de Departamento** - Deleta corpus e limpa recursos

### Pré-requisitos

- **Backend Python rodando** no endereço configurado
- **Variável de ambiente** `NEXT_PUBLIC_API_BASE_URL` configurada em `.env.local`
- **Credenciais GCP** válidas (backend)

### Como Executar

```bash
npx tsx scripts/validate_system.ts
```

### Saída

O script gera um relatório detalhado em: `scripts/validation_report.md`

**Estrutura do Relatório:**
- Resumo de execução (data, duração)
- Status de cada passo (✅ PASS / ❌ FAIL / ⚠️ SKIPPED)
- Estatísticas (taxa de sucesso, total de passos)

### Interpretando Resultados

| Status    | Significado                       | Ação                       |
| :-------- | :-------------------------------- | :------------------------- |
| ✅ PASS    | Passo executado com sucesso       | Nenhuma                    |
| ❌ FAIL    | Erro durante execução             | Verificar logs e API       |
| ⚠️ SKIPPED | Passo pulado (dependência falhou) | Corrigir passos anteriores |

**Taxa de Sucesso Esperada:** 100% (5/5 passos)

### Troubleshooting

#### Erro: "Failed to fetch"
**Causa:** Backend não está rodando ou URL incorreta

**Solução:**
```bash
# Verificar backend
curl http://SEU_IP:8000/health

# Verificar .env.local
cat .env.local | grep NEXT_PUBLIC_API_BASE_URL
```

#### Erro: "Chat failed"
**Causa:** Documento ainda não foi indexado

**Solução:** O script aguarda 2s, mas indexação pode levar até 60s. Arquivo é deletado mesmo com erro no chat.

---

## Testes Manuais

### Sistema de Permissões
Para testar login e restrições de acesso, consulte a documentação no diretório de artifacts da sessão de desenvolvimento.

### Fluxos de UI
Testes manuais recomendados:
- Upload de múltiplos arquivos
- Troca entre departamentos
- Chat com histórico longo (> 20 mensagens)
- Responsividade mobile

---

## Testes Automatizados (Não Implementado)

Para ambientes de produção, recomenda-se implementar:

### Testes Unitários
**Framework:** Jest + React Testing Library

**Cobertura Sugerida:**
- Funções puras (`lib/auth-config.ts`, `lib/permissions/rules.ts`)
- Componentes isolados (LoginScreen, MessageBubble)
- ApiClient (com mocks)

### Testes E2E
**Framework:** Playwright ou Cypress

**Cobertura Sugerida:**
- Fluxo completo: Login → Criar Departamento → Upload → Chat → Logout
- Isolamento de dados entre departamentos
- Tratamento de erros (timeout, arquivo inválido)

---

**Última atualização:** Dezembro 2025  
**Versão do Sistema:** MVP 1.0
