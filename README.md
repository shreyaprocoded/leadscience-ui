# LeadScience admin UI (mock)

A UI-only replica of the LeadScience admin for Zappian Media. It has **no backend, no API calls and no network fetches at runtime**. Every page reads static, typed fixtures from `src/mocks/`. Edits (add, pause, delete, save) change local React state only and reset on reload.

Stack: React 18, TypeScript (strict), Vite, Tailwind CSS, React Router v6, Recharts (one chart), lucide-react. System font stack, no remote fonts or images.

## Run it

```bash
npm install && npm run dev      # http://localhost:5173
npm run build                   # tsc -b && vite build
npm test                        # vitest: fixtures, route smoke test, static guards
```

## Demo data switch (populated / empty)

Every page renders in both states. Flip **Demo data: Populated / Empty** in the account menu (bottom of the sidebar), the header help cluster, or **My account**. The choice is stored in `localStorage` (`ls-demo-data`) and re-renders in place. Theme (Light / Dark / System) is stored in `ls-theme`; sidebar state in `ls-nav`.

Empty mode keeps configuration, not data: the signed-in user, the four roles and module list, tours, shortcuts, and the two integration cards.

Fixtures are deterministic (seeded PRNG, fixed anchor time `7 Dec 2026 16:40 IST`), so the same numbers appear on every load. Populated mode has 64 leads (6 today, 24 in 7 days, 64 in 30 days) so the Dashboard numbers visibly change with range, vertical and the test-lead toggle.

## Pages

33 sidebar pages plus four extra routes.

| Area | Pages |
|---|---|
| Top | Dashboard `/dashboard`, Leads `/leads`, Live Leads `/live-leads` |
| Buyers | Buyers `/buyers`, Campaigns `/campaigns`, PL/DNPL `/pldnpl`, Cap-outs `/cap-outs`, Exit Offers `/exit-offers`, Mass pause `/mass-pause` |
| Publishers | Publishers `/publisher`, Channels `/channel`, Channel Mapping `/channel-mapping` |
| Distribution | Ping Trees `/ping-tree` (list and canvas) |
| Reports (9) | Publisher Performance `/pub-report`, Buyer Performance `/buyer-report`, Reject Reasons `/buyer-report/reject-reasons`, Response Times `/buyer-report/response-times`, Lead Reports `/lead-reports`, State Report `/state-report`, Post Errors `/post-errors`, Filter Reasons `/filter-reasons`, Exit Offer Report `/exit-offers/report` |
| Setup | Labels and tags (6): `/labels/buyer-labels`, `buyer-tags`, `campaign-tags`, `channel-labels`, `publisher-labels`, `publisher-tags`; Integrations `/integrations` |
| Admin | Access `/access`, Security log `/security-log`, Redirect Log `/logs/redirect` |
| Bottom | Portal access `/portal-access` |
| Extra | Lead detail `/leads/:id`, My account `/account`, Sign in `/login` (outside the shell), 404 (inside the shell). `/` redirects to `/dashboard`. |

Shell features: header lead search (Lead ID / Email / Phone, opens `/leads/:id` or shows "No lead found"), Help menu (4 tours, keyboard shortcuts), theme toggle, collapsible sidebar with search, `Ctrl/Cmd+K` command palette, account menu.

Keyboard: `?` shortcuts, `Ctrl/Cmd+K` palette, `/` focus lead search, `g d` / `g l` / `g b` jump to Dashboard / Leads / Buyers, `Esc` closes dialogs and menus.

## Folder structure

```
src/
  app/          App, router (routes.tsx), routeMeta.ts (single page registry), Shell, Header, Sidebar,
                AccountMenu, HelpMenu, LeadSearch, CommandPalette, providers/ (theme, demo data, toast, shortcuts)
  components/   Shared UI: ui/ primitives (Button, Card, Modal, Drawer, Select, Toggle, Tabs, Badge, ...),
                DataTable, FiltersBar, ColumnsMenu, DateRangePicker, StatCard, EmptyState, ExportCsvButton, Dialogs, PageShell
  hooks/        useFixtures, useLocalList, usePageTitle, useFakeLoad, useColumnVisibility
  lib/          time (IST helpers, formatIST), format, csv, prng, aggregate (dashboard selectors)
  mocks/        Typed fixtures per entity, index.ts exports `populated` and `empty`
  pages/        dashboard, leads, buyers, publishers, distribution, reports, setup, admin, account
  types/        Domain types (branded ids, string-literal unions, Lead discriminated union)
scripts/        setup.ts, fixtures.test.ts, smoke.test.tsx
docs/ plans/    Brief, reference screenshots, implementation plan
```

Rules enforced by the smoke test: pages get data only through `useFixtures()`; no `fetch`, `XMLHttpRequest`, `WebSocket` or `sendBeacon` anywhere in `src`; no ambient-timezone APIs; no env reads beyond `MODE` / `BASE_URL`.

## Fixed vs. production

The review of production (`docs/reference/ui-review-2026-12-07.md`) found eight issues. How this mock addresses each:

| # | Production issue | In this mock | Guard |
|---|---|---|---|
| 1 | Access returns 403 for an Admin | Working access manager: Users, Roles with a rights matrix, Access history | Smoke test asserts no 403 banner on `/access`, both modes. The old banner is still viewable at `/access?denied=1` |
| 2 | Security log takes 12+ seconds, tab title is bare "Lead Science" | Local fixtures, a 300 ms skeleton, filters visible at once, title `Security log · Lead Science` from first paint | Smoke test checks every tab title |
| 3 | Sold leads show "-" for Campaign and Sold to | `Lead` is a discriminated union: Sold leads must carry campaign, buyer, price and payout | Compile-time, plus a fixture test and a render test |
| 4 | Mixed time zones (ET, local, IST) | IST everywhere through one `formatIST()`; every time column ends "(IST)"; Mass pause and Redirect Log say IST | Smoke test greps `src` for ambient-timezone APIs |
| 5 | Page titles differ from sidebar labels | One `label` per route in `routeMeta.ts` drives sidebar, H1, palette and tab title | Smoke test: H1 equals sidebar label on every route |
| 6 | Inconsistent method casing, `http://` URLs, ping tree ids that skip numbers | Marketing method is a union, URLs are typed `https://${string}`, ping tree ids are 1..22 | Types plus a fixture test |
| 7 | "QA - Mock Buyer" and "PLACEHOLDER" names | Plausible fake names, `example.com` addresses | Fixture test fails on `QA`, `PLACEHOLDER`, `Mock` |
| 8 | Filters button reads "2 hidden", "7 hidden", or just "2" | One `FiltersBar` ("Filters" plus a badge only when filters are active) and one `ColumnsMenu` ("Columns (n hidden)") | Single implementation, no per-page buttons |

Deliberate differences from production data: 64 leads instead of 11 (so ranges differ), 4 PL/DNPL lists, 5 exit offers and 3 pauses (so those pages have content), 120 security events instead of 701, and `shreya@example.com` instead of a real address. Empty mode shows the production-like state.

## Notes

- No license file (private repo). No `.env` files; nothing reads secrets.
- Sidebar width is 224 px expanded (screenshots measure about 216 px), 56 px collapsed. It lives in `Sidebar.tsx` and the colour tokens in `src/index.css`, so both are cheap to change.
