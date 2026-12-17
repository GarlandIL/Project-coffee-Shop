# RoastCraft Reserve

Full-stack specialty coffee storefront and bar operations platform built with **Next.js (App Router), TypeScript, Tailwind CSS**, and **FastAPI, SQLAlchemy 2, Pydantic v2**, secured with **JWT Role-Based Access Control (RBAC)** and optional **Auth0 RS256 SSO**.

## Overview

RoastCraft separates customer ordering from staff operations across one shared REST API:

1. **Storefront (`/`, `/track`, `/login`)**:
   - Full-bleed dark-roast storefront with URL-synced menu filters (`?category=&temp=`) and `Cmd/Ctrl + K` quick search.
   - **Brew Sheet (`DrinkDrawer`)**: Switch between photography and a live **Pour Ratio Breakdown** (`mL` and `%` layers that update as you change espresso shots), plus 4-axis flavor profiles and cup, milk, and shot modifiers.
   - **Order Bag (`BagDrawer`) & Live Tracker (`/track`)**: Multi-item checkout generating ticket codes (`RC-XXXX`) with auto-polling bar status.
2. **Staff Workspace (`/workspace`)**:
   - **Bar Display (KDS)**: Live elapsed-time counters, full ingredient build lists, and optimistic status updates (`Received`, `Crafting`, `Ready`, `Completed`).
   - **House Recipe Book**: Full ingredient ratios unlocked for authenticated baristas and managers.
   - **Menu Studio**: Recipe workbench with React Hook Form, Zod validation, studio photo presets, and flavor sliders.
   - **Sales & Bar Performance**: Revenue totals, active tickets, top drinks, and order pipeline breakdown.

## Seeded Accounts

Sign in at `/login` (`POST /api/auth/login`) to authenticate with a signed JWT:

| Role | Email | Password | Access |
| :--- | :--- | :--- | :--- |
| **Manager** | `manager@roastcraft.co` | `RoastManager!2026` | Full menu CRUD, recipes, KDS, analytics |
| **Barista** | `barista@roastcraft.co` | `RoastBarista!2026` | Full recipes, Bar Display (KDS) |
| **Customer** | `guest@roastcraft.co` | `RoastGuest!2026` | Checkout and order tracking (`403` on staff routes) |

## Quick Start

### Docker Compose
```bash
docker compose up --build
```

### Local Development

**Backend (`http://127.0.0.1:8000`, Swagger at `/docs`)**
```bash
cd backend
.\venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

**Frontend (`http://localhost:3000`)**
```bash
cd frontend
npm.cmd run dev
```

## Tests & Checks
- **Backend**: `cd backend && pytest -v`
- **Frontend**: `cd frontend && npm run typecheck && npm run lint && npm test && npm run build`
