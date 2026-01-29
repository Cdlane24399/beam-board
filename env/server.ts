import {
  bool,
  envsafe,
  invalidEnvError,
  makeValidator,
  str,
  url,
} from 'envsafe'
import { browserEnv } from './browser'

if (process.browser) {
  throw new Error(
    'This should only be included on the client (but the env vars wont be exposed)'
  )
}

const githubParser = makeValidator<string>((input) => {
  if (process.env.AUTH_PROVIDER === 'github' && input === '') {
    throw invalidEnvError('github config', input)
  }
  return input
})

const oktaParser = makeValidator<string>((input) => {
  if (process.env.AUTH_PROVIDER === 'okta' && input === '') {
    throw invalidEnvError('okta config', input)
  }
  return input
})

const cloudinaryParser = makeValidator<string>((input) => {
  if (browserEnv.NEXT_PUBLIC_ENABLE_IMAGE_UPLOAD && input === '') {
    throw invalidEnvError('cloudinary config', input)
  }
  return input
})

const slackParser = makeValidator<string>((input) => {
  if (process.env.ENABLE_SLACK_POSTING && input === '') {
    throw invalidEnvError('slack config', input)
  }
  return input
})

// Determine base URL for the app
// Priority: NEXT_APP_URL > VERCEL_URL > localhost
const getBaseUrl = () => {
  if (process.env.NEXT_APP_URL) return process.env.NEXT_APP_URL
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`
  return 'http://localhost:3000'
}

export const serverEnv = {
  ...browserEnv,
  ...envsafe({
    DATABASE_URL: str(),
    // NEXT_APP_URL: Used for callbacks, Slack posting, etc.
    // On Vercel, falls back to VERCEL_URL if not set
    NEXT_APP_URL: slackParser({
      allowEmpty: true,
      default: getBaseUrl(),
    }),
    // NEXTAUTH_SECRET: Required for production, can be any string in dev
    // Generate with: openssl rand -base64 32
    NEXTAUTH_SECRET: str({
      devDefault: 'dev-secret-change-in-production',
    }),
    // AUTH_PROVIDER: 'github' (recommended), 'okta', or 'credentials' (dev only)
    AUTH_PROVIDER: str({
      choices: ['github', 'okta', 'credentials'],
      default: 'github', // Default to GitHub for production
    }),
    // GitHub OAuth settings (required when AUTH_PROVIDER=github)
    GITHUB_ID: githubParser({ allowEmpty: true, default: '' }),
    GITHUB_SECRET: githubParser({ allowEmpty: true, default: '' }),
    // Optional: Restrict access to members of a specific GitHub org
    GITHUB_ALLOWED_ORG: str({ allowEmpty: true, default: '' }),
    // Okta OAuth settings (required when AUTH_PROVIDER=okta)
    OKTA_CLIENT_ID: oktaParser({ allowEmpty: true, default: '' }),
    OKTA_CLIENT_SECRET: oktaParser({ allowEmpty: true, default: '' }),
    OKTA_ISSUER: oktaParser({ allowEmpty: true, default: '' }),
    // Cloudinary settings for image uploads
    CLOUDINARY_CLOUD_NAME: cloudinaryParser({ allowEmpty: true, default: '' }),
    CLOUDINARY_API_KEY: cloudinaryParser({ allowEmpty: true, default: '' }),
    CLOUDINARY_API_SECRET: cloudinaryParser({ allowEmpty: true, default: '' }),
    // Slack integration
    ENABLE_SLACK_POSTING: bool({ default: false }),
    SLACK_TOKEN: slackParser({ allowEmpty: true, default: '' }),
    SLACK_CHANNEL: slackParser({ allowEmpty: true, default: '#general' }),
  }),
}
