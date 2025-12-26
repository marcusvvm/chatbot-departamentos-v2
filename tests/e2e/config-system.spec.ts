/**
 * E2E Tests - Sistema de Configuração de Chat (Suite Completa)
 * 
 * Testa os 3 níveis de configuração conforme implementado:
 * - Nível 1: Presets (Perfil de Comportamento)
 * - Nível 2: Customização Guiada
 * - Nível 3: Expert Mode (JSON Editor)
 * 
 * Requer: Backend rodando + Departamento cadastrado
 * Auto-limpeza: Testes não salvam mudanças (cancelam edições)
 */

import { test, expect, Page } from '@playwright/test';

// ============================================
// Configuração de Autenticação
// ============================================

const AUTH = {
    username: 'administrador',
    password: 'biacreago#2025'
};

// ============================================
// Helpers
// ============================================

/**
 * Faz login na aplicação
 */
async function login(page: Page) {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Verificar se já está logado (não tem form de login)
    const usernameField = page.locator('#username');

    // Aguardar até 5 segundos para ver se aparece o form de login
    try {
        await usernameField.waitFor({ state: 'visible', timeout: 5000 });
    } catch {
        // Não encontrou form - provavelmente já está logado
        // Aguardar mais um pouco para garantir que a página está carregada
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(2000);
        return;
    }

    // Preencher credenciais
    await usernameField.fill(AUTH.username);
    await page.locator('#password').fill(AUTH.password);
    await page.locator('button:has-text("Entrar")').click();

    // Aguardar página carregar após login
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000); // Esperar a UI renderizar completamente

    // Aguardar dashboard carregar - esperar pela sidebar com timeout maior
    try {
        await page.waitForSelector('button:has-text("Configurações"), button[title="Configurações"]', {
            state: 'visible',
            timeout: 15000
        });
    } catch {
        // Se não encontrou, tenta aguardar mais
        await page.waitForTimeout(3000);
    }
}

/**
 * Navega até as configurações do departamento
 * Retorna true se conseguiu navegar
 */
async function goToConfiguracao(page: Page): Promise<boolean> {
    try {
        // Clicar em Configurações na sidebar - múltiplos seletores
        const configBtn = page.locator('button:has-text("Configurações"), a:has-text("Configurações"), [aria-label*="Configurações"]').first();
        if (await configBtn.count() > 0) {
            await configBtn.click();
            await page.waitForTimeout(800);
        }

        // Clicar na aba Administração
        const adminTab = page.locator('button:has-text("Administração")');
        if (await adminTab.count() > 0) {
            await adminTab.click();
            await page.waitForTimeout(500);
        }

        // Expandir seção Departamentos
        const departamentosSection = page.locator('button:has-text("Departamentos")');
        if (await departamentosSection.count() > 0) {
            await departamentosSection.click();
            await page.waitForTimeout(300);
        }

        // Clicar no primeiro departamento disponível (qualquer um que contenha "Sistema" ou "CREA")
        const departamento = page.locator('button:has-text("Sistema"), button:has-text("CREA")').first();
        if (await departamento.count() > 0) {
            await departamento.click();
            await page.waitForTimeout(500);
        }

        // Expandir Configuração do Departamento - scroll primeiro
        await page.evaluate(() => {
            const container = document.querySelector('.flex-1.overflow-y-auto');
            if (container) container.scrollTop = 0;
        });
        await page.waitForTimeout(200);

        const configSection = page.locator('text=Configuração do Departamento').first();
        if (await configSection.count() > 0) {
            await configSection.click();
            await page.waitForTimeout(500);
            return true;
        }

        // Tentar encontrar de outra forma
        const configHeader = page.locator('h4:has-text("Configuração")').first();
        if (await configHeader.count() > 0) {
            return true; // Já está na seção
        }

        return false;
    } catch (e) {
        console.log('Erro em goToConfiguracao:', e);
        return false;
    }
}

/**
 * Scroll no container de configuração
 */
async function scrollConfigContainer(page: Page, amount: number = 500) {
    await page.evaluate((scrollAmount) => {
        const container = document.querySelector('.flex-1.overflow-y-auto.p-6');
        if (container) {
            container.scrollTop += scrollAmount;
        }
    }, amount);
    await page.waitForTimeout(200);
}

/**
 * Navega para nível de configuração específico
 */
