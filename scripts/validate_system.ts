import dotenv from 'dotenv'
dotenv.config({ path: '.env.local' })

import { apiClient } from '../lib/api-client'
import * as fs from 'fs'
import * as path from 'path'

// Colors for console output
const colors = {
    reset: "\x1b[0m",
    green: "\x1b[32m",
    red: "\x1b[31m",
    yellow: "\x1b[33m",
    blue: "\x1b[34m",
    bold: "\x1b[1m"
}

const log = (msg: string, color: string = colors.reset) => {
    console.log(`${color}${msg}${colors.reset}`)
}

// Helper to create temp file
const createTempFile = (name: string, content: string): string => {
    const tempDir = path.join(__dirname, 'temp_validation')
    if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true })
    }
    const filePath = path.join(tempDir, name)
    fs.writeFileSync(filePath, content, 'utf-8')
    return filePath
}

const cleanup = () => {
    const tempDir = path.join(__dirname, 'temp_validation')
    if (fs.existsSync(tempDir)) {
        fs.rmSync(tempDir, { recursive: true })
    }
}

interface ValidationStep {
    name: string
    status: 'PASS' | 'FAIL' | 'SKIPPED'
    details?: string
    durationMs?: number
}

async function validateSystem() {
    log("\n🚀 INICIANDO VALIDAÇÃO INTEGRAL DO SISTEMA", colors.bold)
    log("==================================================", colors.blue)

    const steps: ValidationStep[] = []
    let testCorpus: any = null
    let uploadedFileId: string | null = null
    const startTime = Date.now()

    try {
        // 1. Create Department
        log("\n1️⃣  Testando Criação de Departamento...", colors.yellow)
        const step1Start = Date.now()
        const corpusName = `System-Validation-${Date.now()}`
        try {
            testCorpus = await apiClient.createCorpus(corpusName, "Departamento de Validação Integral")
            if (testCorpus && testCorpus.id) {
                log(`✅ Departamento criado: ${testCorpus.display_name} (ID: ${testCorpus.id})`, colors.green)
                steps.push({ name: "Criação de Departamento", status: 'PASS', durationMs: Date.now() - step1Start })
            } else {
                throw new Error("ID do departamento não retornado")
            }
        } catch (e: any) {
            steps.push({ name: "Criação de Departamento", status: 'FAIL', details: e.message, durationMs: Date.now() - step1Start })
            throw e
        }

        // 2. Upload File
        log("\n2️⃣  Testando Upload de Arquivo...", colors.yellow)
        const step2Start = Date.now()
        try {
            const txtPath = createTempFile('contexto.txt', 'O projeto Simplificação do Chat visa melhorar a UI/UX e a arquitetura do sistema de chat corporativo.')
            const fileBuffer = fs.readFileSync(txtPath)
            const file = new File([fileBuffer], 'contexto.txt', { type: 'text/plain' })

            const uploadedFile = await apiClient.uploadFile(testCorpus.id, file)
            if (uploadedFile && uploadedFile.id) {
                uploadedFileId = uploadedFile.id
                log(`✅ Arquivo enviado: ${uploadedFile.display_name} (ID: ${uploadedFile.id})`, colors.green)
                steps.push({ name: "Upload de Arquivo", status: 'PASS', durationMs: Date.now() - step2Start })
            } else {
                throw new Error("ID do arquivo não retornado")
            }
        } catch (e: any) {
            steps.push({ name: "Upload de Arquivo", status: 'FAIL', details: e.message, durationMs: Date.now() - step2Start })
            throw e
        }

        // 3. Chat Interaction
        log("\n3️⃣  Testando Interação de Chat...", colors.yellow)
        const step3Start = Date.now()
        try {
            // Wait a bit for indexing (simulated)
            log("   Aguardando indexação (2s)...", colors.blue)
            await new Promise(resolve => setTimeout(resolve, 2000))

            const message = 'Qual é o objetivo do projeto Simplificação do Chat?'
            const history: any[] = []

            log("   Enviando mensagem...", colors.blue)
            const response = await apiClient.chat(message, history, testCorpus.id)

            if (response && response.response) {
                log(`✅ Resposta recebida: "${response.response.substring(0, 50)}..."`, colors.green)
                steps.push({ name: "Interação de Chat", status: 'PASS', durationMs: Date.now() - step3Start })
            } else {
                throw new Error("Resposta do chat vazia ou inválida")
            }
        } catch (e: any) {
            steps.push({ name: "Interação de Chat", status: 'FAIL', details: e.message, durationMs: Date.now() - step3Start })
            // Don't throw here, continue to cleanup
        }

        // 4. Delete File
        log("\n4️⃣  Testando Exclusão de Arquivo...", colors.yellow)
        const step4Start = Date.now()
        if (uploadedFileId) {
            try {
                await apiClient.deleteFile(testCorpus.id, uploadedFileId)
                log("✅ Arquivo deletado com sucesso", colors.green)
                steps.push({ name: "Exclusão de Arquivo", status: 'PASS', durationMs: Date.now() - step4Start })
            } catch (e: any) {
                steps.push({ name: "Exclusão de Arquivo", status: 'FAIL', details: e.message, durationMs: Date.now() - step4Start })
            }
        } else {
            steps.push({ name: "Exclusão de Arquivo", status: 'SKIPPED', details: "Upload falhou anteriormente" })
        }

        // 5. Delete Department
        log("\n5️⃣  Testando Exclusão de Departamento...", colors.yellow)
        const step5Start = Date.now()
        if (testCorpus) {
            try {
                await apiClient.deleteCorpus(testCorpus.id)
                log("✅ Departamento deletado com sucesso", colors.green)
                steps.push({ name: "Exclusão de Departamento", status: 'PASS', durationMs: Date.now() - step5Start })
                testCorpus = null // Prevent double delete in finally
            } catch (e: any) {
                steps.push({ name: "Exclusão de Departamento", status: 'FAIL', details: e.message, durationMs: Date.now() - step5Start })
            }
        } else {
            steps.push({ name: "Exclusão de Departamento", status: 'SKIPPED', details: "Criação falhou anteriormente" })
        }

    } catch (error: any) {
        log(`\n❌ ERRO FATAL: ${error.message}`, colors.red)
    } finally {
        // Emergency Cleanup
        if (testCorpus) {
            log("\n🧹 Limpeza de emergência...", colors.blue)
            try {
                await apiClient.deleteCorpus(testCorpus.id)
                log("✅ Corpus limpo", colors.green)
            } catch (e) {
                log("⚠️ Falha na limpeza do corpus", colors.red)
            }
        }
        cleanup()
    }

    // Generate Markdown Report
    generateReport(steps, Date.now() - startTime)
}

