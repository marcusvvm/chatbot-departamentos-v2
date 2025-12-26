/**
 * PresetSelector - Componente Nível 1 de configuração
 * Interface simples com cards de presets e radio buttons
 * Todos os presets são editáveis (API v2.0.0)
 */

'use client'

import React, { useState } from 'react'
import { Icons } from '@/components/ui/icons'
import { cn } from '@/lib/utils'
import { usePresets } from '@/hooks/use-presets'
import type { PresetSummary } from '@/lib/types'

interface PresetSelectorProps {
    corpusId: string
    currentPresetId?: string | null
    onPresetApplied: () => void
    onCustomize: () => void
    onEditPreset?: (preset: PresetSummary) => void
    onDeletePreset?: (presetId: string) => void
}

/**
 * Badge com nome do modelo
 */
function ModelBadge({ modelName }: { modelName: string }) {
    const isFlash = modelName.includes('flash')
    return (
        <span className={cn(
            "inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium",
            isFlash
                ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                : "bg-blue-500/10 text-blue-400 border border-blue-500/20"
        )}>
            {modelName}
        </span>
    )
}

/**
 * Card individual de preset com opções de edição/exclusão
 */
function PresetCard({
    preset,
    isSelected,
    onSelect,
    onEdit,
    onDelete
}: {
    preset: PresetSummary
    isSelected: boolean
    onSelect: () => void
    onEdit?: () => void
    onDelete?: () => void
}) {
    const [showActions, setShowActions] = useState(false)

    return (
        <div
            className={cn(
                "relative w-full p-4 rounded-lg border text-left transition-all duration-200",
                "hover:border-blue-500/50 hover:bg-blue-500/5",
                isSelected
                    ? "border-blue-500 bg-blue-500/10"
                    : "border-[#333] bg-[#1A1A1A]"
            )}
            onMouseEnter={() => setShowActions(true)}
            onMouseLeave={() => setShowActions(false)}
        >
            <button
                onClick={onSelect}
                className="w-full text-left"
            >
                <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                        {/* Radio button visual */}
                        <div className={cn(
                            "w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5",
                            isSelected
                                ? "border-blue-500 bg-blue-500"
                                : "border-zinc-500"
                        )}>
                            {isSelected && (
                                <div className="w-1.5 h-1.5 rounded-full bg-white" />
                            )}
                        </div>

                        <div className="flex-1 min-w-0">
                            {/* Nome */}
                            <div className="flex items-center gap-2 mb-1">
                                <span className="font-medium text-white text-sm">
                                    {preset.name}
                                </span>
                            </div>

                            {/* Descrição */}
                            <p className="text-xs text-zinc-400 line-clamp-2 mb-2">
                                {preset.description}
                            </p>

                            {/* Modelo */}
                            <ModelBadge modelName={preset.model_name} />
                        </div>
                    </div>
                </div>
            </button>

            {/* Ações (Edit/Delete) - aparecem no hover */}
            {showActions && (onEdit || onDelete) && (
                <div className="absolute top-2 right-2 flex items-center gap-1">
                    {onEdit && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation()
                                onEdit()
                            }}
                            className="p-1.5 rounded-md text-zinc-400 hover:text-blue-400 hover:bg-blue-500/10 transition-colors"
                            title="Editar preset"
                        >
                            <Icons.Edit className="h-3.5 w-3.5" />
                        </button>
                    )}
                    {onDelete && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation()
                                if (window.confirm(`Excluir preset "${preset.name}"?`)) {
                                    onDelete()
                                }
                            }}
                            className="p-1.5 rounded-md text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                            title="Excluir preset"
                        >
                            <Icons.Trash className="h-3.5 w-3.5" />
                        </button>
                    )}
                </div>
            )}
        </div>
    )
}

