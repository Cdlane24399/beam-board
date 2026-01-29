import { serverEnv } from '@/env/server'
import { prisma } from '@/lib/prisma'
import { PrismaAdapter } from '@next-auth/prisma-adapter'
import { Role } from '@prisma/client'
import type { NextAuthOptions } from 'next-auth'
import GithubProvider from 'next-auth/providers/github'
import OktaProvider from 'next-auth/providers/okta'
import CredentialsProvider from 'next-auth/providers/credentials'

// Determine if we're in development mode
const isDev = process.env.NODE_ENV === 'development'

// Credentials provider is only allowed in development for local testing
// In production, use GitHub OAuth (recommended) or Okta
const useCredentials = serverEnv.AUTH_PROVIDER === 'credentials' && isDev

// Warn if someone tries to use credentials in production
if (serverEnv.AUTH_PROVIDER === 'credentials' && !isDev) {
  console.warn(
    '⚠️ AUTH_PROVIDER=credentials is not recommended for production. Falling back to require GitHub OAuth.'
  )
}

// Effective auth provider (credentials only works in dev)
const effectiveAuthProvider = useCredentials ? 'credentials' : serverEnv.AUTH_PROVIDER

export const authOptions: NextAuthOptions = {
  // Use PrismaAdapter for OAuth providers, skip for credentials (uses JWT)
  adapter: effectiveAuthProvider !== 'credentials' ? PrismaAdapter(prisma) : undefined,
  
  session: {
    // JWT strategy for credentials, database strategy for OAuth
    strategy: effectiveAuthProvider === 'credentials' ? 'jwt' : 'database',
  },
  
  // Enable debug logging in development only
  debug: isDev,
  
  providers: [
    // GitHub OAuth Provider (recommended for production)
    ...(effectiveAuthProvider === 'github' || (serverEnv.AUTH_PROVIDER === 'credentials' && !isDev)
      ? [
          GithubProvider({
            clientId: serverEnv.GITHUB_ID,
            clientSecret: serverEnv.GITHUB_SECRET,
            authorization:
              'https://github.com/login/oauth/authorize?scope=read:user+user:email+read:org',
            userinfo: {
              url: 'https://api.github.com/user',
              async request({ client, tokens }) {
                // Get base profile
                // @ts-ignore
                const profile = await client.userinfo(tokens)

                // If user has email hidden, get their primary email from the GitHub API
                if (!profile.email) {
                  const emails = await (
                    await fetch('https://api.github.com/user/emails', {
                      headers: {
                        Authorization: `token ${tokens.access_token}`,
                      },
                    })
                  ).json()

                  if (emails?.length > 0) {
                    // Get primary email
                    profile.email = emails.find(
                      (email: any) => email.primary
                    )?.email
                    // And if for some reason it doesn't exist, just use the first
                    if (!profile.email) profile.email = emails[0].email
                  }
                }

                // Check organization membership if GITHUB_ALLOWED_ORG is set
                if (serverEnv.GITHUB_ALLOWED_ORG) {
                  const userOrgs = await (
                    await fetch('https://api.github.com/user/orgs', {
                      headers: { Authorization: `token ${tokens.access_token}` },
                    })
                  ).json()

                  // Set flag to deny signIn if allowed org is not found in the user organizations
                  if (
                    !userOrgs.find(
                      (org: any) => org.login === serverEnv.GITHUB_ALLOWED_ORG
                    )
                  ) {
                    profile.notAllowed = true
                  }
                }

                return profile
              },
            },
          }),
        ]
      : []),
      
    // Okta OAuth Provider
    ...(effectiveAuthProvider === 'okta'
      ? [
          OktaProvider({
            clientId: serverEnv.OKTA_CLIENT_ID!,
            clientSecret: serverEnv.OKTA_CLIENT_SECRET!,
            issuer: serverEnv.OKTA_ISSUER!,
          }),
        ]
      : []),
      
    // Credentials Provider (DEVELOPMENT ONLY)
    // Allows quick local testing without OAuth setup
    ...(useCredentials
      ? [
          CredentialsProvider({
            name: 'Development Login',
            credentials: {
              email: { label: "Email", type: "email", placeholder: "you@example.com" },
              name: { label: "Name", type: "text", placeholder: "Your Name" },
            },
            async authorize(credentials) {
              // Only allow in development
              if (!isDev) {
                console.error('Credentials auth attempted in production - denied')
                return null
              }
              
              if (!credentials?.email || !credentials?.name) return null
              
              // Find or create user for local development
              let user = await prisma.user.findUnique({
                where: { email: credentials.email },
              })
              if (!user) {
                user = await prisma.user.create({
                  data: {
                    email: credentials.email,
                    name: credentials.name,
                    role: 'ADMIN', // Dev users get admin by default
                  },
                })
              }
              return { id: user.id, email: user.email, name: user.name, role: user.role }
            },
          }),
        ]
      : []),
  ],
  
  callbacks: {
    async signIn({ user, account, profile }) {
      // Block users not in allowed GitHub org
      if (profile?.notAllowed) {
        return false
      }
      return true
    },
    
    async jwt({ token, user }) {
      // Persist user id and role in JWT for credentials provider
      if (user) {
        token.id = user.id
        token.role = user.role
      }
      return token
    },
    
    async session({ session, user, token }) {
      // Add user id and role to session
      if (effectiveAuthProvider === 'credentials') {
        // For JWT strategy (credentials), get data from token
        return {
          ...session,
          user: {
            ...session.user,
            id: token.id as string,
            role: token.role as Role,
          },
        }
      }
      // For database strategy (OAuth), get data from user
      return {
        ...session,
        user: {
          ...session.user,
          id: user.id,
          role: user.role,
        },
      }
    },
  },
  
  pages: {
    signIn: '/sign-in',
  },
  
  // NEXTAUTH_SECRET is required in production
  // Vercel automatically sets NEXTAUTH_URL based on VERCEL_URL
  secret: serverEnv.NEXTAUTH_SECRET,
}

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      name: string
      email: string
      image?: string | null
      role: Role
    }
  }

  interface User {
    role: Role
  }
}
