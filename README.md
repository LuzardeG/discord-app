# Discord Clone

A full-featured Discord-like web application with text chat, voice channels, video, screen sharing, DMs, roles, permissions, and friend requests.

## Features

- **Authentication** — Register, login, JWT sessions
- **Servers** — Create servers with default text + voice channels
- **Text Chat** — Real-time messaging via Socket.io, reactions, replies, edits, file uploads
- **Voice & Video** — LiveKit-powered voice channels with camera and screen share
- **Direct Messages** — 1:1 and group DMs
- **Roles & Permissions** — Admin/Member roles with permission checks
- **Invite Links** — Shareable server invites
- **Friends** — Friend requests and online presence

## Tech Stack

- **Frontend:** Next.js 15, React 19, Tailwind CSS
- **Backend:** Custom Node server (Next.js + Socket.io)
- **Database:** PostgreSQL + Prisma
- **Voice/Video:** LiveKit Cloud (free tier)
- **Deploy:** Docker Compose

## Quick Start (Local)

### Prerequisites

- Node.js 20+
- PostgreSQL (or use Docker for DB only)

### 1. Clone and install

```bash
cd discord-app
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env` with your database URL and secrets. The `.env` file **must live at the repo root** (`discord-app/.env`) — Prisma and the dev server both load it from there.

### 3. Start PostgreSQL (Docker)

```bash
docker compose up postgres -d
```

### 4. Initialize database

```bash
npm run db:generate
npm run db:push
```

### 5. Run development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), register an account, and create a server.

## LiveKit Setup (Voice/Video)

1. Create a free account at [cloud.livekit.io](https://cloud.livekit.io)
2. Create a project and copy API Key, API Secret, and WebSocket URL
3. Add to `.env`:

```
LIVEKIT_API_KEY=your_api_key
LIVEKIT_API_SECRET=your_api_secret
NEXT_PUBLIC_LIVEKIT_URL=wss://your-project.livekit.cloud
```

Without LiveKit, voice channels still show socket-based presence but no audio/video.

## Production Deployment

### Option A: Oracle Cloud Always Free VM (Recommended)

1. Create an ARM VM on Oracle Cloud (Always Free tier)
2. Install Docker and Docker Compose
3. Clone this repo and configure `.env`:

```bash
JWT_SECRET=$(openssl rand -hex 32)
NEXT_PUBLIC_APP_URL=https://your-domain.com
```

4. Point your domain DNS to the VM IP (Cloudflare free DNS works well)
5. Deploy:

```bash
docker compose up -d --build
```

6. Set up HTTPS with Caddy or Nginx reverse proxy

### Option B: Render + Neon (Free Tier)

1. Create a PostgreSQL database on [Neon](https://neon.tech) (free tier)
2. Deploy to [Render](https://render.com) as a Web Service:
   - Build: `npm install && npm run db:generate && npm run build --workspace=@discord/web`
   - Start: `npx tsx apps/web/server.ts`
3. Set environment variables from `.env.example`
4. Use LiveKit Cloud for voice/video

Note: Free Render instances spin down after inactivity; Socket.io reconnects automatically.

## Project Structure

```
discord-app/
├── apps/web/           # Next.js app + custom server
├── packages/
│   ├── database/       # Prisma schema + client
│   └── shared/         # Zod schemas, permissions
├── docker-compose.yml
├── Dockerfile
└── README.md
```

## API Overview

| Endpoint | Description |
|----------|-------------|
| `POST /api/auth/register` | Create account |
| `POST /api/auth/login` | Login |
| `GET /api/servers` | List user's servers |
| `POST /api/servers` | Create server |
| `GET /api/channels/:id/messages` | Message history |
| `POST /api/upload` | Upload file attachment |
| `POST /api/livekit/token` | Get voice room token |
| `POST /api/invites/:code` | Join server via invite |

Real-time events are handled via Socket.io on the same port.

## License

MIT
