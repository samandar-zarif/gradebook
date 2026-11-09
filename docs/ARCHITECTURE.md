<!-- react-structure standard v2 — copied from ~/.claude/skills/react-structure/STANDARD.md.
     Do not edit this copy; record project deviations in CLAUDE.md. `/react-structure update` refreshes it. -->

# Frontend architecture (react-structure v2)

Stack defaults: React + TypeScript + Vite, React Query for server state, Supabase, Zod,
Redux Toolkit only for browser-only state, i18next, Tailwind + shadcn.
`eslint.config.js` enforces most rules below. Run `npm run lint` after creating or moving files.

## 1. Layers

```
app  →  pages  →  features  →  shared
```

- A layer imports only from layers to its right.
- Pages never import other pages. Features never import other features.
  Compose features in a page; if two features need the same code, it goes to `shared`.
- Placement rule: used by one page → inside that page. Used by 2+ pages and tied to a
  domain (grades, members) → `features/<domain>`. Generic, domain-free → `shared`.
  Move code up only when the second consumer appears.
- Cross-layer imports use the `@/` alias. Relative imports stay inside one slice.

## 2. Folder map

```
supabase/                     # Supabase CLI: migrations, RLS policies, pgTAP tests, seed
src/
├── app/
│   ├── main.tsx              # createRoot; imports theme.css and i18n
│   ├── App.tsx
│   ├── providers/            # Query → Redux → Theme → Auth providers, <Toaster/>
│   ├── routes/               # AppRouter.tsx (lazy pages), paths.ts, guards (RequireAuth)
│   └── layouts/<Name>/
├── pages/<PageName>/
│   ├── index.tsx             # the page itself (layout + composition), `export default`
│   └── components/ hooks/ store/ context/ schemas/ utils/ types/ constants/
├── features/<domain>/
│   ├── index.ts              # the feature's public API
│   ├── api/                  # query key + queryOptions factories
│   ├── hooks/                # useX (queries), useUpdateX (mutations)
│   ├── schemas/              # zod schemas + inferred types
│   └── components/ utils/ types/ constants/
└── shared/
    ├── api/                  # supabase client, queryClient, AppError, toAppError, unwrap,
    │                         # database.types.ts (generated)
    ├── auth/                 # AuthContext, AuthProvider, useAuth
    ├── permissions/          # role → actions map, usePermission, <Can>
    ├── theme/                # theme.css (tokens), ThemeContext, ThemeProvider, useTheme
    ├── config/               # env.ts: zod-validated env
    ├── i18n/                 # i18n.ts + locales/<lang>/<namespace>.json
    ├── store/                # Redux store, rootReducer (combineSlices), typed hooks
    ├── lib/<name>/           # one wrapper per third-party library (toast, sentry, date)
    ├── ui/                   # shadcn components (generated; exempt from naming rules)
    ├── assets/               # icons/, images/, fonts/
    └── components/ hooks/ utils/ types/ constants/ schemas/
```

Only create a subfolder when it has content.

## 3. Units and collections

Every page, layout, component and hook is a **unit folder whose index file is the unit itself**.
Folders that group several things are **collections**; their index only re-exports.

```
components/                   # collection
├── index.ts                  # export { Breadcrumbs } from './Breadcrumbs'
└── Breadcrumbs/              # unit
    ├── index.tsx             # the component, and nothing else
    ├── types/index.ts        # export type TProps = { items: string[] }
    ├── constants/index.ts    # export const MAX_ITEMS = 4
    └── components/ hooks/ utils/ context/   # only if needed
hooks/                        # collection
├── index.ts                  # export { useSaveShortcut } from './useSaveShortcut'
└── useSaveShortcut/          # unit
    ├── index.ts              # the hook, and nothing else
    ├── types/index.ts
    └── constants/index.ts
```

- **Unit file** (`pages/*/index.tsx`, `components/*/index.tsx`, `layouts/*/index.tsx`,
  `hooks/*/index.ts`) contains only the unit: no `type`/`interface`/`enum` declarations,
  no inline parameter types (`({ a }: { a: string })`), no top-level constants.
  Those go in the unit's own `types/index.ts` and `constants/index.ts`.
  A unit folder holds no other loose files; helpers go in its `utils/`.
- **Collection index** (`components/index.ts`, `hooks/index.ts`, `utils/index.ts`, a feature's
  `index.ts`, `shared/<module>/index.ts`, `app/*/index.ts`) contains **only re-exports**.
- **`types/`, `constants/`, `schemas/`** hold their content directly in `index.ts`. When one
  grows past 200 lines, split it into sibling files and turn the index into re-exports.
- **Shared modules** (`shared/api`, `auth`, `theme`, `store`, `permissions`, `config`, `i18n`,
  `lib/<name>`) are plain files plus a re-export index, e.g. `shared/auth/AuthProvider.tsx`.
- Collections contain only unit folders plus `index.ts`: never a loose `Foo.tsx` in
  `components/` or `useX.ts` in `hooks/`.
- Nest components at most 2 levels (`components/A/components/B`). Deeper: flatten or promote.
- Context (in a unit or shared module): `XContext.ts` (createContext), `XProvider.tsx`, `useX.ts`
  (throws outside the provider). Three files, so Fast Refresh keeps working.
