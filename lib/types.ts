export interface RagFile {
  id: string; // rag_file_id
  name: string; // resource name (projects/.../ragFiles/...)
  display_name: string;
  corpus_id: string;
  create_time: string | null;
  update_time: string | null;
}

export interface Corpus {
  id: string;
  name: string; // resource name
  display_name: string;
  description: string;
  create_time: string | null;
  update_time: string | null;
}

// Mapeamento para compatibilidade com UI existente (se necessário)
// ou podemos usar diretamente Corpus/RagFile na UI.
// Para simplificar, vamos redefinir Department e FileItem como aliases ou extensões.

export interface Department extends Corpus {
  // Propriedades adicionais de UI e integração com API
  corpus_id?: string;      // ID do corpus (mesmo que 'id', mas explícito para clareza)
  status?: "active" | "syncing" | "error"; // Status da UI
}

export interface FileItem extends RagFile {
  // Propriedades adicionais de UI
  size?: number; // Não retornado pela API
  type?: string; // Derivado da extensão
  formattedSize?: string; // Calculado
}

export interface ChatMessage {
  role: "user" | "model";
  content: string;
}

export interface ChatSession {
  history: ChatMessage[];
  corpusId: string;
}

// ============================================
// Configuration Types (API de Configuração Dinâmica)
// ============================================

/**
 * Configuração de parâmetros de geração do modelo LLM
 */
export interface GenerationConfig {
  temperature?: number          // 0.0 - 2.0
  top_p?: number               // 0.0 - 1.0
  top_k?: number               // 1 - 100
  max_output_tokens?: number   // 128 - 32768
  configuracao_extra?: {
    [key: string]: unknown
  }
}

/**
 * Schema para atualização de configuração de um corpus (PUT request body)
 * Todos os campos são opcionais - apenas os que forem enviados serão atualizados
 */
export interface CorpusConfigUpdate {
  system_instruction?: string
  model_name?: string
  generation_config?: GenerationConfig
  rag_retrieval_top_k?: number
  timeout_seconds?: number
  max_history_length?: number
  agentic_config?: {
    thinking_level?: "LOW" | "HIGH"
    include_thoughts?: boolean
    enable_google_search?: boolean
  }
}

/**
 * Configuração completa aplicada a um corpus (response do GET)
 */
export interface CorpusConfig {
  model_name: string
  system_instruction: string
  generation_config: GenerationConfig
  rag_retrieval_top_k: number
  timeout_seconds: number
  max_history_length: number
  agentic_config: {
    thinking_level: "LOW" | "HIGH"
    include_thoughts: boolean
    enable_google_search: boolean
  }
  formatting_rules: string
  grounding_rules: string
  safety_settings: Record<string, unknown>
}

/**
 * Response do GET /config/corpus/{id}
 */
export interface CorpusConfigResponse {
  corpus_id: string
  config: CorpusConfig
  has_custom_config: boolean
}

/**
 * Defaults da configuração global
 */
export interface GlobalConfigDefaults {
  model_name: string
  generation_config: GenerationConfig
  rag_retrieval_top_k: number
  timeout_seconds: number
  max_history_length: number
  agentic_config: {
    thinking_level: "LOW" | "HIGH"
    include_thoughts: boolean
    enable_google_search: boolean
  }
  default_persona: string
}

/**
 * Response do GET /config/global
 */
export interface GlobalConfigResponse {
  defaults: GlobalConfigDefaults
  formatting_rules: string
  grounding_rules: string
}

