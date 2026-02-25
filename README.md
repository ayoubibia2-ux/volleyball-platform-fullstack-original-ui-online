# Volleyball Platform — Fullstack with Original UI + Online Accounts
This bundle keeps your **original advanced UI (colors/components)** from the Electron app (Vite + Tailwind CDN),
and adds an **Online mode** connected to the NestJS API + PostgreSQL.

## What you get
- apps/api: NestJS + Prisma + PostgreSQL + JWT + Roles (Super Admin / Region / Committee / Club…)
- apps/web: Your original UI + new routes under /online for account-based workflows:
  - /online (login)
  - /online/admin (create users and assign roles to orgs)
  - /online/region (region can create competitions/teams/matches + enter results)
  - /online/public (public list)

## Run on Windows
Prereqs: Docker Desktop, Node.js 20+, pnpm
1) Start DB:
   docker compose up -d db
2) API:
   cd apps\api
   pnpm i
   copy .env.example .env
   pnpm prisma:generate
   pnpm prisma:migrate
   pnpm prisma:seed
   pnpm start:dev
3) WEB (original UI):
   cd ..\web
   npm i
   copy .env.example .env
   npm run dev

Open:
- Web: http://localhost:5173/online
- API: http://localhost:3000/api

Seeded admin:
- admin@local.test / Admin123!
