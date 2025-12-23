/**
 * Badge visual para indicar status de configuração do departamento
 * Mostra "Personalizado" (azul) ou "Padrão" (cinza)
 */

import React from 'react'
import { cn } from '@/lib/utils'

interface ConfigBadgeProps {
    hasCustomConfig: boolean
    className?: string
    showLabel?: boolean
}

/**
 * Badge que indica se um departamento tem configuração personalizada ou usa padrão global
 */
export function ConfigBadge({
    hasCustomConfig,
    className,
    showLabel = true
}: ConfigBadgeProps) {
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-medium',
                hasCustomConfig
                    ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                    : 'bg-zinc-700/50 text-zinc-400 border border-zinc-600/30',
                className
            )}
        >
            <span
                className={cn(
                    'w-1.5 h-1.5 rounded-full',
                    hasCustomConfig ? 'bg-blue-400' : 'bg-zinc-500'
                )}
            />
            {showLabel && (
                <span>{hasCustomConfig ? 'Personalizado' : 'Padrão'}</span>
            )}
        </span>
    )
}
