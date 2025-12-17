import React from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { cn } from "@/lib/utils"
import { Icons } from "@/components/ui/icons"
import { ChevronDown } from "lucide-react"
import { useProgressiveLoading } from "@/hooks/use-progressive-loading"

interface MessageBubbleProps {
    role: "user" | "agent"
    content: string
    errorDetails?: string
}

export function MessageBubble({ role, content, errorDetails }: MessageBubbleProps) {
    return (
        <div
            className={cn(
                "flex flex-col animate-in slide-in-from-bottom-2 duration-300",
                role === "user" ? "items-end" : "items-start",
            )}
        >
            {role === "agent" && (
                <div className="flex items-center gap-2 mb-2 ml-1">
                    <div className="h-6 w-6 rounded-full bg-app-hover border border-app-border flex items-center justify-center">
                        <Icons.Cpu className="h-3 w-3 text-app-text-muted" />
                    </div>
                    <span className="text-xs font-medium text-app-text-muted">Agente</span>
                </div>
            )}

            {role === "user" && (
                <div className="flex items-center gap-2 mb-2 mr-1 flex-row-reverse">
                    <div className="h-6 w-6 rounded-full bg-app-accent flex items-center justify-center text-[10px] text-white font-bold">
                        C
                    </div>
                    <span className="text-xs font-medium text-app-text-muted">Colaborador</span>
                </div>
            )}

            <div
                className={cn(
                    "max-w-[85%] rounded-2xl px-5 py-3 text-base leading-relaxed break-words",
                    role === "agent"
                        ? "bg-app-card border border-app-border text-app-text-main"
                        : "bg-app-accent/90 text-white",
                )}
            >
                <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                        h1: ({ node, ...props }) => <h1 className="text-2xl font-bold mb-4 mt-6 first:mt-0" {...props} />,
                        h2: ({ node, ...props }) => <h2 className="text-xl font-semibold mb-3 mt-5 first:mt-0" {...props} />,
                        h3: ({ node, ...props }) => <h3 className="text-lg font-medium mb-2 mt-4 first:mt-0" {...props} />,
                        p: ({ node, ...props }) => <p className="mb-4 last:mb-0" {...props} />,
                        ul: ({ node, ...props }) => <ul className="list-disc pl-6 mb-4 last:mb-0" {...props} />,
                        ol: ({ node, ...props }) => <ol className="list-decimal pl-6 mb-4 last:mb-0" {...props} />,
                        li: ({ node, ...props }) => <li className="mb-1" {...props} />,
                        a: ({ node, ...props }) => <a className="text-blue-400 hover:underline" target="_blank" rel="noopener noreferrer" {...props} />,
                        pre: ({ children, ...props }) => (
                            <pre className="bg-black/20 rounded-lg p-3 text-sm font-mono overflow-x-auto mt-3 mb-4 last:mb-0 [&>code]:bg-transparent [&>code]:p-0 [&>code]:rounded-none" {...props}>
                                {children}
                            </pre>
                        ),
                        code: ({ node, inline, className, children, ...props }: any) => {
                            return (
                                <code className="bg-black/20 rounded px-1 py-0.5 text-sm font-mono" {...props}>
                                    {children}
                                </code>
                            )
                        },
                        table: ({ node, ...props }) => (
                            <div className="my-4 w-full overflow-x-auto rounded-lg border border-white/10">
                                <table className="w-full text-sm" {...props} />
                            </div>
                        ),
                        thead: ({ node, ...props }) => <thead className="bg-white/5 text-white/90" {...props} />,
                        tbody: ({ node, ...props }) => <tbody className="divide-y divide-white/5" {...props} />,
                        tr: ({ node, ...props }) => <tr className="transition-colors hover:bg-white/5" {...props} />,
                        th: ({ node, ...props }) => <th className="px-4 py-3 text-left font-medium" {...props} />,
                        td: ({ node, ...props }) => <td className="px-4 py-3 text-white/80" {...props} />,
                        hr: ({ node, ...props }) => <hr className="my-6 border-t border-white/10" {...props} />,
                        input: ({ node, type, checked, ...props }: any) => {
                            if (type === 'checkbox') {
                                return (
                                    <input
                                        type="checkbox"
                                        checked={checked}
                                        disabled
                                        className="mr-2 h-4 w-4 rounded border-white/30 bg-transparent accent-app-accent"
                                        {...props}
                                    />
                                )
                            }
                            return <input {...props} />
                        },
                        blockquote: ({ node, ...props }) => (
                            <blockquote className="border-l-4 border-white/20 pl-4 my-4 text-white/70 italic" {...props} />
                        ),
                        img: ({ node, ...props }: any) => (
                            <img className="max-w-full h-auto rounded-lg my-4" loading="lazy" {...props} />
                        ),
                    }}
                >
                    {content}
                </ReactMarkdown>

                {errorDetails && (
                    <div className="mt-3 pt-3 border-t border-white/10">
                        <details className="group">
                            <summary className="text-xs font-medium cursor-pointer text-red-400 hover:text-red-300 flex items-center gap-1 select-none">
                                <span>Ver detalhes técnicos</span>
                                <ChevronDown className="w-3 h-3 transition-transform group-open:rotate-180" />
                            </summary>
                            <pre className="mt-2 p-2 bg-black/30 rounded text-[10px] font-mono whitespace-pre-wrap text-red-200/70 overflow-x-auto">
                                {errorDetails}
                            </pre>
                        </details>
                    </div>
                )}
            </div>
        </div>
    )
}

