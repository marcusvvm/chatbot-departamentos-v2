"use client"

import { useState } from "react"
import { Icons } from "@/components/ui/icons"

interface LoginScreenProps {
    onLogin: (username: string, password: string) => boolean
}

export function LoginScreen({ onLogin }: LoginScreenProps) {
    const [username, setUsername] = useState("")
    const [password, setPassword] = useState("")
    const [error, setError] = useState("")
    const [isLoading, setIsLoading] = useState(false)

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        setError("")
        setIsLoading(true)

        // Simulate async validation
        setTimeout(() => {
            const success = onLogin(username, password)
            if (!success) {
                setError("Usuário ou senha inválidos")
                setPassword("")
            }
            setIsLoading(false)
        }, 300)
    }

    return (
        <div className="flex h-screen w-full items-center justify-center bg-[#000000]">
            <div className="w-full max-w-md space-y-8 px-4">
                {/* Logo/Header */}
                <div className="text-center">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white/5 border border-white/10">
                        <img src="/crea-icone.ico" alt="CREA-GO" className="h-10 w-10 rounded-full object-cover" />
                    </div>
                    <h2 className="text-3xl font-bold text-white">CREA-GO BIA</h2>
                    <p className="mt-2 text-sm text-zinc-400">Inteligência de Dados</p>
                </div>

                {/* Login Form */}
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-4">
                        {/* Username */}
                        <div>
                            <label htmlFor="username" className="block text-sm font-medium text-zinc-300 mb-2">
                                Usuário
                            </label>
                            <input
                                id="username"
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                required
                                autoComplete="username"
                                className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-3 text-white placeholder-zinc-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 transition-colors"
                                placeholder="Digite seu usuário"
                                disabled={isLoading}
                            />
                        </div>

                        {/* Password */}
                        <div>
                            <label htmlFor="password" className="block text-sm font-medium text-zinc-300 mb-2">
                                Senha
                            </label>
                            <input
                                id="password"
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                autoComplete="current-password"
                                className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-3 text-white placeholder-zinc-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 transition-colors"
                                placeholder="Digite sua senha"
                                disabled={isLoading}
                            />
                        </div>
                    </div>

                    {/* Error Message */}
                    {error && (
                        <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3">
                            <div className="flex items-center gap-2">
                                <Icons.AlertTriangle className="h-4 w-4 text-red-500" />
                                <p className="text-sm text-red-400">{error}</p>
                            </div>
                        </div>
                    )}

                    {/* Submit Button */}
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full rounded-lg bg-white px-4 py-3 text-sm font-semibold text-black hover:bg-zinc-200 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-zinc-900 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                    >
                        {isLoading && <Icons.Spinner className="h-4 w-4 animate-spin" />}
                        {isLoading ? "Entrando..." : "Entrar"}
                    </button>
                </form>

                {/* Footer Info */}
                <div className="text-center text-xs text-zinc-600">
                    <p>Sistema de Acesso Interno</p>
                    <p className="mt-1">CREA-GO © 2025</p>
                </div>
            </div>
        </div>
    )
}
