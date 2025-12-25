/**
 * Componente principal para visualização e edição de configurações
 * Usado tanto para configuração global quanto por departamento (corpus)
 */

'use client'

import React, { useState, useEffect } from 'react'
import { Icons } from '@/components/ui/icons'
import { ConfigBadge } from './config-badge'
import { ConfigImportExport } from './config-import-export'
import { ConfigTestDialog, ConfigTestButton } from './config-test-dialog'
import { useCorpusConfig } from '@/hooks/use-corpus-config'
import { useGlobalConfig } from '@/hooks/use-global-config'
import { CONFIG_LABELS, CONFIG_DESCRIPTIONS, CONFIG_RANGES, THINKING_LEVELS } from '@/lib/config/constants'
import { validateConfigUpdate } from '@/lib/config/validators'
import type { CorpusConfigUpdate, CorpusConfig } from '@/lib/types'
import { cn } from '@/lib/utils'

interface ConfigViewProps {
    corpusId: string | null  // null = global config (read-only)
    corpusName?: string      // Nome do departamento para exibição
    onBack: () => void
}

/**
 * Componente de visualização e edição de configurações
 * Se corpusId for null, mostra configuração global (read-only)
 * Se corpusId for string, mostra configuração do corpus (editável)
 */
export function ConfigView({ corpusId, corpusName, onBack }: ConfigViewProps) {
    const isGlobalView = corpusId === null

    // Hooks de configuração
    const {
        config: corpusConfig,
        isLoading: corpusLoading,
        error: corpusError,
        isSaving,
        updateConfig,
        resetConfig,
        hasCustomConfig
    } = useCorpusConfig(corpusId)

    const {
        config: globalConfig,
        isLoading: globalLoading,
        error: globalError
    } = useGlobalConfig()

    // Estado de edição
    const [isEditing, setIsEditing] = useState(false)
    const [formData, setFormData] = useState<CorpusConfigUpdate>({})
    const [validationErrors, setValidationErrors] = useState<Record<string, string>>({})
    const [saveSuccess, setSaveSuccess] = useState(false)
    const [showTestDialog, setShowTestDialog] = useState(false)

    // Dados de exibição
    const isLoading = isGlobalView ? globalLoading : (corpusLoading || globalLoading)
    const error = isGlobalView ? globalError : (corpusError || globalError)
    const config = isGlobalView ? globalConfig?.defaults : corpusConfig?.config

    // Inicializar form com valores atuais ao entrar em modo de edição
    useEffect(() => {
        if (isEditing && config) {
            // Para corpus, usamos system_instruction diretamente
            // Para global, usamos default_persona
            const systemInstruction = isGlobalView
                ? (globalConfig?.defaults.default_persona || '')
                : ((config as any).system_instruction || globalConfig?.defaults.default_persona || '')

            setFormData({
                model_name: config.model_name,
                system_instruction: systemInstruction,
                generation_config: {
                    temperature: config.generation_config?.temperature,
                    max_output_tokens: config.generation_config?.max_output_tokens,
                    top_p: config.generation_config?.top_p,
                    top_k: config.generation_config?.top_k,
                },
                rag_retrieval_top_k: config.rag_retrieval_top_k,
                timeout_seconds: config.timeout_seconds,
                max_history_length: config.max_history_length,
                agentic_config: {
                    thinking_level: config.agentic_config?.thinking_level,
                    include_thoughts: config.agentic_config?.include_thoughts,
                    enable_google_search: config.agentic_config?.enable_google_search,
                },
            })
            setValidationErrors({})
        }
    }, [isEditing, config, isGlobalView, globalConfig])

    // Reset estado de sucesso após 3 segundos
    useEffect(() => {
        if (saveSuccess) {
            const timer = setTimeout(() => setSaveSuccess(false), 3000)
            return () => clearTimeout(timer)
        }
    }, [saveSuccess])

    const handleSave = async () => {
        // Validar antes de salvar
        const validation = validateConfigUpdate(formData)
        if (!validation.valid) {
            const errors: Record<string, string> = {}
            validation.errors.forEach(e => { errors[e.field] = e.message })
            setValidationErrors(errors)
            return
        }

        const success = await updateConfig(formData)
        if (success) {
            setIsEditing(false)
            setSaveSuccess(true)
        }
    }

    const handleReset = async () => {
        if (window.confirm('Tem certeza que deseja resetar para a configuração padrão? Todas as personalizações serão removidas.')) {
            const success = await resetConfig()
            if (success) {
                setIsEditing(false)
                setSaveSuccess(true)
            }
        }
    }

    const handleCancel = () => {
        setIsEditing(false)
        setFormData({})
        setValidationErrors({})
    }

    const updateFormField = (field: string, value: unknown) => {
        if (field.startsWith('generation_config.')) {
            const subField = field.split('.')[1]
            setFormData(prev => ({
                ...prev,
                generation_config: {
                    ...prev.generation_config,
                    [subField]: value
                }
            }))
        } else if (field.startsWith('agentic_config.')) {
            const subField = field.split('.')[1]
            setFormData(prev => ({
                ...prev,
                agentic_config: {
                    ...prev.agentic_config,
                    [subField]: value
                }
            }))
        } else {
            setFormData(prev => ({ ...prev, [field]: value }))
        }
        // Limpar erro ao editar
        if (validationErrors[field.split('.').pop()!]) {
            setValidationErrors(prev => {
                const next = { ...prev }
                delete next[field.split('.').pop()!]
                return next
            })
        }
    }

    // Renderizar estado de loading
    if (isLoading) {
        return (
            <div className="flex flex-col h-full">
                <div className="flex items-center gap-3 px-6 py-4 border-b border-[#333]">
                    <button onClick={onBack} className="p-1 hover:bg-[#333] rounded transition-colors">
                        <Icons.ChevronLeft className="h-5 w-5" />
                    </button>
                    <h3 className="text-lg font-semibold text-white">
                        {isGlobalView ? 'Configuração Global' : 'Configuração do Departamento'}
                    </h3>
                </div>
                <div className="flex-1 flex items-center justify-center">
                    <Icons.Spinner className="h-6 w-6 animate-spin text-zinc-500" />
                </div>
            </div>
        )
    }

    // Renderizar estado de erro
    if (error || !config) {
        return (
            <div className="flex flex-col h-full">
                <div className="flex items-center gap-3 px-6 py-4 border-b border-[#333]">
                    <button onClick={onBack} className="p-1 hover:bg-[#333] rounded transition-colors">
                        <Icons.ChevronLeft className="h-5 w-5" />
                    </button>
                    <h3 className="text-lg font-semibold text-white">Erro</h3>
                </div>
                <div className="flex-1 flex flex-col items-center justify-center gap-4 p-6">
                    <Icons.AlertTriangle className="h-10 w-10 text-red-400" />
                    <p className="text-zinc-400 text-center">
                        {error?.message || 'Não foi possível carregar a configuração'}
                    </p>
                    <button
                        onClick={onBack}
                        className="px-4 py-2 bg-zinc-700 text-white rounded-md hover:bg-zinc-600 transition-colors"
                    >
                        Voltar
                    </button>
                </div>
            </div>
        )
    }

    return (
        <div className="flex flex-col h-full">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#333]">
                <div className="flex items-center gap-3">
                    <button onClick={onBack} className="p-1 hover:bg-[#333] rounded transition-colors">
                        <Icons.ChevronLeft className="h-5 w-5" />
                    </button>
                    <div>
                        <h3 className="text-lg font-semibold text-white">
                            {isGlobalView ? 'Configuração Global' : `Configuração: ${corpusName || 'Departamento'}`}
                        </h3>
                        {!isGlobalView && (
                            <div className="flex items-center gap-2 mt-1">
                                <ConfigBadge hasCustomConfig={hasCustomConfig} />
                                {saveSuccess && (
                                    <span className="text-xs text-green-400">✓ Salvo com sucesso</span>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Botões de ação (apenas para corpus, não global) */}
                {!isGlobalView && (
                    <div className="flex items-center gap-2">
                        {isEditing ? (
                            <>
                                <button
                                    onClick={handleCancel}
                                    className="px-3 py-1.5 text-sm text-zinc-400 hover:text-white transition-colors"
                                    disabled={isSaving}
                                >
                                    Cancelar
                                </button>
                                <button
                                    onClick={handleSave}
                                    disabled={isSaving}
                                    className="px-4 py-1.5 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                                >
                                    {isSaving ? (
                                        <>
                                            <Icons.Spinner className="h-3 w-3 animate-spin" />
                                            Salvando...
                                        </>
                                    ) : (
                                        'Salvar'
                                    )}
                                </button>
                            </>
                        ) : (
                            <>
                                {hasCustomConfig && (
                                    <button
                                        onClick={handleReset}
                                        className="px-3 py-1.5 text-sm text-zinc-400 hover:text-red-400 transition-colors"
                                    >
                                        Resetar para Padrão
                                    </button>
                                )}
                                <ConfigTestButton
                                    onClick={() => setShowTestDialog(true)}
                                    disabled={isSaving}
                                />
                                <button
                                    onClick={() => setIsEditing(true)}
                                    className="px-4 py-1.5 text-sm bg-zinc-700 text-white rounded-md hover:bg-zinc-600 transition-colors flex items-center gap-2"
                                >
                                    <Icons.Edit className="h-3.5 w-3.5" />
                                    Editar
                                </button>
                            </>
                        )}
                    </div>
                )}
            </div>

            {/* Descrição para global */}
            {isGlobalView && (
                <div className="px-6 py-3 bg-zinc-800/50 border-b border-[#333]">
                    <p className="text-xs text-zinc-400">
                        Configurações padrão aplicadas a todos os departamentos que não possuem configuração personalizada.
                        <span className="text-zinc-500 ml-1">(Somente leitura)</span>
                    </p>
                </div>
            )}

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* System Instruction */}
                <div>
                    <label className="block text-sm font-medium text-zinc-300 mb-2">
                        {CONFIG_LABELS.system_instruction}
                    </label>
                    <p className="text-xs text-zinc-500 mb-2">{CONFIG_DESCRIPTIONS.system_instruction}</p>
                    {isEditing ? (
                        <div>
                            <textarea
                                value={formData.system_instruction || ''}
                                onChange={(e) => updateFormField('system_instruction', e.target.value)}
                                className={cn(
                                    "w-full h-40 p-3 bg-[#1A1A1A] border rounded-lg text-sm text-zinc-300 resize-y",
                                    validationErrors.system_instruction
                                        ? "border-red-500/50 focus:border-red-500"
                                        : "border-[#333] focus:border-blue-500"
                                )}
                                placeholder="Defina a persona do assistente..."
                            />
                            {validationErrors.system_instruction && (
                                <p className="text-xs text-red-400 mt-1">{validationErrors.system_instruction}</p>
                            )}
                            <p className="text-xs text-zinc-500 mt-1">
                                {(formData.system_instruction?.length || 0).toLocaleString()} / {CONFIG_RANGES.system_instruction.max.toLocaleString()} caracteres
                            </p>
                        </div>
                    ) : (
                        <div className="p-3 bg-[#1A1A1A] border border-[#333] rounded-lg text-sm text-zinc-300 whitespace-pre-wrap max-h-48 overflow-y-auto">
                            {/* Para corpus usa system_instruction, para global usa default_persona */}
                            {isGlobalView
                                ? (globalConfig?.defaults.default_persona || 'Não definido')
                                : ((config as any).system_instruction || globalConfig?.defaults.default_persona || 'Não definido')
                            }
                        </div>
                    )}
                </div>

                {/* Model Name */}
                <div>
                    <label className="block text-sm font-medium text-zinc-300 mb-2">
                        {CONFIG_LABELS.model_name}
                    </label>
                    <p className="text-xs text-zinc-500 mb-2">{CONFIG_DESCRIPTIONS.model_name}</p>
                    {isEditing ? (
                        <input
                            type="text"
                            value={formData.model_name || ''}
                            onChange={(e) => updateFormField('model_name', e.target.value)}
                            placeholder="gemini-2.5-pro"
                            className={cn(
                                "w-full px-3 py-2 bg-[#1A1A1A] border rounded-lg text-sm text-white",
                                "border-[#333] focus:border-blue-500"
                            )}
                        />
                    ) : (
                        <div className="px-3 py-2 bg-[#1A1A1A] border border-[#333] rounded-lg text-sm text-white">
                            {config.model_name || 'Não definido'}
                        </div>
                    )}
                </div>

                {/* Parâmetros de Geração do Modelo */}
                <div className="border-t border-[#333] pt-4 mt-4">
                    <h4 className="text-sm font-medium text-zinc-400 mb-3">Parâmetros de Geração</h4>
                    <div className="grid grid-cols-3 gap-4">
                        {/* Temperature */}
                        <ParameterField
                            label={CONFIG_LABELS.temperature}
                            description={CONFIG_DESCRIPTIONS.temperature}
                            value={isEditing ? formData.generation_config?.temperature : config.generation_config?.temperature}
                            isEditing={isEditing}
                            range={CONFIG_RANGES.temperature}
                            error={validationErrors.temperature}
                            onChange={(v) => updateFormField('generation_config.temperature', v)}
                            isFloat
                        />

                        {/* Max Output Tokens */}
                        <ParameterField
                            label={CONFIG_LABELS.max_output_tokens}
                            description={CONFIG_DESCRIPTIONS.max_output_tokens}
                            value={isEditing ? formData.generation_config?.max_output_tokens : config.generation_config?.max_output_tokens}
                            isEditing={isEditing}
                            range={CONFIG_RANGES.max_output_tokens}
                            error={validationErrors.max_output_tokens}
                            onChange={(v) => updateFormField('generation_config.max_output_tokens', v)}
                        />

                        {/* Thinking Level */}
                        <div>
                            <label className="block text-sm font-medium text-zinc-300 mb-1">
                                {CONFIG_LABELS.thinking_level}
                            </label>
                            <p className="text-[10px] text-zinc-500 mb-2 line-clamp-2">{CONFIG_DESCRIPTIONS.thinking_level}</p>
                            {isEditing ? (
                                <div className="flex gap-2">
                                    {THINKING_LEVELS.map(level => (
                                        <label
                                            key={level.value}
                                            className={cn(
                                                "flex-1 px-2 py-1.5 border rounded-lg cursor-pointer transition-colors text-center",
                                                formData.agentic_config?.thinking_level === level.value
                                                    ? "border-blue-500 bg-blue-500/10 text-blue-400"
                                                    : "border-[#333] hover:border-zinc-600 text-zinc-400"
                                            )}
                                        >
                                            <input
                                                type="radio"
                                                name="thinking_level"
                                                value={level.value}
                                                checked={formData.agentic_config?.thinking_level === level.value}
                                                onChange={(e) => updateFormField('agentic_config.thinking_level', e.target.value)}
                                                className="sr-only"
                                            />
                                            <span className="text-[10px] font-medium">{level.label}</span>
                                        </label>
                                    ))}
                                </div>
                            ) : (
                                <div className="px-3 py-2 bg-[#1A1A1A] border border-[#333] rounded-lg text-sm text-white">
                                    {THINKING_LEVELS.find(l => l.value === config.agentic_config?.thinking_level)?.label || 'HIGH (padrão)'}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Include Thoughts - checkbox full-width */}
                    <div className="mt-4">
                        <label className="block text-sm font-medium text-zinc-300 mb-1">
                            {CONFIG_LABELS.include_thoughts}
                        </label>
                        <p className="text-xs text-zinc-500 mb-2">
                            {CONFIG_DESCRIPTIONS.include_thoughts}
                        </p>
                        {isEditing ? (
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={formData.agentic_config?.include_thoughts ?? true}
                                    onChange={(e) => updateFormField('agentic_config.include_thoughts', e.target.checked)}
                                    className="w-4 h-4 rounded border-[#333] bg-[#1A1A1A] text-blue-600 focus:ring-blue-500"
                                />
                                <span className="text-sm text-zinc-400">Incluir thoughts no streaming</span>
                            </label>
                        ) : (
                            <div className="px-3 py-2 bg-[#1A1A1A] border border-[#333] rounded-lg text-sm text-white">
                                {config.agentic_config?.include_thoughts ?? true ? 'Habilitado' : 'Desabilitado'}
                            </div>
                        )}
                    </div>
                </div>

                {/* Parâmetros RAG, Timeout e Histórico */}
                <div className="border-t border-[#333] pt-4 mt-4">
                    <h4 className="text-sm font-medium text-zinc-400 mb-3">Parâmetros de RAG e Contexto</h4>
                    <div className="grid grid-cols-3 gap-4">
                        {/* RAG Top-K */}
                        <ParameterField
                            label={CONFIG_LABELS.rag_retrieval_top_k}
                            description={CONFIG_DESCRIPTIONS.rag_retrieval_top_k}
                            value={isEditing ? formData.rag_retrieval_top_k : config.rag_retrieval_top_k}
                            isEditing={isEditing}
                            range={CONFIG_RANGES.rag_retrieval_top_k}
                            error={validationErrors.rag_retrieval_top_k}
                            onChange={(v) => updateFormField('rag_retrieval_top_k', v)}
                        />

                        {/* Timeout */}
                        <ParameterField
                            label={CONFIG_LABELS.timeout_seconds}
                            description={CONFIG_DESCRIPTIONS.timeout_seconds}
                            value={isEditing ? formData.timeout_seconds : config.timeout_seconds}
                            isEditing={isEditing}
                            range={CONFIG_RANGES.timeout_seconds}
                            error={validationErrors.timeout_seconds}
                            onChange={(v) => updateFormField('timeout_seconds', v)}
                        />

                        {/* Max History Length */}
                        <ParameterField
                            label={CONFIG_LABELS.max_history_length}
                            description={CONFIG_DESCRIPTIONS.max_history_length}
                            value={isEditing ? formData.max_history_length : config.max_history_length}
                            isEditing={isEditing}
                            range={CONFIG_RANGES.max_history_length}
                            error={validationErrors.max_history_length}
                            onChange={(v) => updateFormField('max_history_length', v)}
                        />
                    </div>

                    {/* Enable Google Search - checkbox full-width */}
                    <div className="mt-4">
                        <label className="block text-sm font-medium text-zinc-300 mb-1">
                            {CONFIG_LABELS.enable_google_search}
                        </label>
                        <p className="text-xs text-zinc-500 mb-2">
                            {CONFIG_DESCRIPTIONS.enable_google_search}
                        </p>
                        {isEditing ? (
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={formData.agentic_config?.enable_google_search ?? false}
                                    onChange={(e) => updateFormField('agentic_config.enable_google_search', e.target.checked)}
                                    className="w-4 h-4 rounded border-[#333] bg-[#1A1A1A] text-blue-600 focus:ring-blue-500"
                                />
                                <span className="text-sm text-zinc-400">Usar Google Search além do RAG</span>
                            </label>
                        ) : (
                            <div className="px-3 py-2 bg-[#1A1A1A] border border-[#333] rounded-lg text-sm text-white">
                                {config.agentic_config?.enable_google_search ?? false ? 'Habilitado' : 'Desabilitado'}
                            </div>
                        )}
                    </div>
                </div>

                {/* Configuração Extra (apenas visualização se existir) */}
                {config.generation_config?.configuracao_extra &&
                    Object.keys(config.generation_config.configuracao_extra).length > 0 && (
                        <div className="border-t border-[#333] pt-4 mt-4">
                            <div className="flex items-center gap-2 mb-2">
                                <label className="text-sm font-medium text-zinc-400">
                                    Configuração Extra
                                </label>
                                <span className="text-xs text-zinc-500">(Edite via Import/Export JSON)</span>
                            </div>
                            <pre className="p-3 bg-[#1A1A1A] border border-[#333] rounded-lg text-xs text-zinc-400 overflow-x-auto">
                                {JSON.stringify(config.generation_config.configuracao_extra, null, 2)}
                            </pre>
                        </div>
                    )}

                {/* Import/Export - apenas para corpus, não global */}
                {!isGlobalView && corpusConfig?.config && (
                    <ConfigImportExport
                        currentConfig={corpusConfig.config}
                        corpusName={corpusName}
                        onImport={(importedConfig) => {
                            setFormData(prev => ({ ...prev, ...importedConfig }))
                            setIsEditing(true)
                        }}
                        disabled={isSaving}
                    />
                )}
            </div>

            {/* Dialog de teste - apenas para corpus */}
            {!isGlobalView && corpusId && (
                <ConfigTestDialog
                    corpusId={corpusId}
                    isOpen={showTestDialog}
                    onClose={() => setShowTestDialog(false)}
                />
            )}
        </div>
    )
}

/**
 * Componente auxiliar para campo de parâmetro numérico
 */
interface ParameterFieldProps {
    label: string
    description: string
    value: number | undefined
    isEditing: boolean
    range: { min: number; max: number; step?: number; default: number }
    error?: string
    onChange: (value: number) => void
    isFloat?: boolean
}

function ParameterField({
    label,
    description,
    value,
    isEditing,
    range,
    error,
    onChange,
    isFloat = false
}: ParameterFieldProps) {
    const displayValue = value ?? range.default

    return (
        <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1">
                {label}
            </label>
            <p className="text-[10px] text-zinc-500 mb-2 line-clamp-2">{description}</p>
            {isEditing ? (
                <div>
                    <input
                        type="number"
                        value={value ?? ''}
                        onChange={(e) => {
                            const val = isFloat ? parseFloat(e.target.value) : parseInt(e.target.value, 10)
                            if (!isNaN(val)) onChange(val)
                        }}
                        min={range.min}
                        max={range.max}
                        step={range.step || (isFloat ? 0.1 : 1)}
                        className={cn(
                            "w-full px-3 py-2 bg-[#1A1A1A] border rounded-lg text-sm text-white",
                            error
                                ? "border-red-500/50 focus:border-red-500"
                                : "border-[#333] focus:border-blue-500"
                        )}
                        placeholder={`Padrão: ${range.default}`}
                    />
                    {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
                    <p className="text-[10px] text-zinc-500 mt-1">
                        Range: {range.min} - {range.max.toLocaleString()}
                    </p>
                </div>
            ) : (
                <div className="px-3 py-2 bg-[#1A1A1A] border border-[#333] rounded-lg text-sm text-white">
                    {isFloat ? displayValue.toFixed(1) : displayValue.toLocaleString()}
                </div>
            )}
        </div>
    )
}
