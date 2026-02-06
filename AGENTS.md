# AGENTS.md

## Project Overview
- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS 4 with `tw-animate-css`
- **UI Components**: shadcn/ui (Radix UI)
- **State/Forms**: React Hook Form, Zod
- **Icons**: Lucide React

## Development Commands
| Command | Purpose |
|---------|---------|
| `npm run dev` | Starts the development server |
| `npm run build` | Builds the application for production |
| `npm run start` | Starts the production server |
| `npm run lint` | Runs ESLint check |
| `npx playwright test` | Runs Playwright tests (if configured) |
| `npx playwright test <path>` | Runs a specific test file |

## Code Style & Guidelines

### 1. Imports
- Use path aliases: `@/*` maps to `./src/*`
- **Order**:
  1. React/Next.js core libraries
  2. External dependencies (Radix, Lucide, etc.)
  3. Internal components (`@/components/...`)
  4. Internal hooks/utils (`@/hooks/...`, `@/lib/...`)
  5. Styles (`./globals.css`)
- **Type Imports**: Use `import type` for TypeScript types.

### 2. Formatting & Types
- **Indentation**: 2 spaces.
- **Strict Typing**: `strict: true` is enabled in `tsconfig.json`. Avoid `any`.
- **Components**: Use `React.forwardRef` for UI components (standard shadcn pattern).
- **Naming**:
  - Components: PascalCase (e.g., `ThemeToggle.tsx`)
  - Utilities/Hooks: camelCase (e.g., `utils.ts`, `useAuth.ts`)
  - UI Components: kebab-case filenames but PascalCase exports.

### 3. Architecture
- **App Router**: Business logic and routing in `app/`.
- **Source Structure**:
  - `src/components/ui/`: Low-level shadcn components.
  - `src/components/`: Shared feature components (e.g., `theme-provider.tsx`).
  - `src/lib/`: Core utilities like `cn` helper in `utils.ts`.
- **Client vs Server**: Use `"use client"` directive strictly for interactive components.

### 4. Error Handling & Validation
- Use **Zod** for schema validation (forms, API responses).
- **React Hook Form**: Integrated with Zod for client-side validation.
- **Toasts**: Use `sonner` for user-facing notifications.

### 5. Styling
- Use the `cn()` utility for conditional classes.
- Prefer Tailwind utility classes over custom CSS.
- **Theme Support**: Integrated with `next-themes` and `ThemeProvider`. Use `suppressHydrationWarning` on `<html>`.

## Rules & Constraints
- **Hydration**: Always wrap content in `ThemeProvider` in `layout.tsx`.
- **UI Consistency**: Follow `components.json` configuration (style: "new-york", baseColor: "slate").
- **Linting**: Follow Next.js Vitals and TypeScript ESLint rules.
- **No Side Effects**: Ensure server components remain stateless where possible.
