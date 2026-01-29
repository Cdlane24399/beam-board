import { Button } from '@/components/button'
import { Footer } from '@/components/footer'
import { Logo } from '@/components/icons'
import { authOptions } from '@/lib/auth'
import type {
  GetServerSidePropsContext,
  InferGetServerSidePropsType,
} from 'next'
import { getServerSession } from 'next-auth/next'
import { getProviders, signIn, getCsrfToken } from 'next-auth/react'
import Head from 'next/head'
import { useState } from 'react'
import Div100vh from 'react-div-100vh'

const SignIn = ({
  providers,
  csrfToken,
}: InferGetServerSidePropsType<typeof getServerSideProps>) => {
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')

  const hasCredentials = providers?.credentials
  const oauthProviders = Object.values(providers || {}).filter(
    (p) => p.type !== 'credentials'
  )

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await signIn('credentials', { email, name, callbackUrl: '/' })
  }

  return (
    <>
      <Head>
        <title>Sign In - Beam</title>
      </Head>

      <Div100vh>
        <main className="relative flex items-center justify-center h-full bg-center bg-circle-grid dark:bg-circle-grid-dark">
          <div className="relative bottom-16">
            <Logo className="w-[326px] text-red-light h-[94px] mb-8 bg-primary" />
            <div className="w-full space-y-4 text-center bg-primary">
              {hasCredentials && (
                <form onSubmit={handleCredentialsSubmit} className="space-y-3">
                  <input
                    type="email"
                    placeholder="Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full px-4 py-3 rounded-lg border border-secondary bg-primary text-primary focus:outline-none focus:ring-2 focus:ring-red-light"
                  />
                  <input
                    type="text"
                    placeholder="Your Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full px-4 py-3 rounded-lg border border-secondary bg-primary text-primary focus:outline-none focus:ring-2 focus:ring-red-light"
                  />
                  <Button type="submit" className="!h-12 !px-5 !text-lg w-full">
                    Sign In
                  </Button>
                </form>
              )}
              {oauthProviders.map((provider) => (
                <div key={provider.name}>
                  <Button
                    className="!h-12 !px-5 !text-lg"
                    onClick={() => signIn(provider.id)}
                  >
                    Sign in with {provider.name}
                  </Button>
                </div>
              ))}
            </div>
            <div className="-mt-4 md:mt-0 w-screen left-1/2 transform -translate-x-1/2 absolute sm:w-[434px] lg:w-[646px] xl:w-[862px] auth-footer">
              <Footer />
            </div>
          </div>
        </main>
      </Div100vh>
    </>
  )
}

export const getServerSideProps = async (
  context: GetServerSidePropsContext
) => {
  const session = await getServerSession(context, authOptions)
  const providers = await getProviders()
  const csrfToken = await getCsrfToken(context)

  if (session?.user) {
    return {
      redirect: {
        permanent: false,
        destination: '/',
      },
      props: { providers, csrfToken },
    }
  }

  return {
    props: { providers, csrfToken },
  }
}

export default SignIn
