# Beam - Vercel Deployment Guide

This guide covers deploying Beam to Vercel with PlanetScale (MySQL) and GitHub OAuth.

## Prerequisites

- [Vercel account](https://vercel.com/signup)
- [PlanetScale account](https://planetscale.com/) (free tier works)
- [GitHub account](https://github.com/) for OAuth app

---

## 1. Set Up PlanetScale Database

### Create Database

1. Go to [PlanetScale Dashboard](https://app.planetscale.com/)
2. Click **"Create database"**
3. Name it `beam` (or your preferred name)
4. Select a region close to your Vercel deployment (e.g., `us-east-1` for `iad1`)
5. Click **"Create database"**

### Get Connection String

1. In your database, go to **"Connect"**
2. Select **"Prisma"** from the dropdown
3. Click **"Create password"** 
4. Copy the connection string - it looks like:
   ```
   mysql://username:pscale_pw_xxx@aws.connect.psdb.cloud/beam?sslaccept=strict
   ```
5. **Save this!** You won't see the password again.

### Initialize Schema

Option A: **Using PlanetScale Console** (recommended for production)
1. Go to your database → **"Console"**
2. Run the SQL from `prisma/migrations/` or use `prisma db push`

Option B: **Using Prisma locally**
```bash
# Set DATABASE_URL in your local .env
DATABASE_URL="mysql://username:pscale_pw_xxx@aws.connect.psdb.cloud/beam?sslaccept=strict"

# Push schema to PlanetScale
npx prisma db push
```

---

## 2. Set Up GitHub OAuth App

### Create OAuth App

1. Go to [GitHub Developer Settings](https://github.com/settings/developers)
2. Click **"OAuth Apps"** → **"New OAuth App"**
3. Fill in:
   - **Application name:** `Beam` (or your app name)
   - **Homepage URL:** `https://your-app.vercel.app` (update after deployment)
   - **Authorization callback URL:** `https://your-app.vercel.app/api/auth/callback/github`
4. Click **"Register application"**

### Get Credentials

1. Copy the **Client ID**
2. Click **"Generate a new client secret"**
3. Copy the **Client Secret** immediately (only shown once!)

### Update URLs After Deployment

After you deploy to Vercel and get your URL:
1. Return to your GitHub OAuth App settings
2. Update **Homepage URL** and **Callback URL** with your actual Vercel URL

---

## 3. Deploy to Vercel

### Method A: One-Click Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/your-repo/beam)

### Method B: Manual Deployment

1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Click **"Add New..."** → **"Project"**
3. Import your Git repository
4. Configure the project:
   - **Framework Preset:** Next.js
   - **Build Command:** `prisma generate && next build`
   - **Install Command:** `npm install`

### Configure Environment Variables

In Vercel → Your Project → **Settings** → **Environment Variables**, add:

| Variable | Value | Required |
|----------|-------|----------|
| `DATABASE_URL` | Your PlanetScale connection string | ✅ Yes |
| `NEXTAUTH_SECRET` | Random string (generate with `openssl rand -base64 32`) | ✅ Yes |
| `AUTH_PROVIDER` | `github` | ✅ Yes |
| `GITHUB_ID` | Your GitHub OAuth Client ID | ✅ Yes |
| `GITHUB_SECRET` | Your GitHub OAuth Client Secret | ✅ Yes |
| `GITHUB_ALLOWED_ORG` | GitHub org to restrict access (optional) | ❌ No |
| `NEXT_APP_URL` | Your Vercel URL (e.g., `https://beam.vercel.app`) | ✅ Yes |
| `NEXT_PUBLIC_ENABLE_IMAGE_UPLOAD` | `true` or `false` | ❌ No |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name | If uploads enabled |
| `CLOUDINARY_API_KEY` | Cloudinary API key | If uploads enabled |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret | If uploads enabled |
| `ENABLE_SLACK_POSTING` | `true` or `false` | ❌ No |
| `SLACK_TOKEN` | Slack bot token | If Slack enabled |
| `SLACK_CHANNEL` | Slack channel (e.g., `#general`) | If Slack enabled |

> **Note:** `NEXTAUTH_URL` is automatically configured by Vercel using the `VERCEL_URL` environment variable. Only set it manually if you're using a custom domain.

### Deploy

1. Click **"Deploy"**
2. Wait for the build to complete
3. Note your deployment URL (e.g., `beam-xyz.vercel.app`)

---

## 4. Post-Deployment Setup

### Update GitHub OAuth URLs

1. Go to your [GitHub OAuth App](https://github.com/settings/developers)
2. Update:
   - **Homepage URL:** `https://your-actual-url.vercel.app`
   - **Callback URL:** `https://your-actual-url.vercel.app/api/auth/callback/github`
3. Save changes

### Update NEXT_APP_URL

1. In Vercel → Settings → Environment Variables
2. Update `NEXT_APP_URL` to your actual deployment URL
3. Redeploy to apply changes

### Custom Domain (Optional)

1. In Vercel → Settings → Domains
2. Add your custom domain
3. Update DNS records as instructed
4. Update GitHub OAuth URLs to use your custom domain
5. Optionally set `NEXTAUTH_URL` to your custom domain

---

## 5. Troubleshooting

### Build Fails: "Prisma Client not generated"
Ensure your build command includes `prisma generate`:
```json
{
  "buildCommand": "prisma generate && next build"
}
```

### Auth Error: "Callback URL mismatch"
- Verify GitHub OAuth callback URL matches exactly: `https://your-url.vercel.app/api/auth/callback/github`
- Check for trailing slashes
- Ensure you're using HTTPS

### Database Connection Error
- Verify `DATABASE_URL` is correct
- Check PlanetScale database is in the same region as Vercel
- Ensure SSL is enabled (`?sslaccept=strict`)

### "Not Allowed" on Sign In
If you set `GITHUB_ALLOWED_ORG`, ensure:
- The org name is correct (case-sensitive)
- The user is a member of that org
- The org has not restricted third-party access

---

## Environment Variables Reference

See `.env.example.vercel` for a complete list with descriptions.

### Generate NEXTAUTH_SECRET

```bash
# macOS/Linux
openssl rand -base64 32

# Or use Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

---

## Security Notes

1. **Never commit secrets** - Use Vercel's environment variables
2. **Rotate secrets periodically** - Especially `NEXTAUTH_SECRET` and OAuth secrets
3. **Use org restriction** - Set `GITHUB_ALLOWED_ORG` to limit who can sign in
4. **Enable Vercel's security features** - Like password protection for preview deployments

---

## Alternative Auth Providers

### Okta

Set these environment variables instead of GitHub:
```
AUTH_PROVIDER=okta
OKTA_CLIENT_ID=your-okta-client-id
OKTA_CLIENT_SECRET=your-okta-client-secret
OKTA_ISSUER=https://your-domain.okta.com
```

### Credentials (Development Only)

For local development without OAuth:
```
AUTH_PROVIDER=credentials
```

> ⚠️ **Warning:** Credentials auth is for development only. Do not use in production.
