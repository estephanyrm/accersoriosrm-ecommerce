# Accesorios RM — Tienda online

Tienda de bisutería (pulseras, anillos, aretes, collares y earcuffs) de Accesorios RM, Pereira.

## Stack

- **Next.js 16** (App Router) como aplicación completa: tienda, API y panel de administración
- **TypeScript**, **Tailwind CSS 4**
- Previsto: shadcn/ui, Zustand, React Hook Form + Zod, Prisma + PostgreSQL (Neon), Better Auth, Wompi, Cloudinary, Resend, Sentry, Vitest + Playwright, despliegue en Vercel

## Requisitos

- Node.js 20.9 o superior

## Scripts

```bash
npm install        # instalar dependencias
npm run dev        # servidor de desarrollo en http://localhost:3000
npm run build      # build de producción
npm run start      # servir el build de producción
npm run lint       # ESLint
npm run typecheck  # comprobar tipos con TypeScript
```

## Estructura

```
src/
  app/          # rutas (App Router): /, /anillos, /aretes, /collares, /earcuffs, /pulseras, /nosotros
  components/   # componentes compartidos (shared) y de la home (home)
  constants/    # enlaces de navegación y redes sociales
  data/         # datos de ejemplo
public/img/     # logo, banners e imágenes de ejemplo (instagram/)
```
