# R4 Review — Reactive Buttons & Orbid O-Logo Loading Integration

**Status:** Ready for independent review

## Changed Files
- `src/components/OrbidOLoader.tsx`
  - Ported `OrbidOLoader` and `OrbidOScreenLoader` from `orbid` with dark-surface contrast styling.
- `src/styles.css`
  - Added `.orbid-o-loader`, `.orbid-o-track`, `.orbid-o-sweep`, `.orbid-o-dot`, `@keyframes orbid-o-sweep`, `.orbid-o-inline`, `.orbid-o-veil`, `.orbid-o-glass`, and `.orbid-o-glass-label`, plus `prefers-reduced-motion` handling.
  - Updated `.btn` states (`:hover:not(:disabled)`, `:active:not(:disabled) { transform: translateY(1px) }`, `:disabled`, and `.btn.is-loading`).
- `src/components/ui.tsx`
  - Added `loading?: boolean` to `Button`, rendering `<OrbidOLoader size={15} className="orbid-o-inline" track={false} />`, setting `disabled={disabled || loading}`, `aria-busy={loading || undefined}`, and `.is-loading`.
- `src/state/store.tsx`
  - Added reference-counted `busyLabel: string | null` tracking around `attempt(...)`, `refreshSlice(...)`, and `signIn(...)`, and exposed `busyLabel` in `AppContextValue`.
- `src/components/Layout.tsx` & `src/pages/LoginPage.tsx`
  - Mounted `<OrbidOScreenLoader show={Boolean(busyLabel)} label={busyLabel ?? 'Working…'} showDelayMs={220} />` in `AppShell` and `LoginPage`.
- `src/pages/LoginPage.tsx`, `src/pages/VendorsPage.tsx`, `src/pages/FinancePage.tsx`, `src/pages/ProductsPage.tsx`, `src/pages/OrdersPage.tsx`, `src/pages/SettingsPage.tsx`
  - Wired `loading` on primary submit and action buttons.
- `docs/R4_REVIEW.md`
  - Added this review report.

## Build & Typecheck Verification
- `npm run typecheck` (`tsc --noEmit`): exited `0`.
- `npm run build` (`tsc --noEmit && vite build`): exited `0` (`dist/assets/index-CUjjMRII.css` 44.81 kB, `dist/assets/index-6QAGJ92H.js` 732.02 kB).
