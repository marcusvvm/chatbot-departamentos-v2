/**
 * ConfigView - Orquestrador para os 3 níveis de configuração
 * 
 * Nível 1: Presets (90% dos usuários) - Seleção simples via radio buttons
 * Nível 2: Customização Guiada (8%) - Sliders e inputs numéricos
 * Nível 3: Expert Mode (2%) - Editor JSON direto (Fase 3)
 * 
 * System Instruction fica sempre visível acima dos níveis
 */

'use client'

import React, { useState, useEffect } from 'react'
import { Icons } from '@/components/ui/icons'
import { ConfigBadge } from './config-badge'
import { ConfigImportExport } from './config-import-export'
import { ConfigTestDialog, ConfigTestButton } from './config-test-dialog'
import { PresetSelector } from './preset-selector'
import { CustomConfigForm } from './custom-config-form'
import { ExpertJsonEditor } from './expert-json-editor'
import { useCorpusConfig } from '@/hooks/use-corpus-config'
import { useGlobalConfig } from '@/hooks/use-global-config'
import { usePresets } from '@/hooks/use-presets'
import { CONFIG_LABELS, CONFIG_DESCRIPTIONS, CONFIG_RANGES } from '@/lib/config/constants'
import { validateConfigUpdate } from '@/lib/config/validators'
import type { CorpusConfigUpdate, CorpusConfig, Preset } from '@/lib/types'
import { cn } from '@/lib/utils'

type ConfigLevel = 'presets' | 'custom' | 'expert'

interface ConfigViewProps {
    corpusId: string | null  // null = global config (read-only)
    corpusName?: string      // Nome do departamento para exibição
    onBack: () => void
}

/**
 * Componente de visualização e edição de configurações
 * Se corpusId for null, mostra configuração global (read-only)
 * Se corpusId for string, mostra configuração do corpus (editável com 3 níveis)
 */
