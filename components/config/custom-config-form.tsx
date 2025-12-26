/**
 * CustomConfigForm - Componente Nível 2 de configuração
 * Interface com sliders, dropdowns e tooltips para customização guiada
 * Para ~8% dos usuários que querem ajustar parâmetros sem editar JSON
 */

'use client'

import React, { useState } from 'react'
import { Icons } from '@/components/ui/icons'
import { cn } from '@/lib/utils'
import { CONFIG_LABELS, CONFIG_DESCRIPTIONS, CONFIG_RANGES } from '@/lib/config/constants'
import type { CorpusConfigUpdate, CorpusConfig } from '@/lib/types'
import { usePresets } from '@/hooks/use-presets'

interface CustomConfigFormProps {
    config: CorpusConfig
    formData: CorpusConfigUpdate
    isEditing: boolean
    validationErrors: Record<string, string>
    updateFormField: (field: string, value: unknown) => void
    onExpertMode: () => void
    onSaveAsPreset?: (name: string, description: string) => Promise<boolean>
}

/**
 * Tooltip com informações sobre o parâmetro
 */
function Tooltip({ content }: { content: string }) {
    const [isVisible, setIsVisible] = useState(false)

    return (
        <div className="relative inline-block">
            <button
                type="button"
                className="text-zinc-500 hover:text-zinc-300 transition-colors"
                onMouseEnter={() => setIsVisible(true)}
                onMouseLeave={() => setIsVisible(false)}
                onClick={() => setIsVisible(!isVisible)}
            >
                <Icons.AlertTriangle className="h-3.5 w-3.5" />
            </button>
            {isVisible && (
                <div className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-2 bg-zinc-800 border border-[#444] rounded-lg shadow-lg text-xs text-zinc-300">
                    {content}
                    <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-px">
                        <div className="border-4 border-transparent border-t-zinc-800" />
                    </div>
                </div>
            )}
        </div>
    )
}

/**
 * Slider com valor e labels nos extremos
 */
interface SliderFieldProps {
    label: string
    description: string
    value: number | undefined
    isEditing: boolean
    range: { min: number; max: number; step?: number; default: number }
    error?: string
    onChange: (value: number) => void
    isFloat?: boolean
    leftLabel?: string
    rightLabel?: string
}

function SliderField({
    label,
    description,
    value,
    isEditing,
    range,
    error,
    onChange,
    isFloat = false,
    leftLabel,
    rightLabel
}: SliderFieldProps) {
    const displayValue = value ?? range.default
    const step = range.step || (isFloat ? 0.1 : 1)

    // Calcular posição percentual do valor no range
    const percentage = ((displayValue - range.min) / (range.max - range.min)) * 100

    return (
        <div className="flex flex-col">
            <div className="flex items-center justify-between mb-1">
                <label className="block text-sm font-medium text-zinc-300">
                    {label}
                </label>
                <div className="flex items-center gap-2">
                    {isEditing && (
                        <input
                            type="number"
                            value={value ?? ''}
                            onChange={(e) => {
                                const val = isFloat ? parseFloat(e.target.value) : parseInt(e.target.value, 10)
                                if (!isNaN(val) && val >= range.min && val <= range.max) {
                                    onChange(val)
                                }
                            }}
                            min={range.min}
                            max={range.max}
                            step={step}
                            className="w-20 px-2 py-1 bg-[#1A1A1A] border border-[#333] rounded text-xs text-white text-center focus:border-blue-500 focus:outline-none"
                        />
                    )}
                    {!isEditing && (
                        <span className="px-2 py-1 bg-[#1A1A1A] border border-[#333] rounded text-xs text-white">
                            {isFloat ? displayValue.toFixed(1) : displayValue.toLocaleString()}
                        </span>
                    )}
                    <Tooltip content={description} />
                </div>
            </div>

            {isEditing ? (
                <div className="space-y-1">
                    <div className="relative">
                        <input
                            type="range"
                            value={displayValue}
                            onChange={(e) => {
                                const val = isFloat ? parseFloat(e.target.value) : parseInt(e.target.value, 10)
                                onChange(val)
                            }}
                            min={range.min}
                            max={range.max}
                            step={step}
                            className="w-full h-2 bg-[#333] rounded-lg appearance-none cursor-pointer accent-blue-500"
                            style={{
                                background: `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${percentage}%, #333 ${percentage}%, #333 100%)`
                            }}
                        />
                    </div>
                    {(leftLabel || rightLabel) && (
                        <div className="flex justify-between text-[10px] text-zinc-500">
                            <span>{leftLabel || range.min}</span>
                            <span>{rightLabel || range.max.toLocaleString()}</span>
                        </div>
                    )}
                    {error && <p className="text-xs text-red-400">{error}</p>}
                </div>
            ) : (
                <div className="px-3 py-2 bg-[#1A1A1A] border border-[#333] rounded-lg text-sm text-white">
                    {isFloat ? displayValue.toFixed(1) : displayValue.toLocaleString()}
                </div>
            )}
        </div>
    )
}

/**
 * Dropdown para seleção de modelo
 */
interface ModelSelectorProps {
    value: string
    isEditing: boolean
    onChange: (value: string) => void
}

// Modelos disponíveis - ID é o que vai para a API
const AVAILABLE_MODELS = [
    { id: 'gemini-2.5-pro', description: 'Mais inteligente, com thinking' },
    { id: 'gemini-2.5-flash', description: 'Mais rápido, menor latência' },
    { id: 'gemini-2.0-flash', description: 'Versão anterior, estável' },
]

function ModelSelector({ value, isEditing, onChange }: ModelSelectorProps) {
    const [isOpen, setIsOpen] = useState(false)
    const [customModel, setCustomModel] = useState('')
    const selectedModel = AVAILABLE_MODELS.find(m => m.id === value)
    const isCustom = !selectedModel

    if (!isEditing) {
        return (
            <div className="px-3 py-2 bg-[#1A1A1A] border border-[#333] rounded-lg">
                <code className="text-sm text-blue-400 font-mono">{value}</code>
                {selectedModel && (
                    <span className="ml-2 text-xs text-zinc-500">({selectedModel.description})</span>
                )}
            </div>
        )
    }

    return (
        <div className="relative">
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="w-full px-3 py-2 bg-[#1A1A1A] border border-[#333] rounded-lg text-left flex items-center justify-between hover:border-blue-500 transition-colors"
            >
                <div className="flex items-center gap-2">
                    <code className="text-sm text-blue-400 font-mono">{value}</code>
                    {isCustom && <span className="text-[10px] text-amber-400 px-1.5 py-0.5 bg-amber-500/10 rounded">customizado</span>}
                </div>
                <Icons.ChevronRight className={cn("h-4 w-4 transition-transform text-zinc-400", isOpen && "rotate-90")} />
            </button>

            {isOpen && (
                <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-[#222] border border-[#333] rounded-lg shadow-lg overflow-hidden">
                    {/* Header explicativo */}
                    <div className="px-3 py-2 bg-[#1A1A1A] border-b border-[#333]">
                        <p className="text-[10px] text-zinc-500">Selecione o ID do modelo ou digite um customizado</p>
                    </div>

                    {/* Lista de modelos */}
                    {AVAILABLE_MODELS.map(model => (
                        <button
                            key={model.id}
                            type="button"
                            onClick={() => {
                                onChange(model.id)
                                setIsOpen(false)
                            }}
                            className={cn(
                                "w-full px-3 py-2 text-left hover:bg-[#333] transition-colors flex items-center justify-between",
                                value === model.id && "bg-blue-500/10"
                            )}
                        >
                            <code className="text-sm text-blue-400 font-mono">{model.id}</code>
                            <span className="text-xs text-zinc-500">{model.description}</span>
                        </button>
                    ))}

                    {/* Input para modelo customizado */}
                    <div className="px-3 py-3 border-t border-[#333] bg-[#1A1A1A]">
                        <label className="text-[10px] text-zinc-500 block mb-1">Modelo customizado (ID exato)</label>
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={customModel}
                                onChange={(e) => setCustomModel(e.target.value)}
                                placeholder="ex: gemini-3-pro, gemini-2.5-flash-8b"
                                className="flex-1 px-2 py-1.5 bg-[#111] border border-[#444] rounded text-xs text-white font-mono focus:border-blue-500 focus:outline-none"
                            />
                            <button
                                type="button"
                                onClick={() => {
                                    if (customModel.trim()) {
                                        onChange(customModel.trim())
                                        setCustomModel('')
                                        setIsOpen(false)
                                    }
                                }}
                                disabled={!customModel.trim()}
                                className="px-3 py-1.5 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Usar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

/**
 * Seção para salvar configuração atual como novo preset
 */
interface SaveAsPresetSectionProps {
    onSave: (name: string, description: string) => Promise<boolean>
}

function SaveAsPresetSection({ onSave }: SaveAsPresetSectionProps) {
    const [isExpanded, setIsExpanded] = useState(false)
    const [name, setName] = useState('')
    const [description, setDescription] = useState('')
    const [isSaving, setIsSaving] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [success, setSuccess] = useState(false)

    const handleSave = async () => {
        if (!name.trim()) {
            setError('Nome é obrigatório')
            return
        }

        setIsSaving(true)
        setError(null)

        const result = await onSave(name.trim(), description.trim())

        if (result) {
            setSuccess(true)
            setName('')
            setDescription('')
            setTimeout(() => {
                setSuccess(false)
                setIsExpanded(false)
            }, 2000)
        } else {
            setError('Falha ao salvar preset. Verifique se o nome já não existe.')
        }

        setIsSaving(false)
    }

    if (success) {
        return (
            <div className="p-4 rounded-lg bg-green-500/10 border border-green-500/20 flex items-center gap-2">
                <Icons.Check className="h-5 w-5 text-green-400" />
                <span className="text-sm text-green-400">Preset salvo com sucesso!</span>
            </div>
        )
    }

    return (
        <div className="border-t border-[#333] pt-4">
            <button
                type="button"
                onClick={() => setIsExpanded(!isExpanded)}
                className="flex items-center gap-2 text-sm text-zinc-400 hover:text-blue-400 transition-colors"
            >
                <Icons.Plus className="h-4 w-4" />
                💾 Salvar como novo Preset
            </button>

            {isExpanded && (
                <div className="mt-4 p-4 bg-[#1A1A1A] border border-[#333] rounded-lg space-y-3">
                    <div>
                        <label className="block text-xs text-zinc-400 mb-1">Nome do Preset *</label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Ex: Jurídico, Alta Performance..."
                            className="w-full px-3 py-2 bg-[#111] border border-[#333] rounded-lg text-sm text-white focus:border-blue-500 focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="block text-xs text-zinc-400 mb-1">Descrição (opcional)</label>
                        <input
                            type="text"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Breve descrição do preset..."
                            className="w-full px-3 py-2 bg-[#111] border border-[#333] rounded-lg text-sm text-white focus:border-blue-500 focus:outline-none"
                        />
                    </div>

                    {error && (
                        <p className="text-xs text-red-400">{error}</p>
                    )}

                    <div className="flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={() => setIsExpanded(false)}
                            className="px-3 py-1.5 text-sm text-zinc-400 hover:text-white transition-colors"
                        >
                            Cancelar
                        </button>
                        <button
                            type="button"
                            onClick={handleSave}
                            disabled={isSaving || !name.trim()}
                            className="px-4 py-1.5 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                        >
                            {isSaving ? (
                                <>
                                    <Icons.Spinner className="h-3 w-3 animate-spin" />
                                    Salvando...
                                </>
                            ) : (
                                'Criar Preset'
                            )}
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}

export function CustomConfigForm({
    config,
    formData,
    isEditing,
    validationErrors,
    updateFormField,
    onExpertMode,
    onSaveAsPreset
}: CustomConfigFormProps) {
    const { createPreset } = usePresets()

    const handleSaveAsPreset = async (name: string, description: string): Promise<boolean> => {
        // Gerar ID a partir do nome (slug)
        const id = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')

        const preset = await createPreset({
            id,
            name,
            description,
            model_name: formData.model_name || config.model_name,
            generation_config: {
                temperature: formData.generation_config?.temperature ?? config.generation_config?.temperature,
                max_output_tokens: formData.generation_config?.max_output_tokens ?? config.generation_config?.max_output_tokens,
                top_p: formData.generation_config?.top_p ?? config.generation_config?.top_p,
                top_k: formData.generation_config?.top_k ?? config.generation_config?.top_k,
                thinking_budget: formData.thinking_budget ?? config.thinking_budget,
            },
            rag_retrieval_top_k: formData.rag_retrieval_top_k ?? config.rag_retrieval_top_k,
            max_history_length: formData.max_history_length ?? config.max_history_length,
        })

        return preset !== null
    }

    return (
        <div className="space-y-6">
            {/* Model Selector */}
            <div>
                <label className="block text-sm font-medium text-zinc-300 mb-1">
                    🤖 {CONFIG_LABELS.model_name}
                </label>
                <p className="text-xs text-zinc-500 mb-2">{CONFIG_DESCRIPTIONS.model_name}</p>
                <ModelSelector
                    value={isEditing ? (formData.model_name || config.model_name) : config.model_name}
                    isEditing={isEditing}
                    onChange={(v) => updateFormField('model_name', v)}
                />
            </div>

            {/* Separador */}
            <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-[#333]" />
                <span className="text-[10px] text-zinc-500 uppercase tracking-wider">Parâmetros de Geração</span>
                <div className="flex-1 h-px bg-[#333]" />
            </div>

            {/* Grid de sliders */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <SliderField
                    label={CONFIG_LABELS.temperature}
                    description={CONFIG_DESCRIPTIONS.temperature}
                    value={isEditing ? formData.generation_config?.temperature : config.generation_config?.temperature}
                    isEditing={isEditing}
                    range={CONFIG_RANGES.temperature}
                    error={validationErrors.temperature}
                    onChange={(v) => updateFormField('generation_config.temperature', v)}
                    isFloat
                    leftLabel="Preciso"
                    rightLabel="Criativo"
                />

                <SliderField
                    label={CONFIG_LABELS.max_output_tokens}
                    description={CONFIG_DESCRIPTIONS.max_output_tokens}
                    value={isEditing ? formData.generation_config?.max_output_tokens : config.generation_config?.max_output_tokens}
                    isEditing={isEditing}
                    range={CONFIG_RANGES.max_output_tokens}
                    error={validationErrors.max_output_tokens}
                    onChange={(v) => updateFormField('generation_config.max_output_tokens', v)}
                    leftLabel="Curto"
                    rightLabel="Longo"
                />

                <SliderField
                    label={CONFIG_LABELS.rag_retrieval_top_k}
                    description={CONFIG_DESCRIPTIONS.rag_retrieval_top_k}
                    value={isEditing ? formData.rag_retrieval_top_k : config.rag_retrieval_top_k}
                    isEditing={isEditing}
                    range={CONFIG_RANGES.rag_retrieval_top_k}
                    error={validationErrors.rag_retrieval_top_k}
                    onChange={(v) => updateFormField('rag_retrieval_top_k', v)}
                    leftLabel="Poucos docs"
                    rightLabel="Muitos docs"
                />

                {/* Thinking - condicional baseado no modelo */}
                {(() => {
                    const currentModel = isEditing ? (formData.model_name || config.model_name) : config.model_name
                    const isGemini3 = currentModel.includes('3') || currentModel.includes('thinking')

                    if (isGemini3) {
                        // Gemini 3.x usa thinking_level (string)
                        return (
                            <div className="flex flex-col">
                                <div className="flex items-center justify-between mb-1">
                                    <label className="block text-sm font-medium text-zinc-300">
                                        🧠 Nível de Raciocínio
                                    </label>
                                    <div className="flex items-center gap-2">
                                        <Tooltip content="Controla a profundidade do raciocínio do modelo. Para Gemini 3+." />
                                    </div>
                                </div>
                                {isEditing ? (
                                    <div className="flex gap-2">
                                        {['low', 'medium', 'high'].map((level) => (
                                            <button
                                                key={level}
                                                type="button"
                                                onClick={() => updateFormField('thinking_level', level)}
                                                className={cn(
                                                    "flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-all",
                                                    (formData as any).thinking_level === level
                                                        ? "bg-blue-600 text-white"
                                                        : "bg-[#1A1A1A] border border-[#333] text-zinc-400 hover:border-blue-500"
                                                )}
                                            >
                                                {level === 'low' ? '⚡ Rápido' : level === 'medium' ? '⚖️ Médio' : '🧠 Profundo'}
                                            </button>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="px-3 py-2 bg-[#1A1A1A] border border-[#333] rounded-lg text-sm text-white">
                                        {(config as any).thinking_level || 'medium'}
                                    </div>
                                )}
                            </div>
                        )
                    }

                    // Gemini 2.5 usa thinking_budget (número)
                    return (
                        <SliderField
                            label={CONFIG_LABELS.thinking_budget}
                            description={CONFIG_DESCRIPTIONS.thinking_budget}
                            value={isEditing ? formData.thinking_budget : config.thinking_budget}
                            isEditing={isEditing}
                            range={CONFIG_RANGES.thinking_budget}
                            error={validationErrors.thinking_budget}
                            onChange={(v) => updateFormField('thinking_budget', v)}
                            leftLabel="Rápido"
                            rightLabel="Profundo"
                        />
                    )
                })()}

                <SliderField
                    label={CONFIG_LABELS.max_history_length}
                    description={CONFIG_DESCRIPTIONS.max_history_length}
                    value={isEditing ? formData.max_history_length : config.max_history_length}
                    isEditing={isEditing}
                    range={CONFIG_RANGES.max_history_length}
                    error={validationErrors.max_history_length}
                    onChange={(v) => updateFormField('max_history_length', v)}
                    leftLabel="Pouca memória"
                    rightLabel="Muita memória"
                />

                <SliderField
                    label={CONFIG_LABELS.timeout_seconds}
                    description={CONFIG_DESCRIPTIONS.timeout_seconds}
                    value={isEditing ? formData.timeout_seconds : config.timeout_seconds}
                    isEditing={isEditing}
                    range={CONFIG_RANGES.timeout_seconds}
                    error={validationErrors.timeout_seconds}
                    onChange={(v) => updateFormField('timeout_seconds', v)}
                    leftLabel="10s"
                    rightLabel="300s"
                />
            </div>

            {/* Salvar como Preset (apenas quando editando) */}
            {isEditing && (
                <SaveAsPresetSection onSave={onSaveAsPreset || handleSaveAsPreset} />
            )}

            {/* Link para Expert Mode */}
            <div className="pt-4 border-t border-[#333]">
                <button
                    type="button"
                    onClick={onExpertMode}
                    className="text-sm text-zinc-400 hover:text-blue-400 transition-colors flex items-center gap-1.5"
                >
                    <Icons.Code className="h-3.5 w-3.5" />
                    Modo Expert (JSON)...
                </button>
            </div>
        </div>
    )
}

export { SliderField, ModelSelector, Tooltip }
