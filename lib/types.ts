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
  thinking_budget?: number
  max_history_length?: number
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
  thinking_budget: number
  max_history_length: number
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
  thinking_budget: number
  max_history_length: number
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

// ============================================
// Preset Types (Sistema de Presets)
// ============================================

/**
 * Resumo de preset para listagem (GET /config/presets)
 * Nota: is_core foi removido da API na v2.0.0 - todos presets são editáveis
 */
export interface PresetSummary {
  id: string
  name: string
  description: string
  model_name: string
  is_core?: boolean  // @deprecated - campo removido na API v2.0.0
}

/**
 * GenerationConfig com passthrough para suportar parâmetros futuros
 */
export interface PresetGenerationConfig {
  temperature?: number
  top_p?: number
  top_k?: number
  max_output_tokens?: number
  thinking_budget?: number       // Gemini 2.5
  thinking_level?: string        // Gemini 3
  [key: string]: unknown         // Passthrough para novos parâmetros
}

/**
 * Preset completo (GET /config/presets/{id})
 */
export interface Preset extends PresetSummary {
  generation_config: PresetGenerationConfig
  rag_retrieval_top_k: number
  max_history_length: number
}

/**
 * Request para criar preset (POST /config/presets)
 */
export interface PresetCreateRequest {
  id: string
  name?: string
  description?: string
  model_name?: string
  generation_config?: PresetGenerationConfig
  rag_retrieval_top_k?: number
  max_history_length?: number
}

/**
 * Request para atualizar preset (PUT /config/presets/{id})
 */
export interface PresetUpdateRequest {
  name?: string
  description?: string
  model_name?: string
  generation_config?: PresetGenerationConfig
  rag_retrieval_top_k?: number
  max_history_length?: number
}

/**
 * Response da lista de presets (GET /config/presets)
 */
export interface PresetsListResponse {
  presets: PresetSummary[]
}

/**
 * Response de criação/atualização de preset
 */
export interface PresetMutationResponse {
  message: string
  preset: Preset
}

/**
 * Response de aplicação de preset a corpus
 */
export interface ApplyPresetResponse {
  message: string
  corpus_id: string
  preset_id: string
}