function generateReport(steps: ValidationStep[], totalDuration: number) {
    const reportPath = path.join(__dirname, 'validation_report.md')

    let md = `# Relatório de Validação Integral do Sistema\n\n`
    md += `**Data:** ${new Date().toLocaleString()}\n`
    md += `**Duração Total:** ${(totalDuration / 1000).toFixed(2)}s\n\n`

    md += `## Resumo da Execução\n\n`
    md += `| Passo | Status | Duração | Detalhes |\n`
    md += `|-------|--------|---------|----------|\n`

    let passed = 0
    let failed = 0

    steps.forEach(step => {
        const icon = step.status === 'PASS' ? '✅' : step.status === 'FAIL' ? '❌' : '⚠️'
        const duration = step.durationMs ? `${(step.durationMs / 1000).toFixed(2)}s` : '-'
        const details = step.details || '-'
        md += `| ${step.name} | ${icon} ${step.status} | ${duration} | ${details} |\n`

        if (step.status === 'PASS') passed++
        if (step.status === 'FAIL') failed++
    })

    md += `\n## Estatísticas\n`
    md += `- **Total de Passos:** ${steps.length}\n`
    md += `- **Sucessos:** ${passed}\n`
    md += `- **Falhas:** ${failed}\n`
    md += `- **Taxa de Sucesso:** ${((passed / steps.length) * 100).toFixed(1)}%\n`

    fs.writeFileSync(reportPath, md)
    log(`\n📄 Relatório salvo em: ${reportPath}`, colors.blue)
}

validateSystem()
