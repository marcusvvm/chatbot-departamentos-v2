/**
 * Componentes para importar e exportar configurações em JSON
 * Permite backup/restore e transferência entre departamentos
 */

'use client'

import React, { useRef, useState } from 'react'
import { Icons } from '@/components/ui/icons'
import { validateConfigUpdate } from '@/lib/config/validators'
import type { CorpusConfigUpdate, CorpusConfig } from '@/lib/types'
import { cn } from '@/lib/utils'

interface ConfigImportExportProps {
    currentConfig: CorpusConfig | null
    corpusName?: string
    onImport: (config: CorpusConfigUpdate) => void
    disabled?: boolean
}

/**
 * Componente para exportar e importar configurações de departamento em JSON
 */
export function ConfigImportExport({
    currentConfig,
    corpusName,
    onImport,
    disabled = false
}: ConfigImportExportProps) {
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [importError, setImportError] = useState<string | null>(null)
    const [importSuccess, setImportSuccess] = useState(false)

    /**
     * Exporta a configuração atual como arquivo JSON
     */
    const handleExport = () => {
        if (!currentConfig) return

        // Extrair apenas campos editáveis (não incluir campos fixos)
        const exportData: CorpusConfigUpdate = {
            system_instruction: currentConfig.system_instruction,
            model_name: currentConfig.model_name,
            generation_config: {
                temperature: currentConfig.generation_config?.temperature,
                top_p: currentConfig.generation_config?.top_p,
                top_k: currentConfig.generation_config?.top_k,
                max_output_tokens: currentConfig.generation_config?.max_output_tokens,
                configuracao_extra: currentConfig.generation_config?.configuracao_extra,
            },
            rag_retrieval_top_k: currentConfig.rag_retrieval_top_k,
            timeout_seconds: currentConfig.timeout_seconds,
            max_history_length: currentConfig.max_history_length,
            agentic_config: {
                thinking_level: currentConfig.agentic_config?.thinking_level,
                include_thoughts: currentConfig.agentic_config?.include_thoughts,
                enable_google_search: currentConfig.agentic_config?.enable_google_search,
            },
        }

        // Criar arquivo JSON
        const jsonString = JSON.stringify(exportData, null, 2)
        const blob = new Blob([jsonString], { type: 'application/json' })
        const url = URL.createObjectURL(blob)

        // Gerar nome do arquivo
        const filename = corpusName
            ? `config-${corpusName.toLowerCase().replace(/\s+/g, '-')}-${new Date().toISOString().split('T')[0]}.json`
            : `config-departamento-${new Date().toISOString().split('T')[0]}.json`

        // Trigger download
        const link = document.createElement('a')
        link.href = url
        link.download = filename
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        URL.revokeObjectURL(url)
    }

    /**
     * Processa o arquivo JSON importado
     */
    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]
        if (!file) return

        setImportError(null)
        setImportSuccess(false)

        try {
            // Ler arquivo
            const text = await file.text()

            // Parse JSON
            let parsedConfig: CorpusConfigUpdate
            try {
                parsedConfig = JSON.parse(text)
            } catch {
                throw new Error('Arquivo JSON inválido. Verifique a sintaxe.')
            }

            // Validar estrutura básica
            if (typeof parsedConfig !== 'object' || parsedConfig === null) {
                throw new Error('O arquivo deve conter um objeto JSON.')
            }

            // Validar usando nossos validadores
            const validation = validateConfigUpdate(parsedConfig)
            if (!validation.valid) {
                const errorMessages = validation.errors.map(e => `${e.field}: ${e.message}`).join('; ')
                throw new Error(`Configuração inválida: ${errorMessages}`)
            }

            // Sucesso - chamar callback
            onImport(parsedConfig)
            setImportSuccess(true)

            // Limpar input e sucesso após 3 segundos
            setTimeout(() => {
                setImportSuccess(false)
                if (fileInputRef.current) {
                    fileInputRef.current.value = ''
                }
            }, 3000)

        } catch (error) {
            setImportError((error as Error).message)
            if (fileInputRef.current) {
                fileInputRef.current.value = ''
            }
        }
    }

    return (
        <div className="border-t border-[#333] pt-4 mt-4">
            <div className="flex items-center justify-between mb-3">
                <div>
                    <h4 className="text-sm font-medium text-zinc-300">Import/Export JSON</h4>
                    <p className="text-xs text-zinc-500">Backup ou transferência de configurações</p>
                </div>
            </div>

            <div className="flex gap-2">
                {/* Botão Exportar */}
                <button
                    onClick={handleExport}
                    disabled={disabled || !currentConfig}
                    className={cn(
                        "flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                        disabled || !currentConfig
                            ? "bg-zinc-800 text-zinc-500 cursor-not-allowed"
                            : "bg-zinc-700 text-white hover:bg-zinc-600 cursor-pointer"
                    )}
                >
                    <Icons.ArrowLeft className="h-4 w-4 rotate-90" />
                    Exportar
                </button>

                {/* Botão Importar */}
                <label
                    className={cn(
                        "flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                        disabled
                            ? "bg-zinc-800 text-zinc-500 cursor-not-allowed"
                            : "bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                    )}
                >
                    <Icons.ArrowLeft className="h-4 w-4 -rotate-90" />
                    Importar
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".json"
                        onChange={handleFileChange}
                        disabled={disabled}
                        className="hidden"
                    />
                </label>
            </div>

            {/* Mensagens de feedback */}
            {importError && (
                <div className="mt-3 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                    <p className="text-sm text-red-400">{importError}</p>
                </div>
            )}

            {importSuccess && (
                <div className="mt-3 p-3 bg-green-500/10 border border-green-500/20 rounded-lg">
                    <p className="text-sm text-green-400">✓ Configuração importada com sucesso. Clique em "Salvar" para aplicar.</p>
                </div>
            )}
        </div>
    )
}
