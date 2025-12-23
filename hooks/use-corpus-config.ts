/**
 * Hook customizado para gerenciar configuração de um corpus específico
 * Com cache por corpus e TTL de 5 minutos
 */

import { useState, useEffect, useCallback } from 'react'
import { apiClient } from '@/lib/api-client'
import type { CorpusConfigResponse, CorpusConfigUpdate } from '@/lib/types'

interface UseCorpusConfigReturn {
    config: CorpusConfigResponse | null
    isLoading: boolean
    error: Error | null
    isSaving: boolean
    saveError: Error | null
    hasCustomConfig: boolean
    updateConfig: (update: CorpusConfigUpdate) => Promise<boolean>
    resetConfig: () => Promise<boolean>
    refetch: () => Promise<void>
}

// Cache por corpus (Map de corpus_id -> config + timestamp)
const corpusConfigCache = new Map<string, { data: CorpusConfigResponse; timestamp: number }>()
const CACHE_TTL = 5 * 60 * 1000 // 5 minutos

/**
 * Hook para gerenciar configuração de um corpus específico
 * Suporta leitura, atualização e reset para padrão global
 * 
 * @param corpusId - ID do corpus (null retorna estado vazio)
 */
export function useCorpusConfig(corpusId: string | null): UseCorpusConfigReturn {
    const [config, setConfig] = useState<CorpusConfigResponse | null>(null)
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<Error | null>(null)
    const [isSaving, setIsSaving] = useState(false)
    const [saveError, setSaveError] = useState<Error | null>(null)

    const fetchConfig = useCallback(async () => {
        if (!corpusId) {
            setConfig(null)
            return
        }

        // Verificar cache válido
        const cached = corpusConfigCache.get(corpusId)
        if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
            setConfig(cached.data)
            setIsLoading(false)
            return
        }

        setIsLoading(true)
        setError(null)

        try {
            const data = await apiClient.getCorpusConfig(corpusId)
            corpusConfigCache.set(corpusId, { data, timestamp: Date.now() })
            setConfig(data)
        } catch (err) {
            setError(err as Error)
            console.error('Erro ao buscar config do corpus:', err)
        } finally {
            setIsLoading(false)
        }
    }, [corpusId])

    useEffect(() => {
        if (corpusId) {
            setIsLoading(true)
            fetchConfig()
        } else {
            setConfig(null)
            setIsLoading(false)
        }
    }, [corpusId, fetchConfig])

    /**
     * Atualiza a configuração do corpus
     * @returns true se sucesso, false se erro
     */
    const updateConfig = useCallback(async (update: CorpusConfigUpdate): Promise<boolean> => {
        if (!corpusId) return false

        setIsSaving(true)
        setSaveError(null)

        try {
            await apiClient.updateCorpusConfig(corpusId, update)
            // Invalidar cache e refetch
            corpusConfigCache.delete(corpusId)
            await fetchConfig()
            return true
        } catch (err) {
            setSaveError(err as Error)
            console.error('Erro ao atualizar config:', err)
            return false
        } finally {
            setIsSaving(false)
        }
    }, [corpusId, fetchConfig])

    /**
     * Remove configuração customizada (volta para padrão global)
     * @returns true se sucesso, false se erro
     */
    const resetConfig = useCallback(async (): Promise<boolean> => {
        if (!corpusId) return false

        setIsSaving(true)
        setSaveError(null)

        try {
            await apiClient.deleteCorpusConfig(corpusId)
            // Invalidar cache e refetch
            corpusConfigCache.delete(corpusId)
            await fetchConfig()
            return true
        } catch (err) {
            // 404 é esperado se já usa global - não é erro
            if ((err as Error).message?.includes('404')) {
                await fetchConfig()
                return true
            }
            setSaveError(err as Error)
            console.error('Erro ao resetar config:', err)
            return false
        } finally {
            setIsSaving(false)
        }
    }, [corpusId, fetchConfig])

    return {
        config,
        isLoading,
        error,
        isSaving,
        saveError,
        hasCustomConfig: config?.has_custom_config ?? false,
        updateConfig,
        resetConfig,
        refetch: fetchConfig
    }
}

/**
 * Invalida o cache de um corpus específico
 * Chamar quando deletar um corpus ou em situações específicas
 */
export function invalidateCorpusConfigCache(corpusId: string): void {
    corpusConfigCache.delete(corpusId)
}

/**
 * Invalida todo o cache de configurações de corpus
 */
export function invalidateAllCorpusConfigCache(): void {
    corpusConfigCache.clear()
}
