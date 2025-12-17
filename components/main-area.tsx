"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { Icons } from "@/components/ui/icons"
import { cn } from "@/lib/utils"
import { ChevronDown, Maximize2, Minimize2, Plus, Square } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import type { Department, ChatMessage } from "@/lib/types"
import { apiClient } from "@/lib/api-client"
import { MessageBubble, ProgressiveLoadingBubble } from "@/components/message-bubble"

type Message = {
  id: string
  role: "user" | "agent"
  content: string
  errorDetails?: string
}

interface MainAreaProps {
  departments: Department[]
  activeDepartment: Department | null
  onChangeDepartment: (dept: Department) => void
  onOpenSettings: (opts?: { tab?: "sources" | "admin" | "account"; createDepartment?: boolean }) => void
  isLoading?: boolean
}

export function MainArea({ departments, activeDepartment, onChangeDepartment, onOpenSettings, isLoading = false }: MainAreaProps) {
  const [hasStarted, setHasStarted] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [inputValue, setInputValue] = useState("")
  const [isExpanded, setIsExpanded] = useState(false)
  const [showExpandButton, setShowExpandButton] = useState(false)

  const [isGenerating, setIsGenerating] = useState(false)
  const abortControllerRef = useRef<AbortController | null>(null)

  const [isChangingDepartment, setIsChangingDepartment] = useState(false)

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputValue(e.target.value)

    const target = e.target
    target.style.height = "auto"

    const newHeight = Math.min(target.scrollHeight, 150)
    target.style.height = `${newHeight}px`

    setShowExpandButton(target.scrollHeight > 72)
  }

  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
      setIsGenerating(false)
    }
  }

  const handleSendMessage = async () => {
    if (!inputValue.trim() || !activeDepartment) return

    const userContent = inputValue.trim()

    // 1. Adicionar mensagem do usuário visualmente
    const newMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: userContent,
    }

    setMessages((prev) => [...prev, newMessage])
    setInputValue("")
    setIsExpanded(false)
    setShowExpandButton(false)
    setHasStarted(true)
    setIsGenerating(true)

    // Resetar altura do textarea
    if (textareaRef.current) {
      textareaRef.current.style.height = "56px"
    }

    // 2. Preparar histórico para API (limitado a 10 últimas mensagens)
    // Converter 'agent' -> 'model'
    const history: ChatMessage[] = messages.slice(-10).map(msg => ({
      role: msg.role === 'agent' ? 'model' : 'user',
      content: msg.content
    }))

    // 3. Criar AbortController
    const abortController = new AbortController()
    abortControllerRef.current = abortController

    try {
      // 4. Chamar API
      const { response } = await apiClient.chat(userContent, history, activeDepartment.corpus_id || activeDepartment.id, abortController.signal)

      // 5. Adicionar resposta do agente
      const agentResponse: Message = {
        id: (Date.now() + 1).toString(),
        role: "agent",
        content: response,
      }
      setMessages((prev) => [...prev, agentResponse])

    } catch (error: any) {
      if (error.name === 'AbortError') {
        console.log('Geração cancelada pelo usuário')
        // Opcional: Adicionar mensagem de sistema "Geração cancelada"
      } else {
        console.error('Erro no chat:', error)
        // Adicionar mensagem de erro visual
        const errorMsg: Message = {
          id: (Date.now() + 1).toString(),
          role: "agent",
          content: `❌ **Erro ao processar solicitação**\n\nNão foi possível obter uma resposta do agente.`,
          errorDetails: error.message || JSON.stringify(error, null, 2)
        }
        setMessages((prev) => [...prev, errorMsg])
      }
    } finally {
      setIsGenerating(false)
      abortControllerRef.current = null
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      if (isGenerating) return // Evitar envio duplo
      handleSendMessage()
    }
  }

  const handleDepartmentSelect = async (dept: Department) => {
    if (dept.id === activeDepartment?.id) return

    setIsChangingDepartment(true)

    // Call parent handler to update active department
    onChangeDepartment(dept)

    // We don't need to manually set isChangingDepartment to false here immediately
    // It will be handled by the effect or the prop update
    // But for safety, we can keep a small timeout or rely on isLoading

    // Let's rely on the prop + local state. 
    // When isLoading becomes true (from parent), we can turn off local isChangingDepartment
    // OR just OR them together.

    setTimeout(() => setIsChangingDepartment(false), 500)
  }

  useEffect(() => {
    if (messages.length > 0) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
    }
  }, [messages])

  useEffect(() => {
    textareaRef.current?.focus()
  }, [])

  // Reset chat when department changes
  useEffect(() => {
    // 1. Abort ongoing generation
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }

    // 2. Reset states
    setMessages([])
    setHasStarted(false)
    setInputValue("")
    setIsGenerating(false)
    setIsExpanded(false)
    setShowExpandButton(false)

    // 3. Focus input
    // Small timeout to ensure UI has updated
    setTimeout(() => {
      textareaRef.current?.focus()
    }, 100)
  }, [activeDepartment?.id])

  const activeDepartments = departments.filter((d) => d.status === "active")

  return (
    <main className="flex h-full flex-1 flex-col bg-[#000000] overflow-hidden relative">
      {(isChangingDepartment || isLoading) && (
        <div className="absolute inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center animate-in fade-in duration-200">
          <div className="flex flex-col items-center gap-4">
            <Icons.Spinner className="h-8 w-8 animate-spin text-white" />
            <div className="text-center">
              <p className="text-white font-medium text-lg">Carregando departamento...</p>
              <p className="text-zinc-400 text-sm mt-1">Preparando contexto e fontes de conhecimento</p>
            </div>
          </div>
        </div>
      )}

      <header className="flex h-16 items-center justify-between px-6 shrink-0 z-20 bg-black">
        <div className="flex items-center gap-3">
          <img src="/crea-icone.ico" alt="CREA-GO Logo" className="w-8 h-8 rounded-full object-cover" />
          <div className="flex flex-col justify-center">
            <span className="font-semibold text-white text-base leading-none mb-0.5">CREA-GO BIA</span>
            <span className="text-[11px] text-gray-500 leading-none">Departamentos</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {activeDepartments.length === 0 ? (
            <button
              onClick={() => onOpenSettings({ tab: "admin", createDepartment: true })}
              className="flex items-center gap-2 h-8 px-3 text-[13px] font-medium text-black bg-white rounded-md hover:bg-gray-200 transition-colors cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>Criar Departamento</span>
            </button>
          ) : (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="flex items-center gap-2 h-8 px-3 text-[13px] font-medium text-black bg-white rounded-md hover:bg-gray-200 transition-colors relative group cursor-pointer data-[state=open]:bg-gray-200 outline-hidden"
                  disabled={isChangingDepartment}
                >
                  <span>{activeDepartment?.name || "Sem Departamento"}</span>
                  <ChevronDown className="w-3 h-3 text-gray-600" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48 bg-[#1E1E1E] border-[#333] text-gray-200">
                {activeDepartments.map((dept) => (
                  <DropdownMenuItem
                    key={dept.id}
                    onClick={() => handleDepartmentSelect(dept)}
                    className={cn(
                      "focus:bg-[#333] focus:text-white cursor-pointer",
                      dept.id === activeDepartment?.id && "bg-[#333] text-white",
                    )}
                  >
                    {dept.name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </header>

      <div className="flex-1 relative flex flex-col overflow-hidden">
        {!hasStarted && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-4 pb-32 animate-in fade-in duration-500 pointer-events-none">
            <div className="flex items-center gap-4 mb-2">
              <h1 className="text-4xl md:text-5xl font-medium text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-purple-400 to-red-400">
                Olá, Colaborador
              </h1>
            </div>
            <h2 className="text-3xl md:text-4xl font-medium text-[#444] mt-0">Como posso ajudar?</h2>
          </div>
        )}

        <div
          className={cn(
            "flex-1 overflow-y-auto px-4 md:px-0 scrollbar-custom transition-opacity duration-500",
            hasStarted ? "opacity-100" : "opacity-0 pointer-events-none",
          )}
        >
          <div className="mx-auto max-w-3xl py-8 space-y-8 min-h-full flex flex-col justify-end">
            <div className="flex-1" />



            {messages.map((msg) => (
              <MessageBubble key={msg.id} role={msg.role} content={msg.content} errorDetails={msg.errorDetails} />
            ))}
            {isGenerating && <ProgressiveLoadingBubble />}
            <div ref={messagesEndRef} />
          </div>
        </div>
      </div>

      {isExpanded && (
        <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-3xl bg-[#1E1E1E] border border-[#333] rounded-2xl shadow-2xl flex flex-col h-[60vh]">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#333]">
              <span className="text-sm font-medium text-gray-300">
                Conversa com {activeDepartment?.name || "Departamento"}
              </span>
              <button
                onClick={() => setIsExpanded(false)}
                className="text-gray-400 hover:text-white transition-colors p-1 hover:bg-[#333] rounded-md"
              >
                <Minimize2 className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 p-4 relative">
              <textarea
                ref={textareaRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Pergunte ao CREA-GO BIA..."
                className="w-full h-full bg-transparent text-gray-200 placeholder-gray-500 focus:outline-hidden text-base resize-none leading-relaxed scrollbar-custom"
                autoFocus
              />
            </div>

            <div className="p-4 border-t border-[#333] flex items-center justify-end bg-[#1E1E1E] rounded-b-2xl">
              <button
                onClick={handleSendMessage}
                disabled={!inputValue.trim()}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-black transition-all hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Icons.Send className="h-4 w-4 ml-0.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      <div
        className={cn(
          "w-full shrink-0 pb-8 pt-2 px-4 bg-transparent z-10",
          isExpanded && "opacity-0 pointer-events-none",
        )}
      >
        <div
          className={cn(
            "mx-auto max-w-3xl transition-all duration-700 ease-in-out",
            !hasStarted ? "-translate-y-[20vh]" : "translate-y-0",
          )}
        >
          <div
            className="relative bg-[#1E1E1E] rounded-2xl border border-[#333] shadow-lg focus-within:border-gray-500 transition-colors pr-3 flex items-end gap-2 cursor-text"
            onClick={() => !isExpanded && textareaRef.current?.focus()}
          >
            <textarea
              ref={!isExpanded ? textareaRef : null}
              value={inputValue}
              onChange={handleInput}
              onKeyDown={handleKeyDown}
              placeholder="Pergunte ao CREA-GO BIA..."
              rows={1}
              style={{ minHeight: "56px" }}
              className="flex-1 bg-transparent text-gray-200 placeholder-gray-500 focus:outline-hidden text-base resize-none overflow-y-auto max-h-[150px] scrollbar-custom leading-relaxed py-3 pl-4"
            />

            {showExpandButton && (
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  setIsExpanded(true)
                }}
                className="absolute right-2 top-2 p-1.5 text-gray-400 hover:text-white hover:bg-[#333] rounded-md transition-all animate-in fade-in zoom-in duration-200"
                title="Expandir chat"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            )}

            {isGenerating ? (
              <button
                onClick={handleStopGeneration}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-colors mb-3"
                title="Parar geração"
              >
                <Square className="h-4 w-4 fill-current" />
              </button>
            ) : (
              <button
                onClick={handleSendMessage}
                disabled={!inputValue.trim() || !activeDepartment}
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all duration-200 mb-3",
                  inputValue.trim() && activeDepartment
                    ? "bg-white text-black hover:bg-gray-200 shadow-[0_0_10px_rgba(255,255,255,0.2)]"
                    : "bg-[#222] text-zinc-600 cursor-not-allowed"
                )}
              >
                <Icons.Send className="h-4 w-4 ml-0.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
