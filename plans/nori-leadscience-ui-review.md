# Implementation review: LeadScience UI

Reviewed against `plans/nori-leadscience-ui-plan.md` and `docs/BRIEF.md`.
Method: route registry and per-page copy checked in `src/` by reading code and grepping the plan's exact strings. Behavior verified by `npm test` (98 tests) and `npm run build`. Not verified: visual match to screenshots, contrast, keyboard pass, and a real-browser network check (no browser was run).

Status: Done / Partial / Missing. "Fixed" in the note column means changed in this pass.

| Plan item | Status | Note |
|---|---|---|
| Route table: 33 sidebar routes + `/leads/:id`, `/account`, `/login`, `*`, `/` redirect | Done | One registry (`routeMeta.ts`) plus `routes.tsx`. Smoke test renders each route in both modes and asserts H1 equals sidebar label and tab title. |
| Plan file layout (`router.tsx`, `SidebarSection`, `ThemeToggle`, `ToursModal`, one file per ui primitive, `mocks/<entity>.ts`) | Partial | Consolidated into fewer files (`routes.tsx`, `Form.tsx`, `misc.tsx`, `mocks/misc.ts`, `HelpDialogs.tsx`). Behavior matches; only the tree differs. Not worth changing. |
| Code-split pages (not in plan, requested) | Done | Fixed. `React.lazy` + `Suspense` per route; fallback sets the tab title and has no H1. Largest chunk is Dashboard at 431 kB; no chunk-size warning. |
| Tab title `<label> · Lead Science`, set before first paint | Done | `usePageTitle` in `PageShell`; the lazy fallback also sets it, so the title is right while a chunk loads. |
| Demo data switch, `ls-demo-data`, in account menu, header, My account | Done | Re-renders in place, toast on flip. |
| Theme Light/Dark/System, `ls-theme` | Done | |
| Sidebar: groups with counts, collapse, `ls-nav` persistence, Ctrl/Cmd+K palette | Done | |
| Shortcuts `?`, `/`, `g d`, `g l`, `g b`, Esc | Done | `ShortcutsProvider`. |
| Header lead search (Lead ID / Email / Phone, "No lead found") | Done | |
| Help menu, tours modal, shortcuts modal | Done | |
| Dashboard: tabs, vertical, test toggle, 12 stat cards, links, previous labels, tables, health, empty copy | Done | Exact strings present. |
| Dashboard chart | Done | Fixed. `isAnimationActive={false}` on `Bar` and `Line`. A new test asserts Today has 24 hourly points with non-zero received and revenue in populated mode. Not checked in a real headless screenshot. |
| Leads, Lead detail (4 tabs, `?tab=`, not-found), Live Leads (30s countdown, pause) | Done | |
| Buyers, Campaigns, PL/DNPL, Cap-outs, Exit Offers | Done | Copy for all empty states matches. |
| Mass pause page and create modal | Done | Fixed (see next row). |
| Pauses from Campaigns' Mass pause modal appear on the Mass pause page | Done | Fixed. New `PausesProvider` (in `AppProviders`) holds the list; both pages use `usePauses()`. Resets when demo mode flips. Test added. |
| Publishers, Channels, Channel Mapping | Done | |
| Ping Trees: list, canvas, zoom, All/Redirect/Silent counts | Done | |
| Reports x9 via `ReportPage` | Done | Dashboard links honor `?from=&to=`. |
| Labels x6: usage links filter the target list | Done | Fixed. New `useQueryFilters`; Buyers reads `label`/`tag`, Campaigns `tag`, Publishers `label`/`tag`, Channels `label`. Test covers `/buyers?label=`. Other pages' links share the hook but only Buyers is tested. |
| Integrations: cards, toggle, test connection, call log | Done | |
| Access: users, roles + rights matrix, history, no 403 banner, `?denied=1` | Done | |
| Security log: description, filters, 50 per page, skeleton, 120 events | Done | |
| Security log: empty dates mean "no limit" | Done | Fixed. `DateRangePicker allowOpen` accepts empty dates; `inRange` treats an empty side as unbounded; label reads "No limit". Unit test added. Not clicked through in a browser. |
| Redirect Log: filters, 7 cards, redirect % section, 93-day cap | Done | |
| Portal access, My account, Login, 404 | Done | |
| Review issue fixes 1 to 8 | Done | Guarded by smoke and fixture tests. |
| No network, no env secrets | Done | Static-guard tests pass. Real-browser Network tab check not run. |
| `npm run lint` | Missing | Brief says add only if it passes clean. No lint script exists. Left as is. |
| Playwright screenshot pass | Missing | Plan marks it out of scope. This is why the chart bug only showed in headless screenshots; worth adding as the next lever. |
| Visual sign-off against `docs/reference/*`, contrast, keyboard pass | Missing | Human checkpoint (plan section 9). Not done here. |
| Plan section 0 decisions (sidebar 224px, 64 leads, etc.) | Partial | Implemented as written. They still need Shreya's confirmation. |

## Remaining

- Human: visual sign-off and the section 0 decisions.
- Test noise: Recharts logs a width/height 0 warning in jsdom on `/dashboard`, and React Router prints v7 future-flag warnings. Neither fails a test.
