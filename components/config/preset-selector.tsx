/**
 * PresetSelector - Componente Nível 1 de configuração
 * Interface simples com cards de presets e radio buttons
 * Para 90% dos usuários que não precisam customizar parâmetros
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
}

/**
 * Ícone de cadeado para presets core (read-only)
 */
function CoreBadge() {
    return (
        <span className="text-zinc-500" title="Preset padrão (não editável)">
            <Icons.Lock className="h-3.5 w-3.5" />
        </span>
    )
}

/**
 * Ícone de edição para presets customizados
 */
function CustomBadge() {
    return (
        <span className="text-blue-400" title="Preset customizado">
            <Icons.Edit className="h-3.5 w-3.5" />
        </span>
    )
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
 * Card individual de preset
 */
function PresetCard({
    preset,
    isSelected,
    onSelect
}: {
    preset: PresetSummary
    isSelected: boolean
    onSelect: () => void
}) {
    return (
        <button
            onClick={onSelect}
            className={cn(
                "w-full p-4 rounded-lg border text-left transition-all duration-200",
                "hover:border-blue-500/50 hover:bg-blue-500/5",
                isSelected
                    ? "border-blue-500 bg-blue-500/10"
                    : "border-[#333] bg-[#1A1A1A]"
            )}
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
                        {/* Nome e badge */}
                        <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium text-white text-sm">
                                {preset.name}
                            </span>
                            {preset.is_core ? <CoreBadge /> : <CustomBadge />}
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
    )
}

export function PresetSelector({
    corpusId,
    currentPresetId,
    onPresetApplied,
    onCustomize
}: PresetSelectorProps) {
    const { presets, isLoading, error, applyPreset } = usePresets()
    const [selectedPresetId, setSelectedPresetId] = useState<string | null>(currentPresetId || null)
    const [isApplying, setIsApplying] = useState(false)
    const [applyError, setApplyError] = useState<string | null>(null)

    // Separar presets core dos customizados
    const corePresets = presets.filter(p => p.is_core)
    const customPresets = presets.filter(p => !p.is_core)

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

            {/* Presets Core */}
            <div className="space-y-2">
                {corePresets.map(preset => (
                    <PresetCard
                        key={preset.id}
                        preset={preset}
                        isSelected={selectedPresetId === preset.id}
                        onSelect={() => setSelectedPresetId(preset.id)}
                    />
                ))}
            </div>

            {/* Presets Customizados (se houver) */}
            {customPresets.length > 0 && (
                <div className="space-y-2">
                    <div className="flex items-center gap-2 pt-2">
                        <div className="flex-1 h-px bg-[#333]" />
                        <span className="text-[10px] text-zinc-500 uppercase tracking-wider">
                            Personalizados
                        </span>
                        <div className="flex-1 h-px bg-[#333]" />
                    </div>

                    {customPresets.map(preset => (
                        <PresetCard
                            key={preset.id}
                            preset={preset}
                            isSelected={selectedPresetId === preset.id}
                            onSelect={() => setSelectedPresetId(preset.id)}
                        />
                    ))}
                </div>
            )}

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
