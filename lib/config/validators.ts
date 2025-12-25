/**
 * Validadores client-side para configuração de corpus
 * Baseado na documentação docs/CONFIGURATION.md
 */

import { CONFIG_RANGES } from './constants'
import type { CorpusConfigUpdate } from '@/lib/types'

export interface ValidationError {
    field: string
    message: string
}

export interface ValidationResult {
    valid: boolean
    errors: ValidationError[]
}

/**
 * Valida uma atualização de configuração antes de enviar para a API
 * Retorna lista de erros ou resultado válido
 */
export function validateConfigUpdate(config: CorpusConfigUpdate): ValidationResult {
    const errors: ValidationError[] = []

    // Validar system_instruction
    if (config.system_instruction !== undefined) {
        if (config.system_instruction.length > CONFIG_RANGES.system_instruction.max) {
            errors.push({
                field: 'system_instruction',
                message: `Máximo de ${CONFIG_RANGES.system_instruction.max.toLocaleString()} caracteres`
            })
        }
    }

    // Validar generation_config
    if (config.generation_config) {
        const gc = config.generation_config

        if (gc.temperature !== undefined) {
            if (gc.temperature < CONFIG_RANGES.temperature.min ||
                gc.temperature > CONFIG_RANGES.temperature.max) {
                errors.push({
                    field: 'temperature',
                    message: `Deve estar entre ${CONFIG_RANGES.temperature.min} e ${CONFIG_RANGES.temperature.max}`
                })
            }
        }

        if (gc.top_p !== undefined) {
            if (gc.top_p < CONFIG_RANGES.top_p.min || gc.top_p > CONFIG_RANGES.top_p.max) {
                errors.push({
                    field: 'top_p',
                    message: `Deve estar entre ${CONFIG_RANGES.top_p.min} e ${CONFIG_RANGES.top_p.max}`
                })
            }
        }

        if (gc.top_k !== undefined) {
            if (gc.top_k < CONFIG_RANGES.top_k.min || gc.top_k > CONFIG_RANGES.top_k.max) {
                errors.push({
                    field: 'top_k',
                    message: `Deve estar entre ${CONFIG_RANGES.top_k.min} e ${CONFIG_RANGES.top_k.max}`
                })
            }
        }

        if (gc.max_output_tokens !== undefined) {
            if (gc.max_output_tokens < CONFIG_RANGES.max_output_tokens.min ||
                gc.max_output_tokens > CONFIG_RANGES.max_output_tokens.max) {
                errors.push({
                    field: 'max_output_tokens',
                    message: `Deve estar entre ${CONFIG_RANGES.max_output_tokens.min.toLocaleString()} e ${CONFIG_RANGES.max_output_tokens.max.toLocaleString()}`
                })
            }
        }
    }

    // Validar rag_retrieval_top_k
    if (config.rag_retrieval_top_k !== undefined) {
        if (config.rag_retrieval_top_k < CONFIG_RANGES.rag_retrieval_top_k.min ||
            config.rag_retrieval_top_k > CONFIG_RANGES.rag_retrieval_top_k.max) {
            errors.push({
                field: 'rag_retrieval_top_k',
                message: `Deve estar entre ${CONFIG_RANGES.rag_retrieval_top_k.min} e ${CONFIG_RANGES.rag_retrieval_top_k.max}`
            })
        }
    }

    // Validar timeout_seconds
    if (config.timeout_seconds !== undefined) {
        if (config.timeout_seconds < CONFIG_RANGES.timeout_seconds.min ||
            config.timeout_seconds > CONFIG_RANGES.timeout_seconds.max) {
            errors.push({
                field: 'timeout_seconds',
                message: `Deve estar entre ${CONFIG_RANGES.timeout_seconds.min} e ${CONFIG_RANGES.timeout_seconds.max}`
            })
        }
    }

    // Validar max_history_length
    if (config.max_history_length !== undefined) {
        if (config.max_history_length < CONFIG_RANGES.max_history_length.min ||
            config.max_history_length > CONFIG_RANGES.max_history_length.max) {
            errors.push({
                field: 'max_history_length',
                message: `Deve estar entre ${CONFIG_RANGES.max_history_length.min} e ${CONFIG_RANGES.max_history_length.max}`
            })
        }
    }

    // Validar agentic_config
    if (config.agentic_config) {
        const ac = config.agentic_config

        if (ac.thinking_level !== undefined) {
            if (!['LOW', 'HIGH'].includes(ac.thinking_level)) {
                errors.push({
                    field: 'thinking_level',
                    message: 'Deve ser "LOW" ou "HIGH"'
                })
            }
        }

        // include_thoughts e enable_google_search são boolean - TypeScript valida tipo
    }

    return {
        valid: errors.length === 0,
        errors
    }
}

/**
 * Valida um único campo de configuração
 * Retorna mensagem de erro ou null se válido
 */
export function validateConfigField(
    field: string,
    value: unknown
): string | null {
    const range = CONFIG_RANGES[field as keyof typeof CONFIG_RANGES]

    if (!range) return null

    if (typeof value === 'number') {
        if (value < range.min || value > range.max) {
            return `Deve estar entre ${range.min} e ${range.max}`
        }
    }

    if (typeof value === 'string' && 'max' in range) {
        if (value.length > range.max) {
            return `Máximo de ${range.max.toLocaleString()} caracteres`
        }
    }

    return null
}
