# AGENTS.md

## Project Overview

- **Name**: Pocket Manager (Bookmark & Social Curation)
- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript (Strict)
- **Styling**: Tailwind CSS 4 with `tw-animate-css`
- **UI Components**: shadcn/ui (Radix UI)
- **State Management**: React Hooks (useState, useMemo, useEffect)
- **Data Persistence**: `localStorage` (Items: `db_bookmarks`, `db_socials`, `db_groups`)
- **Validation**: Zod (Schemas defined in `@/lib/types.ts`)
- **Forms**: React Hook Form with Zod Resolver
- **Icons**: Lucide React
- **Drag & Drop**: @dnd-kit (Core + Sortable)

## Development Commands

| Command | Purpose |
|---------|---------|

| `npm run dev` | Starts the development server at `http://localhost:3000` |
| `npm run build` | Builds the application for production |
| `npm run start` | Starts the production server |
| `npm run lint` | Runs ESLint check across the project |

*Note: There is currently no automated test suite (Playwright/Vitest) configured in this repository. If adding tests, place them in `__tests__/` or alongside components with `.test.tsx` extensions.*

## Code Style & Guidelines

### 1. Imports

- **Path Aliases**: Always use `@/` for project roots (maps to `./src/*`).
- **Standard Order**:
  1. React/Next.js core libraries (e.g., `react`, `next/link`, `next/navigation`)
  2. External dependencies (e.g., `lucide-react`, `@dnd-kit/core`, `zod`)
  3. Internal types/schemas (`@/lib/types`)
  4. Internal UI components (`@/components/ui/...`)
  5. Internal feature components (`@/components/...`)
  6. Internal hooks/utils (`@/hooks/...`, `@/lib/...`)
  7. Styles/Globals (`@/app/globals.css`)
- **Type Imports**: Use `import type { ... }` for pure type definitions to optimize bundle size and clarify intent.

### 2. Formatting & TypeScript

- **Indentation**: 2 spaces.
- **Semicolons**: Always use semicolons.
- **Strict Typing**: No `any`. Use specific types from `@/lib/types.ts`.
- **Enums**: Use Zod `z.enum` and inferred types for consistency (e.g., `RootCategory`, `SocialSource`).

### 3. Naming Conventions

- **Components**: PascalCase (e.g., `BookmarkCard.tsx`, `AddBookmarkDialog.tsx`).
- **Files**: kebab-case for filenames, but PascalCase for exported components.
- **Hooks**: camelCase starting with `use` (e.g., `useMetadata.ts`).
- **Utilities**: camelCase (e.g., `utils.ts`, `metadata.ts`).
- **Variables/Constants**: camelCase for variables, UPPER_SNAKE_CASE for global constants.

### 4. Architecture & Component Structure

- **App Router**:
  - `app/`: Routing and API handlers (`api/metadata/route.ts`).
  - `src/components/ui/`: Atomic shadcn components (forwardRef patterns).
  - `src/components/`: Feature-rich components and shared layouts.
  - `src/lib/`: Core logic, types, and utility functions.
- **Client vs Server**: 
  - Most interactive components require `"use client"`.
  - Keep logic for metadata extraction and persistence in `lib/` to separate concerns.
- **Dialog Pattern**: Standardize on `open` and `onOpenChange` props for all dialog/modal components.

### 5. Styling (Tailwind 4)

- **Utility First**: Avoid custom CSS files. Use Tailwind classes via the `cn()` utility.
- **Visual Identity**:
  - **Font**: Bold and heavy (e.g., `font-black`, `tracking-widest`, `uppercase`).
  - **Shapes**: Large border radii (`rounded-3xl`, `rounded-xl`).
  - **Shadows**: Soft but pronounced (`shadow-xl`, `shadow-primary/20`).
- **Theme**: Support dark mode via `next-themes`. Apply `suppressHydrationWarning` on `<html>`.

### 6. Forms & Validation

- **Schema Single Source**: All data schemas MUST be defined in `src/lib/types.ts` using Zod.
- **Integration**: Use `react-hook-form` with `zodResolver`.
- **UI**: Use the customized `src/components/ui/form.tsx` wrapper for consistent error messaging.

### 7. Data Flow & Persistence

- **Local First**: The app currently operates entirely on `localStorage`.
- **Initialization**: Hydrate state in `useEffect` with `mounted` check to avoid SSR hydration mismatches.
- **Persistence Logic**: Centralize `localStorage.setItem` calls in `useEffect` hooks within the main `page.tsx`.
- **Rich Content**: Use `metadata.ts` helpers to fetch OpenGraph data via internal proxy routes to avoid CORS issues.

### 8. Error Handling

- **User Feedback**: Always use `sonner` (via `toast`) for success/error notifications.
- **Graceful Failures**: Wrap JSON parsing and API fetches in `try-catch` blocks with sensible defaults.
- **Validation**: Use Zod `.safeParse()` or `react-hook-form` validation to prevent corrupted state.

## Project Specific Patterns

- **SNS vs Bookmark**: The app differentiates between standard bookmarks (compact) and SNS curation (richer preview with images). Check `BookmarkCard.tsx` for branching logic.
- **Drag & Drop**: Items are sortable within their groups. Use `DndContext` and `SortableContext` with `rectSortingStrategy`.
- **Metadata Proxy**: Use `https://images.weserv.nl/` as an image proxy for external favicons and preview images to bypass mixed-content or CORS issues.
