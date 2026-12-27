import NextAuth, { CredentialsSignin } from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import { db } from '@/lib/db'
import { admins } from '@/lib/db/schema'
import { eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import { checkRateLimit, getClientIP, limparRateLimit } from '@/lib/rateLimit'

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(6),
})

class MuitasTentativas extends CredentialsSignin {
  code = 'muitas-tentativas'
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Senha', type: 'password' },
      },
      async authorize(credentials, request) {
        const dados = loginSchema.safeParse(credentials)
        if (!dados.success) return null
        const { email, password } = dados.data

        const ip = getClientIP(request)
        const [porRede, porConta] = await Promise.all([
          checkRateLimit(ip, 'login'),
          checkRateLimit(email, 'loginConta'),
        ])
        if (!porRede.allowed || !porConta.allowed) throw new MuitasTentativas()

        const [admin] = await db
          .select()
          .from(admins)
          .where(eq(sql`lower(${admins.email})`, email))
          .limit(1)
        if (!admin?.ativo || !(await bcrypt.compare(password, admin.senhaHash))) return null

        limparRateLimit(ip, 'login')
        limparRateLimit(email, 'loginConta')
        return { id: String(admin.id), name: admin.nome, email: admin.email }
      },
    }),
  ],
  session: {
    strategy: 'jwt',
    maxAge: 8 * 60 * 60, // 8 hours
  },
  cookies: {
    sessionToken: {
      options: {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
      },
    },
  },
  pages: {
    signIn: '/admin/login',
    error: '/admin/login',
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        return token
      }
      // Um administrador desativado perde o acesso no próximo clique, não só quando a sessão vence
      try {
        const [admin] = await db
          .select({ ativo: admins.ativo })
          .from(admins)
          .where(eq(admins.id, Number(token.id)))
        return admin?.ativo ? token : null
      } catch {
        // Banco fora do ar: nada no painel funciona, mas a sessão não precisa ser jogada fora
        return token
      }
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string
      }
      return session
    },
  },
})
