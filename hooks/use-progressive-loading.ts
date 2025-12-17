import { useState, useEffect } from 'react'

/**
 * Configuração para o hook de loading progressivo
 */
interface UseProgressiveLoadingProps {
    messages: string[]
    intervals: number[] // Milissegundos acumulados para cada transição
    isActive: boolean
}

/**
 * Retorno do hook de loading progressivo
 */
interface UseProgressiveLoadingReturn {
    currentMessage: string
    currentIndex: number
}

/**
 * Hook customizado que gerencia mensagens de loading progressivas
 * 
 * @param messages - Array de mensagens a serem exibidas
 * @param intervals - Array de intervalos em ms (acumulados desde o início)
 * @param isActive - Se o loading está ativo
 * 
 * @example
 * ```tsx
 * const { currentMessage } = useProgressiveLoading({
 *   messages: ['Carregando...', 'Processando...'],
 *   intervals: [0, 3000], // 0s, 3s
 *   isActive: true
 * })
 * ```
 */
export function useProgressiveLoading({
    messages,
    intervals,
    isActive
}: UseProgressiveLoadingProps): UseProgressiveLoadingReturn {
    const [currentIndex, setCurrentIndex] = useState(0)

    useEffect(() => {
        // Reset quando desativado
        if (!isActive) {
            setCurrentIndex(0)
            return
        }

        // Iniciar com a primeira mensagem
        setCurrentIndex(0)

        // Criar timeouts para cada transição (exceto a primeira que é imediata)
        const timeouts: NodeJS.Timeout[] = []

        intervals.forEach((interval, index) => {
            if (interval > 0) {
                // Agendar mudança de mensagem
                const timeout = setTimeout(() => {
                    setCurrentIndex(index)
                }, interval)
                timeouts.push(timeout)
            }
        })

        // Cleanup: limpar todos os timeouts
        return () => {
            timeouts.forEach(timeout => clearTimeout(timeout))
        }
    }, [isActive, intervals, messages]) // Dependências corretas para garantir atualização

    // Garantir que o índice não ultrapasse o array de mensagens
    const safeIndex = Math.min(currentIndex, messages.length - 1)

    return {
        currentMessage: messages[safeIndex] || messages[0],
        currentIndex: safeIndex
    }
}
