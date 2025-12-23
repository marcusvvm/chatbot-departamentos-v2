/**
 * Hook customizado para gerenciar configuração global
 * Com cache de 5 minutos para evitar chamadas desnecessárias
 */

import { useState, useEffect, useCallback } from 'react'
import { apiClient } from '@/lib/api-client'
import type { GlobalConfigResponse } from '@/lib/types'

interface UseGlobalConfigReturn {
    config: GlobalConfigResponse | null
    isLoading: boolean
    error: Error | null
    refetch: () => Promise<void>
}

// Cache simples com TTL de 5 minutos
let cachedConfig: GlobalConfigResponse | null = null
let cacheTimestamp: number | null = null
const CACHE_TTL = 5 * 60 * 1000 // 5 minutos

/**
 * Hook para obter configuração global (defaults e regras fixas)
 * Usa cache para evitar chamadas redundantes à API
 */
export function useGlobalConfig(): UseGlobalConfigReturn {
    const [config, setConfig] = useState<GlobalConfigResponse | null>(cachedConfig)
    const [isLoading, setIsLoading] = useState(!cachedConfig)
    const [error, setError] = useState<Error | null>(null)

    const fetchConfig = useCallback(async () => {
        // Verificar cache válido
        if (cachedConfig && cacheTimestamp && Date.now() - cacheTimestamp < CACHE_TTL) {
            setConfig(cachedConfig)
            setIsLoading(false)
            return
        }

        setIsLoading(true)
        setError(null)

        try {
            const data = await apiClient.getGlobalConfig()
            cachedConfig = data
            cacheTimestamp = Date.now()
            setConfig(data)
        } catch (err) {
            setError(err as Error)
            console.error('Erro ao buscar config global:', err)
        } finally {
            setIsLoading(false)
        }
    }, [])

    useEffect(() => {
        fetchConfig()
    }, [fetchConfig])

    return {
        config,
        isLoading,
        error,
        refetch: fetchConfig
    }
}

/**
 * Invalida o cache da configuração global
 * Chamar quando admin editar configuração global
 */
export function invalidateGlobalConfigCache(): void {
    cachedConfig = null
    cacheTimestamp = null
}
