/**
 * ExpertJsonEditor - Componente Nível 3 de configuração
 * Editor Monaco com syntax highlighting, templates dinâmicos e validação JSON
 * Para ~2% dos usuários técnicos que querem controle total
 */

'use client'

import React, { useState, useCallback, useEffect } from 'react'
import Editor from '@monaco-editor/react'
import { Icons } from '@/components/ui/icons'
import { cn } from '@/lib/utils'
import type { GenerationConfig, PresetSummary, Preset } from '@/lib/types'

interface ExpertJsonEditorProps {
    currentConfig: {
        generation_config?: GenerationConfig | Record<string, unknown>
        model_name?: string
    }
    onSave: (generationConfig: Record<string, unknown>) => void
    onBack: () => void
    isEditing: boolean
    /** Presets disponíveis para usar como templates (carregados da API) */
    availablePresets?: Preset[]
    /** Flag de loading dos presets */
    presetsLoading?: boolean
}

/**
 * Valida JSON e retorna resultado
 */
function validateJson(jsonString: string): { valid: boolean; error?: string; parsed?: Record<string, unknown> } {
    try {
        const parsed = JSON.parse(jsonString)
        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
            return { valid: false, error: 'JSON deve ser um objeto (não array ou primitivo)' }
        }
        return { valid: true, parsed }
    } catch (e) {
        const error = e as Error
        return { valid: false, error: error.message }
    }
}


