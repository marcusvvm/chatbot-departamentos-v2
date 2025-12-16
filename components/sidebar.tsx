"use client"

import { Icons } from "@/components/ui/icons"
import { cn } from "@/lib/utils"
import type { RagFile, Department } from "@/lib/types"
import type { Permissions } from "@/lib/permissions/rules"
import { FileText, FileCode } from "lucide-react"

interface SidebarProps {
  isOpen: boolean
  isCollapsed: boolean
  onToggle: () => void
  onOpenSettings: (options?: { tab?: "sources" | "admin" | "account" }) => void
  files: RagFile[]
  onFileClick?: (id: string) => void
  activeDepartment: Department | null
  isLoading?: boolean
  onDeleteFile?: (file: RagFile) => void
  permissions: Permissions
  onLogout: () => void
}

export function Sidebar({
  isOpen,
  isCollapsed,
  onToggle,
  onOpenSettings,
  files,
  onFileClick,
  activeDepartment,
  isLoading = false,
  onDeleteFile,
  permissions,
  onLogout,
}: SidebarProps) {
  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-50 flex flex-col border-r border-[#333] bg-[#171717] transition-all duration-300 ease-in-out md:relative",
        !isOpen ? "-translate-x-full md:hidden" : "translate-x-0",
        isCollapsed ? "w-[60px]" : "w-[280px]",
      )}
    >
      <div className={cn("flex h-full flex-col", isCollapsed ? "items-center py-4" : "p-4")}>
        {/* Header - Menu Icon */}
        <div className={cn("flex items-center", isCollapsed ? "mb-6" : "mb-6")}>
          <button onClick={onToggle} className="text-gray-200 hover:text-white transition-colors cursor-pointer p-1">
            <Icons.Menu className="h-6 w-6" />
            <span className="sr-only">Menu</span>
          </button>
        </div>

        {/* New Source Button */}
        {permissions.files.upload && (
          <div className={cn("mb-6", isCollapsed && "w-full flex justify-center")}>
            {isCollapsed ? (
              <button
                onClick={() => onOpenSettings({ tab: "sources" })}
                disabled={!activeDepartment}
                className={cn(
                  "flex h-10 w-10 items-center justify-center rounded-full transition-colors",
                  activeDepartment
                    ? "bg-[#222] text-gray-200 hover:bg-[#2A2A2A] cursor-pointer"
                    : "bg-zinc-900 text-zinc-600 cursor-not-allowed opacity-50",
                )}
                title={!activeDepartment ? "Crie um departamento primeiro" : "Nova fonte de conhecimento"}
              >
                <Icons.Plus className="h-5 w-5" />
              </button>
            ) : (
              <button
                onClick={() => onOpenSettings({ tab: "sources" })}
                disabled={!activeDepartment}
                className={cn(
                  "flex h-10 w-full items-center justify-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors",
                  activeDepartment
                    ? "border-[#333] bg-[#222] text-gray-200 hover:bg-[#2A2A2A] hover:shadow-sm cursor-pointer"
                    : "border-zinc-800 bg-zinc-900 text-zinc-600 cursor-not-allowed opacity-50",
                )}
                title={!activeDepartment ? "Crie um departamento primeiro" : undefined}
              >
                <Icons.Plus className="h-4 w-4" />
                <span className="truncate">Nova fonte de conhecimento</span>
              </button>
            )}
          </div>
        )}

        {/* Files List */}
        <div
          className={cn(
            "flex-1 overflow-y-auto scrollbar-custom transition-opacity duration-200",
            isCollapsed ? "opacity-0 pointer-events-none hidden" : "opacity-100",
          )}
        >
          <h3 className="mb-2 px-2 text-xs font-medium uppercase tracking-wider text-gray-500">Arquivos</h3>
          <div className="space-y-1">
            {isLoading ? (
              // Skeleton Loader
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex w-full items-center justify-between rounded-md px-3 py-2">
                  <div className="h-4 w-24 bg-zinc-800 rounded animate-pulse" />
                  <div className="h-3 w-3 bg-zinc-800 rounded animate-pulse" />
                </div>
              ))
            ) : files.length === 0 ? (
              <div className="px-2 text-xs text-zinc-600 italic">
                {activeDepartment ? "Nenhum arquivo neste departamento" : "Crie um departamento primeiro"}
              </div>
            ) : (
              files.map((file) => (
                <FileItem
                  key={file.id}
                  file={file}
                  onClick={() => onFileClick?.(file.id)}
                  onDelete={() => onDeleteFile?.(file)}
                  canDelete={permissions.files.delete}
                />
              ))
            )}
          </div>
        </div>

        {/* Footer */}
        <div className={cn("mt-auto", isCollapsed ? "pb-2" : "pt-3")}>
          {!isCollapsed && <div className="mb-3 h-px w-full bg-[#333]" />}

          <div className={cn("flex flex-col gap-1")}>
            <button
              onClick={() => onOpenSettings()}
              className={cn(
                "flex items-center transition-colors hover:text-gray-200 cursor-pointer",
                isCollapsed
                  ? "justify-center text-gray-400 hover:bg-[#2A2A2A] p-2 rounded-lg"
                  : "w-full gap-3 rounded-lg px-3 py-2 text-sm text-gray-400 hover:bg-[#2A2A2A]",
              )}
              title="Configurações"
            >
              <Icons.Settings className={cn("h-5 w-5", !isCollapsed && "h-4 w-4")} />
              {!isCollapsed && <span>Configurações</span>}
            </button>

            <button
              onClick={onLogout}
              className={cn(
                "flex items-center transition-colors hover:text-gray-200 cursor-pointer",
                isCollapsed
                  ? "justify-center text-gray-400 hover:bg-[#2A2A2A] p-2 rounded-lg"
                  : "w-full gap-3 rounded-lg px-3 py-2 text-sm text-gray-400 hover:bg-[#2A2A2A]",
              )}
              title="Sair"
            >
              <Icons.LogOut className={cn("h-5 w-5", !isCollapsed && "h-4 w-4")} />
              {!isCollapsed && <span>Sair</span>}
            </button>
          </div>
        </div>
      </div>
    </aside>
  )
}

