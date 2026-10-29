## Structure

react-structure: enforce (v1)

@docs/ARCHITECTURE.md

### Project deviations

- `paths.ts` lives in `src/shared/constants/`, not `app/routes/`: pages and shared components link to routes, and they can't import from `app`. (2026-10)
- Grades and thresholds are one feature, `features/grading`: period outcomes need the bands, and the close-month dialog needs the outcome counts, so two features would import each other. (2026-10)
- Mock backend in `src/shared/api/mock/` until supabase-js is wired. Features call `mockApi.x()` from `@/shared/api` inside their `api/` query factories. Swap those bodies for Supabase calls wrapped in `unwrap()`. (2026-10)
- Data model types live in `src/shared/types/models.ts` (the mock needs them). They become `Tables<'x'>` aliases once `database.types.ts` is generated. `gradeKey` and `weightedTotal` sit in `src/shared/utils` for the same reason. (2026-10)
- The "view as" role switcher is the auth stand-in: `src/shared/auth` (`RoleProvider`, `useRole`). (2026-10)
- No i18next yet: English strings inline, error messages in `src/shared/api/errorMessage.ts` (future `errors.<code>`). (2026-10)
- No Redux and no ThemeProvider: there's no browser-only cross-page state and no dark mode yet. `theme.css` holds the tokens. (2026-10)
- `src/shared/api/appError.ts` is camelCase (the file-naming rule rejects `AppError.ts`). It still exports the `AppError` class. (2026-10)
- Toasts: sonner, wrapped in `src/shared/lib/toast`, positioned bottom-center so they clear the sheet's save-failure card. (2026-10)

### Commands

- `npm run lint`: run after creating, moving or renaming files
- `npm run typecheck`
