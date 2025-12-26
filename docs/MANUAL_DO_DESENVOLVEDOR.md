# Manual do Desenvolvedor - CREA-GO BIA

Documentação técnica detalhada para desenvolvedores do projeto.

---

## 1. Arquitetura

### Stack Tecnológico

| Camada      | Tecnologia              | Justificativa                           |
| ----------- | ----------------------- | --------------------------------------- |
| Framework   | Next.js 16 (App Router) | SSR, otimizações, roteamento automático |
| Linguagem   | TypeScript 5            | Tipagem estática, melhor DX             |
| Estilização | Tailwind CSS 4          | Design system utilitário                |
| Componentes | Shadcn/UI               | Customizáveis, acessíveis               |
| Ícones      | Lucide React            | Modernos, leves                         |
| Estado      | React Hooks             | Simplicidade, sem overhead              |

### Decisões Arquiteturais

#### API Client Centralizado (`lib/api-client.ts`)

Todas as chamadas HTTP passam por uma classe singleton que:

- Centraliza Base URL e autenticação
- Padroniza tratamento de erros
- Facilita mocks para testes
- Permite adicionar logging, retry, cache

#### Estado Local vs Context API

O estado é mantido no `page.tsx` e passado via props. Motivos:

- Menos complexidade para o escopo atual
- Fluxo de dados explícito (fácil debugar)
- Prop drilling aceitável

---

## 2. Integração com API Backend

O frontend consome uma API Python/FastAPI que integra com o Vertex AI (Google Cloud).

**Base URL:** Configurada via `NEXT_PUBLIC_API_BASE_URL`

**Autenticação:** JWT Bearer Token via `NEXT_PUBLIC_API_TOKEN`

### Endpoints Principais

#### Departamentos (Corpus)

| Método | Endpoint                               | Descrição           |
| ------ | -------------------------------------- | ------------------- |
| GET    | `/management/corpus`                   | Lista departamentos |
| POST   | `/management/corpus`                   | Cria departamento   |
| DELETE | `/management/corpus/{id}?confirm=true` | Remove departamento |

#### Documentos

| Método | Endpoint                                 | Descrição         |
| ------ | ---------------------------------------- | ----------------- |
| GET    | `/management/corpus/{id}/files`          | Lista arquivos    |
| POST   | `/documents/upload`                      | Upload de arquivo |
| DELETE | `/documents/{corpus_id}/files/{file_id}` | Remove arquivo    |

**Formatos suportados:** PDF, TXT, DOCX, MD (máx. 25MB)

**⚠️ Indexação assíncrona:** Arquivos ficam disponíveis para chat após ~60 segundos.

#### Chat

| Método | Endpoint | Descrição              |
| ------ | -------- | ---------------------- |
| POST   | `/chat/` | Envia mensagem para IA |

**Parâmetros:**
- `message`: Pergunta atual
- `history`: Histórico da conversa
- `corpus_id`: ID do departamento
- Usa configuração de presets/corpus

#### Configuração

| Método | Endpoint                                       | Descrição              |
| ------ | ---------------------------------------------- | ---------------------- |
| GET    | `/config/global`                               | Configuração global    |
| GET    | `/config/corpus/{id}`                          | Configuração do corpus |
| PUT    | `/config/corpus/{id}`                          | Atualiza configuração  |
| GET    | `/config/presets`                              | Lista presets          |
| POST   | `/config/presets`                              | Cria preset            |
| PUT    | `/config/presets/{id}`                         | Atualiza preset        |
| DELETE | `/config/presets/{id}`                         | Remove preset          |
| POST   | `/config/corpus/{id}/apply-preset/{preset_id}` | Aplica preset          |

### Tratamento de Erros

| Código | Descrição              | Ação                 |
| ------ | ---------------------- | -------------------- |
| 404    | Recurso não encontrado | Recarregar lista     |
| 413    | Arquivo > 25MB         | Alertar usuário      |
| 415    | Tipo não suportado     | Validar extensão     |
| 502    | Erro do Vertex AI      | Retry ou mensagem    |
| 504    | Timeout                | Simplificar pergunta |

---

## 3. Sistema de Permissões

Sistema de autenticação simplificado para controle de acesso durante MVP/Homologação.

**⚠️ Este sistema é temporário** e será substituído por autenticação backend no futuro.

### Credenciais

| Perfil            | Login           | Senha             | Permissões                 |
| ----------------- | --------------- | ----------------- | -------------------------- |
| **Administrador** | `administrador` | `biacreago#2025`  | Acesso total               |
| **Colaborador**   | `colaborador`   | `usercreago#2025` | Apenas chat e visualização |

### Fluxo de Autenticação

```mermaid
graph LR
    A[Usuário acessa app] --> B{Session válida?}
    B -->|Não| D[Mostrar LoginScreen]
    B -->|Sim| C{Sessão < 8h?}
    C -->|Não| F[Limpar localStorage]
    C -->|Sim| E[Carregar app]
    F --> D
    D --> G[Usuário faz login]
    G --> H{Credenciais válidas?}
    H -->|Não| J[Mostrar erro]
    H -->|Sim| I[Salvar no localStorage]
    J -.-> D
    I --> E
```

### Arquivos Relacionados

- `lib/auth-config.ts` - Credenciais e validação
- `lib/permissions/rules.ts` - Matriz de permissões
- `components/login-screen.tsx` - Interface de login
- `app/page.tsx` - Auth Guard

### Migração para Backend

Quando implementar autenticação real:

