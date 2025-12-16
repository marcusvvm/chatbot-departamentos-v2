# CREA-GO BIA - Interface de Chat Corporativo

![Status](https://img.shields.io/badge/Status-Em_Desenvolvimento-yellow)
![Next.js](https://img.shields.io/badge/Next.js-14.0-black)
![React](https://img.shields.io/badge/React-18.0-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)

O **CREA-GO BIA** (Business Intelligence Assistant) é uma interface moderna de chat corporativo desenvolvida para interagir com sistemas de Inteligência Artificial baseados em RAG (Retrieval-Augmented Generation). O projeto foca em oferecer uma experiência de usuário fluida, responsiva e intuitiva para a gestão de conhecimento e interação com modelos de linguagem.

---

## 🚀 Tecnologias e Stack

O projeto foi construído utilizando as tecnologias mais recentes do ecossistema React:

*   **Framework:** [Next.js 14](https://nextjs.org/) (App Router)
*   **Linguagem:** [TypeScript](https://www.typescriptlang.org/) para tipagem estática robusta.
*   **Estilização:** [Tailwind CSS](https://tailwindcss.com/) para design system utilitário.
*   **Componentes UI:** [Shadcn/UI](https://ui.shadcn.com/) (baseado em Radix UI) para componentes acessíveis e customizáveis.
*   **Ícones:** [Lucide React](https://lucide.dev/).
*   **Gerenciamento de Estado:** React Hooks (`useState`, `useEffect`, `useRef`).

---

## 🏗️ Arquitetura do Projeto

A estrutura de pastas segue o padrão do Next.js App Router, priorizando a separação de responsabilidades:

```
/
├── app/                 # Rotas e Layouts (App Router)
│   ├── page.tsx         # Controller principal da aplicação
│   ├── layout.tsx       # Definições globais (Fontes, Metadata, Favicon)
│   └── globals.css      # Estilos globais e variáveis CSS
│
├── components/          # Componentes Reutilizáveis
│   ├── login-screen.tsx # Tela de Login (Sistema de Permissões)
│   ├── main-area.tsx    # Core do Chat (Histórico, Input, Geração)
│   ├── sidebar.tsx      # Navegação e Seleção de Departamentos
│   ├── settings-modal.tsx # Gestão de Arquivos e Departamentos (CRUD)
│   ├── message-bubble.tsx # Renderização de mensagens (User/AI)
│   └── ui/              # Componentes atômicos (Button, Input, Dialog...)
│
├── lib/                 # Lógica de Negócio e Utilitários
│   ├── api-client.ts    # Camada de abstração para comunicação com API
│   ├── auth-config.ts   # Credenciais e validação de sessão (temporário)
│   ├── permissions/     # Sistema de permissões (temporário)
│   ├── types.ts         # Definições de Tipos (Interfaces)
│   └── utils.ts         # Helpers (cn, formatters)
│
├── docs/                # Documentação do Projeto
│   ├── MANUAL_DO_DESENVOLVEDOR.md # Guia para novos devs
│   └── API_CONTRACT.md # Contrato da API
│   └── TESTING.md # Testes e Validação
│
├── scripts/             # Scripts de Validação e Testes
│   └── validate_system.ts # Validação integral (CRUD + Chat)
│
└── public/              # Assets estáticos
    └── crea-icone.ico   # Favicon e logo
```

---

## 🧩 Componentes Principais

### 1. MainArea (`components/main-area.tsx`)
O coração da aplicação. Gerencia:
*   **Estado do Chat:** Histórico de mensagens, status de geração (`isGenerating`), e abortamento de requisições (`AbortController`).
*   **Interação:** Input de texto com auto-resize e envio.
*   **Ciclo de Vida:** Limpeza automática de contexto ao trocar de departamento (Feature implementada para garantir consistência).

### 2. Sidebar (`components/sidebar.tsx`)
Responsável pela navegação e contexto:
*   Lista os departamentos disponíveis.
*   Permite colapso para modo "Zen".
*   Atalhos rápidos para configurações.

### 3. SettingsModal (`components/settings-modal.tsx`)
O painel administrativo do usuário:
*   **Gestão de Arquivos:** Upload (Drag & Drop) e Exclusão de documentos do RAG.
*   **Gestão de Departamentos:** Criação e edição de contextos de conhecimento.
*   **Feedback Visual:** Toasts e indicadores de progresso.

---

## 🔌 Integração com API (`lib/api-client.ts`)

A comunicação com o Backend (Python/FastAPI) é centralizada na classe `ApiClient`.

*   **Base URL:** Configurável via variável de ambiente `NEXT_PUBLIC_API_BASE_URL`.
*   **Métodos:**
    *   `getDepartments()`: Lista contextos disponíveis.
    *   `chat()`: Envia prompt + histórico e recebe resposta.
    *   `uploadFile()`: Envio de arquivos multipart/form-data.
    *   `deleteFile()`: Remoção de documentos.

---

## 🛠️ Configuração e Execução

### Pré-requisitos
*   Node.js 18+
*   NPM ou Yarn

### Instalação
```bash
npm install
```

### Variáveis de Ambiente
Crie um arquivo `.env.local` na raiz:
```env
# Desenvolvimento Local
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api/v1

# Produção / Rede Interna (Exemplo)
# NEXT_PUBLIC_API_BASE_URL=http://10.150.153.91:8000/api/v1
```

### Rodando em Desenvolvimento
```bash
npm run dev
# Acessível em http://localhost:3000
```

### Parando o Servidor
Se o servidor continuar rodando em background ou você não puder usar `Ctrl+C`:

```bash
# Encontrar o processo na porta 3000
lsof -ti:3000

# Matar o processo
kill -9 $(lsof -ti:3000)

# Ou em um único comando
npx kill-port 3000
```

### Build e Produção
Para gerar a versão otimizada e servir na rede:
```bash
npm run build
npm start -- -H 0.0.0.0
# Acessível em http://SEU_IP:3000
```
---

## 📚 Documentação

Este projeto possui documentação completa para finalidades:

#### 📖 [Manual do Desenvolvedor](docs/MANUAL_DO_DESENVOLVEDOR.md)

**Conteúdo:**
- Introdução ao projeto e status atual
- Arquitetura e decisões técnicas justificadas
- Integração detalhada com API Python (cada endpoint documentado)
- Sistema de permissões temporário (com instruções de remoção)
- Guia operacional (setup, dev, produção)
- Troubleshooting e FAQ

---

#### 🧪 [Testes e Validação](docs/TESTING.md)

**Conteúdo:**
- Type checking com TypeScript (`npm run type-check`)
- Script de validação integral contra API real (`validate_system.ts`)
- Testes manuais recomendados
- Roadmap de testes automatizados (Jest, Playwright)

---

#### 🔌 [Contrato da API](docs/API_CONTRACT.md)

**Conteúdo:**
- Documentação completa da API Python/FastAPI
- Todos os endpoints com exemplos de requisição/resposta
- Estrutura de dados e modelos
- Códigos HTTP e tratamento de erros
- Limitações e considerações técnicas
- Análise crítica de design decisions

---

## 🔐 Sistema de Permissões (Temporário)

O projeto possui um sistema de autenticação simplificado para controle de acesso durante o MVP/Homologação. **Este sistema é temporário** e será substituído por autenticação backend no futuro.

### Credenciais

| Perfil            | Login           | Senha             | Permissões                 |
| :---------------- | :-------------- | :---------------- | :------------------------- |
| **Administrador** | `administrador` | `biacreago#2025`  | Acesso Total               |
| **Colaborador**   | `colaborador`   | `usercreago#2025` | Apenas Chat e Visualização |

### Arquivos Relacionados

- `lib/auth-config.ts` - Credenciais e validação de sessão
- `lib/permissions/rules.ts` - Matriz de permissões
- `components/login-screen.tsx` - Interface de login
- `app/page.tsx` - Auth Guard (linhas 15-50, 258-261)
- `components/sidebar.tsx` - Restrições de UI (props `permissions`, `onLogout`)
- `components/settings-modal.tsx` - Restrições de UI (prop `permissions`)

### Como Remover (Migração para Backend)

Quando implementar autenticação real via backend:

1. **Remover Auth Guard** em `app/page.tsx`:
   ```typescript
   // Deletar linhas de import:
   // import { LoginScreen } from "@/components/login-screen"
   // import { validateCredentials, isSessionValid, type UserProfile } from "@/lib/auth-config"
   // import { getPermissions, type Permissions } from "@/lib/permissions/rules"
   
   // Deletar estados:
   // const [user, setUser] = useState<UserProfile | null>(null)
   // const [permissions, setPermissions] = useState<Permissions | null>(null)
   
   // Deletar useEffect de session check (linhas ~33-48)
   // Deletar funções handleLogin e handleLogout (linhas ~98-117)
   
   // Deletar renderização condicional:
   // if (!user) { return <LoginScreen onLogin={handleLogin} /> }
   ```

2. **Remover Props de Permissões**:
   - Em `Sidebar`: remover props `permissions` e `onLogout`
   - Em `SettingsModal`: remover prop `permissions`
   - Remover condicionais `{permissions.files.upload && ...}` nos componentes

3. **Deletar Arquivos**:
   ```bash
   rm -rf lib/auth-config.ts
   rm -rf lib/permissions/
   rm -rf components/login-screen.tsx
   ```

4. **Implementar Autenticação Real**:
   - Integrar NextAuth.js ou similar
   - Criar rotas de API para login/logout
   - Adicionar middleware para proteção de rotas
   - Validar permissões no backend

---