export function PresetSelector({
    corpusId,
    currentPresetId,
    onPresetApplied,
    onCustomize,
    onEditPreset,
    onDeletePreset
}: PresetSelectorProps) {
    const { presets, isLoading, error, applyPreset, deletePreset } = usePresets()
    const [selectedPresetId, setSelectedPresetId] = useState<string | null>(currentPresetId || null)
    const [isApplying, setIsApplying] = useState(false)
    const [applyError, setApplyError] = useState<string | null>(null)

    const handleApplyPreset = async () => {
        if (!selectedPresetId) return

        setIsApplying(true)
        setApplyError(null)

        const success = await applyPreset(corpusId, selectedPresetId)

        if (success) {
            onPresetApplied()
        } else {
            setApplyError('Falha ao aplicar preset. Tente novamente.')
        }

        setIsApplying(false)
    }

    const handleDeletePreset = async (presetId: string) => {
        const success = await deletePreset(presetId)
        if (success) {
            // Se o preset deletado estava selecionado, limpar seleção
            if (selectedPresetId === presetId) {
                setSelectedPresetId(null)
            }
            // Callback opcional para o pai
            onDeletePreset?.(presetId)
        }
    }

    // Estado de loading
    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-12">
                <Icons.Spinner className="h-6 w-6 animate-spin text-zinc-500" />
            </div>
        )
    }

    // Estado de erro
    if (error) {
        return (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
                <Icons.AlertTriangle className="h-8 w-8 text-red-400" />
                <p className="text-sm text-zinc-400">{error.message}</p>
            </div>
        )
    }

    // Estado vazio
    if (presets.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
                <Icons.FileText className="h-8 w-8 text-zinc-500" />
                <p className="text-sm text-zinc-400">Nenhum preset disponível</p>
                <button
                    onClick={onCustomize}
                    className="text-sm text-blue-400 hover:text-blue-300 transition-colors"
                >
                    Criar configuração customizada
                </button>
            </div>
        )
    }

    return (
        <div className="space-y-6">
            {/* Título da seção */}
            <div>
                <h4 className="text-sm font-medium text-zinc-300 mb-1">
                    🎯 Perfil de Comportamento
                </h4>
                <p className="text-xs text-zinc-500">
                    Escolha um perfil que define como o assistente vai responder
                </p>
            </div>

            {/* Lista unificada de presets */}
            <div className="space-y-2">
                {presets.map(preset => (
                    <PresetCard
                        key={preset.id}
                        preset={preset}
                        isSelected={selectedPresetId === preset.id}
                        onSelect={() => setSelectedPresetId(preset.id)}
                        onEdit={onEditPreset ? () => onEditPreset(preset) : undefined}
                        onDelete={() => handleDeletePreset(preset.id)}
                    />
                ))}
            </div>

            {/* Link para customização */}
            <div className="pt-2">
                <button
                    onClick={onCustomize}
                    className="text-sm text-blue-400 hover:text-blue-300 transition-colors flex items-center gap-1.5"
                >
                    <Icons.Settings className="h-3.5 w-3.5" />
                    Customizar configurações...
                </button>
            </div>

            {/* Erro de aplicação */}
            {applyError && (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-sm text-red-400">
                    {applyError}
                </div>
            )}

            {/* Botão de aplicar */}
            <div className="flex justify-end pt-2">
                <button
                    onClick={handleApplyPreset}
                    disabled={!selectedPresetId || isApplying}
                    className={cn(
                        "px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2",
                        selectedPresetId && !isApplying
                            ? "bg-blue-600 text-white hover:bg-blue-700"
                            : "bg-zinc-700 text-zinc-400 cursor-not-allowed"
                    )}
                >
                    {isApplying ? (
                        <>
                            <Icons.Spinner className="h-4 w-4 animate-spin" />
                            Aplicando...
                        </>
                    ) : (
                        <>
                            Aplicar Preset
                            <Icons.ChevronRight className="h-4 w-4" />
                        </>
                    )}
                </button>
            </div>
        </div>
    )
}