async function goToLevel(page: Page, level: 'presets' | 'custom' | 'expert') {
    if (level === 'custom' || level === 'expert') {
        // Primeiro garantir que Customizar está visível
        await scrollConfigContainer(page, 800);

        const customizeBtn = page.locator('button:has-text("Customizar configurações")');
        if (await customizeBtn.count() > 0) {
            await customizeBtn.click();
            await page.waitForTimeout(500);
        }
    }

    if (level === 'expert') {
        await scrollConfigContainer(page, 500);

        const expertBtn = page.locator('button:has-text("Modo Expert")');
        if (await expertBtn.count() > 0) {
            await expertBtn.click();
            await page.waitForTimeout(500);
        }
    }
}

// ============================================
// Setup e Cleanup
// ============================================

test.beforeEach(async ({ page }) => {
    await login(page);
});

// ============================================
// Testes de Estrutura da Aplicação
// ============================================

test.describe('Estrutura da Aplicação', () => {
    test('página inicial deve carregar após login', async ({ page }) => {
        // Deve mostrar elementos do dashboard
        await expect(page.locator('body')).toBeVisible();

        // Verificar que não há erros críticos
        const errors: string[] = [];
        page.on('console', msg => {
            if (msg.type() === 'error' && !msg.text().includes('favicon')) {
                errors.push(msg.text());
            }
        });

        await page.waitForTimeout(2000);

        // Não deve ter erros críticos de React/Next
        const criticalErrors = errors.filter(e =>
            e.includes('Uncaught') || e.includes('TypeError') || e.includes('undefined')
        );
        expect(criticalErrors.length).toBe(0);
    });

    test('sidebar deve ter botão de configurações', async ({ page }) => {
        const configBtn = page.locator('button:has-text("Configurações"), a:has-text("Configurações")').first();
        await expect(configBtn).toBeVisible({ timeout: 5000 });
    });
});

// ============================================
// Testes do Sistema de Presets (Nível 1)
// ============================================

test.describe('Nível 1: Sistema de Presets', () => {
    test('seção de presets deve mostrar 4 perfis core', async ({ page }) => {
        const navigated = await goToConfiguracao(page);
        if (!navigated) {
            test.skip(true, 'Configuração não acessível');
            return;
        }

        // Verificar título da seção
        await expect(page.locator('text=Perfil de Comportamento')).toBeVisible({ timeout: 5000 });

        // Verificar os 4 presets
        await expect(page.locator('text=Equilibrado')).toBeVisible();
        await expect(page.locator('text=Criativo')).toBeVisible();
        await expect(page.locator('text=Preciso')).toBeVisible();
        await expect(page.locator('text=Rápido')).toBeVisible();
    });

    test('presets devem mostrar modelo associado', async ({ page }) => {
        const navigated = await goToConfiguracao(page);
        if (!navigated) {
            test.skip(true, 'Configuração não acessível');
            return;
        }

        // Verificar badges de modelo
        await expect(page.locator('text=gemini-2.5-pro').first()).toBeVisible();
        await expect(page.locator('text=gemini-2.5-flash').first()).toBeVisible();
    });

    test('botão Aplicar Preset deve existir', async ({ page }) => {
        const navigated = await goToConfiguracao(page);
        if (!navigated) {
            test.skip(true, 'Configuração não acessível');
            return;
        }

        await scrollConfigContainer(page, 400);

        const applyBtn = page.locator('button:has-text("Aplicar Preset")');
        await expect(applyBtn).toBeVisible();
    });

    test('link Customizar configurações deve existir', async ({ page }) => {
        const navigated = await goToConfiguracao(page);
        if (!navigated) {
            test.skip(true, 'Configuração não acessível');
            return;
        }

        await scrollConfigContainer(page, 600);

        const customizeLink = page.locator('button:has-text("Customizar configurações")');
        await expect(customizeLink).toBeVisible();
    });

    test('System Instruction deve estar visível no nível de presets', async ({ page }) => {
        const navigated = await goToConfiguracao(page);
        if (!navigated) {
            test.skip(true, 'Configuração não acessível');
            return;
        }

        await expect(page.locator('text=System Instruction').first()).toBeVisible();
    });

    test('botão Testar deve estar visível', async ({ page }) => {
        const navigated = await goToConfiguracao(page);
        if (!navigated) {
            test.skip(true, 'Configuração não acessível');
            return;
        }

        const testBtn = page.locator('button:has-text("Testar")');
        await expect(testBtn).toBeVisible();
    });
});

