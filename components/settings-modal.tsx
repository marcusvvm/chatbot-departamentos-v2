"use client"

import React from "react"
import { Icons } from "@/components/ui/icons"
import { cn } from "@/lib/utils"
import { useState, useEffect } from "react"
import type { RagFile, Department } from "@/lib/types"
import type { Permissions } from "@/lib/permissions/rules"
import { FileText, FileCode } from "lucide-react"
import { apiClient } from "@/lib/api-client"
import { ConfigView } from "@/components/config/config-view"

interface SettingsModalProps {
    isOpen: boolean
    onClose: () => void
    files: RagFile[]
    departments: Department[]
    onSaveDepartment: (dept: Department) => void
    onDeleteDepartment: (id: string) => void
    onFileUploaded: (file: RagFile) => void
    onFileDeleted: (fileId: string) => void
    initialTab?: SettingsTab
    initialCreateDepartment?: boolean
    activeDepartment: Department | null
    permissions: Permissions
}

type SettingsTab = "sources" | "admin" | "account"
type AdminView = "admin-list" | "departments-list" | "department-detail" | "department-config"

export function SettingsModal({
    isOpen,
    onClose,
    files,
    departments,
    onSaveDepartment,
    onDeleteDepartment,
    onFileUploaded,
    onFileDeleted,
    initialTab,
    initialCreateDepartment,
    activeDepartment,
    permissions,
}: SettingsModalProps) {
    const [activeTab, setActiveTab] = useState<SettingsTab>("sources")
    const [adminView, setAdminView] = useState<AdminView>("admin-list")
    const fileInputRef = React.createRef<HTMLInputElement>()

    const [selectedDepartment, setSelectedDepartment] = useState<Department | null>(null)
    const [isDirty, setIsDirty] = useState(false)

    const [showDirtyAlert, setShowDirtyAlert] = useState(false)
    const [showUploadInfo, setShowUploadInfo] = useState(false)
    const [showDeleteDepartmentAlert, setShowDeleteDepartmentAlert] = useState(false)
    const [showValidationError, setShowValidationError] = useState(false)
    const [validationMessage, setValidationMessage] = useState("")

    const [isSaving, setIsSaving] = useState(false)
    const [isUploading, setIsUploading] = useState(false)
    const [showUploadSuccess, setShowUploadSuccess] = useState(false)
    const [isDeleting, setIsDeleting] = useState(false)

    // Delete File States
    const [fileToDelete, setFileToDelete] = useState<RagFile | null>(null)
    const [showDeleteFileAlert, setShowDeleteFileAlert] = useState(false)
    const [isDeletingFile, setIsDeletingFile] = useState(false)

    const [draftDepartment, setDraftDepartment] = useState<Partial<Department>>({})

    useEffect(() => {
        if (isOpen && initialTab) {
            setActiveTab(initialTab)
            if (initialTab === "admin") {
                setAdminView("admin-list")
                if (initialCreateDepartment) {
                    setAdminView("department-detail")
                    handleNewDepartment()
                }
            }
        }
    }, [isOpen, initialTab, initialCreateDepartment])

    useEffect(() => {
        if (!isOpen) {
            const timer = setTimeout(() => {
                setAdminView("admin-list")
                setSelectedDepartment(null)
                setIsDirty(false)
                setShowDeleteDepartmentAlert(false)
                setActiveTab("sources")
            }, 300)
            return () => clearTimeout(timer)
        }
    }, [isOpen])

    const handleClose = () => {
        if (isDirty) {
            setShowDirtyAlert(true)
        } else {
            onClose()
        }
    }

    const handleBack = () => {
        if (isDirty) {
            setShowDirtyAlert(true)
            return
        }

        if (activeTab === "admin") {
            if (adminView === "department-config") {
                setAdminView("department-detail")
            } else if (adminView === "department-detail") {
                setAdminView("departments-list")
                setSelectedDepartment(null)
            } else if (adminView === "departments-list") {
                setAdminView("admin-list")
            }
        }
    }

    const confirmDiscard = () => {
        setIsDirty(false)
        setShowDirtyAlert(false)

        if (activeTab === "admin") {
            if (adminView === "department-detail") {
                setAdminView("departments-list")
                setSelectedDepartment(null)
            } else {
                onClose()
            }
        }
    }

    const handleSelectDepartment = (dept: Department) => {
        setSelectedDepartment(dept)
        setDraftDepartment({ ...dept })
        setAdminView("department-detail")
    }

    const handleNewDepartment = () => {
        setSelectedDepartment(null)
        setDraftDepartment({ name: "", description: "" })
        setAdminView("department-detail")
    }

    const handleSaveDepartment = async () => {
        // Validação
        if (!draftDepartment.name?.trim() || !draftDepartment.description?.trim()) {
            setValidationMessage("Nome e descrição são obrigatórios.")
            setShowValidationError(true)
            return
        }

        setIsSaving(true)

        try {
            // CRÍTICO: Chamar API ANTES de adicionar ao estado
            const corpus = await apiClient.createCorpus(
                draftDepartment.name.trim(),
                draftDepartment.description.trim()
            )

            // ✅ Sucesso: Criar departamento com corpus_id
            const newDepartment: Department = {
                id: corpus.id,                     // Usar corpus_id como id
                corpus_id: corpus.id,              // Persistir corpus_id
                name: draftDepartment.name.trim(),
                description: draftDepartment.description.trim(),
                display_name: corpus.display_name, //Com prefixo DEP-
                status: "active",                  // Já criado com sucesso
                create_time: corpus.create_time,
                update_time: corpus.update_time
            }

            // ✅ Adicionar ao estado SOMENTE após sucesso
            onSaveDepartment(newDepartment)

            setIsSaving(false)
            setIsDirty(false)
            setAdminView("departments-list")
            setSelectedDepartment(null)
            setDraftDepartment({})
        } catch (error: any) {
            setIsSaving(false)

            // ❌ Erro: NÃO adicionar departamento ao estado

            // Mensagens específicas por tipo de erro
            if (error.message.includes('409')) {
                setValidationMessage(
                    "⚠️ Departamento com este nome já existe no sistema. " +
                    "Escolha outro nome e tente novamente."
                )
            } else if (error.message.includes('502')) {
                setValidationMessage(
                    "⚠️ Erro no servidor Google Cloud. " +
                    "Tente novamente em alguns instantes. Se o erro persistir, contacte o suporte."
                )
            } else if (error.message.includes('Not authenticated') || error.message.includes('401')) {
                setValidationMessage(
                    "⚠️ Erro de autenticação. Verifique se o token da API está configurado corretamente."
                )
            } else {
                setValidationMessage(
                    `⚠️ Erro ao criar departamento: ${error.message}. ` +
                    "Tente novamente ou contacte o suporte se o problema persistir."
                )
            }

            setShowValidationError(true)

            // CRÍTICO: Departamento NÃO foi adicionado ao estado
            // Usuário pode tentar novamente com segurança
        }
    }

    const handleDeleteDepartment = async () => {
        if (!selectedDepartment) return

        setIsDeleting(true)

        try {
            // Deletar corpus na API se existir
            if (selectedDepartment.corpus_id) {
                await apiClient.deleteCorpus(selectedDepartment.corpus_id)
            }

            // ✅ Sucesso: Remover do estado
            onDeleteDepartment(selectedDepartment.id)

            setIsDeleting(false)
            setShowDeleteDepartmentAlert(false)
            setAdminView("departments-list")
            setSelectedDepartment(null)
        } catch (error: any) {
            setIsDeleting(false)

            // Tratamento específico por erro
            if (error.message.includes('404')) {
                // ✅ Corpus não existe mais → Remover departamento
                // (consistência: se não há corpus, departamento é inválido)
                onDeleteDepartment(selectedDepartment.id)
                setShowDeleteDepartmentAlert(false)
                setAdminView("departments-list")
                setSelectedDepartment(null)
            } else {
                // ❌ Erro real → Manter departamento, avisar usuário
                setShowDeleteDepartmentAlert(false)

                if (error.message.includes('502')) {
                    setValidationMessage(
                        "⚠️ Erro ao deletar departamento no servidor Google Cloud. " +
                        "Tente novamente em alguns instantes."
                    )
                } else {
                    setValidationMessage(
                        `⚠️ Erro ao deletar departamento: ${error.message}. ` +
                        "Tente novamente."
                    )
                }

                setShowValidationError(true)
            }
        }
    }

    const confirmDeleteFile = async () => {
        if (!fileToDelete || !activeDepartment?.corpus_id) return

        setIsDeletingFile(true)

        try {
            await apiClient.deleteFile(activeDepartment.corpus_id, fileToDelete.id)

            // Remover do estado SOMENTE após sucesso
            onFileDeleted(fileToDelete.id)

            setIsDeletingFile(false)
            setShowDeleteFileAlert(false)
            setFileToDelete(null)
        } catch (error: any) {
            setIsDeletingFile(false)

            if (error.message.includes('404')) {
                // Arquivo não existe mais → Remover do estado
                onFileDeleted(fileToDelete.id)
                setShowDeleteFileAlert(false)
                setFileToDelete(null)
            } else {
                setShowDeleteFileAlert(false)

                if (error.message.includes('502')) {
                    setValidationMessage(
                        "⚠️ Erro ao deletar arquivo no servidor Google Cloud. " +
                        "Tente novamente em alguns instantes."
                    )
                } else {
                    setValidationMessage(
                        `⚠️ Erro ao deletar arquivo: ${error.message}. ` +
                        "Tente novamente."
                    )
                }

                setShowValidationError(true)
            }
        }
    }

    const canSaveDepartment =
        (draftDepartment.name?.trim() || "").length > 0 && (draftDepartment.description?.trim() || "").length > 0

    const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFiles = event.target.files
        if (!selectedFiles || selectedFiles.length === 0) return

        // Validar corpus_id
        if (!activeDepartment?.corpus_id) {
            setValidationMessage("⚠️ Departamento inválido. Corpus ID ausente.")
            setShowValidationError(true)
            return
        }

        const file = selectedFiles[0]
        const allowedTypes = [".pdf", ".txt", ".docx", ".md"]
        const maxSize = 25 * 1024 * 1024

        // Validação client-side
        const fileExtension = "." + file.name.split(".").pop()?.toLowerCase()
        const isValidType = allowedTypes.includes(fileExtension)
        const isValidSize = file.size <= maxSize

        if (!isValidType) {
            setValidationMessage("⚠️ Tipo de arquivo inválido. Tipos permitidos: PDF, TXT, DOCX, MD.")
            setShowValidationError(true)
            if (fileInputRef.current) fileInputRef.current.value = ""
            return
        }

        if (!isValidSize) {
            setValidationMessage("⚠️ Arquivo muito grande (máximo 25MB).")
            setShowValidationError(true)
            if (fileInputRef.current) fileInputRef.current.value = ""
            return
        }

        setIsUploading(true)

        try {
            const uploadedFile = await apiClient.uploadFile(activeDepartment.corpus_id, file)

            // Adicionar ao estado SOMENTE após sucesso
            onFileUploaded(uploadedFile)

            setIsUploading(false)
            setShowUploadSuccess(true)
            if (fileInputRef.current) fileInputRef.current.value = ""

            // Auto-fechar mensagem de sucesso
            setTimeout(() => setShowUploadSuccess(false), 3000)
        } catch (error: any) {
            setIsUploading(false)

            if (error.message.includes('404')) {
                setValidationMessage(
                    "⚠️ Departamento não encontrado. O corpus pode ter sido deletado. " +
                    "Atualize a página ou recrie o departamento."
                )
            } else if (error.message.includes('413')) {
                setValidationMessage("⚠️ Arquivo muito grande (máximo 25MB).")
            } else if (error.message.includes('415')) {
                setValidationMessage("⚠️ Tipo de arquivo não suportado.")
            } else if (error.message.includes('502')) {
                setValidationMessage(
                    "⚠️ Erro no servidor Google Cloud. " +
                    "Tente novamente em alguns instantes."
                )
            } else {
                setValidationMessage(
                    `⚠️ Erro ao fazer upload: ${error.message}. ` +
                    "Tente novamente."
                )
            }

            setShowValidationError(true)
            if (fileInputRef.current) fileInputRef.current.value = ""
        }
    }

    const getFileIcon = (displayName: string) => {
        const extension = displayName.split('.').pop()?.toUpperCase() || ''

        switch (extension) {
            case 'PDF':
            case 'DOCX':
            case 'TXT':
                return <FileText className="h-4 w-4" />
            case 'MD':
                return <FileCode className="h-4 w-4" />
            default:
                return <Icons.File className="h-4 w-4" />
        }
    }

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-[2px] animate-in fade-in duration-200">
            <div className="absolute inset-0" onClick={handleClose} />

            {/* Upload Info Alert */}
            {showUploadInfo && (
                <div className="absolute inset-0 z-[110] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-[#1E1E1E] border border-[#333] rounded-lg p-6 w-[400px] shadow-2xl animate-in zoom-in-95">
                        <div className="flex items-center gap-3 mb-2">
                            <div className="h-8 w-8 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500">
                                <Icons.AlertTriangle className="h-5 w-5" />
                            </div>
                            <h3 className="text-white font-semibold text-lg">Funcionalidade em Desenvolvimento</h3>
                        </div>
                        <p className="text-zinc-400 text-sm leading-relaxed">
                            O upload de arquivos está sendo implementado. Em breve você poderá adicionar documentos aos seus departamentos.
                        </p>
                        <div className="mt-6 flex justify-end">
                            <button
                                onClick={() => setShowUploadInfo(false)}
                                className="bg-white text-black px-4 py-2 rounded-md text-sm font-medium hover:bg-zinc-200 transition-colors cursor-pointer"
                            >
                                Entendi
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete File Alert */}
            {showDeleteFileAlert && (
                <div className="absolute inset-0 z-[110] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-[#1E1E1E] border border-[#333] rounded-lg p-6 w-[400px] shadow-2xl animate-in zoom-in-95">
                        <h3 className="text-white font-semibold text-lg mb-2">Deletar arquivo?</h3>
                        <p className="text-zinc-400 text-sm mb-6">
                            Tem certeza que deseja deletar o arquivo <strong>{fileToDelete?.display_name}</strong>?
                            Esta ação não pode ser desfeita.
                        </p>
                        <div className="flex justify-end gap-3">
                            <button
                                onClick={() => {
                                    setShowDeleteFileAlert(false)
                                    setFileToDelete(null)
                                }}
                                disabled={isDeletingFile}
                                className="px-4 py-2 text-sm font-medium text-white hover:bg-[#333] rounded-md transition-colors disabled:opacity-50 cursor-pointer"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={confirmDeleteFile}
                                disabled={isDeletingFile}
                                className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                            >
                                {isDeletingFile && <Icons.Spinner className="h-3 w-3 animate-spin" />}
                                {isDeletingFile ? "Deletando..." : "Confirmar"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {showUploadSuccess && (
                <div className="absolute inset-0 z-[110] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-[#1E1E1E] border border-[#333] rounded-lg p-6 w-[400px] shadow-2xl animate-in zoom-in-95">
                        <div className="flex items-center gap-3 mb-2">
                            <div className="h-8 w-8 rounded-full bg-green-500/10 flex items-center justify-center text-green-500">
                                <Icons.Check className="h-5 w-5" />
                            </div>
                            <h3 className="text-white font-semibold text-lg">Arquivo Carregado!</h3>
                        </div>
                        <p className="text-zinc-400 text-sm leading-relaxed">
                            ✅ Upload concluído com sucesso. A indexação pode levar até 1 minuto.
                        </p>
                    </div>
                </div>
            )}

            {/* Dirty Alert */}
            {showDirtyAlert && (
                <div className="absolute inset-0 z-[110] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-[#1E1E1E] border border-[#333] rounded-lg p-6 w-[400px] shadow-2xl animate-in zoom-in-95">
                        <h3 className="text-white font-semibold text-lg mb-2">Descartar alterações?</h3>
                        <p className="text-zinc-400 text-sm mb-6">
                            Você tem alterações não salvas. Se sair agora, elas serão perdidas.
                        </p>
                        <div className="flex justify-end gap-3">
                            <button
                                onClick={() => setShowDirtyAlert(false)}
                                className="px-4 py-2 text-sm font-medium text-white hover:bg-[#333] rounded-md transition-colors cursor-pointer"
                            >
                                Continuar Editando
                            </button>
                            <button
                                onClick={confirmDiscard}
                                className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors cursor-pointer"
                            >
                                Descartar
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Department Delete Alert */}
            {showDeleteDepartmentAlert && (
                <div className="absolute inset-0 z-[110] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-[#1E1E1E] border border-[#333] rounded-lg p-6 w-[400px] shadow-2xl animate-in zoom-in-95">
                        <h3 className="text-white font-semibold text-lg mb-2">Excluir departamento?</h3>
                        <p className="text-zinc-400 text-sm mb-6">
                            Tem certeza que deseja excluir este departamento? Esta ação não pode ser desfeita.
                        </p>
                        <div className="flex justify-end gap-3">
                            <button
                                onClick={() => setShowDeleteDepartmentAlert(false)}
                                disabled={isDeleting}
                                className="px-4 py-2 text-sm font-medium text-white hover:bg-[#333] rounded-md transition-colors disabled:opacity-50 cursor-pointer"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={handleDeleteDepartment}
                                disabled={isDeleting}
                                className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                            >
                                {isDeleting && <Icons.Spinner className="h-3 w-3 animate-spin" />}
                                {isDeleting ? "Excluindo..." : "Confirmar Exclusão"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Validation Error */}
            {showValidationError && (
                <div className="absolute inset-0 z-[110] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-[#1E1E1E] border border-[#333] rounded-lg p-6 w-[400px] shadow-2xl animate-in zoom-in-95">
                        <div className="flex items-center gap-3 mb-2">
                            <div className="h-8 w-8 rounded-full bg-red-500/10 flex items-center justify-center text-red-500">
                                <Icons.X className="h-5 w-5" />
                            </div>
                            <h3 className="text-white font-semibold text-lg">Erro de Validação</h3>
                        </div>
                        <p className="text-zinc-400 text-sm mb-6 leading-relaxed">{validationMessage}</p>
                        <div className="flex justify-end">
                            <button
                                onClick={() => setShowValidationError(false)}
                                className="px-4 py-2 text-sm font-medium text-black bg-white hover:bg-zinc-200 rounded-md transition-colors cursor-pointer"
                            >
                                Entendi
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div
                className="relative flex h-[600px] w-full max-w-4xl overflow-hidden rounded-xl bg-[#171717] shadow-2xl animate-in zoom-in-95 duration-200 border border-[#333]"
                role="dialog"
                aria-modal="true"
            >
                {/* Sidebar */}
                <div className="w-[280px] flex-shrink-0 border-r border-[#333] bg-[#171717] p-4">
                    <div className="flex items-center justify-between mb-8">
                        <button
                            onClick={handleClose}
                            className="text-gray-400 hover:text-white transition-colors cursor-pointer p-1 hover:bg-[#333] rounded-md"
                        >
                            <Icons.X className="h-5 w-5" />
                        </button>
                    </div>

                    <h2 className="mb-4 px-3 text-lg font-semibold text-white">Configurações</h2>
                    <div className="space-y-1">
                        <SettingsTabButton
                            active={activeTab === "sources"}
                            onClick={() => {
                                if (isDirty) setShowDirtyAlert(true)
                                else setActiveTab("sources")
                            }}
                            label="Arquivos"
                            icon={<Icons.File className="h-4 w-4" />}
                        />
                        {permissions.departments.create && (
                            <SettingsTabButton
                                active={activeTab === "admin"}
                                onClick={() => {
                                    if (isDirty) setShowDirtyAlert(true)
                                    else setActiveTab("admin")
                                }}
                                label="Administração"
                                icon={<Icons.Settings className="h-4 w-4" />}
                            />
                        )}
                        <SettingsTabButton
                            active={activeTab === "account"}
                            onClick={() => {
                                if (isDirty) setShowDirtyAlert(true)
                                else setActiveTab("account")
                            }}
                            label="Conta"
                            icon={<Icons.User className="h-4 w-4" />}
                        />
                    </div>
                </div>

                {/* Main Content */}
                <div className="flex-1 bg-[#000000] flex flex-col overflow-hidden">
                    {/* Breadcrumb for admin views */}
                    {adminView !== "admin-list" && activeTab === "admin" && (
                        <div className="h-14 border-b border-[#222] flex items-center justify-between px-6 shrink-0">
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={handleBack}
                                    className="mr-2 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                                >
                                    <Icons.ArrowLeft className="h-4 w-4" />
                                </button>

                                <button
                                    onClick={() => {
                                        if (isDirty) setShowDirtyAlert(true)
                                        else setAdminView("admin-list")
                                    }}
                                    className="text-sm text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer"
                                >
                                    Administração
                                </button>
                                <>
                                    <span className="text-zinc-600">/</span>
                                    <button
                                        onClick={() => {
                                            if (isDirty) setShowDirtyAlert(true)
                                            else setAdminView("departments-list")
                                        }}
                                        className={cn(
                                            "text-sm transition-colors",
                                            adminView === "departments-list"
                                                ? "text-white cursor-default"
                                                : "text-zinc-400 hover:text-zinc-300 cursor-pointer",
                                        )}
                                    >
                                        Departamentos
                                    </button>
                                </>
                                {adminView === "department-detail" && (
                                    <>
                                        <span className="text-zinc-600">/</span>
                                        <span className="text-sm text-white">{selectedDepartment?.name || "Novo Departamento"}</span>
                                    </>
                                )}
                            </div>
                        </div>
                    )}

                    <div className="flex-1 overflow-y-auto p-8">
                        {/* SOURCES TAB - SIMPLIFIED */}
                        {activeTab === "sources" && (
                            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h2 className="text-xl font-semibold text-white mb-2">Arquivos do Departamento</h2>
                                        <p className="text-sm text-zinc-400 leading-relaxed">
                                            {activeDepartment
                                                ? `Arquivos indexados no departamento "${activeDepartment.name}".`
                                                : "Selecione um departamento para ver os arquivos."}
                                        </p>
                                    </div>

                                    {permissions.files.upload && activeDepartment && (
                                        <>
                                            <input
                                                type="file"
                                                ref={fileInputRef}
                                                className="hidden"
                                                onChange={handleFileUpload}
                                                accept=".pdf,.txt,.docx,.md"
                                            />
                                            <button
                                                onClick={() => fileInputRef.current?.click()}
                                                disabled={!activeDepartment.corpus_id || isUploading}
                                                className="flex items-center gap-2 bg-white text-black px-4 py-2 rounded-md text-sm font-medium hover:bg-zinc-200 transition-colors cursor-pointer disabled:opacity-50"
                                            >
                                                {isUploading ? (
                                                    <Icons.Spinner className="h-4 w-4 animate-spin" />
                                                ) : (
                                                    <Icons.Plus className="h-4 w-4" />
                                                )}
                                                {isUploading ? "Enviando..." : "Adicionar Arquivos"}
                                            </button>
                                        </>
                                    )}
                                </div>


                                {!activeDepartment ? (
                                    <div className="p-6 border border-yellow-600/30 bg-yellow-500/5 rounded-lg">
                                        <div className="flex items-start gap-3">
                                            <Icons.AlertTriangle className="h-5 w-5 text-yellow-500 shrink-0 mt-0.5" />
                                            <div>
                                                <h3 className="text-yellow-500 font-medium text-sm mb-1">Nenhum departamento ativo</h3>
                                                <p className="text-zinc-400 text-sm leading-relaxed">
                                                    Para visualizar arquivos, você precisa primeiro{" "}
                                                    <button
                                                        onClick={() => {
                                                            setActiveTab("admin")
                                                            setAdminView("department-detail")
                                                            handleNewDepartment()
                                                        }}
                                                        className="text-blue-400 hover:text-blue-300 underline cursor-pointer"
                                                    >
                                                        criar um departamento
                                                    </button>
                                                    .
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                ) : files.length === 0 ? (
                                    <div className="p-8 text-center border border-zinc-800 rounded-lg bg-[#111]">
                                        <div className="inline-flex items-center justify-center h-12 w-12 rounded-full bg-zinc-900 border border-zinc-800 mb-4">
                                            <Icons.File className="h-6 w-6 text-zinc-500" />
                                        </div>
                                        <h3 className="text-white font-medium mb-1">Nenhum arquivo neste departamento</h3>
                                        <p className="text-sm text-zinc-500">
                                            Os arquivos carregados aparecerão aqui.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {files.map((file) => (
                                            <div
                                                key={file.id}
                                                className="flex items-center justify-between p-4 rounded-lg border border-zinc-800 bg-[#111] hover:bg-zinc-800/30 transition-colors"
                                            >
                                                <div className="flex items-center gap-4">
                                                    <div className="h-10 w-10 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-400">
                                                        {getFileIcon(file.display_name)}
                                                    </div>
                                                    <div>
                                                        <h3 className="text-sm font-medium text-white">{file.display_name}</h3>
                                                        <p className="text-xs text-zinc-500 mt-0.5">ID: {file.id}</p>
                                                    </div>
                                                </div>

                                                {permissions.files.delete && (
                                                    <button
                                                        onClick={() => {
                                                            setFileToDelete(file)
                                                            setShowDeleteFileAlert(true)
                                                        }}
                                                        className="text-zinc-600 hover:text-red-500 transition-colors cursor-pointer p-2"
                                                        title="Deletar arquivo"
                                                    >
                                                        <Icons.Trash className="h-4 w-4" />
                                                    </button>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* ADMIN TAB - UNCHANGED */}
                        {activeTab === "admin" && adminView === "admin-list" && (
                            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
                                <div>
                                    <h2 className="text-xl font-semibold text-white mb-2">Administração do Sistema</h2>
                                    <p className="text-sm text-zinc-400 leading-relaxed">
                                        Gerencie departamentos, usuários e configurações gerais do sistema.
                                    </p>
                                </div>

                                <div className="space-y-2">
                                    <button
                                        onClick={() => {
                                            if (isDirty) setShowDirtyAlert(true)
                                            else setAdminView("departments-list")
                                        }}
                                        className="w-full flex items-center justify-between p-4 rounded-lg border border-zinc-800 bg-[#111] hover:bg-zinc-800/50 hover:border-zinc-700 transition-all group text-left cursor-pointer"
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className="h-10 w-10 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0">
                                                <Icons.Building2 className="h-5 w-5 text-zinc-500 group-hover:text-blue-400 transition-colors" />
                                            </div>
                                            <div>
                                                <h3 className="text-sm font-medium text-white group-hover:text-blue-400 transition-colors">
                                                    Departamentos
                                                </h3>
                                                <p className="text-xs text-zinc-500 mt-0.5">Gerencie os departamentos do sistema</p>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-4">
                                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-zinc-800 text-zinc-400 border border-zinc-700">
                                                {departments.length} {departments.length === 1 ? "departamento" : "departamentos"}
                                            </span>
                                            <Icons.ChevronRight className="h-4 w-4 text-zinc-600 group-hover:text-zinc-300 transition-colors" />
                                        </div>
                                    </button>
                                </div>
                            </div>
                        )}

                        {activeTab === "admin" && adminView === "departments-list" && (
                            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h2 className="text-xl font-semibold text-white mb-1">Departamentos</h2>
                                        <p className="text-sm text-zinc-400">Gerencie os departamentos do sistema</p>
                                    </div>
                                    <button
                                        onClick={handleNewDepartment}
                                        className="flex items-center gap-2 bg-white text-black px-4 py-2 rounded-md text-sm font-medium hover:bg-zinc-200 transition-colors cursor-pointer"
                                    >
                                        <Icons.Plus className="h-4 w-4" />
                                        Novo Departamento
                                    </button>
                                </div>

                                <div className="space-y-2">
                                    {departments.length === 0 ? (
                                        <div className="p-8 text-center border border-zinc-800 rounded-lg bg-[#111]">
                                            <div className="inline-flex items-center justify-center h-12 w-12 rounded-full bg-zinc-900 border border-zinc-800 mb-4">
                                                <Icons.Building2 className="h-6 w-6 text-zinc-500" />
                                            </div>
                                            <h3 className="text-white font-medium mb-1">Nenhum departamento cadastrado</h3>
                                            <p className="text-sm text-zinc-500">Clique em "Novo Departamento" para criar o primeiro.</p>
                                        </div>
                                    ) : (
                                        departments.map((dept) => (
                                            <button
                                                key={dept.id}
                                                onClick={() => handleSelectDepartment(dept)}
                                                className="w-full flex items-center justify-between p-4 rounded-lg border border-zinc-800 bg-[#111] hover:bg-zinc-800/50 hover:border-zinc-700 transition-all group text-left cursor-pointer"
                                            >
                                                <div className="flex items-center gap-4">
                                                    <div className="h-10 w-10 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0">
                                                        <Icons.Building2 className="h-5 w-5 text-zinc-500 group-hover:text-blue-400 transition-colors" />
                                                    </div>
                                                    <div>
                                                        <h3 className="text-sm font-medium text-white group-hover:text-blue-400 transition-colors">
                                                            {dept.name}
                                                        </h3>
                                                        <p className="text-xs text-zinc-500 mt-0.5 line-clamp-1">{dept.description}</p>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-4">
                                                    {dept.status === "active" && (
                                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                                                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 mr-1.5" />
                                                            Ativo
                                                        </span>
                                                    )}
                                                    {dept.status === "syncing" && (
                                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-500/10 text-yellow-500 border border-yellow-500/20">
                                                            <Icons.Spinner className="h-3 w-3 mr-1.5 animate-spin" />
                                                            Sincronizando
                                                        </span>
                                                    )}
                                                    <Icons.ChevronRight className="h-4 w-4 text-zinc-600 group-hover:text-zinc-300 transition-colors" />
                                                </div>
                                            </button>
                                        ))
                                    )}
                                </div>
                            </div>
                        )}

                        {activeTab === "admin" && adminView === "department-detail" && (
                            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                                <div className="flex items-center justify-between pb-4 border-b border-zinc-800 mb-6">
                                    <h3 className="text-lg font-medium text-white">
                                        {selectedDepartment ? "Detalhes do Departamento" : "Novo Departamento"}
                                    </h3>
                                    <div className="flex items-center gap-2">
                                        {selectedDepartment ? (
                                            <button
                                                onClick={() => setShowDeleteDepartmentAlert(true)}
                                                className="px-3 py-1.5 text-sm font-medium text-red-500 hover:bg-red-500/10 hover:text-red-400 rounded-md transition-colors cursor-pointer"
                                            >
                                                Excluir
                                            </button>
                                        ) : (
                                            <button
                                                onClick={handleSaveDepartment}
                                                disabled={isSaving || !canSaveDepartment}
                                                className={cn(
                                                    "flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md transition-all",
                                                    canSaveDepartment
                                                        ? "bg-white text-black hover:bg-zinc-200 cursor-pointer"
                                                        : "bg-zinc-800 text-zinc-500 cursor-not-allowed opacity-50",
                                                )}
                                            >
                                                {isSaving && <Icons.Spinner className="h-3 w-3 animate-spin" />}
                                                {isSaving ? "Salvando..." : "Salvar"}
                                            </button>
                                        )}
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-2">
                                            Nome do Departamento *
                                        </label>
                                        <input
                                            type="text"
                                            maxLength={50}
                                            value={draftDepartment.name || ""}
                                            onChange={(e) => {
                                                setDraftDepartment({ ...draftDepartment, name: e.target.value })
                                                setIsDirty(true)
                                            }}
                                            disabled={!!selectedDepartment}
                                            className="w-full bg-[#111] border border-zinc-800 rounded-md px-4 py-2.5 text-white placeholder-zinc-600 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                                            placeholder="Ex: Tecnologia da Informação"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-2">
                                            Descrição *
                                        </label>
                                        <textarea
                                            maxLength={500}
                                            rows={4}
                                            value={draftDepartment.description || ""}
                                            onChange={(e) => {
                                                setDraftDepartment({ ...draftDepartment, description: e.target.value })
                                                setIsDirty(true)
                                            }}
                                            disabled={!!selectedDepartment}
                                            className="w-full bg-[#111] border border-zinc-800 rounded-md px-4 py-2.5 text-white placeholder-zinc-600 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all resize-none"
                                            placeholder="Descreva as responsabilidades e áreas de atuação deste departamento..."
                                        />
                                        <p className="text-xs text-zinc-500 mt-1">
                                            {(draftDepartment.description || "").length}/500 caracteres
                                        </p>
                                    </div>

                                    {/* Botão de Configuração - Apenas para departamentos existentes */}
                                    {selectedDepartment && (
                                        <div className="pt-4 border-t border-zinc-800 mt-4">
                                            <button
                                                onClick={() => setAdminView("department-config")}
                                                className="flex items-center gap-3 w-full p-4 rounded-lg border border-blue-500/20 bg-blue-500/5 hover:bg-blue-500/10 transition-all group text-left cursor-pointer"
                                            >
                                                <div className="h-10 w-10 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center shrink-0">
                                                    <Icons.Settings className="h-5 w-5 text-blue-400" />
                                                </div>
                                                <div className="flex-1">
                                                    <h4 className="text-sm font-medium text-white group-hover:text-blue-400 transition-colors">
                                                        Configuração do Departamento
                                                    </h4>
                                                    <p className="text-xs text-zinc-500 mt-0.5">
                                                        Personalize temperatura, RAG, persona e outros parâmetros
                                                    </p>
                                                </div>
                                                <Icons.ChevronRight className="h-4 w-4 text-zinc-600 group-hover:text-zinc-300 transition-colors" />
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* DEPARTMENT CONFIG VIEW */}
                        {activeTab === "admin" && adminView === "department-config" && selectedDepartment && (
                            <div className="h-full animate-in fade-in slide-in-from-right-4 duration-300">
                                <ConfigView
                                    corpusId={selectedDepartment.corpus_id || selectedDepartment.id}
                                    corpusName={selectedDepartment.name}
                                    onBack={() => setAdminView("department-detail")}
                                />
                            </div>
                        )}

                        {/* ACCOUNT TAB - UNCHANGED */}
                        {activeTab === "account" && (
                            <div className="flex items-center justify-center h-full">
                                <div className="text-center">
                                    <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-zinc-900 border border-zinc-800 mb-4">
                                        <Icons.User className="h-8 w-8 text-zinc-500" />
                                    </div>
                                    <h3 className="text-white font-medium mb-2">Em Breve</h3>
                                    <p className="text-sm text-zinc-500 max-w-xs">Configurações de conta estarão disponíveis em breve.</p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}

function SettingsTabButton({
    active,
    onClick,
    label,
    icon,
}: {
    active: boolean
    onClick: () => void
    label: string
    icon: React.ReactNode
}) {
    return (
        <button
            onClick={onClick}
            className={cn(
                "w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors cursor-pointer",
                active ? "bg-[#333] text-white" : "text-gray-400 hover:bg-[#222] hover:text-gray-200",
            )}
        >
            {icon}
            {label}
        </button>
    )
}
