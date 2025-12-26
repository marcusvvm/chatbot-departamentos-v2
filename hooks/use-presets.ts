/**
 * Hook para gerenciar presets de configuração
 * Fornece lista de presets, CRUD e aplicação a corpus
 */

import { useState, useEffect, useCallback } from 'react'
import { apiClient } from '@/lib/api-client'
import type { PresetSummary, Preset, PresetCreateRequest, PresetUpdateRequest } from '@/lib/types'

interface UsePresetsReturn {
    presets: PresetSummary[]
    isLoading: boolean
    error: Error | null
    refetch: () => Promise<void>
    applyPreset: (corpusId: string, presetId: string) => Promise<boolean>
    createPreset: (preset: PresetCreateRequest) => Promise<Preset | null>
    updatePreset: (presetId: string, data: PresetUpdateRequest) => Promise<Preset | null>
    deletePreset: (presetId: string) => Promise<boolean>
    getPresetDetails: (presetId: string) => Promise<Preset | null>
}

export function usePresets(): UsePresetsReturn {
    const [presets, setPresets] = useState<PresetSummary[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<Error | null>(null)

    const fetchPresets = useCallback(async () => {
        try {
            setIsLoading(true)
            setError(null)
            const response = await apiClient.getPresets()
            setPresets(response.presets)
        } catch (err) {
            setError(err instanceof Error ? err : new Error('Falha ao carregar presets'))
        } finally {
            setIsLoading(false)
        }
    }, [])

    useEffect(() => {
        fetchPresets()
    }, [fetchPresets])

    /**
     * Aplica um preset a um corpus
     * @returns true se sucesso, false se erro
     */
    const applyPreset = useCallback(async (corpusId: string, presetId: string): Promise<boolean> => {
        try {
            await apiClient.applyPreset(corpusId, presetId)
            return true
        } catch (err) {
            console.error('Erro ao aplicar preset:', err)
            return false
        }
    }, [])

    /**
     * Cria um novo preset customizado
     * @returns Preset criado ou null se erro
     */
    const createPreset = useCallback(async (preset: PresetCreateRequest): Promise<Preset | null> => {
        try {
            const response = await apiClient.createPreset(preset)
            // Atualizar lista local
            await fetchPresets()
            return response.preset
        } catch (err) {
            console.error('Erro ao criar preset:', err)
            return null
        }
    }, [fetchPresets])

    /**
     * Atualiza um preset customizado
     * @returns Preset atualizado ou null se erro
     */
    const updatePreset = useCallback(async (presetId: string, data: PresetUpdateRequest): Promise<Preset | null> => {
        try {
            const response = await apiClient.updatePreset(presetId, data)
            // Atualizar lista local
            await fetchPresets()
            return response.preset
        } catch (err) {
            console.error('Erro ao atualizar preset:', err)
            return null
        }
    }, [fetchPresets])

    /**
     * Remove um preset customizado
     * @returns true se sucesso, false se erro
     */
    const deletePreset = useCallback(async (presetId: string): Promise<boolean> => {
        try {
            await apiClient.deletePreset(presetId)
            // Atualizar lista local
            await fetchPresets()
            return true
        } catch (err) {
            console.error('Erro ao deletar preset:', err)
            return false
        }
    }, [fetchPresets])

    /**
     * Obtém detalhes completos de um preset
     * @returns Preset completo ou null se erro
     */
    const getPresetDetails = useCallback(async (presetId: string): Promise<Preset | null> => {
        try {
            return await apiClient.getPreset(presetId)
        } catch (err) {
            console.error('Erro ao obter detalhes do preset:', err)
            return null
        }
    }, [])

    return {
        presets,
        isLoading,
        error,
        refetch: fetchPresets,
        applyPreset,
        createPreset,
        updatePreset,
        deletePreset,
        getPresetDetails
    }
}