export function TypingBubble() {
    return (
        <div className="flex flex-col animate-in slide-in-from-bottom-2 duration-300 items-start">
            <div className="flex items-center gap-2 mb-2 ml-1">
                <div className="h-6 w-6 rounded-full bg-app-hover border border-app-border flex items-center justify-center">
                    <Icons.Cpu className="h-3 w-3 text-app-text-muted" />
                </div>
                <span className="text-xs font-medium text-app-text-muted">Agente</span>
            </div>
            <div className="bg-app-card border border-app-border text-app-text-main max-w-[85%] rounded-2xl px-5 py-4 text-base leading-relaxed flex items-center gap-1 h-[52px]">
                <span className="w-1.5 h-1.5 bg-zinc-500 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                <span className="w-1.5 h-1.5 bg-zinc-500 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                <span className="w-1.5 h-1.5 bg-zinc-500 rounded-full animate-bounce"></span>
            </div>
        </div>
    )
}


/**
 * Mensagens de loading progressivo que descrevem o processo RAG
 * em linguagem natural para usuários leigos
 */
const LOADING_MESSAGES = [
    "Processando sua solicitação...",
    "Buscando informações nos documentos...",
    "Analisando o conteúdo encontrado...",
    "Preparando a resposta..."
]

/**
 * Intervalos de tempo (em milissegundos) para cada transição de mensagem
 * 0s, 4s, 8s, 12s
 */
const LOADING_INTERVALS = [0, 4000, 8000, 12000]

/**
 * Componente de loading com mensagens progressivas
 * Descreve o processo RAG em linguagem natural para usuários leigos
 */
export function ProgressiveLoadingBubble() {
    const { currentMessage } = useProgressiveLoading({
        messages: LOADING_MESSAGES,
        intervals: LOADING_INTERVALS,
        isActive: true
    })

    return (
        <div className="flex flex-col animate-in slide-in-from-bottom-2 duration-300 items-start">
            <div className="flex items-center gap-2 mb-2 ml-1">
                <div className="h-6 w-6 rounded-full bg-app-hover border border-app-border flex items-center justify-center">
                    <Icons.Cpu className="h-3 w-3 text-app-text-muted" />
                </div>
                <span className="text-xs font-medium text-app-text-muted">Agente</span>
            </div>
            <div className="bg-app-card border border-app-border text-app-text-main max-w-[85%] rounded-2xl px-5 py-4 text-base leading-relaxed flex items-center gap-3">
                <Icons.Spinner className="h-4 w-4 animate-spin text-blue-400 shrink-0" />
                <span className="text-sm">{currentMessage}</span>
            </div>
        </div>
    )
}