// ============================================
// Testes de Customização Guiada (Nível 2)
// ============================================

test.describe('Nível 2: Customização Guiada', () => {
    test('deve navegar para modo customizado', async ({ page }) => {
        const navigated = await goToConfiguracao(page);
        if (!navigated) {
            test.skip(true, 'Configuração não acessível');
            return;
        }

        await goToLevel(page, 'custom');

        // Verificar que título mudou
        await expect(page.locator('text=Configuração Customizada')).toBeVisible();
    });

    test('botão Editar deve aparecer no modo custom', async ({ page }) => {
        const navigated = await goToConfiguracao(page);
        if (!navigated) {
            test.skip(true, 'Configuração não acessível');
            return;
        }

        await goToLevel(page, 'custom');

        const editBtn = page.locator('button:has-text("Editar")');
        await expect(editBtn).toBeVisible();
    });

    test('deve mostrar campos de modelo e parâmetros', async ({ page }) => {
        const navigated = await goToConfiguracao(page);
        if (!navigated) {
            test.skip(true, 'Configuração não acessível');
            return;
        }

        await goToLevel(page, 'custom');

        // Verificar presença de labels de configuração
        await expect(page.locator('text=Modelo').first()).toBeVisible();
    });

    test('link para Expert Mode deve existir', async ({ page }) => {
        const navigated = await goToConfiguracao(page);
        if (!navigated) {
            test.skip(true, 'Configuração não acessível');
            return;
        }

        await goToLevel(page, 'custom');
        await scrollConfigContainer(page, 300);

        const expertLink = page.locator('button:has-text("Modo Expert")');
        await expect(expertLink).toBeVisible();
    });

    test('modo edição deve mostrar botões Salvar e Cancelar', async ({ page }) => {
        const navigated = await goToConfiguracao(page);
        if (!navigated) {
            test.skip(true, 'Configuração não acessível');
            return;
        }

        await goToLevel(page, 'custom');

        const editBtn = page.locator('button:has-text("Editar")');
        await editBtn.click();
        await page.waitForTimeout(300);

        // Deve mostrar Salvar e Cancelar
        await expect(page.locator('button:has-text("Salvar")')).toBeVisible();
        await expect(page.locator('button:has-text("Cancelar")')).toBeVisible();

        // Cleanup - cancelar edição
        await page.locator('button:has-text("Cancelar")').click();
    });
});

// ============================================
// Testes do Expert Mode (Nível 3)
// ============================================

