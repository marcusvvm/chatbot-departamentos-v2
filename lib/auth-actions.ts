"use server"

// Mock user database - PRESERVADO PARA REFERÊNCIA
const MOCK_USERS = {
  "admin@crea-go.org.br": { role: "root", departments: ["Jurídico", "TI", "Financeiro"] },
  "gestor.juridico@crea-go.org.br": { role: "admin", departments: ["Jurídico"] },
  "usuario@crea-go.org.br": { role: "user", departments: ["Jurídico"] },
}

/*
// FUNÇÕES ORIGINAIS - COMENTADAS PARA REFERÊNCIA FUTURA

export async function login(email: string) {
  // Simulate network delay
  await new Promise((resolve) => setTimeout(resolve, 1000))

  // For MVP, accept any valid email format
  const user = MOCK_USERS[email as keyof typeof MOCK_USERS] || {
    role: "user",
    departments: ["Jurídico"],
  }

  // Set cookie with user session
  const cookieStore = await cookies()
  cookieStore.set("auth-token", JSON.stringify({ email, ...user }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  })

  redirect("/")
}

export async function logout() {
  const cookieStore = await cookies()
  cookieStore.delete("auth-token")
  redirect("/login")
}

export async function getSession() {
  const cookieStore = await cookies()
  const token = cookieStore.get("auth-token")

  if (!token) return null

  try {
    return JSON.parse(token.value)
  } catch {
    return null
  }
}
*/
