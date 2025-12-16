export interface UserProfile {
    username: string
    role: 'admin' | 'user'
    loginTime: number
}

export interface Credentials {
    username: string
    password: string
}

const USERS: Credentials[] = [
    { username: 'administrador', password: 'biacreago#2025' },
    { username: 'colaborador', password: 'usercreago#2025' }
]

export function validateCredentials(username: string, password: string): UserProfile | null {
    const user = USERS.find(u => u.username === username && u.password === password)
    if (!user) return null

    return {
        username: user.username,
        role: user.username === 'administrador' ? 'admin' : 'user',
        loginTime: Date.now()
    }
}

export function isSessionValid(user: UserProfile): boolean {
    const EIGHT_HOURS = 8 * 60 * 60 * 1000
    return (Date.now() - user.loginTime) < EIGHT_HOURS
}
