/**
 * Constantes de configuração para a API de Configuração Dinâmica por Corpus
 * Baseado na documentação docs/CONFIGURATION.md
 */

// Ranges de validação (conforme documentação da API)
export const CONFIG_RANGES = {
    temperature: { min: 0.0, max: 2.0, default: 0.2, step: 0.1 },
    top_p: { min: 0.0, max: 1.0, default: 0.8, step: 0.1 },
    top_k: { min: 1, max: 100, default: 40, step: 1 },
    max_output_tokens: { min: 128, max: 8192, default: 8192, step: 128 },
    rag_retrieval_top_k: { min: 1, max: 50, default: 10, step: 1 },
    timeout_seconds: { min: 10.0, max: 300.0, default: 90.0, step: 5 },
    max_history_length: { min: 1, max: 100, default: 20, step: 1 },
    system_instruction: { min: 0, max: 10000 }
} as const

// Labels técnicos para cada parâmetro (terminologia técnica conforme solicitação)
export const CONFIG_LABELS = {
    system_instruction: 'System Instruction',
    temperature: 'Temperature',
    max_output_tokens: 'Max Output Tokens',
    rag_retrieval_top_k: 'RAG Top-K',
    timeout_seconds: 'Timeout (seconds)',
    top_p: 'Top-P',
    top_k: 'Top-K',
    max_history_length: 'Max History Length',
    model_name: 'Model Name',
    thinking_level: 'Thinking Level',
    include_thoughts: 'Include Thoughts',
    enable_google_search: 'Enable Google Search'
} as const

// Descrições técnicas explicativas
export const CONFIG_DESCRIPTIONS = {
    system_instruction: 'Persona customizada do assistente (máx. 10.000 caracteres)',
    model_name: 'Nome do modelo LLM (ex: gemini-2.5-pro, gemini-2.5-flash)',
    temperature: 'Controla aleatoriedade: 0.0 = determinístico, 2.0 = muito criativo',
    max_output_tokens: 'Máximo de tokens na resposta gerada',
    rag_retrieval_top_k: 'Quantidade de chunks de documentos consultados no RAG',
    timeout_seconds: 'Timeout máximo da requisição em segundos',
    top_p: 'Nucleus sampling - corte cumulativo de probabilidade',
    top_k: 'Top-K sampling - considera apenas K tokens mais prováveis',
    max_history_length: 'Número máximo de mensagens mantidas no histórico',
    thinking_level: 'Profundidade do raciocínio: LOW (rápido) ou HIGH (profundo)',
    include_thoughts: 'Incluir processo de raciocínio na resposta',
    enable_google_search: 'Habilitar Google Search como ferramenta adicional'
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
    'max_history_length'
] as const

// Opções de thinking level
export const THINKING_LEVELS = [
    { value: 'LOW' as const, label: 'Low' },
    { value: 'HIGH' as const, label: 'High' }
] as const
