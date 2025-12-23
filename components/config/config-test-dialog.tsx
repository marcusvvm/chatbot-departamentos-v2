/**
 * Dialog para testar configuração antes de salvar
 * Permite enviar uma pergunta de teste e ver a resposta com a config atual
 */

'use client'

import React, { useState } from 'react'
import { Icons } from '@/components/ui/icons'
import { apiClient } from '@/lib/api-client'
import { cn } from '@/lib/utils'

interface ConfigTestDialogProps {
    corpusId: string
    isOpen: boolean
    onClose: () => void
}

/**
 * Dialog modal para testar configuração com uma pergunta real
 */
export function ConfigTestDialog({ corpusId, isOpen, onClose }: ConfigTestDialogProps) {
    const [testQuestion, setTestQuestion] = useState('')
    const [testResponse, setTestResponse] = useState<string | null>(null)
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const handleTest = async () => {
        if (!testQuestion.trim()) return

        setIsLoading(true)
        setError(null)
        setTestResponse(null)

        try {
            // Fazer chamada à API de chat
            const result = await apiClient.chat(testQuestion, [], corpusId)
            setTestResponse(result.response)
        } catch (err) {
            setError((err as Error).message || 'Erro ao testar configuração')
        } finally {
            setIsLoading(false)
        }
    }

    const handleClose = () => {
        setTestQuestion('')
        setTestResponse(null)
        setError(null)
        onClose()
    }

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-[2px] animate-in fade-in duration-200">
            <div className="absolute inset-0" onClick={handleClose} />

            <div className="relative w-full max-w-lg bg-[#1E1E1E] border border-[#333] rounded-xl shadow-2xl animate-in zoom-in-95 max-h-[500px] flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-3 border-b border-[#333] shrink-0">
                    <h3 className="text-base font-semibold text-white">Testar Configuração</h3>
                    <button
                        onClick={handleClose}
                        className="p-1 hover:bg-[#333] rounded transition-colors text-zinc-400 hover:text-white"
                    >
                        <Icons.X className="h-4 w-4" />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-hidden flex flex-col p-4 gap-3">
                    {/* Input de pergunta */}
                    <div className="flex gap-2 shrink-0">
                        <input
                            type="text"
                            value={testQuestion}
                            onChange={(e) => setTestQuestion(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleTest()}
                            placeholder="Digite uma pergunta..."
                            className="flex-1 px-3 py-2 bg-[#111] border border-[#333] rounded-lg text-sm text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                            disabled={isLoading}
                        />
                        <button
                            onClick={handleTest}
                            disabled={isLoading || !testQuestion.trim()}
                            className={cn(
                                "px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 shrink-0",
                                isLoading || !testQuestion.trim()
                                    ? "bg-zinc-800 text-zinc-500 cursor-not-allowed"
                                    : "bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                            )}
                        >
                            {isLoading ? (
                                <Icons.Spinner className="h-4 w-4 animate-spin" />
                            ) : (
                                <Icons.Send className="h-4 w-4" />
                            )}
                            {isLoading ? 'Testando...' : 'Enviar'}
                        </button>
                    </div>

                    {/* Área de resposta - sempre visível, scroll interno */}
                    <div className={cn(
                        "flex-1 min-h-0 p-3 rounded-lg border overflow-y-auto",
                        error
                            ? "bg-red-500/5 border-red-500/20"
                            : "bg-[#111] border-[#333]"
                    )}>
                        {!testResponse && !error && !isLoading && (
                            <div className="flex items-center justify-center h-full text-zinc-500 text-sm">
                                A resposta aparecerá aqui
                            </div>
                        )}

                        {isLoading && (
                            <div className="flex items-center gap-2 text-zinc-500 text-sm">
                                <Icons.Spinner className="h-4 w-4 animate-spin" />
                                <span>Gerando resposta...</span>
                            </div>
                        )}

                        {error && (
                            <div className="flex items-start gap-2 text-red-400 text-sm">
                                <Icons.AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                                <span>{error}</span>
                            </div>
                        )}

                        {testResponse && !isLoading && (
                            <div className="text-sm text-zinc-300 whitespace-pre-wrap">
                                {testResponse}
                            </div>
                        )}
                    </div>
                </div>

                {/* Footer */}
                <div className="flex justify-end px-5 py-3 border-t border-[#333] shrink-0">
                    <button
                        onClick={handleClose}
                        className="px-4 py-1.5 text-sm font-medium text-zinc-400 hover:text-white hover:bg-[#333] rounded-md transition-colors"
                    >
                        Fechar
                    </button>
                </div>
            </div>
        </div>
    )
}

/**
 * Botão simples para abrir o dialog de teste
 */
interface ConfigTestButtonProps {
    onClick: () => void
    disabled?: boolean
}

export function ConfigTestButton({ onClick, disabled }: ConfigTestButtonProps) {
    return (
        <button
            onClick={onClick}
            disabled={disabled}
            className={cn(
                "flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                disabled
                    ? "bg-zinc-800 text-zinc-500 cursor-not-allowed"
                    : "bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
            )}
        >
            <Icons.Bot className="h-4 w-4" />
            Testar
        </button>
    )
}
