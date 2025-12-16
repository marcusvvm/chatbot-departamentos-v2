# Manual do Desenvolvedor - CREA-GO BIA
---

## 📘 1. Introdução ao Projeto

O **CREA-GO BIA** (Business Intelligence Assistant) foi desenvolvido para interagir com sistemas de RAG (Retrieval-Augmented Generation) do Google Vertex AI.

### Funcionalidades
- **Assitente de Chat:** Interface similar ao ChatGPT com suporte a Markdown
- **Gestão de Departamentos:** Cada departamento é um contexto isolado (Corpus RAG)
- **Gestão de Documentos:** Upload e exclusão de PDFs, TXT, DOCX e MD
- **Sistema de Permissões:** Controle de acesso temporário (Admin vs Colaborador)

### Status Atual
- ✅ MVP Funcional (Todas features implementadas)
- 🟡 Homologação (Sistema de permissões temporário)

---

## 🏛️ 2. Arquitetura

### 2.1 Stack Tecnológico

| Camada          | Tecnologia              | Justificativa                           |
| :-------------- | :---------------------- | :-------------------------------------- |
| **Framework**   | Next.js 14 (App Router) | SSR, Otimizações, Roteamento automático |
| **Linguagem**   | TypeScript              | Tipagem estática                        |
| **Estilização** | Tailwind CSS            | Velocidade, Consistência, Design System |
| **Componentes** | Shadcn/UI               | Customizáveis                           |
| **Ícones**      | Lucide React            | Modernos                                |
| **Estado**      | React Hooks             | Simplicidade                            |

### 2.2 Decisões Arquiteturais

#### Por que Next.js App Router?
- **Renderização Híbrida:** Cliente + Servidor conforme necessário
- **Otimização Automática:** Code splitting, lazy loading
- **Metadata API:** SEO e Open Graph integrados
- ⏳ Aguardando autenticação backend para produção

#### Por que API Client Centralizado?
**Alternativa Considerada:** `fetch` direto nos componentes

**Decisão:** Criar `lib/api-client.ts`