export function ConfigView({ corpusId, corpusName, onBack }: ConfigViewProps) {
    const isGlobalView = corpusId === null

    // Estado do nível de configuração (apenas para corpus)
    const [configLevel, setConfigLevel] = useState<ConfigLevel>('presets')

    // Hooks de configuração
    const {
        config: corpusConfig,
        isLoading: corpusLoading,
        error: corpusError,
        isSaving,
        updateConfig,
        resetConfig,
        hasCustomConfig,
        refetch: refetchCorpusConfig
    } = useCorpusConfig(corpusId)

    const {
        config: globalConfig,
        isLoading: globalLoading,
        error: globalError
    } = useGlobalConfig()

    // Hook de presets para templates dinâmicos no Expert Mode
    const {
        presets: presetSummaries,
        isLoading: presetsLoading,
        getPresetDetails
    } = usePresets()

    // Estado para presets completos (com generation_config)
    const [fullPresets, setFullPresets] = React.useState<Preset[]>([])

    // Estado de edição (para Nível 2)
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
            const systemInstruction = isGlobalView
                ? (globalConfig?.defaults.default_persona || '')
                : ((config as CorpusConfig).system_instruction || globalConfig?.defaults.default_persona || '')

            setFormData({
                system_instruction: systemInstruction,
                model_name: config.model_name,
                generation_config: {
                    temperature: config.generation_config?.temperature,
                    max_output_tokens: config.generation_config?.max_output_tokens,
                    top_p: config.generation_config?.top_p,
                    top_k: config.generation_config?.top_k,
                },
                rag_retrieval_top_k: config.rag_retrieval_top_k,
                timeout_seconds: config.timeout_seconds,
                thinking_budget: config.thinking_budget,
                max_history_length: config.max_history_length,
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

    // Carregar detalhes completos dos presets quando entrar no Expert Mode
    useEffect(() => {
        if (configLevel === 'expert' && presetSummaries.length > 0 && fullPresets.length === 0) {
            const loadFullPresets = async () => {
                const details = await Promise.all(
                    presetSummaries.map(p => getPresetDetails(p.id))
                )
                setFullPresets(details.filter((p): p is Preset => p !== null))
            }
            loadFullPresets()
        }
    }, [configLevel, presetSummaries, fullPresets.length, getPresetDetails])

    const handleSave = async () => {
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
                setConfigLevel('presets')
            }
        }
    }

    const handleCancel = () => {
        setIsEditing(false)
        setFormData({})
        setValidationErrors({})
    }

    const handlePresetApplied = () => {
        refetchCorpusConfig()
        setSaveSuccess(true)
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
        } else {
            setFormData(prev => ({ ...prev, [field]: value }))
        }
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
                    <h3 className="text-lg font-semibold text-white flex items-center gap-3">
                        {isGlobalView ? 'Configuração Global' : 'Configuração do Departamento'}
                        {isEditing && Object.keys(formData).length > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-[10px] font-medium text-amber-400">
                                Não salvo
                            </span>
                        )}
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
                    <button
                        onClick={configLevel === 'presets' ? onBack : () => setConfigLevel('presets')}
                        className="p-1 hover:bg-[#333] rounded transition-colors"
                    >
                        <Icons.ChevronLeft className="h-5 w-5" />
                    </button>
                    <div>
                        <h3 className="text-lg font-semibold text-white">
                            {isGlobalView
                                ? 'Configuração Global'
                                : configLevel === 'presets'
                                    ? `Configuração: ${corpusName || 'Departamento'}`
                                    : configLevel === 'custom'
                                        ? 'Configuração Customizada'
                                        : 'Modo Expert (JSON)'
                            }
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

                {/* Botões de ação - aparecem em custom E expert */}
                {!isGlobalView && (configLevel === 'custom' || configLevel === 'expert') && (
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
                                        Resetar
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

                {/* Botões de ação no nível de presets */}
                {!isGlobalView && configLevel === 'presets' && (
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
                                <ConfigTestButton
                                    onClick={() => setShowTestDialog(true)}
                                    disabled={false}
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
                {/* System Instruction - SEMPRE VISÍVEL */}
                <div>
                    <label className="block text-sm font-medium text-zinc-300 mb-1">
                        📝 {CONFIG_LABELS.system_instruction}
                    </label>
                    <p className="text-xs text-zinc-500 mb-2">{CONFIG_DESCRIPTIONS.system_instruction}</p>
                    {(isEditing && (configLevel === 'custom' || configLevel === 'presets' || configLevel === 'expert')) ? (
                        <div>
                            <textarea
                                value={formData.system_instruction || ''}
                                onChange={(e) => updateFormField('system_instruction', e.target.value)}
                                className={cn(
                                    "w-full h-32 p-3 bg-[#1A1A1A] border rounded-lg text-sm text-zinc-300 resize-y focus:outline-none",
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
                        <div className="p-3 bg-[#1A1A1A] border border-[#333] rounded-lg text-sm text-zinc-300 whitespace-pre-wrap max-h-32 overflow-y-auto">
                            {isGlobalView
                                ? (globalConfig?.defaults.default_persona || 'Não definido')
                                : ((config as CorpusConfig).system_instruction || globalConfig?.defaults.default_persona || 'Não definido')
                            }
                        </div>
                    )}
                </div>

                {/* Separador visual */}
                <div className="h-px bg-[#333]" />

                {/* Conteúdo por nível */}
                {isGlobalView ? (
                    // Global View - mostra parâmetros em modo read-only
                    <GlobalConfigReadOnly config={config} globalConfig={globalConfig} />
                ) : configLevel === 'presets' ? (
                    // Nível 1: Presets
                    <PresetSelector
                        corpusId={corpusId!}
                        currentPresetId={undefined} // TODO: Backend não retorna preset ativo ainda
                        onPresetApplied={handlePresetApplied}
                        onCustomize={() => setConfigLevel('custom')}
                    />
                ) : configLevel === 'custom' ? (
                    // Nível 2: Customização Guiada
                    <CustomConfigForm
                        config={config as CorpusConfig}
                        formData={formData}
                        isEditing={isEditing}
                        validationErrors={validationErrors}
                        updateFormField={updateFormField}
                        onExpertMode={() => setConfigLevel('expert')}
                    />
                ) : (
                    // Nível 3: Expert Mode
                    <ExpertJsonEditor
                        currentConfig={{
                            generation_config: isEditing && formData.generation_config
                                ? formData.generation_config
                                : (config as CorpusConfig).generation_config,
                            model_name: isEditing && formData.model_name
                                ? formData.model_name
                                : (config as CorpusConfig).model_name
                        }}
                        onSave={async (generationConfig) => {
                            // Atualizar formData
                            setFormData(prev => ({
                                ...prev,
                                generation_config: generationConfig
                            }))
                            // Forçar modo edição se não estiver
                            if (!isEditing) setIsEditing(true)
                        }}
                        onBack={() => setConfigLevel('custom')}
                        isEditing={isEditing}
                        availablePresets={fullPresets}
                        presetsLoading={presetsLoading}
                    />
                )}

                {/* Import/Export - apenas para nível custom e corpus */}
                {!isGlobalView && configLevel === 'custom' && corpusConfig?.config && (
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

            {/* Dialog de teste */}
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
 * Componente para exibição read-only da configuração global
 */
function GlobalConfigReadOnly({ config, globalConfig }: { config: any; globalConfig: any }) {
    return (
        <div className="grid grid-cols-2 gap-x-6 gap-y-5">
            <ReadOnlyField
                label={CONFIG_LABELS.model_name}
                value={config.model_name}
            />
            <ReadOnlyField
                label={CONFIG_LABELS.rag_retrieval_top_k}
                value={config.rag_retrieval_top_k}
            />
            <ReadOnlyField
                label={CONFIG_LABELS.temperature}
                value={config.generation_config?.temperature?.toFixed(1)}
            />
            <ReadOnlyField
                label={CONFIG_LABELS.max_output_tokens}
                value={config.generation_config?.max_output_tokens?.toLocaleString()}
            />
            <ReadOnlyField
                label={CONFIG_LABELS.max_history_length}
                value={config.max_history_length}
            />
        </div>
    )
}

function ReadOnlyField({ label, value }: { label: string; value: any }) {
    return (
        <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">{label}</label>
            <div className="px-3 py-2 bg-[#1A1A1A] border border-[#333] rounded-lg text-sm text-white">
                {value ?? 'N/A'}
            </div>
        </div>
    )
}
