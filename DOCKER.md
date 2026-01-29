# Beam - Docker Deployment

Run Beam with a single command - includes the app and MySQL database.

## Quick Start

```bash
# Clone and run
git clone https://github.com/Cdlane24399/beam-board.git
cd beam-board
docker compose up -d
```

Wait ~30 seconds for the database to initialize, then open:
**http://localhost:3000**

## First Time Setup

1. Run the migration (first time only):
```bash
docker compose run --rm migrate
```

2. Start the app:
```bash
docker compose up -d app
```

## Sign In

Using credentials auth (default for Docker):
- Enter any email and name to create an account
- First user becomes admin

## Configuration

Edit `docker-compose.yml` to customize:

| Variable | Default | Description |
|----------|---------|-------------|
| `NEXTAUTH_SECRET` | `your-secret-key...` | Change this in production! |
| `AUTH_PROVIDER` | `credentials` | Use `github` for OAuth |
| `MYSQL_PASSWORD` | `beampass123` | Database password |

### Enable GitHub OAuth

1. Create OAuth app at github.com/settings/developers
2. Set callback URL: `http://YOUR_HOST:3000/api/auth/callback/github`
3. Update `docker-compose.yml`:
```yaml
environment:
  - AUTH_PROVIDER=github
  - GITHUB_ID=your_client_id
  - GITHUB_SECRET=your_client_secret
```

## Commands

```bash
# Start everything
docker compose up -d

# View logs
docker compose logs -f app

# Stop
docker compose down

# Reset database
docker compose down -v
docker compose up -d
```

## Ports

- **3000** - Web app
- **3307** - MySQL (external access)

## Requirements

- Docker 20.10+
- Docker Compose v2
- 1GB RAM minimum