export function ExpertJsonEditor({
    currentConfig,
    onSave,
    onBack,
    isEditing,
    availablePresets = [],
    presetsLoading = false
}: ExpertJsonEditorProps) {
    const [jsonContent, setJsonContent] = useState<string>(() => {
        return JSON.stringify(currentConfig.generation_config || {}, null, 2)
    })
    const [validationResult, setValidationResult] = useState<{ valid: boolean; error?: string }>({ valid: true })
    const [hasChanges, setHasChanges] = useState(false)

    // Validar JSON em tempo real
    useEffect(() => {
        const result = validateJson(jsonContent)
        setValidationResult({ valid: result.valid, error: result.error })
    }, [jsonContent])

    const handleEditorChange = useCallback((value: string | undefined) => {
        if (value !== undefined) {
            setJsonContent(value)
            setHasChanges(true)
        }
    }, [])

    const handleApplyTemplate = (preset: Preset) => {
        setJsonContent(JSON.stringify(preset.generation_config, null, 2))
        setHasChanges(true)
    }

    const handleSave = () => {
        const result = validateJson(jsonContent)
        if (result.valid && result.parsed) {
            onSave(result.parsed)
        }
    }

    const handleCopyToClipboard = async () => {
        try {
            await navigator.clipboard.writeText(jsonContent)
        } catch (e) {
            console.error('Falha ao copiar:', e)
        }
    }

    return (
        <div className="space-y-4">
            {/* Header com instruções */}
            <div className="flex items-center justify-between">
                <div>
                    <h4 className="text-sm font-medium text-zinc-300 flex items-center gap-2">
                        <Icons.Code className="h-4 w-4" />
                        Editor de generation_config (JSON)
                    </h4>
                    <p className="text-xs text-zinc-500 mt-1">
                        Edite diretamente o JSON de configuração. Parâmetros não reconhecidos são passados diretamente à API.
                    </p>
                </div>
                <button
                    onClick={handleCopyToClipboard}
                    className="p-2 text-zinc-400 hover:text-white hover:bg-[#333] rounded transition-colors"
                    title="Copiar JSON"
                >
                    <Icons.File className="h-4 w-4" />
                </button>
            </div>

            {/* Templates dinâmicos (carregados da API) */}
            <div className="space-y-2">
                <span className="text-[10px] text-zinc-500 uppercase tracking-wider">Templates Rápidos</span>
                {presetsLoading ? (
                    <div className="flex items-center gap-2 text-xs text-zinc-500">
                        <Icons.Spinner className="h-3 w-3 animate-spin" />
                        Carregando templates...
                    </div>
                ) : availablePresets.length === 0 ? (
                    <p className="text-xs text-zinc-500">Nenhum preset disponível como template</p>
                ) : (
                    <div className="flex flex-wrap gap-2">
                        {availablePresets.slice(0, 4).map((preset) => (
                            <button
                                key={preset.id}
                                onClick={() => handleApplyTemplate(preset)}
                                disabled={!isEditing}
                                title={preset.description}
                                className={cn(
                                    "px-3 py-1.5 text-xs rounded-md border transition-colors",
                                    isEditing
                                        ? "border-[#444] text-zinc-300 hover:border-blue-500 hover:text-blue-400 bg-[#1A1A1A]"
                                        : "border-[#333] text-zinc-500 cursor-not-allowed bg-[#111]"
                                )}
                            >
                                {preset.name}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Editor Monaco */}
            <div className={cn(
                "border rounded-lg overflow-hidden",
                validationResult.valid ? "border-[#333]" : "border-red-500/50"
            )}>
                <Editor
                    height="280px"
                    defaultLanguage="json"
                    value={jsonContent}
                    onChange={handleEditorChange}
                    theme="vs-dark"
                    options={{
                        readOnly: !isEditing,
                        minimap: { enabled: false },
                        fontSize: 13,
                        lineNumbers: 'on',
                        scrollBeyondLastLine: false,
                        wordWrap: 'on',
                        tabSize: 2,
                        formatOnPaste: true,
                        automaticLayout: true,
                        scrollbar: {
                            verticalScrollbarSize: 8,
                            horizontalScrollbarSize: 8
                        }
                    }}
                />
            </div>

            {/* Status de validação */}
            <div className={cn(
                "flex items-center gap-2 text-xs px-3 py-2 rounded-md",
                validationResult.valid
                    ? "bg-green-500/10 text-green-400"
                    : "bg-red-500/10 text-red-400"
            )}>
                {validationResult.valid ? (
                    <>
                        <Icons.Check className="h-3.5 w-3.5" />
                        JSON válido
                    </>
                ) : (
                    <>
                        <Icons.AlertTriangle className="h-3.5 w-3.5" />
                        {validationResult.error}
                    </>
                )}
            </div>

            {/* Nota sobre passthrough */}
            <div className="p-3 bg-amber-500/5 border border-amber-500/20 rounded-lg">
                <div className="flex items-start gap-2">
                    <Icons.AlertTriangle className="h-4 w-4 text-amber-400 mt-0.5 flex-shrink-0" />
                    <div className="text-xs text-amber-200/70">
                        <p className="font-medium text-amber-300 mb-1">Modo Passthrough</p>
                        <ul className="space-y-1 text-[11px]">
                            <li>• Configuração será validada pela API do Google</li>
                            <li>• Erros só aparecem ao usar o chat, não ao salvar</li>
                            <li>• Novos parâmetros do Gemini funcionam automaticamente</li>
                        </ul>
                    </div>
                </div>
            </div>

            {/* Ações */}
            {isEditing && (
                <div className="flex justify-between items-center pt-2">
                    <button
                        onClick={onBack}
                        className="text-sm text-zinc-400 hover:text-white transition-colors flex items-center gap-1.5"
                    >
                        <Icons.ChevronLeft className="h-4 w-4" />
                        Voltar para Customização
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={!validationResult.valid || !hasChanges}
                        className={cn(
                            "px-4 py-2 text-sm font-medium rounded-lg transition-colors flex items-center gap-2",
                            validationResult.valid && hasChanges
                                ? "bg-blue-600 text-white hover:bg-blue-700"
                                : "bg-zinc-700 text-zinc-400 cursor-not-allowed"
                        )}
                    >
                        Confirmar Edição JSON
                        <Icons.ChevronRight className="h-4 w-4" />
                    </button>
                </div>
            )}
        </div>
    )
}