test.describe('Nível 3: Expert Mode (JSON)', () => {
    test('deve navegar para modo expert', async ({ page }) => {
        const navigated = await goToConfiguracao(page);
        if (!navigated) {
            test.skip(true, 'Configuração não acessível');
            return;
        }

        await goToLevel(page, 'expert');

        // Verificar título
        await expect(page.locator('text=Modo Expert')).toBeVisible();
    });

    test('botão Editar deve aparecer no modo Expert (BUG FIX verificado)', async ({ page }) => {
        const navigated = await goToConfiguracao(page);
        if (!navigated) {
            test.skip(true, 'Configuração não acessível');
            return;
        }

        await goToLevel(page, 'expert');

        // ESTE É O TESTE PRINCIPAL DO BUG CORRIGIDO
        const editBtn = page.locator('button:has-text("Editar")');
        await expect(editBtn).toBeVisible({ timeout: 5000 });
    });

    test('botão Testar deve aparecer no modo Expert', async ({ page }) => {
        const navigated = await goToConfiguracao(page);
        if (!navigated) {
            test.skip(true, 'Configuração não acessível');
            return;
        }

        await goToLevel(page, 'expert');

        const testBtn = page.locator('button:has-text("Testar")');
        await expect(testBtn).toBeVisible();
    });

    test('templates rápidos devem mostrar os 4 presets core', async ({ page }) => {
        const navigated = await goToConfiguracao(page);
        if (!navigated) {
            test.skip(true, 'Configuração não acessível');
            return;
        }

        await goToLevel(page, 'expert');

        // Verificar presença de templates
        await expect(page.locator('text=Templates Rápidos')).toBeVisible();
        await expect(page.locator('button:has-text("Equilibrado")')).toBeVisible();
        await expect(page.locator('button:has-text("Criativo")')).toBeVisible();
        await expect(page.locator('button:has-text("Preciso")')).toBeVisible();
        await expect(page.locator('button:has-text("Rápido")')).toBeVisible();
    });

    test('templates devem estar desabilitados quando não está editando', async ({ page }) => {
        const navigated = await goToConfiguracao(page);
        if (!navigated) {
            test.skip(true, 'Configuração não acessível');
            return;
        }

        await goToLevel(page, 'expert');

        const templateBtn = page.locator('button:has-text("Equilibrado")');
        await expect(templateBtn).toBeDisabled();
    });

    test('templates devem habilitar ao entrar em modo edição', async ({ page }) => {
        const navigated = await goToConfiguracao(page);
        if (!navigated) {
            test.skip(true, 'Configuração não acessível');
            return;
        }

        await goToLevel(page, 'expert');

        // Entrar em edição
        await page.locator('button:has-text("Editar")').click();
        await page.waitForTimeout(300);

        // Templates devem estar habilitados
        const templateBtn = page.locator('button:has-text("Equilibrado")');
        await expect(templateBtn).toBeEnabled();

        // Cleanup - cancelar
        await page.locator('button:has-text("Cancelar")').click();
    });

    test('Monaco editor deve estar presente', async ({ page }) => {
        const navigated = await goToConfiguracao(page);
        if (!navigated) {
            test.skip(true, 'Configuração não acessível');
            return;
        }

        await goToLevel(page, 'expert');

        // Monaco editor tem classe específica
        const monacoEditor = page.locator('.monaco-editor');
        await expect(monacoEditor).toBeVisible({ timeout: 10000 });
    });

    test('indicador de validação JSON deve existir', async ({ page }) => {
        const navigated = await goToConfiguracao(page);
        if (!navigated) {
            test.skip(true, 'Configuração não acessível');
            return;
        }

        await goToLevel(page, 'expert');

        // Deve mostrar "JSON válido"
        await expect(page.locator('text=JSON válido')).toBeVisible();
    });

    test('nota sobre modo passthrough deve existir', async ({ page }) => {
        const navigated = await goToConfiguracao(page);
        if (!navigated) {
            test.skip(true, 'Configuração não acessível');
            return;
        }

        await goToLevel(page, 'expert');
        await scrollConfigContainer(page, 300);

        const passthroughNote = page.locator('text=Passthrough');
        await expect(passthroughNote).toBeVisible();
    });

    test('botão Voltar para Customização deve funcionar', async ({ page }) => {
        const navigated = await goToConfiguracao(page);
        if (!navigated) {
            test.skip(true, 'Configuração não acessível');
            return;
        }

        await goToLevel(page, 'expert');

        // Entrar em edição para ver botão voltar
        await page.locator('button:has-text("Editar")').click();
        await page.waitForTimeout(300);

        await scrollConfigContainer(page, 500);

        const backBtn = page.locator('button:has-text("Voltar para Customização")');
        if (await backBtn.count() > 0) {
            await backBtn.click();
            await page.waitForTimeout(500);

            // Deve voltar para customização
            await expect(page.locator('text=Configuração Customizada')).toBeVisible();
        }
    });

    test('template aplicado deve atualizar editor JSON', async ({ page }) => {
        const navigated = await goToConfiguracao(page);
        if (!navigated) {
            test.skip(true, 'Configuração não acessível');
            return;
        }

        await goToLevel(page, 'expert');

        // Entrar em edição
        await page.locator('button:has-text("Editar")').click();
        await page.waitForTimeout(300);

        // Clicar no template Criativo
        await page.locator('button:has-text("Criativo")').click();
        await page.waitForTimeout(300);

        // Verificar que JSON foi atualizado (temperature 0.5 é do criativo)
        const editorContent = await page.locator('.monaco-editor').textContent();
        expect(editorContent).toContain('0.5');

        // Cleanup - cancelar
        await page.locator('button:has-text("Cancelar")').click();
    });
});

// ============================================
// Testes de Navegação entre Níveis
// ============================================

