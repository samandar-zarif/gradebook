<!-- react-structure standard v1 — copied from ~/.claude/skills/react-structure/STANDARD.md.
     Do not edit this copy; record project deviations in CLAUDE.md. `/react-structure update` refreshes it. -->

# Frontend architecture (react-structure v1)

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
│   ├── index.tsx             # export { PageName as default } from './PageName';
│   ├── PageName.tsx          # layout and composition only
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

Only create a subfolder when it has content. A small component is
`Button/index.ts` + `Button/Button.tsx`.

## 3. Files, exports, barrels

- Max **200 lines** per file (blank lines and comments excluded; 400 for tests and stories).
  Split before you hit it. Functions: aim for under 80 lines.
- **Named exports only.** The single exception is `pages/<Page>/index.tsx`, which
  default-exports the page so `React.lazy` can load it.
- Every folder is consumed through its `index.ts`. Index files contain **only re-exports**
  (`export { X } from './X'`): no logic, no imports, no JSX.
- Never import past an index: `./hooks`, not `./hooks/useX`; `@/shared/api`, not
  `@/shared/api/supabase`. Exceptions: `@/shared/lib/<name>`, `@/shared/ui/<file>`,
  `@/shared/assets/...`, `@/shared/theme/theme.css`.
- Components: each component is a folder, never a loose `.tsx` in `components/`.
  It may contain its own `components/ hooks/ context/ constants/ types/ utils/`.
  Nest at most 2 levels (`components/A/components/B`). Deeper means: flatten or promote.
- Context: `XContext.ts` (createContext), `XProvider.tsx`, `useX.ts` (throws outside the
  provider). Three files, so Fast Refresh keeps working.

## 4. Naming

| Thing | Convention | Example |
|---|---|---|
| Page, component, layout folders | PascalCase | `pages/Grades/`, `components/GradesTable/` |
| Other folders | camelCase | `hooks/`, `schemas/`, `lib/toast/` |
| `.tsx` files | PascalCase | `GradesTable.tsx` |
| Hook files | `useX.ts` | `useGrades.ts` |
| Context files | `XContext.ts` | `AuthContext.ts` |
| Other `.ts` files | camelCase | `toAppError.ts`, `gradesQueries.ts` |
| Query hooks / mutation hooks | `useX` / `useCreateX`, `useUpdateX` | `useUpdateGrade` |

## 5. Data and errors

- Server state: **React Query.** Each feature's `api/` exports a factory:
  `gradesQueries.list()` returns `queryOptions({ queryKey, queryFn })`, used by `useQuery`,
  prefetching and invalidation alike. One-page queries may live directly in that page's hooks.
- Every `queryFn`/`mutationFn` wraps the Supabase result in `unwrap()`, which throws a typed
  `AppError` with a safe code (`conflict`, `inUse`, `forbidden`, `notFound`, `sessionExpired`,
  `invalid`, `network`, `unknown`).
- Errors are displayed in **one place**: the `QueryCache`/`MutationCache` `onError` in
  `shared/api/queryClient.ts` logs the raw error and toasts `t('errors.<code>')`.
  Components don't toast errors. To handle one locally, set `meta: { silent: true }`.
- Never show raw Postgres/PostgREST messages: they name tables, columns and constraints.
- Updates and deletes that RLS blocks return success with 0 rows. Add `.select().single()`
  when the caller must know the row changed.
- Validate API responses and forms with the feature's Zod schemas. Types come from
  `z.infer`, or `Tables<'x'>` from the generated `database.types.ts`.

## 6. Supabase

- `supabase/` (repo root): migrations, RLS policies, pgTAP tests (`supabase test db`),
  seed, Edge Functions. Security lives here.
- `src/shared/api/`: one `createClient<Database>` with the **anon** key from `@/shared/config`.
  Regenerate types with `supabase gen types typescript --local > src/shared/api/database.types.ts`.
- Never in the frontend: the service-role key, or permission checks relied on for security.
  `usePermission`/`<Can>` only hide UI; RLS enforces.

## 7. State, theme, i18n, env

- Redux only for browser-only state (filters, panels, multi-step forms). Page and feature
  slices live in their own `store/` folder and inject themselves with
  `slice.injectInto(rootReducer)` + `declare module '@/shared/store'` (LazyLoadedSlices).
- Theme: tokens are CSS variables in `shared/theme/theme.css` (`:root`, `.dark`, `@theme inline`).
  `ThemeProvider` only toggles the `.dark` class (light/dark/system) and persists the choice.
- i18n: namespaces per page or feature plus `common`. Error messages live under `errors.<code>`.
- Env: only `shared/config/env.ts` reads `import.meta.env`, and validates it with Zod at startup.

## 8. Routing

- `app/routes/paths.ts` holds all URL constants; never hard-code paths elsewhere.
- Pages are lazy-loaded in `AppRouter.tsx`, each wrapped in `Suspense` and an error boundary.
- Guards (`RequireAuth`, role checks) and layouts live in `app/`.

## 9. Next.js variant

`src/app/` is the App Router there. Rename this standard's `pages/` to `screens/`; route files
in `app/**/page.tsx` are one-line imports of a screen. Everything else is unchanged.

## 10. Tooling contract

Scripts: `lint` (eslint src), `typecheck` (tsc --noEmit). Path alias `@/* → src/*` is defined
in `tsconfig.json` only; Vite and Vitest read it via `vite-tsconfig-paths`.
After adding a new page or feature folder, restart the ESLint server in the editor
(the layer rules are generated from the folder list at startup).
