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
