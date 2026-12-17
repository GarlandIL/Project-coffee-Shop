# RoastCraft Frontend

Next.js (App Router), TypeScript, and Tailwind CSS storefront and staff operations UI.

## Local Setup

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Runs at `http://localhost:3000`.

## Scripts

- `npm run dev`: Start Next.js development server
- `npm run typecheck`: TypeScript check (`tsc --noEmit`)
- `npm run lint`: ESLint check
- `npm test`: Vitest + React Testing Library unit tests
- `npm run build`: Production build