**Motivos:**
- ✅ DRY (Don't Repeat Yourself) - Base URL configurada uma vez
- ✅ Error Handling centralizado
- ✅ Fácil mock para testes
- ✅ Transparência: Fácil adicionar logging, retry, cache

#### Por que Estado Local (useState) vs Context API?
**Decisão:** Manter estado no `page.tsx` e passar via props

**Motivos:**
- ✅ Menos complexidade para MVP
- ✅ Fluxo de dados explícito (fácil debugar)
- ✅ Sem re-renders desnecessários
- ⚠️ Prop drilling aceitável para escopo atual

#### Por que Sistema de Permissões Temporário?
**Contexto:** Necessidade de deploy rápido para homologação

**Decisão:** Front-end auth com `localStorage`

**Motivos:**
- ✅ Plug-and-play (fácil remover depois)
- ✅ Suficiente para ambiente controlado (rede interna)
- ⚠️ **NÃO para produção externa**

---

## 🔌 3. Integração com API Python

### 3.1 Visão Geral
O front consome uma API desenvolvida em Python que embrulha funcionalidades do vertex ai (Google GCP)

**Base URL:** Configurada via `NEXT_PUBLIC_API_BASE_URL` (`.env.local`)

**Exemplo:**
```env
# Desenvolvimento
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api/v1

# Produção (Rede Interna)
NEXT_PUBLIC_API_BASE_URL=http://10.150.153.91:8000/api/v1
```

**Autenticação:** JWT Bearer Token (configurado no backend na API Python)

**CORS:** Configurado para `localhost`, rede local (`10.x.x.x`, `192.168.x.x`) e domínio `*.crea-go.org.br`

### 4.2 ApiClient (`lib/api-client.ts`)

Classe singleton que centraliza todas as chamadas HTTP.

#### Métodos de Management (Corpus)

##### `getCorpora(): Promise<Department[]>`
**Endpoint:** `GET /management/corpus`

**Descrição:** Lista todos os departamentos (corpora) do sistema

**Filtro Automático:** Retorna apenas corpora com prefixo `DEP-`

**Exemplo de Uso:**
```typescript
const departments = await apiClient.getCorpora()
// Retorna: [{ id: "123", display_name: "DEP-Juridico", ... }]
```

##### `createCorpus(name: string, description?: string): Promise<Department>`
**Endpoint:** `POST /management/corpus`

**Descrição:** Cria novo departamento

**Comportamento:**
- Adiciona prefixo `DEP-` automaticamente
- Operação síncrona (aguarda confirmação do GCP - pode levar 5-15s)

**Exemplo:**
```typescript
const dept = await apiClient.createCorpus("RH", "Recursos Humanos")
```

##### `deleteCorpus(id: string): Promise<void>`
**Endpoint:** `DELETE /management/corpus/{id}?confirm=true`

**Descrição:** Deleta corpus e todos os arquivos

**⚠️ OPERAÇÃO DESTRUTIVA - Sem undo**

#### Métodos de Documents

##### `uploadFile(file: File, corpusId: string): Promise<RagFile>`
**Endpoint:** `POST /documents/upload`

**Content-Type:** `multipart/form-data`

**Validações:**
- Extensão: `.pdf`, `.txt`, `.docx`, `.md`
- Tamanho: Máx 25 MB

**⚠️ Importante:** Indexação é **assíncrona** (pode levar 60s)

**Exemplo:**
```typescript
const ragFile = await apiClient.uploadFile(file, corpusId)
// Aguardar ~60s antes de usar no chat
```

##### `deleteFile(corpusId: string, fileId: string): Promise<void>`
**Endpoint:** `DELETE /documents/{corpus_id}/files/{file_id}`

**Idempotente:** Deletar arquivo inexistente retorna sucesso

##### `getFiles(corpusId: string): Promise<RagFile[]>`
**Endpoint:** `GET /management/corpus/{corpus_id}/files`

**Descrição:** Lista arquivos de um departamento

#### Método de Chat

##### `chat(message: string, history: ChatMessage[], corpusId: string, signal?: AbortSignal)`
**Endpoint:** `POST /chat/`

**Descrição:** Envia mensagem para IA com grounding em documentos

**Parâmetros:**
- `message`: Pergunta atual
- `history`: Histórico da conversa (máx 20 mensagens)
- `corpusId`: ID do departamento
- `signal`: AbortController para cancelamento

**Configuração da IA:**
- Modelo: Gemini 2.5 Pro
- Temperature: 0.2 (respostas determinísticas)
- Max Tokens: 2048
- Timeout: 30s

**Comportamento:**
- ✅ Responde APENAS com base nos documentos
- ✅ Cita fontes quando possível
- ✅ Histórico truncado automaticamente para 20 msgs

**Exemplo:**
```typescript
const abortController = new AbortController()

const response = await apiClient.chat(
  "Quem é o presidente?",
  previousMessages,
  activeDepartment.corpus_id,
  abortController.signal
)

// Cancelar: abortController.abort()
```

### 4.3 Tratamento de Erros

| Código | Descrição                  | Ação Frontend                                     |
| :----- | :------------------------- | :------------------------------------------------ |
| 404    | Corpus/File não encontrado | Mostrar erro amigável, recarregar lista           |
| 413    | Arquivo > 25MB             | Alertar usuário antes do upload                   |
| 415    | Tipo não suportado         | Validar extensão no frontend                      |
| 502    | Erro do Vertex AI          | Retry ou mensagem "Tente novamente"               |
| 504    | Timeout (Chat > 30s)       | Mostrar "Resposta muito longa, tente simplificar" |

### 4.4 Limitações Conhecidas da API

⚠️ **Sem Paginação:** `getCorpora()` e `getFiles()` retornam todos os registros

⚠️ **`create_time` sempre `null`:** Limitação do SDK do Vertex AI

⚠️ **Indexação Assíncrona:** Arquivos enviados podem não estar disponíveis imediatamente no chat

⚠️ **Sem Status de Indexação:** API não informa quando arquivo está pronto

**Workaround Frontend:** Aguardar 60s após upload antes de permitir chat

---

## 🔐 5. Sistema de Permissões (Temporário)

### 5.1 Arquitetura

Sistema "plug-and-play" implementado puramente no frontend para facilitar rápida homologação.

**Credenciais:**

| Perfil            | Login           | Senha            | Permissões                 |
| :---------------- | :-------------- | :--------------- | :------------------------- |
| **Administrador** | `administrador` | `consulte o adm` | Acesso Total               |
| **Colaborador**   | `colaborador`   | `consulte o adm` | Apenas Chat e Visualização |

### 5.2 Fluxo de Autenticação

```mermaid
graph LR
    A[👤 Usuário acessa app] --> B{Session válida<br/>no localStorage?}
    
    B -->|Não| D[🔐 Mostrar LoginScreen]
    B -->|Sim| C{Sessão < 8h?}
    
    C -->|Não| F[🗑️ Limpar localStorage]
    C -->|Sim| E[✅ Carregar app<br/>com permissões]
    
    F --> D
    
    D --> G[📝 Usuário faz login]
    G --> H{Credenciais<br/>válidas?}
    
    H -->|Não| J[❌ Mostrar erro]
    H -->|Sim| I[💾 Salvar no<br/>localStorage]
    
    J -.-> D
    I --> E
```

### 5.3 Arquivos Relacionados

- `lib/auth-config.ts` - Credenciais e funções `validateCredentials`, `isSessionValid`
- `lib/permissions/rules.ts` - Matriz de permissões (JSON)
- `components/login-screen.tsx` - Interface de login
- `app/page.tsx` - Auth Guard (linhas 15-50, 258-261)

### 5.4 Como Remover (Migração para Backend)

Quando implementar autenticação real:

#### Passo 1: Remover Auth Guard (`app/page.tsx`)
```typescript
// DELETAR imports:
import { LoginScreen } from "@/components/login-screen"
import { validateCredentials, isSessionValid, type UserProfile } from "@/lib/auth-config"
import { getPermissions, type Permissions } from "@/lib/permissions/rules"

// DELETAR estados:
const [user, setUser] = useState<UserProfile | null>(null)
const [permissions, setPermissions] = useState<Permissions | null>(null)

// DELETAR useEffect de session check (linhas ~33-48)
// DELETAR funções handleLogin e handleLogout (linhas ~98-117)

// DELETAR renderização condicional:
if (!user) { return <LoginScreen onLogin={handleLogin} /> }
```

#### Passo 2: Remover Props de Permissões
- Em `Sidebar`: remover props `permissions` e `onLogout`
- Em `SettingsModal`: remover prop `permissions`
- Remover todos os `{permissions.files.upload && ...}`

#### Passo 3: Deletar Arquivos
```bash
rm -rf lib/auth-config.ts
rm -rf lib/permissions/
rm -rf components/login-screen.tsx
```

#### Passo 4: Implementar Autenticação Real
1. Integrar NextAuth.js ou similar
2. Criar rotas de API (`/api/auth/*`)
3. Adicionar middleware para proteção
4. Validar permissões no backend

---

## 🛠️ 6. Guia Operacional

### 6.1 Pré-requisitos
- Node.js 18+ (LTS recomendado)
- NPM 9+ ou Yarn 1.22+

### 6.2 Instalação (Primeira Vez)
```bash
npm install
```

### 6.3 Desenvolvimento
```bash
npm run dev
# Acesse: http://localhost:3000
```

**Hot Reload:** Código atualiza automaticamente ao salvar

### 6.4 Produção (Rede Interna)

#### Build Otimizado
```bash
npm run build
```

#### Iniciar Servidor
```bash
npm start -- -H 0.0.0.0
# Servidor escutará em todas interfaces (acessível via IP)
# Acesse: http://SEU_IP:3000
```

### 6.5 Configuração de Ambiente (`.env.local`)

```env
# Desenvolvimento Local
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api/v1

# Produção Interna (substituir pelo IP do servidor backend)
NEXT_PUBLIC_API_BASE_URL=http://10.150.153.91:8000/api/v1
```

**⚠️ Importante:** Alterar `.env.local` requer **reiniciar o servidor** (e rebuild em produção)

---

## 🐛 8. Troubleshooting e FAQ

### Erro: "Failed to fetch" ao chamar API
**Causa:** Backend não está rodando ou URL incorreta

**Solução:**
1. Verificar se backend está ativo: `curl http://SEU_IP:8000/health`
2. Confirmar `NEXT_PUBLIC_API_BASE_URL` no `.env.local`
3. Reiniciar Next.js após alterar `.env.local`

### Erro: "Corpus not found" após criar departamento
**Causa:** Propagação eventual do GCP

**Solução:** Aguardar 5-10s e recarregar a lista

### Chat retorna "Não encontrei essa informação"
**Causas Possíveis:**
1. Documento ainda não foi indexado (aguardar 60s após upload)
2. Pergunta muito específica/documentos não contêm a resposta
3. Grounding muito restritivo

**Solução:** Reformular pergunta ou verificar se documento foi carregado corretamente

### Botão "+" (Upload) não aparece para usuário logado
**Causa:** Usuário tem perfil "Colaborador"

**Solução:** Fazer login como "Administrador" ou aguardar remoção do sistema de permissões

### Como testar localmente sem backend?
**Opção 1:** Usar mocks
```typescript
// Substituir temporariamente lib/api-client.ts
export const apiClient = {
  getCorpora: async () => [...dados_mocados],
  // ...
}
```

**Opção 2:** Apontar para servidor de homologação (se disponível)

### Como debugar requisições HTTP?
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

---

## 📖 Referências
- [API Contract](./API_CONTRACT.md) - Documentação completa da API Python
---

**Desenvolvido por Marcus Vinicius - CREA-GO**