import { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import { connectToDatabase } from './mongodb'

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        // Para desarrollo: usuarios hardcodeados
        // En producción, validar contra base de datos con hash
        const validUsers = [
          {
            id: '1',
            email: 'admin@notaria.com',
            password: 'admin123',
            name: 'Administrador',
            role: 'admin',
            department: 'Administración'
          },
          {
            id: '2',
            email: 'oficial@notaria.com',
            password: 'oficial123',
            name: 'Oficial',
            role: 'oficial',
            department: 'Copias'
          }
        ]

        const user = validUsers.find(
          u => u.email === credentials.email && u.password === credentials.password
        )

        if (user) {
          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            department: user.department,
          }
        }

        // También intentar buscar en BD si está disponible
        try {
          const { db } = await connectToDatabase()
          const dbUser = await db.collection('users').findOne({
            email: credentials.email,
            password: credentials.password // Solo para desarrollo
          })

          if (dbUser) {
            return {
              id: dbUser._id.toString(),
              email: dbUser.email,
              name: dbUser.name,
              role: dbUser.role,
              department: dbUser.department,
            }
          }
        } catch (error) {
          // Si hay error de BD, continuar con usuarios hardcodeados
          console.log('BD no disponible, usando usuarios locales')
        }

        return null
      }
    })
  ],
  session: {
    strategy: 'jwt'
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role
        token.department = user.department
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub!
        session.user.role = token.role as string
        session.user.department = token.department as string
      }
      return session
    }
  },
  pages: {
    signIn: '/auth/signin',
    signOut: '/auth/signout',
  }
}
