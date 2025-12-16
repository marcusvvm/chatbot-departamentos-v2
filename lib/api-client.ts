import { Corpus, RagFile, ChatMessage } from './types';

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
}

export const apiClient = new ApiClient();