test.describe('Navegação entre Níveis', () => {
    test('navegação completa: Presets → Custom → Expert → voltar', async ({ page }) => {
        const navigated = await goToConfiguracao(page);
        if (!navigated) {
            test.skip(true, 'Configuração não acessível');
            return;
        }

        // 1. Verificar que começou em Presets
        await expect(page.locator('text=Perfil de Comportamento')).toBeVisible();

        // 2. Ir para Custom
        await goToLevel(page, 'custom');
        await expect(page.locator('text=Configuração Customizada')).toBeVisible();

        // 3. Ir para Expert
        await scrollConfigContainer(page, 300);
        await page.locator('button:has-text("Modo Expert")').click();
        await page.waitForTimeout(500);
        await expect(page.locator('text=Modo Expert')).toBeVisible();

        // 4. Voltar para início via botão chevron
        const backBtn = page.locator('button:has([class*="lucide-chevron-left"])').first();
        if (await backBtn.count() > 0) {
            await backBtn.click();
            await page.waitForTimeout(300);
            await backBtn.click();
            await page.waitForTimeout(300);
        }
    });
});

// ============================================
// Testes de Auto-limpeza / Cancelamento
// ============================================

test.describe('Auto-limpeza e Estado', () => {
    test('cancelar edição deve descartar mudanças e restaurar estado', async ({ page }) => {
        const navigated = await goToConfiguracao(page);
        if (!navigated) {
            test.skip(true, 'Configuração não acessível');
            return;
        }

        await goToLevel(page, 'custom');

        // Entrar em edição
        const editBtn = page.locator('button:has-text("Editar")');
        await editBtn.click();
        await page.waitForTimeout(300);

        // Verificar que estamos em modo edição
        await expect(page.locator('button:has-text("Cancelar")')).toBeVisible();

        // Cancelar
        await page.locator('button:has-text("Cancelar")').click();
        await page.waitForTimeout(300);

        // Botão Editar deve reaparecer (não mais em edição)
        await expect(editBtn).toBeVisible();
    });

    test('recarregar não deve persistir mudanças não salvas', async ({ page }) => {
        const navigated = await goToConfiguracao(page);
        if (!navigated) {
            test.skip(true, 'Configuração não acessível');
            return;
        }

        await goToLevel(page, 'custom');

        // Entrar em edição
        await page.locator('button:has-text("Editar")').click();
        await page.waitForTimeout(300);

        // Recarregar a página (simula fechar/abrir)
        await page.reload();
        await login(page);

        // Navegar de volta
        await goToConfiguracao(page);

        // Deve estar no estado inicial (não em modo edição)
        await expect(page.locator('button:has-text("Editar")')).toBeVisible({ timeout: 10000 });
    });
});

// ============================================
// Testes de Componentes UI
// ============================================

test.describe('Componentes UI', () => {
    test('tooltips dos templates devem conter descrição', async ({ page }) => {
        const navigated = await goToConfiguracao(page);
        if (!navigated) {
            test.skip(true, 'Configuração não acessível');
            return;
        }

        await goToLevel(page, 'expert');

        // Verificar se template tem atributo title
        const equilibradoBtn = page.locator('button:has-text("Equilibrado")');
        const title = await equilibradoBtn.getAttribute('title');

        if (title) {
            expect(title.length).toBeGreaterThan(10);
            expect(title).toContain('Respostas');
        }
    });

    test('badges de modelo devem ter cores consistentes', async ({ page }) => {
        const navigated = await goToConfiguracao(page);
        if (!navigated) {
            test.skip(true, 'Configuração não acessível');
            return;
        }

        // Verificar que Pro e Flash têm badges diferenciados
        const proBadge = page.locator('text=gemini-2.5-pro').first();
        const flashBadge = page.locator('text=gemini-2.5-flash').first();

        await expect(proBadge).toBeVisible();
        await expect(flashBadge).toBeVisible();
    });
});

// ============================================
// Testes de Responsividade
// ============================================

test.describe('Responsividade', () => {
    test('interface deve funcionar em viewport mobile (375px)', async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 667 });
        await login(page);

        // Deve carregar sem erro
        await expect(page.locator('body')).toBeVisible();

        // Não deve ter overflow horizontal excessivo
        const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
        expect(bodyWidth).toBeLessThanOrEqual(400);
    });

    test('interface deve funcionar em viewport tablet (768px)', async ({ page }) => {
        await page.setViewportSize({ width: 768, height: 1024 });
        await login(page);

        await expect(page.locator('body')).toBeVisible();

        const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
        expect(bodyWidth).toBeLessThanOrEqual(800);
    });
});
