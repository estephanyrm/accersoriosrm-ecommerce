# Accesorios RM — Tienda online

Tienda de bisutería (pulseras, anillos, aretes, collares y earcuffs) de Accesorios RM, Pereira.

## Stack

- **Next.js 16** (App Router) como aplicación completa: tienda, API y panel de administración
- **TypeScript**, **Tailwind CSS 4**
- Previsto: shadcn/ui, Zustand, React Hook Form + Zod, Prisma + PostgreSQL (Neon), Better Auth, Wompi, Cloudinary, Resend, Sentry, Vitest + Playwright, despliegue en Vercel

## Requisitos

- Node.js 20.9 o superior
- Docker (para PostgreSQL local)

## Primeros pasos

```bash
npm install
cp .env.example .env   # variables de entorno locales
npm run db:up          # levanta PostgreSQL en Docker (puerto 5433)
npm run db:migrate     # aplica las migraciones
npm run db:seed        # carga datos de ejemplo
npm run dev
```

## Scripts

```bash
npm install        # instalar dependencias
npm run dev        # servidor de desarrollo en http://localhost:3000
npm run build      # build de producción
npm run start      # servir el build de producción
npm run lint       # ESLint
npm run typecheck  # comprobar tipos con TypeScript
npm run db:studio  # explorar la base de datos con Prisma Studio
npm run db:reset   # borrar la base local, migrar y volver a cargar el seed
```

## Estructura

```
src/
  app/          # rutas (App Router): /, /anillos, /aretes, /collares, /earcuffs, /pulseras, /nosotros
  components/   # componentes compartidos (shared) y de la home (home)
  constants/    # enlaces de navegación y redes sociales
  generated/    # cliente de Prisma (generado, no se versiona)
  server/       # código solo de servidor (acceso a datos)
prisma/         # esquema, migraciones y seed
public/img/     # logo, banners e imágenes de ejemplo (instagram/)
```