function FileItem({ file, onClick, onDelete, canDelete = true }: { file: RagFile; onClick: () => void; onDelete: () => void; canDelete?: boolean }) {
  const getFileIcon = () => {
    const extension = file.display_name.split('.').pop()?.toUpperCase() || ''

    switch (extension) {
      case 'PDF':
      case 'DOCX':
      case 'TXT':
        return <FileText className="h-3 w-3 text-gray-500 opacity-50 group-hover:opacity-100 transition-opacity" />
      case 'MD':
        return <FileCode className="h-3 w-3 text-gray-500 opacity-50 group-hover:opacity-100 transition-opacity" />
      default:
        return <Icons.File className="h-3 w-3 text-gray-500 opacity-50 group-hover:opacity-100 transition-opacity" />
    }
  }

  return (
    <div
      className="group flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm text-gray-300 hover:bg-[#2A2A2A] transition-colors"
    >
      <button
        onClick={onClick}
        className="flex-1 truncate pr-2 focus:outline-hidden cursor-pointer text-left"
      >
        {file.display_name}
      </button>

      <div className="flex items-center">
        {/* Show icon by default, show trash on hover if canDelete */}
        <div className="group-hover:hidden">
          {getFileIcon()}
        </div>
        {canDelete && (
          <button
            onClick={(e) => {
              e.stopPropagation()
              onDelete()
            }}
            className="hidden group-hover:block text-zinc-500 hover:text-red-500 transition-colors cursor-pointer"
            title="Deletar arquivo"
          >
            <Icons.Trash className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  )
}
