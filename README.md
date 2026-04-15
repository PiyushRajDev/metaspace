# 💫 Metaspace

**A Real-Time Virtual Collaboration & Gaming Platform.**

Metaspace is a feature-rich virtual environment designed for remote teams and social interactions. It combines real-time proximity-based audio/video with an interactive 2D game world, allowing users to connect, collaborate, and explore custom-built spaces in a fun, immersive way.

![Metaspace Preview](https://via.placeholder.com/800x400?text=Metaspace+Virtual+Universe) 

---

## ✨ Key Features

- **🎮 Interactive 2D Environments**: High-performance grid-based rendering powered by **PIXI.js**.
- **🎥 Proximity-based Audio & Video**: Experience natural conversations where volume and presence adapt based on your proximity to others (powered by **LiveKit**).
- **👤 Customizable Avatars**: Dynamic avatar generation using **Dicebear**, ensuring every user has a unique digital identity.
- **🏗️ Space Builder**: Create and customize virtual rooms with persistent elements.
- **🔐 Secure Authentication**: Multi-method login support via **Google OAuth 2.0** and traditional JWT-based credentials.
- **🚀 Real-time Sync**: Low-latency state synchronization using optimized **WebSockets**.

---

## 🛠️ Technology Stack

Metaspace is built as a **Turborepo** monorepo, ensuring a scalable and maintainable codebase.

### Frontend
- **Framework**: [Next.js 14+](https://nextjs.org/) (App Router)
- **Engine**: [PIXI.js](https://pixijs.com/) for canvas-based world rendering.
- **Media**: [LiveKit Client](https://livekit.io/) for WebRTC streaming.
- **State Management**: [Zustand](https://github.com/pmndrs/zustand) & [TanStack Query](https://tanstack.com/query/latest).
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) & [Framer Motion](https://www.framer.com/motion/).

### Backend
- **Runtime**: [Node.js](https://nodejs.org/) with [Express](https://expressjs.com/).
- **Database**: [PostgreSQL](https://www.postgresql.org/) with [Prisma ORM](https://www.prisma.io/).
- **Real-time**: [ws (WebSockets)](https://github.com/websockets/ws) for world state.
- **Auth**: [Passport.js](https://www.passportjs.org/) (Google Strategy) & [Bcrypt](https://github.com/kelektiv/node.bcrypt.js).
- **Validation**: [Zod](https://zod.dev/).

---

## 📂 Project Structure

```text
metaspace/
├── apps/
│   ├── frontend/       # Next.js web application
│   └── backend/        # Express server & WebSocket handler
├── packages/
│   └── shared/         # Shared TypeScript types and logic
├── turbo.json          # Turborepo configuration
└── package.json        # Workspace configuration
```

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+ recommended)
- [PostgreSQL](https://www.postgresql.org/)
- A [LiveKit Cloud](https://livekit.io/) account (or self-hosted instance)

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/your-username/metaspace.git
   cd metaspace
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment Variables**:

   **Backend (`apps/backend/.env`)**:
   ```env
   DATABASE_URL="postgresql://user:pass@localhost:5432/metaspace"
   JWT_SECRET="your-secure-secret"
   GOOGLE_CLIENT_ID="your-google-client-id"
   GOOGLE_CLIENT_SECRET="your-google-client-secret"
   GOOGLE_CALLBACK_URL="http://localhost:4000/api/auth/google/callback"
   CLIENT_URL="http://localhost:3000"
   LIVEKIT_WS_URL="wss://your-host.livekit.cloud"
   LIVEKIT_API_KEY="your-api-key"
   LIVEKIT_API_SECRET="your-api-secret"
   PORT=4000
   ```

   **Frontend (`apps/frontend/.env.local`)**:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:4000
   NEXT_PUBLIC_WS_URL=ws://localhost:4000
   ```

4. **Initialize Database**:
   ```bash
   cd apps/backend
   npx prisma generate
   npx prisma db push
   cd ../..
   ```

5. **Run Development Server**:
   ```bash
   npm run dev
   ```

The application should now be running at [http://localhost:3000](http://localhost:3000).

---

## 🛡️ License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

Built with ❤️ for the future of virtual collaboration.
