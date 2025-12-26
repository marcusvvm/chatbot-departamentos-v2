# CREA-GO BIA - Frontend

Interface de chat corporativo para o assistente de inteligência artificial do CREA-GO.

---

## Início Rápido

Siga estes passos para configurar o ambiente de desenvolvimento.

### 1. Pré-requisitos

Antes de começar, certifique-se de ter instalado:

- **Node.js 18+** (recomendado: versão LTS)
- **NPM 9+** (vem junto com o Node.js)
- **Git** para clonar o repositório

Verifique as versões instaladas:

```bash
node --version  # Deve mostrar v18.x.x ou superior
npm --version   # Deve mostrar 9.x.x ou superior
```

### 2. Clonar o Repositório

```bash
git clone https://github.com/seu-usuario/crea-bia-frontend.git
cd crea-bia-frontend
```

### 3. Instalar Dependências

```bash
npm install
```

Este comando instalará todas as dependências listadas no `package.json`.

### 4. Configurar Variáveis de Ambiente

O projeto precisa de um arquivo `.env.local` para funcionar. Crie-o a partir do template:

```bash
cp .env.example .env.local
```

Edite o arquivo `.env.local` e configure:

```env
# URL da API Backend (ajuste conforme seu ambiente)
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api/v1

# Token JWT (solicite ao administrador ou gere via backend)
NEXT_PUBLIC_API_TOKEN=seu_token_jwt_aqui
```

> ⚠️ **Importante:** O arquivo `.env.local` contém dados sensíveis. Nunca o versione no Git.

### 5. Executar em Desenvolvimento

```bash
npm run dev
```

Acesse: **http://localhost:3000**

O servidor possui hot-reload - alterações no código são refletidas automaticamente.

### 6. Build para Produção

Para gerar a versão otimizada:

```bash
npm run build
npm start -- -H 0.0.0.0
```

O servidor estará acessível em `http://SEU_IP:3000`.

---

## Comandos Úteis

| Comando              | Descrição                          |
| -------------------- | ---------------------------------- |
| `npm run dev`        | Inicia servidor de desenvolvimento |
| `npm run build`      | Gera build de produção             |
| `npm start`          | Inicia servidor de produção        |
| `npm run type-check` | Verifica tipos TypeScript          |
| `npm run lint`       | Executa linter                     |

### Liberar Porta 3000

Se a porta 3000 estiver ocupada:

```bash
npx kill-port 3000
```

---

## Estrutura do Projeto

```
crea-bia-frontend/
├── app/                    # Rotas e layouts (Next.js App Router)
│   ├── page.tsx            # Página principal (controller)
│   ├── layout.tsx          # Layout global (fontes, metadata)
│   └── globals.css         # Estilos globais
│
├── components/             # Componentes React
│   ├── main-area.tsx       # Área de chat (histórico, input)
│   ├── sidebar.tsx         # Barra lateral (navegação)
│   ├── settings-modal.tsx  # Modal de configurações
│   ├── login-screen.tsx    # Tela de login
│   ├── config/             # Componentes de configuração
│   └── ui/                 # Componentes atômicos (buttons, inputs)
│
├── hooks/                  # Custom React Hooks
│   ├── use-presets.ts      # Gerenciamento de presets
│   ├── use-corpus-config.ts # Configuração por departamento
│   └── use-global-config.ts # Configuração global
│
├── lib/                    # Lógica de negócio
│   ├── api-client.ts       # Cliente HTTP para API backend
│   ├── types.ts            # Definições de tipos TypeScript
│   ├── auth-config.ts      # Autenticação (temporária)
│   ├── permissions/        # Sistema de permissões
│   └── config/             # Constantes e validadores
│
├── docs/                   # Documentação
│   └── MANUAL_DO_DESENVOLVEDOR.md
│
├── public/                 # Assets estáticos
├── .env.example            # Template de variáveis de ambiente
└── package.json            # Dependências e scripts
```

---

## Stack Tecnológico

| Categoria   | Tecnologia           | Versão |
| ----------- | -------------------- | ------ |
| Framework   | Next.js (App Router) | 16.x   |
| Linguagem   | TypeScript           | 5.x    |
| Estilização | Tailwind CSS         | 4.x    |
| Componentes | Shadcn/UI            | -      |
| Ícones      | Lucide React         | -      |
| Estado      | React Hooks          | -      |

---

## Funcionalidades

- **Chat com IA:** Interface similar ao ChatGPT com suporte a Markdown
- **Gestão de Departamentos:** Cada departamento é um contexto isolado (Corpus RAG)
- **Gestão de Documentos:** Upload e exclusão de PDFs, TXT, DOCX e MD
- **Sistema de Presets:** Configurações pré-definidas de comportamento da IA
- **Customização:** Ajuste fino de parâmetros de geração
- **Expert Mode:** Edição direta de JSON para usuários avançados

---

## Documentação Adicional

### [Manual do Desenvolvedor](docs/MANUAL_DO_DESENVOLVEDOR.md)

Documentação técnica detalhada:

- Arquitetura e decisões de design
- Integração com API backend
- Sistema de permissões e credenciais
- Sistema de configuração (presets, customização, expert mode)
- Troubleshooting e FAQ

---

## Contribuição

1. Crie uma branch a partir de `main`
2. Faça suas alterações
3. Execute `npm run type-check` e `npm run lint`
4. Abra um Pull Request

---

**Desenvolvido por Marcus Vinicius - CREA-GO**
