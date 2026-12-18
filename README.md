# LeadScience admin UI (mock)

A UI-only replica of the LeadScience admin for Zappian Media. It has **no backend, no API calls and no network fetches at runtime**. Every page reads static, typed fixtures from `src/mocks/`. Edits (add, pause, delete, save) change local React state only and reset on reload.

Stack: React 18, TypeScript (strict), Vite, Tailwind CSS, React Router v6, Recharts (one chart), lucide-react. System font stack, no remote fonts or images.

## Run it

```bash
npm install && npm run dev      # http://localhost:5173
npm run build                   # tsc -b && vite build
npm test                        # vitest: fixtures, route smoke test, static guards
```

## Empty mode

There is no visible switch (production has none). The default is production as observed on 7 Dec 2026. Open any page with `?demo=empty` (for example `/dashboard?demo=empty`) to see every page with no data; the mode lasts until a reload without the query. Theme (Light / Dark / System) is stored in `ls-theme`; sidebar state in `ls-nav`.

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

Rules enforced by the smoke test: pages get data only through `useFixtures()`; no `fetch`, `XMLHttpRequest`, `WebSocket` or `sendBeacon` anywhere in `src`; zone APIs only inside `src/lib/time.ts`; no env reads beyond `MODE` / `BASE_URL`.

## Differences from production

Existing pages reproduce production as observed, including its quirks (`docs/reference/ui-review-2026-12-07.md`): the Access 403 banner, the slow Security log with the bare `Lead Science` tab title and 701 events, `—` for Campaign and Sold to on Sold leads, mixed time zones (Leads and Redirect log in ET, Mass pause in local time, the rest IST), H1s that differ from sidebar labels (PL / DNPL, Pingtree, Publisher analytics, Client analytics, Lead details, Channel Label, Redirect log), raw channel data and ping tree id gaps, QA / PLACEHOLDER names, and the filter buttons `Filters · 2 hidden`, `Filters · 7 hidden`, `Filters 2`.

The only intended differences:
- **The Engines section** (sidebar between Distribution and Reports): Overview, Lead Acquisition, Lead Intelligence, Matching & Ranking, RedirectMax, Offer Feedback. All UI only, with mock data. RMX strategy rules and all model metrics are **example data**, marked as such in the UI.
- **Cross-links** into Engines from Redirect log, Lead detail, Exit Offers, Buyers, Publishers and Channels (small buttons in the page header).
- The signed-in user is `shreya@example.com` instead of a real address.
- The Security log loads for 3 s instead of production's 12+ s (a shortened stand-in, not a performance claim).

## Notes

- No license file (private repo). No `.env` files; nothing reads secrets.
- Sidebar width is 224 px expanded (screenshots measure about 216 px), 56 px collapsed. It lives in `Sidebar.tsx` and the colour tokens in `src/index.css`, so both are cheap to change.
