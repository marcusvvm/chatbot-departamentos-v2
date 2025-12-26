import {
    Corpus,
    RagFile,
    ChatMessage,
    GlobalConfigResponse,
    CorpusConfigResponse,
    CorpusConfigUpdate,
    PresetsListResponse,
    Preset,
    PresetCreateRequest,
    PresetUpdateRequest,
    PresetMutationResponse,
    ApplyPresetResponse
} from './types';

class ApiClient {
    constructor() { }

    private get baseUrl(): string {
        return process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000/api/v1';
    }

    private get token(): string {
        return process.env.NEXT_PUBLIC_API_TOKEN || '';
    }

    private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
        const url = `${this.baseUrl}${endpoint}`;
        const headers = {
            'Authorization': `Bearer ${this.token}`,
            ...options.headers,
        };

        const response = await fetch(url, { ...options, headers });

        if (!response.ok) {
            // Tenta ler o erro
            let errorMessage = `Error ${response.status}: ${response.statusText}`;
            try {
                const errorBody = await response.json();
                if (errorBody.detail) {
                    errorMessage = errorBody.detail;
                }
            } catch (e) {
                // Ignora erro de parse
            }
            throw new Error(errorMessage);
        }

        if (response.status === 204) {
            return {} as T;
        }

        return response.json();
    }

    // --- Management (Corpus) ---

    async getCorpora(): Promise<Corpus[]> {
        return this.request<Corpus[]>('/management/corpus');
    }

    async createCorpus(departmentName: string, description: string): Promise<Corpus> {
        return this.request<Corpus>('/management/corpus', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ department_name: departmentName, description }),
        });
    }

    async deleteCorpus(corpusId: string): Promise<void> {
        return this.request<void>(`/management/corpus/${corpusId}?confirm=true`, {
            method: 'DELETE',
        });
    }

    // --- Documents ---

    async getFiles(corpusId: string): Promise<RagFile[]> {
        return this.request<RagFile[]>(`/management/corpus/${corpusId}/files`);
    }

    async uploadFile(corpusId: string, file: File): Promise<RagFile> {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('corpus_id', corpusId);
        formData.append('user_id', 'frontend-user'); // Compatibilidade

        // Nota: fetch lida com multipart boundary automaticamente se não setarmos Content-Type
        const url = `${this.baseUrl}/documents/upload`;
        const headers = {
            'Authorization': `Bearer ${this.token}`,
        };

        const response = await fetch(url, {
            method: 'POST',
            headers,
            body: formData,
        });

        if (!response.ok) {
            let errorMessage = `Error ${response.status}`;
            try {
                const errorBody = await response.json();
                if (errorBody.detail) errorMessage = errorBody.detail;
            } catch (e) { }
            throw new Error(errorMessage);
        }

        const data = await response.json();

        // Mapear resposta da API para interface RagFile
        return {
            id: data.rag_file_id,           // API retorna rag_file_id
            name: data.gcs_uri || '',       // API retorna gcs_uri
            display_name: data.display_name,
            corpus_id: data.corpus_id,
            create_time: null,              // API não retorna
            update_time: null               // API não retorna
        };
    }

    async deleteFile(corpusId: string, fileId: string): Promise<void> {
        return this.request<void>(`/documents/${corpusId}/files/${fileId}`, {
            method: 'DELETE',
        });
    }

    // --- Chat ---

    async chat(message: string, history: ChatMessage[], corpusId: string, signal?: AbortSignal): Promise<{ response: string; new_history: ChatMessage[] }> {
        return this.request('/chat/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message, history, corpus_id: corpusId }),
            signal,
        });
    }

    // --- Configuration ---

    /**
     * Obtém a configuração global (defaults e regras fixas)
     */
    async getGlobalConfig(): Promise<GlobalConfigResponse> {
        return this.request<GlobalConfigResponse>('/config/global');
    }

    /**
     * Obtém a configuração final de um corpus (merge de global + customizações)
     * Sempre retorna config válida (nunca 404 - usa global se não tiver customização)
     */
    async getCorpusConfig(corpusId: string): Promise<CorpusConfigResponse> {
        return this.request<CorpusConfigResponse>(`/config/corpus/${corpusId}`);
    }

    /**
     * Cria ou atualiza a configuração customizada de um corpus
     * Todos os campos são opcionais - apenas os enviados serão atualizados
     */
    async updateCorpusConfig(
        corpusId: string,
        config: CorpusConfigUpdate
    ): Promise<{ message: string; corpus_id: string }> {
        return this.request(`/config/corpus/${corpusId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(config),
        });
    }

    /**
     * Remove a configuração customizada do corpus (volta a usar global)
     * Retorna 404 se corpus não tem configuração customizada
     */
    async deleteCorpusConfig(corpusId: string): Promise<{ message: string; corpus_id: string }> {
        return this.request(`/config/corpus/${corpusId}`, {
            method: 'DELETE',
        });
    }

    // --- Presets ---

    /**
     * Lista todos os presets disponíveis (core + customizados)
     */
    async getPresets(): Promise<PresetsListResponse> {
        return this.request<PresetsListResponse>('/config/presets');
    }

    /**
     * Obtém configuração completa de um preset
     */
    async getPreset(presetId: string): Promise<Preset> {
        return this.request<Preset>(`/config/presets/${presetId}`);
    }

    /**
     * Cria um preset customizado
     */
    async createPreset(preset: PresetCreateRequest): Promise<PresetMutationResponse> {
        return this.request<PresetMutationResponse>('/config/presets', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(preset),
        });
    }

    /**
     * Atualiza um preset customizado existente
     */
    async updatePreset(presetId: string, data: PresetUpdateRequest): Promise<PresetMutationResponse> {
        return this.request<PresetMutationResponse>(`/config/presets/${presetId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
    }

    /**
     * Remove um preset customizado
     */
    async deletePreset(presetId: string): Promise<{ message: string }> {
        return this.request<{ message: string }>(`/config/presets/${presetId}`, {
            method: 'DELETE',
        });
    }

    /**
     * Aplica um preset a um corpus
     */
    async applyPreset(corpusId: string, presetId: string): Promise<ApplyPresetResponse> {
        return this.request<ApplyPresetResponse>(`/config/corpus/${corpusId}/apply-preset/${presetId}`, {
            method: 'POST',
        });
    }
}

export const apiClient = new ApiClient();
