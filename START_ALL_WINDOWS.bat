@echo off
echo Starting PostgreSQL...
docker compose up -d db

echo.
echo Starting API...
start "API" cmd /k "cd apps\api && pnpm i && copy .env.example .env >nul && pnpm prisma:generate && pnpm prisma:migrate && pnpm prisma:seed && pnpm start:dev"

echo.
echo Starting WEB (Original UI)...
start "WEB" cmd /k "cd apps\web && npm i && copy .env.example .env >nul && npm run dev"

echo.
echo Done. Open:
echo  - WEB: http://localhost:5173/online
echo  - API: http://localhost:3000/api