1. **Remover Auth Guard** em `app/page.tsx`:
   - Deletar imports de `auth-config` e `permissions`
   - Deletar estados `user` e `permissions`
   - Deletar renderização condicional do `LoginScreen`

2. **Remover Props de Permissões**:
   - Em `Sidebar`: remover props `permissions` e `onLogout`
   - Em `SettingsModal`: remover prop `permissions`

3. **Deletar Arquivos**:
   ```bash
   rm -rf lib/auth-config.ts
   rm -rf lib/permissions/
   rm -rf components/login-screen.tsx
   ```

4. **Implementar Autenticação Real**:
   - Integrar NextAuth.js ou similar
   - Validar permissões no backend

---

## 4. Sistema de Configuração

O sistema de configuração permite personalizar o comportamento da IA em três níveis.

### Hierarquia

```
Global (backend) → Corpus (departamento) → Presets
```

Cada departamento pode ter sua própria configuração ou herdar da global.

### Presets

Presets são configurações pré-definidas que podem ser aplicadas a qualquer departamento.

**Características:**
- Todos os presets são editáveis
- Podem ser criados, editados e excluídos
- Presets deletados são recriados pelo backend no restart

**Arquivos:**
- `hooks/use-presets.ts` - Hook de gerenciamento
- `components/config/preset-selector.tsx` - Interface de seleção

### Níveis de Configuração

#### Nível 1: Presets (90% dos usuários)

Interface simples com cards de presets. O usuário escolhe um perfil e aplica.

**Componente:** `PresetSelector`

#### Nível 2: Customização Guiada (8% dos usuários)

Interface com sliders e inputs para ajuste fino de parâmetros:

- **Modelo:** Seleção do modelo Gemini
- **Temperature:** Controla criatividade (0.0 = preciso, 1.0 = criativo)
- **Max Output Tokens:** Tamanho máximo da resposta
- **RAG Top-K:** Quantidade de documentos consultados
- **Max History Length:** Tamanho do histórico de conversa
- **Timeout:** Tempo limite de resposta

**Componente:** `CustomConfigForm`

#### Nível 3: Expert Mode (2% dos usuários)

Editor JSON direto para controle total. Suporta qualquer parâmetro da API Gemini.

**Características:**
- Editor Monaco com syntax highlighting
- Validação JSON em tempo real
- Templates rápidos baseados nos presets disponíveis
- Modo passthrough (parâmetros extras vão direto para API)

**Componente:** `ExpertJsonEditor`

### Parâmetros de Configuração

| Parâmetro             | Tipo  | Range       | Descrição           |
| --------------------- | ----- | ----------- | ------------------- |
| `temperature`         | float | 0.0 - 1.0   | Criatividade        |
| `max_output_tokens`   | int   | 256 - 16384 | Tamanho da resposta |
| `rag_retrieval_top_k` | int   | 1 - 20      | Docs consultados    |
| `max_history_length`  | int   | 1 - 50      | Histórico           |
| `timeout_seconds`     | int   | 10 - 300    | Timeout             |

---

## 5. Componentes Principais

### MainArea (`components/main-area.tsx`)

Área de chat. Gerencia:
- Histórico de mensagens
- Status de geração (`isGenerating`)
- Cancelamento de requisições (`AbortController`)
- Limpeza de contexto ao trocar departamento

### Sidebar (`components/sidebar.tsx`)

Navegação lateral:
- Lista departamentos
- Modo colapsado ("Zen")
- Atalhos para configurações

### SettingsModal (`components/settings-modal.tsx`)

Painel administrativo:
- Gestão de arquivos (upload/delete)
- Gestão de departamentos (CRUD)
- Configuração do corpus
- Sistema de três níveis (presets, custom, expert)

### MessageBubble (`components/message-bubble.tsx`)

Renderização de mensagens:
- Suporte a Markdown completo
- Syntax highlighting para código
- Estilos diferenciados user/assistant

---

## 6. Troubleshooting

### Erro: "Failed to fetch" ao chamar API

**Causa:** Backend não está rodando ou URL incorreta

**Solução:**
1. Verificar se backend está ativo: `curl http://SEU_IP:8000/health`
2. Confirmar `NEXT_PUBLIC_API_BASE_URL` no `.env.local`
3. Reiniciar Next.js após alterar `.env.local`

### Erro: "Port 3000 is in use"

**Causa:** Outro processo usando a porta

**Solução:**
```bash
npx kill-port 3000
```

### Chat retorna "Não encontrei essa informação"

**Causas:**
1. Documento não foi indexado (aguardar 60s após upload)
2. Pergunta muito específica
3. Documentos não contêm a resposta

**Solução:** Reformular pergunta ou verificar upload

### Presets não aparecem

**Causa:** API retornou erro ou lista vazia

**Solução:**
1. Verificar console do navegador (F12)
2. Verificar se backend está retornando presets
3. Hard refresh (Ctrl+Shift+R)

### Botões de upload não aparecem

**Causa:** Usuário logado como "Colaborador"

**Solução:** Fazer login como "Administrador"

---

## 7. Debug

### Requisições HTTP

**Chrome DevTools:**
1. F12 → Network tab
2. Filtrar por "Fetch/XHR"
3. Verificar payload, headers e response

**Via Código:**
```typescript
// Adicionar em lib/api-client.ts
console.log('Request URL:', url)
console.log('Request Body:', body)
```

### Estado React

Instale a extensão React DevTools para inspecionar:
- Props dos componentes
- Estado dos hooks
- Histórico de re-renders

---

**Desenvolvido por Marcus Vinicius - CREA-GO**