- Editor tip: so tabs don't all read `index.tsx`, add to VS Code settings:
  `"workbench.editor.customLabels.patterns": { "**/index.{ts,tsx}": "${dirname}" }`.

## 4. Files and exports

- Max **200 lines** per file (blank lines and comments excluded; 400 for tests and stories).
  Functions in `.ts` files: max 80 lines (warning). Components (`.tsx`) are limited by file
  length only.
- **Named exports only.** The single exception is a page's `index.tsx`, which
  default-exports the page so `React.lazy` can load it.
- Never import past an index: `./hooks`, not `./hooks/useX`; `./types`, not `./types/props`;
  `@/shared/api`, not `@/shared/api/supabase`. Exceptions: `@/shared/lib/<name>`,
  `@/shared/ui/<file>`, `@/shared/assets/...`, `@/shared/theme/theme.css`.

## 5. Naming

| Thing                               | Convention                          | Example                                    |
| ----------------------------------- | ----------------------------------- | ------------------------------------------ |
| Page, component, layout folders     | PascalCase                          | `pages/Grades/`, `components/GradesTable/` |
| Hook folders                        | `useX`                              | `hooks/useSaveShortcut/`                   |
| Other folders                       | camelCase                           | `types/`, `schemas/`, `lib/toast/`         |
| Types and interfaces                | `T` + PascalCase                    | `TProps`, `TGrade`, `TRootState`           |
| Constants                           | UPPER_SNAKE_CASE                    | `MAX_ITEMS`, `SCORE_STEP`                  |
| `.tsx` files other than `index.tsx` | PascalCase                          | `AuthProvider.tsx`                         |
| Context files                       | `XContext.ts`                       | `AuthContext.ts`                           |
| Other `.ts` files                   | camelCase                           | `toAppError.ts`, `gradesQueries.ts`        |
| Query hooks / mutation hooks        | `useX` / `useCreateX`, `useUpdateX` | `useUpdateGrade`                           |

Library-defined names keep their spelling (`LazyLoadedSlices`, `Register`, `ImportMetaEnv`).

## 6. Data and errors

- Server state: **React Query.** Each feature's `api/` exports a factory:
  `gradesQueries.list()` returns `queryOptions({ queryKey, queryFn })`, used by `useQuery`,
  prefetching and invalidation alike. One-page queries may live directly in that page's hooks.
- Every `queryFn`/`mutationFn` wraps the Supabase result in `unwrap()`, which throws a typed
  `AppError` (code type `TAppErrorCode`) with a safe code (`conflict`, `inUse`, `forbidden`, `notFound`, `sessionExpired`,
  `invalid`, `network`, `unknown`).
- Errors are displayed in **one place**: the `QueryCache`/`MutationCache` `onError` in
  `shared/api/queryClient.ts` logs the raw error and toasts `t('errors.<code>')`.
  Components don't toast errors. To handle one locally, set `meta: { silent: true }`.
- Never show raw Postgres/PostgREST messages: they name tables, columns and constraints.
- Updates and deletes that RLS blocks return success with 0 rows. Add `.select().single()`
  when the caller must know the row changed.
- Validate API responses and forms with the feature's Zod schemas. Types come from
  `z.infer`, or `Tables<'x'>` from the generated `database.types.ts`.

## 7. Supabase

- `supabase/` (repo root): migrations, RLS policies, pgTAP tests (`supabase test db`),
  seed, Edge Functions. Security lives here.
- `src/shared/api/`: one `createClient<Database>` with the **publishable** key from `@/shared/config`.
  Regenerate types with `supabase gen types typescript --local > src/shared/api/database.types.ts`.
- Never in the frontend: the secret key, or permission checks relied on for security.
  `usePermission`/`<Can>` only hide UI; RLS enforces.

## 8. State, theme, i18n, env

- Redux only for browser-only state (filters, panels, multi-step forms). Page and feature
  slices live in their own `store/` folder and inject themselves with
  `slice.injectInto(rootReducer)` + `declare module '@/shared/store'` (LazyLoadedSlices).
- Theme: tokens are CSS variables in `shared/theme/theme.css` (`:root`, `.dark`, `@theme inline`).
  `ThemeProvider` only toggles the `.dark` class (light/dark/system) and persists the choice.
- i18n: namespaces per page or feature plus `common`. Error messages live under `errors.<code>`.
- Env: only `shared/config/env.ts` reads `import.meta.env`, and validates it with Zod at startup.

## 9. Routing

- `app/routes/paths.ts` holds all URL constants; never hard-code paths elsewhere.
- Pages are lazy-loaded in `AppRouter.tsx`, each wrapped in `Suspense` and an error boundary.
- Guards (`RequireAuth`, role checks) and layouts live in `app/`.

## 10. Next.js variant

`src/app/` is the App Router there. Rename this standard's `pages/` to `screens/`; route files
in `app/**/page.tsx` are one-line imports of a screen. Everything else is unchanged.

## 11. Tooling contract

Scripts: `lint` (eslint src), `typecheck` (tsc --noEmit). Path alias `@/* → src/*` is defined
in `tsconfig.json` only; Vite and Vitest read it via `vite-tsconfig-paths`.
After adding a new page or feature folder, restart the ESLint server in the editor
(the layer rules are generated from the folder list at startup).
