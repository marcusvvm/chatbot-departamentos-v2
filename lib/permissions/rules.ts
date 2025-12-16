export interface Permissions {
    chat: boolean
    departments: {
        view: boolean
        create: boolean
        edit: boolean
        delete: boolean
    }
    files: {
        view: boolean
        upload: boolean
        delete: boolean
    }
}

export const PERMISSIONS: Record<'admin' | 'user', Permissions> = {
    admin: {
        chat: true,
        departments: { view: true, create: true, edit: true, delete: true },
        files: { view: true, upload: true, delete: true }
    },
    user: {
        chat: true,
        departments: { view: true, create: false, edit: false, delete: false },
        files: { view: true, upload: false, delete: false }
    }
}

export function getPermissions(role: 'admin' | 'user'): Permissions {
    return PERMISSIONS[role]
}
