## Structure

react-structure: enforce (v2)

@docs/ARCHITECTURE.md

### Project deviations

- `PATHS` lives in `src/shared/constants/`, not `app/routes/`: pages and shared components link to routes, and they can't import from `app`. (2026-10)
- Grades and thresholds are one feature, `features/grading`: period outcomes need the bands, and the close-month dialog needs the outcome counts, so two features would import each other. (2026-10)
- Features call supabase-js (`supabase` from `@/shared/api`) inside their `api/` query factories and mutation hooks, every result wrapped in `unwrap()`. A feature's `api/` may hold plain fetch files (`fetchSheet.ts`) that map rows into the view models. The mock backend is gone. (2026-11)
- `src/shared/types` holds the app's view models (`TSheetData`, `TCourse`, …), not table rows: features build them from `Tables<'x'>` rows, so pages don't depend on table shapes. Regenerate `database.types.ts` after every migration. (2026-11)
- Auth: `src/shared/auth` (`AuthProvider`, `useAuth`, `useRole`). `useRole` maps the signed-in person's first active membership (or platform admin) to the UI role; it only hides UI, RLS enforces. Guards in `app/routes`: `RequireAuth` (app), `GuestOnly` (sign in); `/start` handles applicants itself. (2026-11)
- No i18next yet: English strings inline, error messages in `src/shared/api/errorMessage.ts` (future `errors.<code>`). (2026-10)
- No Redux and no ThemeProvider: there's no browser-only cross-page state and no dark mode yet. `theme.css` holds the tokens. (2026-10)
- `src/shared/api/appError.ts` is camelCase (the file-naming rule rejects `AppError.ts`). It still exports the `AppError` class. (2026-10)
- Toasts: sonner, wrapped in `src/shared/lib/toast`, positioned bottom-center so they clear the sheet's save-failure card. (2026-10)

### Commands

- `npm run lint`: run after creating, moving or renaming files
- `npm run typecheck`
