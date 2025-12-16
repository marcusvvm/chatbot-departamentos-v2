"use client"

import { Sidebar } from "@/components/sidebar"
import { MainArea } from "@/components/main-area"
import { SettingsModal } from "@/components/settings-modal"
import { LoginScreen } from "@/components/login-screen"
import { useState, useEffect } from "react"
import type { Department, RagFile } from "@/lib/types"
import { apiClient } from "@/lib/api-client"
import { validateCredentials, isSessionValid, type UserProfile } from "@/lib/auth-config"
import { getPermissions, type Permissions } from "@/lib/permissions/rules"

import { Icons } from "@/components/ui/icons"

export default function Page() {
  // Auth State
  const [user, setUser] = useState<UserProfile | null>(null)
  const [permissions, setPermissions] = useState<Permissions | null>(null)

  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)

  // State for initial app loading
  const [isAppLoading, setIsAppLoading] = useState(true)

  // State for files from API
  const [files, setFiles] = useState<RagFile[]>([])
  const [isLoadingFiles, setIsLoadingFiles] = useState(false)

  const [departments, setDepartments] = useState<Department[]>([])
  const [activeDepartment, setActiveDepartment] = useState<Department | null>(null)

  // State for initial tab
  const [initialTab, setInitialTab] = useState<"sources" | "admin" | "account" | undefined>(undefined)

  const [initialCreateDepartment, setInitialCreateDepartment] = useState(false)

  // Check session on mount
  useEffect(() => {
    const stored = localStorage.getItem('bia-session')
    if (stored) {
      try {
        const storedUser = JSON.parse(stored) as UserProfile
        if (isSessionValid(storedUser)) {
          setUser(storedUser)
          setPermissions(getPermissions(storedUser.role))
        } else {
          localStorage.removeItem('bia-session')
        }
      } catch (e) {
        localStorage.removeItem('bia-session')
      }
    }
  }, [])

  // Sincronizar departamentos com corpora da API no mount
  useEffect(() => {
    const syncDepartments = async () => {
      try {
        const corpora = await apiClient.getCorpora()

        const syncedDepartments: Department[] = corpora.map((corpus) => ({
          id: corpus.id,                    // Usar corpus_id como id local
          corpus_id: corpus.id,             // Persistir corpus_id
          name: corpus.display_name.replace('DEP-', ''), // Remover prefixo
          description: corpus.description || '',  // API retorna descrição
          display_name: corpus.display_name,
          status: 'active',                 // Corpora já criados
          create_time: corpus.create_time,
          update_time: corpus.update_time
        }))

        setDepartments(syncedDepartments)

        // Definir primeiro departamento como ativo
        if (syncedDepartments.length > 0 && !activeDepartment) {
          setActiveDepartment(syncedDepartments[0])
        }
      } catch (error) {
        console.error('Erro ao sincronizar departamentos:', error)
        // Não bloqueia a aplicação, apenas loga erro
      } finally {
        // Remove loading screen after fetch (success or error)
        // Add a small delay for smoother transition if it's too fast
        setTimeout(() => setIsAppLoading(false), 500)
      }
    }

    // Only sync if user is authenticated
    if (user) {
      syncDepartments()
    }
  }, [user]) // Executar quando usuário logar

  const handleOpenSettings = (options?: {
    tab?: "sources" | "admin" | "account"
    createDepartment?: boolean
  }) => {
    if (options?.tab) {
      setInitialTab(options.tab)
    } else {
      setInitialTab(undefined)
    }

    if (options?.createDepartment) {
      setInitialCreateDepartment(true)
    } else {
      setInitialCreateDepartment(false)
    }

    setIsSettingsOpen(true)
  }

  const handleCloseSettings = () => {
    setIsSettingsOpen(false)
    // Reset initial states
    setTimeout(() => {
      setInitialTab(undefined)
      setInitialCreateDepartment(false)
    }, 200)
  }

  const handleLogin = (username: string, password: string): boolean => {
    const validated = validateCredentials(username, password)
    if (validated) {
      localStorage.setItem('bia-session', JSON.stringify(validated))
      setUser(validated)
      setPermissions(getPermissions(validated.role))
      return true
    }
    return false
  }

  const handleLogout = () => {
    localStorage.removeItem('bia-session')
    setUser(null)
    setPermissions(null)
    setDepartments([])
    setActiveDepartment(null)
    setFiles([])
  }


  const handleSaveDepartment = (department: Department) => {
    setDepartments((prev) => {
      const exists = prev.find((d) => d.id === department.id)
      if (exists) {
        return prev.map((d) => (d.id === department.id ? department : d))
      }
      return [...prev, department]
    })

    if (!activeDepartment) {
      setActiveDepartment(department)
    }
  }

  const handleDeleteDepartment = (id: string) => {
    setDepartments((prev) => prev.filter((d) => d.id !== id))

    // If deleting active department, switch to first available or null
    if (activeDepartment?.id === id) {
      const remaining = departments.filter((d) => d.id !== id)
      setActiveDepartment(remaining.length > 0 ? remaining[0] : null)
    }
  }

  const handleChangeDepartment = (department: Department) => {
    setActiveDepartment(department)
  }

  // Fetch files when active department changes
  useEffect(() => {
    if (!activeDepartment) {
      setFiles([])
      return
    }

    let cancelled = false
    setIsLoadingFiles(true)

    apiClient.getFiles(activeDepartment.id)
      .then((fetchedFiles) => {
        if (!cancelled) {
          setFiles(fetchedFiles)
        }
      })
      .catch((error) => {
        if (!cancelled) {
          console.error('Error fetching files:', error)
          setFiles([])
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingFiles(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [activeDepartment])

  // Delete File States
  const [fileToDelete, setFileToDelete] = useState<RagFile | null>(null)
  const [showDeleteAlert, setShowDeleteAlert] = useState(false)
  const [isDeletingFile, setIsDeletingFile] = useState(false)
  const [validationMessage, setValidationMessage] = useState("")
  const [showValidationError, setShowValidationError] = useState(false)

  const handleRequestDelete = (file: RagFile) => {
    setFileToDelete(file)
    setShowDeleteAlert(true)
  }

  const confirmDeleteFile = async () => {
    if (!fileToDelete || !activeDepartment?.corpus_id) return

    setIsDeletingFile(true)

    try {
      await apiClient.deleteFile(activeDepartment.corpus_id, fileToDelete.id)

      // Remove from state
      setFiles((prev) => prev.filter((f) => f.id !== fileToDelete.id))

      setIsDeletingFile(false)
      setShowDeleteAlert(false)
      setFileToDelete(null)
    } catch (error: any) {
      setIsDeletingFile(false)

      if (error.message.includes('404')) {
        // File doesn't exist anymore -> Remove from state
        setFiles((prev) => prev.filter((f) => f.id !== fileToDelete.id))
        setShowDeleteAlert(false)
        setFileToDelete(null)
      } else {
        setShowDeleteAlert(false)
        setValidationMessage(
          `⚠️ Erro ao deletar arquivo: ${error.message}. Tente novamente.`
        )
        setShowValidationError(true)
      }
    }
  }

  const handleFileUploaded = (file: RagFile) => {
    setFiles((prev) => [...prev, file])
  }

  const handleFileDeleted = (fileId: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== fileId))
  }

  // Auth Guard: Show login if no user
  if (!user) {
    return <LoginScreen onLogin={handleLogin} />
  }

  // Initial app loading screen
  if (isAppLoading) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center bg-[#000000] text-white">
        <div className="flex flex-col items-center gap-6 animate-in fade-in zoom-in duration-500">
          <div className="relative">
            <div className="absolute inset-0 bg-blue-500/20 blur-xl rounded-full" />
            <img src="/crea-icone.ico" alt="CREA-GO Logo" className="w-16 h-16 rounded-full object-cover relative z-10 shadow-2xl" />
          </div>
          <div className="flex flex-col items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">CREA-GO BIA</h1>
            <div className="flex items-center gap-2 text-zinc-500 text-sm">
              <Icons.Spinner className="h-4 w-4 animate-spin" />
              <span>Iniciando sistema...</span>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-[#000000] text-white overflow-hidden font-sans selection:bg-zinc-800 selection:text-white animate-in fade-in duration-500">
      <Sidebar
        isOpen={isSidebarOpen}
        isCollapsed={isSidebarCollapsed}
        onToggle={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        onOpenSettings={handleOpenSettings}
        files={files}
        activeDepartment={activeDepartment}
        isLoading={isLoadingFiles}
        onDeleteFile={handleRequestDelete}
        onFileClick={() => handleOpenSettings({ tab: "sources" })}
        permissions={permissions!}
        onLogout={handleLogout}
      />

      <MainArea
        activeDepartment={activeDepartment}
        departments={departments}
        onChangeDepartment={setActiveDepartment}
        onOpenSettings={handleOpenSettings}
        isLoading={isLoadingFiles}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={handleCloseSettings}
        files={files}
        departments={departments}
        onSaveDepartment={handleSaveDepartment}
        onDeleteDepartment={handleDeleteDepartment}
        onFileUploaded={handleFileUploaded}
        onFileDeleted={handleFileDeleted}
        initialTab={initialTab}
        initialCreateDepartment={initialCreateDepartment}
        activeDepartment={activeDepartment}
        permissions={permissions!}
      />

      {/* Delete File Alert */}
      {showDeleteAlert && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#1E1E1E] border border-[#333] rounded-lg p-6 w-[400px] shadow-2xl animate-in zoom-in-95">
            <h3 className="text-white font-semibold text-lg mb-2">Deletar arquivo?</h3>
            <p className="text-zinc-400 text-sm mb-6">
              Tem certeza que deseja deletar o arquivo <strong>{fileToDelete?.display_name}</strong>?
              Esta ação não pode ser desfeita.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowDeleteAlert(false)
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

      {/* Validation Error */}
      {showValidationError && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#1E1E1E] border border-[#333] rounded-lg p-6 w-[400px] shadow-2xl animate-in zoom-in-95">
            <div className="flex items-center gap-3 mb-2">
              <div className="h-8 w-8 rounded-full bg-red-500/10 flex items-center justify-center text-red-500">
                <Icons.X className="h-5 w-5" />
              </div>
              <h3 className="text-white font-semibold text-lg">Erro</h3>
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
    </div>
  )
}
