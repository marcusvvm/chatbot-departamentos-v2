/**
 * Constantes de configuração para a API de Configuração Dinâmica por Corpus
 * Baseado na documentação docs/CONFIGURATION.md
 */

// Ranges de validação - valores balanceados para produção
// Baseado nas melhores práticas do Gemini API (2024)
export const CONFIG_RANGES = {
    // Temperature: 0.0-1.0 é suficiente para maioria dos casos
    // Valores > 1.0 podem causar respostas incoerentes
    temperature: { min: 0.0, max: 1.0, default: 0.2, step: 0.1 },

    // Top-P e Top-K: valores padrão funcionam bem
    top_p: { min: 0.0, max: 1.0, default: 0.8, step: 0.1 },
    top_k: { min: 1, max: 40, default: 40, step: 1 },

    // Max output: 8192 é o máximo para maioria dos modelos
    // Valores muito altos podem causar timeout
    max_output_tokens: { min: 256, max: 8192, default: 4096, step: 256 },

    // RAG Top-K: 20 documentos é suficiente para contexto rico
    // Mais que isso dilui a relevância
    rag_retrieval_top_k: { min: 3, max: 20, default: 10, step: 1 },

    // Timeout: 30-120s é range seguro para produção
    timeout_seconds: { min: 30, max: 120, default: 90, step: 10 },

    // Thinking Budget: 512-2048 para balanço qualidade/velocidade
    thinking_budget: { min: 512, max: 2048, default: 1024, step: 256 },

    // History: 5-30 mensagens para contexto sem overhead excessivo
    max_history_length: { min: 5, max: 30, default: 20, step: 5 },

    // System Instruction
    system_instruction: { min: 0, max: 10000 }
} as const

// Labels técnicos para cada parâmetro (terminologia técnica conforme solicitação)
export const CONFIG_LABELS = {
    system_instruction: 'System Instruction',
    temperature: 'Temperature',
    max_output_tokens: 'Max Output Tokens',
    rag_retrieval_top_k: 'RAG Top-K',
    thinking_budget: 'Thinking Budget',
    timeout_seconds: 'Timeout (seconds)',
    top_p: 'Top-P',
    top_k: 'Top-K',
    max_history_length: 'Max History Length',
    model_name: 'Model Name'
} as const

// Descrições técnicas explicativas
export const CONFIG_DESCRIPTIONS = {
    system_instruction: 'Persona customizada do assistente (máx. 10.000 caracteres)',
    model_name: 'Modelo LLM (ex: gemini-2.5-pro, gemini-2.5-flash)',
    temperature: 'Controla aleatoriedade: 0.0 = determinístico, 2.0 = muito criativo',
    max_output_tokens: 'Máximo de tokens na resposta gerada',
    rag_retrieval_top_k: 'Quantidade de chunks de documentos consultados no RAG',
    thinking_budget: 'Budget de raciocínio em tokens (para gemini-2.5-pro)',
    timeout_seconds: 'Timeout máximo da requisição em segundos',
    top_p: 'Nucleus sampling - corte cumulativo de probabilidade',
    top_k: 'Top-K sampling - considera apenas K tokens mais prováveis',
    max_history_length: 'Número máximo de mensagens mantidas no histórico'
} as const

// Ordem de exibição dos parâmetros (prioridade definida pelo usuário)
export const CONFIG_DISPLAY_ORDER = [
    'system_instruction',
    'rag_retrieval_top_k',
    'max_output_tokens',
    'temperature',
    'thinking_budget',
    'timeout_seconds'
] as const

// Parâmetros que são editáveis pelo admin (excluindo campos fixos como formatting_rules)
export const EDITABLE_PARAMS = [
    'system_instruction',
    'model_name',
    'temperature',
    'top_p',
    'top_k',
    'max_output_tokens',
    'rag_retrieval_top_k',
    'timeout_seconds',
    'thinking_budget',
    'max_history_length'
] as const
