# LeadScience admin UI replica: implementation plan

Goal: a frontend-only React 18 + TS (strict) + Vite + Tailwind + React Router v6 mock of the LeadScience admin, **identical to production as observed on 7 Dec 2026**, plus one addition: an **Engines** section built inside the same app with the same components and look. Static typed fixtures only. No backend, no network.
Sources, in order of precedence (later sections of `docs/BRIEF.md` override earlier ones): `SAME APP, SAME DESIGN` > `Product context, the WHY` > `CORRECTION` > `More product context` > `Scope addition, Engines` > the original brief body. `docs/reference/*` wins on pixels and on every observed string. `docs/reference/ui-review-2026-12-07.md` is now a **fidelity spec, not a bug list**: nothing in its "Notable issues" gets fixed.
No application code is in this file; type signatures are contracts.

Status of the repo at this plan revision: commit `222afcc` was built with the old "fix the 8 review issues" approach (33 pages, 64 leads, working Access manager, 120 security events, one timezone, visible Populated/Empty switch). Phase A reverts that. Section 8 lists every revert file by file.

## Product context (why)

LeadScience is a lead distribution system. Leads arrive from different platforms and are directed to buyers. The goal of every step is a buyer who says **yes** to the offer. The Engines section shows how that works; it is a UI-only mock, with no model calls.

Flow, and where each engine sits:

| Step | What happens | Engine page | Model shown (UI only) |
|---|---|---|---|
| 1. Acquire | Leads come from form fills, media buying and web scrapers | Lead Acquisition (`/engines/acquisition`) | none (source and quality stats) |
| 2. Understand | Lead info is complex, so it is summarized so every main point is covered and nothing is missed: a fixed field schema where each field is filled or marked missing, plus a short readable summary | Lead Intelligence (`/engines/intelligence`) | Qwen 38B (structured extraction + summary) |
| 3. Match | LightGBM and XGBoost predict acceptance per lead-buyer pair | Matching tab of `/engines/buyer-matching` | XGBoost + LightGBM ensemble |
| 4. Rank | LambdaMART and XGBoost rank the buyers. As each field is parsed (Female, 35 yrs, $25,000 debt, owns a house...) buyers are re-scored and the priority list re-orders | Ranking tab incl. Progressive re-ranking | XGBoost ranker + LambdaMART |
| 5. Choose a strategy | RedirectMax is not a product. It is a set of strategies RMX1 to RMX6. A decision model (contextual bandit: Thompson sampling, LinUCB as the alternative) picks the strategy per lead and buyer so the buyer's acceptance is "yes" | RedirectMax (`/engines/redirectmax`) | Thompson sampling, Beta(a,b) per strategy |
| 6. Offer | Buyer accepts or declines | (outcome shown in step 7) | none |
| 7. Record and learn | Every decision is stored: lead features, buyer, strategy, selection probability, outcome yes/no, reason. The store retrains the ranking models and the bandit, so strategy selection changes dynamically for every decision | Offer Feedback (`/engines/offer-feedback`) | Offer response model (accuracy, AUC, F1), Retrain, Predict |

Jev (the team policy bot) stays the guardrail and policy check; models make the numeric decisions. Jev has no node and no page in this UI. Say so in the README; add a node only if Shreya asks.

Ownership: Shreya owns what the engines are called and what each strategy means (RMX names and rules in the mock are placeholders). Agents own implementation. Nothing in this UI makes a client-facing commitment, spends money, or has legal effect.

## 0. Decisions and conflicts to confirm

Rewritten for fidelity. "Source" names the brief section that decides it.

| # | Item | Decision | Source | Owner to confirm |
|---|---|---|---|---|
| 1 | Sidebar width: brief says ~150px, screenshots measure ~216px (content starts at x=224) | Keep 224px expanded, 56px collapsed (already built; matches screenshots) | `docs/reference` | Shreya |
| 2 | Sidebar label vs page H1 vs tab title | They are three separate fields, as in production. Sidebar keeps labels from the screenshots ("Redirect Log", "Ping Trees"...). H1 and tab title come from the observed values in section 3. No code may force them equal | CORRECTION | none |
| 3 | Lead volume | 11 leads in the last 30 days (10 Sold, 1 Filtered), none today. Dashboard Today is all zeros. 7d and 30d show small numbers derived from those 11 leads. Replaces the 64-lead design | CORRECTION | none |
| 4 | Security log size | 701 generated events, 50 per page (15 pages, last page has 1 row). Replaces 120 | CORRECTION | none |
| 5 | PL/DNPL, Exit Offers, Mass pause, Redirect log, Live Leads | All empty, exactly as production. The `?demo=empty` mode differs from default only where default has data | CORRECTION | none |
| 6 | `account-menu.png` shows a real staff email | Keep `shreya@example.com` in fixtures. This is the **one intended difference** from the screenshot, for privacy; the README lists it under "Differences from production" | privacy rule | Shreya |
| 7 | Demo data switch | No visible switch anywhere. Empty mode only through `?demo=empty`, read at app start. Not persisted (the old `ls-demo-data` key is deleted on boot) | CORRECTION | none |
| 8 | Recharts vs hand-rolled SVG | Recharts for charts (dashboard chart and engine charts), SVG/flex for ping tree canvas and the pipeline diagram | none | none |
| 9 | Fonts | System stack only. No Google Fonts ("no network calls" is an acceptance item). Glyph widths will differ slightly from production | none | none |
| 10 | Engine sidebar labels | Overview, Lead Acquisition, Lead Intelligence, Matching & Ranking, RedirectMax, Offer Feedback. "Buyer Matching & Ranking Engine" would not fit the 216px sidebar; the full name goes in the page description. H1 = sidebar label for engine pages (new pages, nothing to copy) | Scope addition | Shreya |
| 11 | Engine data vs production data | Engine fixtures reference the 19 production buyers by `BuyerId` and the 11 production leads by `LeadId`, so cross-links and names agree with Buyers and Leads. Cost: engine tables will show "QA – Mock Buyer" and PLACEHOLDER names. Alternative: a separate richer buyer list (looks better, but the same buyer would have two names). Recommendation: reference by id | SAME APP | Shreya |
| 12 | RMX strategy names and rules | Placeholders (section 9.4). Shreya replaces them | WHY | Shreya |

**Unverified against production (the docs do not show these; confirm with a production screenshot before sign-off).** Wrong guesses here are cheap to fix because they are single strings or constants:
1. Tab title of every page except Dashboard ("Dashboard · Lead Science"), Security log ("Lead Science") and Publisher analytics ("Pub-Reports · Lead Science"). Default used: H1 text.
2. Leads description sentence and Live Leads / Lead detail time zone. Default used: ET, with the Redirect log sentence reused.
3. Mass pause wording for "your local time" (column headers and note). Default: headers "Starts (local time)", "Ends (local time)", note "All times are in your local time."
4. Whether `Filters · N hidden` counts collapsed filter fields. Default: literal strings per page, as observed (section 8).
5. Whether Leads, Publishers and Live Leads show a Columns menu. Default: leave as built.
6. Dashboard Top campaigns / Top buyers at 7d and 30d, when the 11 Sold leads carry no campaign or buyer. Default: they derive empty ("No campaigns received leads in this period."). Top publishers fills from `publisherId`.
7. Report empty-state copy. Default: "No data for this period. Try a longer range."
8. Exact names of the 19 buyers and 17 publishers beyond the patterns in the brief. Default: seeded names following those patterns (section 8, `mocks/buyers.ts`, `mocks/publishers.ts`). A production export would remove the guess.

Human checkpoints: items 2, 6, 10, 11, 12 and the unverified list before Phase A starts or in parallel with it (Phase A needs only the observed values). Nothing here is client-facing, spend, or legal.

## 1. File and folder tree

```
leadscience-ui/
  README.md  .gitignore  index.html  package.json  vite.config.ts
  tailwind.config.ts  postcss.config.js  tsconfig.json  tsconfig.app.json  tsconfig.node.json
  scripts/smoke.test.tsx            # route x mode x title x no-network lever (vitest)
  docs/  plans/
  src/
    main.tsx  index.css             # CSS variables (tokens), tailwind layers
    app/
      App.tsx  router.tsx           # createBrowserRouter built from routes.ts
      routes.ts                     # SINGLE registry: path, label, group, icon, element, showInNav
      Shell.tsx  Header.tsx  Sidebar.tsx  SidebarSection.tsx
      AccountMenu.tsx  HelpMenu.tsx  LeadSearch.tsx  ThemeToggle.tsx
      ToursModal.tsx  ShortcutsModal.tsx
      providers/ ThemeProvider.tsx  DemoDataProvider.tsx  ToastProvider.tsx  ShortcutsProvider.tsx
    components/
      ui/ Button Card Table Modal Drawer Select Toggle Tabs Badge Pill Input Checkbox Skeleton Pagination Kbd Tooltip
      StatCard.tsx FiltersBar.tsx ColumnsMenu.tsx DateRangePicker.tsx EmptyState.tsx
      Toast.tsx CommandPalette.tsx PageShell.tsx DataTable.tsx ProgressBar.tsx
      ConfirmModal.tsx FormModal.tsx ExportCsvButton.tsx InfoTip.tsx Logo.tsx
    hooks/ usePageTitle.ts useFixtures.ts useLocalList.ts useFilters.ts useColumnVisibility.ts useKeyboard.ts useFakeLoad.ts
    lib/
      time.ts            # NOW_IST, formatIST(), istDayRange(), presets
      format.ts          # money, pct, int, compact, safeDiv
      csv.ts             # rowsToCsv(), downloadCsv()
      aggregate.ts       # pure selectors: dashboard, perCampaign, perBuyer, perPublisher, reports
      prng.ts            # mulberry32(seed), pick, range
      classnames.ts
    types/ index.ts + one file per entity group (see section 5)
    mocks/
      index.ts           # populated + empty `Fixtures`, getFixtures(mode)
      leads.ts posts.ts buyers.ts campaigns.ts caps.ts publishers.ts channels.ts channelMappings.ts
      pingTrees.ts pldnpl.ts exitOffers.ts massPauses.ts labels.ts integrations.ts
      access.ts securityEvents.ts redirectOpens.ts reports.ts static.ts   # static = tours, shortcuts, verticals, states
    pages/
      dashboard/ DashboardPage.tsx HealthCard.tsx RevenueChart.tsx TopTables.tsx
      leads/ LeadsPage.tsx LeadDetailPage.tsx LiveLeadsPage.tsx
      buyers/ BuyersPage.tsx CampaignsPage.tsx PlDnplPage.tsx CapOutsPage.tsx ExitOffersPage.tsx MassPausePage.tsx
      publishers/ PublishersPage.tsx ChannelsPage.tsx ChannelMappingPage.tsx
      distribution/ PingTreesPage.tsx PingTreeCanvas.tsx
      reports/ ReportPage.tsx (shared) + one config file per report (see 6.9)
      setup/ LabelsPage.tsx (shared, 6 configs) IntegrationsPage.tsx
      admin/ AccessPage.tsx   # static banner view; UsersTab, RolesTab, RightsMatrix, AccessHistoryTab are deleted in Phase A
             SecurityLogPage.tsx RedirectLogPage.tsx PortalAccessPage.tsx
      account/ AccountPage.tsx LoginPage.tsx NotFoundPage.tsx
```

Tree note: the tree above was the original design. The built repo consolidated several files (`routes.tsx` + `routeMeta.ts` instead of `routes.ts` + `router.tsx`, `ui/Form.tsx`, `ui/misc.tsx`, `mocks/misc.ts`, `HelpDialogs.tsx`, tests in `scripts/`). The plan follows the built layout from here on; do not re-split it.

Additions for Engines (new files only; none replaces a shared component):

```
src/
  engines/
    registry.ts            # SINGLE engine registry: one EngineDef per engine (section 9.2)
    pipeline.ts            # static non-engine pipeline nodes (Buyer, Offer response)
  types/engines.ts         # all engine types (section 9.3)
  mocks/engines/           # index.ts acquisition.ts intelligence.ts matching.ts ranking.ts redirectmax.ts feedback.ts
  lib/engines/
    rank.ts                # sortByScore, rankDeltas (pure)
    predict.ts             # predictYes(inputs): deterministic mock model (pure)
    retrain.ts             # nextRun(runs, datasetRows): deterministic jitter (pure)
    coverage.ts            # coverage(fields) -> {filled, total, pct}
  components/
    chartColors.ts         # useChartColors(), extracted from RevenueChart.tsx, plus a muted series scale
    engines/               # QwenBadge ModelCard FieldChecklist PipelineDiagram RankedList ProbBars
  pages/engines/
    OverviewPage.tsx
    acquisition/    AcquisitionPage.tsx SourceDetailPage.tsx
    intelligence/   IntelligencePage.tsx
    buyerMatching/  BuyerMatchingPage.tsx MatchingTab.tsx RankingTab.tsx ProgressiveReranking.tsx
    redirectmax/    RedirectMaxPage.tsx StrategyLibrary.tsx StrategyDetailPage.tsx DecisionModelPanel.tsx NewStrategyModal.tsx
    offerFeedback/  OfferFeedbackPage.tsx FeedbackLogTab.tsx TrainingDatasetTab.tsx ModelTab.tsx RecordFeedbackModal.tsx PredictForm.tsx
  app/providers/EnginesStateProvider.tsx   # local, non-persisted engine state: strategies, auto mode, feedback records
```

Rules: pages import fixtures only via `useFixtures()`. Nothing imports `src/mocks/*` directly except `DemoDataProvider` (unit tests may). No `fetch`, `XMLHttpRequest`, `WebSocket`, `navigator.sendBeacon`, remote `<img>`/fonts anywhere.

## 2. Design tokens

Derived from screenshots (estimated by eye; adjust in one place, `index.css`). Implemented as CSS variables under `:root` and `.dark`; Tailwind maps `bg-bg`, `bg-surface`, `text-fg`, etc. to them. Theme: class strategy; `ThemeProvider` stores `ls-theme` = `light|dark|system` in localStorage and tracks `prefers-color-scheme` when `system`. An inline script in `index.html` sets the class before paint (no flash).

### 2.1 Colors

| Token | Light | Dark | Used for |
|---|---|---|---|
| `--bg` | `#f4f3ef` | `#121211` | page and sidebar background |
| `--surface` | `#ffffff` | `#1b1b19` | cards, header, inputs, menus |
| `--surface-2` | `#ececea` | `#262624` | secondary button, table header hover, segmented track |
| `--border` | `#e6e4dd` | `#2f2e2a` | 1px card/input borders |
| `--fg` | `#1c1c1a` | `#ecebe6` | primary text |
| `--muted` | `#6b6a63` | `#9d9c93` | labels, hints, "Previous day" |
| `--primary` | `#14532d` | `#1f7a45` | primary button, focus ring |
| `--primary-hover` | `#166534` | `#26905a` | hover |
| `--primary-fg` | `#ffffff` | `#ffffff` | text on primary |
| `--nav-active-bg` | `#ffffff` | `#232321` | active sidebar item (white rounded) |
| `--danger-bg` / `--danger-fg` | `#fde4e1` / `#b42318` | `#4a1f1c` / `#f5a8a0` | "denied" pill |
| `--alert-bg` / `--alert-fg` | `#f8d9d6` / `#9b1c1c` | `#3d1d1b` / `#f3b3ad` | error banner |
| `--ok-bg` / `--ok-fg` | `#ececea` / `#4b4a44` | `#2a2a27` / `#bdbcb4` | "ok" pill (grey, per screenshot) |
| `--success-bg` / `--success-fg` | `#dcf2e3` / `#14532d` | `#183524` / `#8fd6a8` | Sold, ON, success toast |
| `--warn-bg` / `--warn-fg` | `#fdf0d2` / `#8a5a00` | `#40300f` / `#e9c46a` | Filtered, scheduled, STUB |
| `--brand-blue` / `--brand-orange` | `#2b86d9` / `#f28c28` | `#4a9be8` / `#f5a04a` | ZAPPIAN wordmark |

Status to pill mapping (one table in `Badge.tsx`): Sold=success, Filtered=warn, Rejected=danger, Error=danger (outlined), ok=ok, denied=danger, Live/Active=success, Scheduled=warn, Paused/Expired=ok.
Contrast target: body text and pills >= 4.5:1 in both themes. Check in Phase I with the browser, not by eye.
Chart colors: every chart (existing and Engines) reads `useChartColors()`: `bar` and `line` as the dashboard chart uses today, `grid`, `axis`, plus `series[0..5]` for stacked and multi-series charts. `series` is derived from the same tokens (`--primary`, `--muted`, `--warn-fg`, `--brand-blue` desaturated); no gradients, no new hues, no per-engine colors.

### 2.2 Type scale (base 13px, from screenshots)

| Token | Size/line | Weight | Used for |
|---|---|---|---|
| `text-2xs` | 11/16 | 400 | kbd hint, column helper text |
| `text-xs` | 12/16 | 400 | descriptions, "Previous day: x", table footnotes |
| `text-sm` (default body) | 13/20 | 400/500 | nav, table cells, inputs, buttons |
| `text-base` | 14/20 | 500 | card titles ("Top campaigns") |
| `text-lg` | 20/28 | 600 | page H1 |
| `text-stat` | 24/28 | 600 | stat card value |
Tabular numerals (`font-variant-numeric: tabular-nums`) on all numeric cells and stat values. Mono (`ui-monospace`) for IDs, IPs, action codes, kbd.

### 2.3 Spacing, radius, layout

- Base unit 4px. Card padding 16, card gap 16 (stat grid 5 columns >=1280px, 3 at >=768, 1 below). Control height 32px (sm 28). Table row 48px, header 40px.
- Radius: card 8, control 6, pill 4 (status) / full (avatar, toggle). Border 1px `--border`; no heavy shadows (menus only: `0 4px 16px rgba(0,0,0,.08)`).
- Header 56px, white, bottom border. Sidebar 224 expanded / 56 collapsed (icons + tooltips), background `--bg`, section captions 12px muted, group rows show a count (`All reports 9`, `Labels and tags 6`) and a chevron.
- Page title bar: 48px, bottom border, H1 left. Dashboard content is centered `max-w-[1408px]`; every other page is full width with 16px padding (`PageShell width="contained|full"`).
- Focus ring: 2px `--primary`, offset 1. Motion: 120ms for menus/modals, disabled under `prefers-reduced-motion`.

## 3. Route table

One registry (`src/app/routeMeta.ts`, components attached in `routes.tsx`) drives router, sidebar, command palette, H1 and `document.title`. Engine entries are **generated from `src/engines/registry.ts`** and spread into `ROUTE_META` (section 9.2).

`RouteMeta` gains two optional fields so production's mismatches are data, not special cases:
- `label`: sidebar item and command palette text (as in the screenshots).
- `title?`: the H1. Defaults to `label`. Production values below.
- `tabTitle?: string | null`: text before ` · Lead Science` (middle dot U+00B7, spaces around). Defaults to `title ?? label`. `null` means the bare title `Lead Science` with no suffix (Security log only).

Reverted from the old design: "H1 always equals the sidebar label" and "tab title is always `<label> · Lead Science`".

| Path | Group | Sidebar label | H1 (`title`) | Tab title | Component |
|---|---|---|---|---|---|
| `/` | n/a | n/a | n/a | n/a | `Navigate` to `/dashboard` |
| `/dashboard` | top | Dashboard | Dashboard | Dashboard · Lead Science | `DashboardPage` |
| `/leads` | top | Leads | Leads | Leads · Lead Science (unverified) | `LeadsPage` |
| `/leads/:id` | hidden | n/a | `Lead <id>` | `Lead <first 8 chars>… · Lead Science` (unverified) | `LeadDetailPage` |
| `/live-leads` | top | Live Leads | Live Leads | Live Leads · Lead Science (unverified) | `LiveLeadsPage` |
| `/buyers` | Buyers | Buyers | Buyers | Buyers · Lead Science (unverified) | `BuyersPage` |
| `/campaigns` | Buyers | Campaigns | Campaigns | Campaigns · Lead Science (unverified) | `CampaignsPage` |
| `/pldnpl` | Buyers | PL/DNPL | **PL / DNPL** | PL / DNPL · Lead Science (unverified) | `PlDnplPage` |
| `/cap-outs` | Buyers | Cap-outs | Cap-outs | Cap-outs · Lead Science (unverified) | `CapOutsPage` |
| `/exit-offers` | Buyers | Exit Offers | Exit Offers | Exit Offers · Lead Science (unverified) | `ExitOffersPage` |
| `/mass-pause` | Buyers | Mass pause | Mass pause | Mass pause · Lead Science (unverified) | `MassPausePage` |
| `/publisher` | Publishers | Publishers | Publishers | Publishers · Lead Science (unverified) | `PublishersPage` |
| `/channel` | Publishers | Channels | Channels | Channels · Lead Science (unverified) | `ChannelsPage` |
| `/channel-mapping` | Publishers | Channel Mapping | Channel Mapping | Channel Mapping · Lead Science (unverified) | `ChannelMappingPage` |
| `/ping-tree` | Distribution | Ping Trees | **Pingtree** | Pingtree · Lead Science (unverified) | `PingTreesPage` |
| **Engines section, 6 pages, section 9.1** | Engines | see 9.1 | see 9.1 | `<label> · Lead Science` | engine pages |
| `/pub-report` | Reports | Publisher Performance | **Publisher analytics** | **Pub-Reports · Lead Science** | `ReportPage` (cfg `publisherPerformance`) |
| `/buyer-report` | Reports | Buyer Performance | **Client analytics** | Client analytics · Lead Science (unverified) | `ReportPage` (cfg `buyerPerformance`) |
| `/buyer-report/reject-reasons` | Reports | Reject Reasons | Reject Reasons | (unverified) | `ReportPage` (cfg `rejectReasons`) |
| `/buyer-report/response-times` | Reports | Response Times | Response Times | (unverified) | `ReportPage` (cfg `responseTimes`) |
| `/lead-reports` | Reports | Lead Reports | **Lead details** | Lead details · Lead Science (unverified) | `ReportPage` (cfg `leadReports`) |
| `/state-report` | Reports | State Report | State Report | (unverified) | `ReportPage` (cfg `stateReport`) |
| `/post-errors` | Reports | Post Errors | Post Errors | (unverified) | `ReportPage` (cfg `postErrors`) |
| `/filter-reasons` | Reports | Filter Reasons | Filter Reasons | (unverified) | `ReportPage` (cfg `filterReasons`) |
| `/exit-offers/report` | Reports | Exit Offer Report | Exit Offer Report | (unverified) | `ReportPage` (cfg `exitOfferReport`) |
| `/labels/buyer-labels` | Setup > Labels and tags | Buyer Labels | Buyer Labels | (unverified) | `LabelsPage` (cfg) |
| `/labels/buyer-tags` | Setup > Labels and tags | Buyer Tags | Buyer Tags | (unverified) | `LabelsPage` |
| `/labels/campaign-tags` | Setup > Labels and tags | Campaign Tags | Campaign Tags | (unverified) | `LabelsPage` |
| `/labels/channel-labels` | Setup > Labels and tags | Channel Labels | **Channel Label** | Channel Label · Lead Science (unverified) | `LabelsPage` |
| `/labels/publisher-labels` | Setup > Labels and tags | Publisher Labels | Publisher Labels | (unverified) | `LabelsPage` |
| `/labels/publisher-tags` | Setup > Labels and tags | Publisher Tags | Publisher Tags | (unverified) | `LabelsPage` |
| `/integrations` | Setup | Integrations | Integrations | (unverified) | `IntegrationsPage` |
| `/access` | Admin | Access | Access | Access · Lead Science (unverified) | `AccessPage` |
| `/security-log` | Admin | Security log | Security log | **Lead Science** (no suffix, `tabTitle: null`) | `SecurityLogPage` |
| `/logs/redirect` | Admin | Redirect Log | **Redirect log** | Redirect log · Lead Science (unverified) | `RedirectLogPage` |
| `/portal-access` | bottom | Portal access | Portal access | (unverified) | `PortalAccessPage` |
| `/account` | account menu | n/a | My account | My account · Lead Science | `AccountPage` |
| `/login` | outside shell | n/a | Sign in | Sign in · Lead Science | `LoginPage` (no sidebar/header) |
| `*` | n/a | n/a | Page not found | Page not found · Lead Science | `NotFoundPage` inside shell |

Bold = a production value that differs from the sidebar label or from the default tab-title rule. "(unverified)" rows use the H1 as the tab title until checked against production (section 0, item 1 of the unverified list). The expected H1 and tab title per route live in one test table (`EXPECTED_TITLES`, Phase I), so a production check edits one object.

Count: 33 existing sidebar pages (unchanged; matches the review's "33 pages visited") + 6 Engines = **39 sidebar pages**. Hidden routes: `/leads/:id`, `/account`, `/login`, `*`, plus `/engines/acquisition/:sourceId` and `/engines/redirectmax/strategies/:code`.
Sidebar groups "All reports 9" and "Labels and tags 6" are collapsible; auto-expand when the active route is inside. Open/closed state and collapsed-sidebar state persist in localStorage (`ls-nav`).
`Lead <id>` title uses the first 8 chars of the id plus ellipsis in the tab, full id in the H1 area.

## 4. Demo mode (hidden) and shared mock state

- **No visible switch.** Production has no Populated/Empty control, so none is rendered: not in the account menu, the header, the help cluster or My account. Reverted from the old design.
- `DemoDataProvider` reads `?demo=empty` from `window.location.search` once, at mount, and keeps `mode` in React state (`'populated'` is the default and means "production as observed"). Any other value, or none, is populated. It does not persist: on boot it also calls `localStorage.removeItem('ls-demo-data')` so a browser that ran the old build does not stay stuck in empty mode. SPA navigation keeps the mode (it lives in state, not in the URL), a reload without the query returns to populated. The `initialMode` prop stays for tests. No toast on mode change (there is no change event).
- Documented in the README only, under "Empty mode".
- `mocks/index.ts` exports `type Fixtures`, `populated` and `empty`. `empty` is typed `Fixtures` with every data key present as `[]`. Kept in empty mode because they are config: the signed-in user, tours, shortcuts, verticals, US states, the two integration cards (CRS, RRDB Live). Roles and modules are removed from fixtures (the Access manager is gone, section 8). The new `engines` key follows the same rule: every data array is `[]` (strategies and model cards count as data), and only static config stays (lead field schema, feedback reasons, source types, summary templates).
- `useFixtures()` returns the active `Fixtures`. `useLocalList<T>(seed)` gives mutable page state seeded from fixtures, reset when `mode` changes. Mutations never write back and never persist.
- Determinism: generated fixtures use `mulberry32(seed)` and the fixed anchor `NOW_IST = 2026-12-07T16:40:00+05:30` (= 06:10 ET on 7 Dec). "Today" is 7 Dec 2026 in whichever zone the page uses. Output never depends on the real clock except the Live Leads countdown, the Dashboard "Last refreshed" clock, and mock-loading timers.
- `useFakeLoad(ms)`: `true` for `ms` on first mount, then `false`. Skipped when `MODE === 'test'` unless the test passes fake timers and the option `{ runInTest: true }` (added in Phase A so the Security log delay is testable). Production timings: Security log **3000 ms** (observed "more than 12 s"; a shorter delay is fine per the brief), engine pages 350 ms skeleton, other pages none. The 250-400 ms skeleton on reports is dropped (production does not show one).

## 5. Typed mock data model

Timestamps are `IsoUtc` (branded string) and are formatted only through the helpers in `lib/time.ts`: `formatIST()`, `formatET()`, `formatLocal()`. Which helper a page uses is part of its spec (section 7). Money is integer cents in fixtures. IDs are branded string types. **Production data is not clean, so the types must allow it.** This reverses the old rule that unions and `HttpsUrl` "fix" the data:

- `Lead` is no longer a union that forces `campaignId`/`buyerId` on Sold rows. Both stay optional on every status. The 10 Sold leads omit both, and the table renders an em dash `—` (U+2014, as the review writes it) for Campaign and Sold to. `price` and `payout` stay present on Sold leads.
- `Channel.marketingMethod: string` (not a union). `Channel.url: string` (not `HttpsUrl`).
- `PingTree.id: number`, not required to be contiguous.
- The Redirect % empty value is a plain hyphen `-` (as in `redirect-log.png`). Do not unify it with the em dash; they are different strings in production.

### 5.1 Production entities (counts are observed; "empty" means `?demo=empty`)

| Entity | Counts (default / empty) | Key fields and notes |
|---|---|---|
| `Vertical` | 4 / 4 (static) | `'Personal Loans' \| 'Debt Relief' \| 'Auto Insurance' \| 'Payday'` |
| `Buyer` | **19** / 0 | `id, name, vertical[], status, labelIds[], tagIds[], capUsagePct, createdAt, contactEmail (example.com)`. Names mostly test or PLACEHOLDER (see names below) |
| `Campaign` | **38** / 0 | `id, name, buyerId, vertical, status, bid, tagIds[], pingTreeId, pausedUntil?`. Names derive from buyer names |
| `Cap` | **24** / 0 | `id, campaignId, scope, metric, limit, used, resetsAt`. **None full** (every `used < limit`) |
| `CapOutEvent` | **0** / 0 | History tab is empty |
| `Publisher` | **17** / 0 | `id, name, status, labelIds[], tagIds[], payoutModel, payoutValue, contactEmail`. Includes "Zappian website (PLACEHOLDER)" and "QA – Mock Buyer …" names |
| `Channel` | **27** / 0 | `marketingMethod` mixes `web`, `Email`, `email`, `SEO`. Some `url` values lack `https://` |
| `ChannelMapping` | **3** / 0 | `id, externalKey, channelId, status, updatedAt` |
| `PingTree` | **22** / 0 | ids **1-16, 20, 21, 24, 26, 27, 28** (22 trees; #17-19, #22, #23 and #25 are the observed gaps). `mode('Redirect'\|'Silent'\|'Standard')`, 3-7 nodes each |
| `Lead` | **11** / 0 | 4 in the last 7 days (3 Sold, 1 Filtered), 7 more Sold earlier in the last 30 days, **0 today**. 10 Sold + 1 Filtered, no test leads. Sold rows have no `campaignId`/`buyerId` |
| `Post`, `PixelEvent` | **0** / 0 | The 11 leads have no post or postback rows (Lead detail tabs show their empty copy). Unverified |
| `liveReserve` | **0** / 0 | Live Leads is empty today; the old "one more lead per tick" behavior is removed |
| `PlDnplList` | **0** / 0 | |
| `ExitOffer` | **0** / 0 | |
| `MassPause` | **0** / 0 | |
| `Label` / `Tag` | 3 / 4 / 3 / 4 / 3 / 3 (= 20) / 0 | Buyer Labels 3, Buyer Tags 4, Campaign Tags 3, Channel Labels 4, Publisher Labels 3, Publisher Tags 3 |
| `Integration` | 2 / 2 | CRS and RRDB Live, status OFF / STUB, kept in empty mode |
| `IntegrationCall` | **2** / 0 | Both `result: 'stub'`, dated 27 Nov 2026 |
| `SecurityEvent` | **701** / 0 | `id, at, actorId ('17'), actorType ('user'), roleId ('role-admin'), actionLabel, actionCode, module, entityType, entityId?, result, ip, details?`. Codes `DENIED_ROUTE`, `LEAD_REPORT_VIEWED`, `STAFF_CHANGE`; modules `mod-access-admin`, `mod-lead-reports`, `mod-campaigns`. All 701 fall in the default Last 7 Days range (1-7 Dec IST), so the page reads "701 events". Mix: mostly `LEAD_REPORT_VIEWED` ok, a block of `DENIED_ROUTE` denied on `mod-access-admin` (the Access 403 story), a few `STAFF_CHANGE` |
| `RedirectOpen` | **0** / 0 | Redirect log shows "No opens match these filters." |
| Report rows (`PostErrorRow`, `FilterReasonRow`, `RejectReasonRow`, `ResponseTimeRow`, `StateRow`) | derived / 0 | No seeded rows any more. Reports compute from the 11 leads and 0 posts, so Today is empty on every report and 7d/30d show only what 11 leads can produce |
| `Tour`, `Shortcut` | 4 / ~8 (static) | Tours: First lead, Reading the dashboard, Setting a cap, Mass pause |
| ~~`AccessUser`, `Role`, `Module`, `AccessChange`~~ | removed | The Access manager is gone (section 8). `fixtures.me` stays |

Names, labelled as seeded guesses (section 0, unverified item 8):
- Buyers (19): `QA – Mock Buyer 1` to `QA – Mock Buyer 8` (en dash U+2013), `Test Buyer A (PLACEHOLDER)` and similar, plus 3 plausible-looking names.
- Publishers (17): `Zappian website (PLACEHOLDER)`, `QA – Mock Buyer …` entries (the review says publishers carry these names), the rest plausible fake names.
- Channels: `<publisher short> <method> <n>`. URLs `https://<slug>.example.com/...`, except 6 channels whose URL has no scheme.
- Sold-lead prices 8-95 USD, payout 55-70% of price.

### 5.2 Engines entities (new; types in `src/types/engines.ts`, fixtures in `src/mocks/engines/`)

Engine fixtures hang under one key: `Fixtures.engines: EnginesFixtures`. Counts are for the default mode. Empty mode has `[]` for each array and keeps the rows marked (static). Engine times are IST via `formatIST()`. IDs are branded (`SourceId`, `EngineLeadId`, `StrategyCode`, `FeedbackId`, `RunId`). Buyer references use the production `BuyerId`. Lead references use `LeadId` for the 11 production leads and `EngineLeadId` for 13 engine-only leads, as `LeadRef = { kind: 'prod'; id: LeadId } | { kind: 'engine'; id: EngineLeadId }`. Both render the same; only `prod` links to `/leads/:id`.

| Entity | Count | Key fields |
|---|---|---|
| `SourceType` (static) | 3 | `'Form fill' \| 'Media buying' \| 'Web scrapers'` |
| `AcquisitionSource` | 12 (5 form fill, 4 media buying, 3 scrapers) | `id, name, type, publisherId?, leads30d, sold30d, revenueCents30d, quality (0-100), status` |
| `AcquisitionDaily` | 90 (30 days x 3 types) | `date, type, leads, sold, revenueCents` (feeds the stacked trend) |
| `SourceLeadRow` | 96 (8 per source) | `sourceId, receivedAt, leadRef, vertical, status, price?` |
| `SourceQuality` | 12 | `sourceId, validPhonePct, validEmailPct, tcpaConsentPct, duplicatePct, contactablePct, soldPct` |
| `LeadFieldDef` (static) | 16 | `key, label, group('Identity'\|'Contact'\|'Financial'\|'Compliance'\|'Source')`. Labels: Name present, Gender, Age, State, Debt amount, Debt type, Homeowner, Monthly income, Employment, Credit band, Contact consent, TCPA, Phone valid, Email valid, Source, Vertical |
| `IntelligenceLead` | 24 (11 prod-linked + 13 engine-only; 5 of the engine-only are dated today) | `ref: LeadRef, receivedAt, vertical, fields: Record<FieldKey, FieldValue>` with `FieldValue = { state: 'filled'; value: string } \| { state: 'missing' }`, `summary: string` (2-3 sentences), `insights: string[]`. The default lead has 15 of 16 filled, so Coverage reads 94% |
| `SummaryTemplate` (static) | 3 | Pure `buildSummary(stats, variantIndex)`: paragraph + key insights built from `InputStats` for the chosen range and vertical |
| `ModelCard` | 5 (XGBoost match, LightGBM match, XGBoost ranker, LambdaMART, Rule-based baseline) | `id, name, family, role('matching'\|'ranking'\|'baseline'), version, trainedAt, rows, auc?, precision?, recall?, ndcg5?, ndcg10?, map?` |
| `EnsembleConfig` | 1 | `wXgb: 0.55, wLgb: 0.45, threshold: 0.5` |
| `FeatureImportance` | 24 (12 features x 2 matching models) | `modelId, feature, importance` |
| `MatchPair` | 120 (20 leads x 6 buyers) | `leadRef, buyerId, xgbScore, lgbScore`. Ensemble and yes/no are computed, never stored |
| `RankScore` | 80 (10 leads x 8 buyers) | `leadRef, buyerId, xgbRanker, lambdaMart` |
| `ProgressiveRun` | 3 leads x 9 steps x 8 buyers = 216 scores | `leadRef, steps: { fieldKey, fieldLabel, valueLabel, scores: Record<BuyerId, number> }[]`. Step 0 is "No fields yet". First lead's steps: Female, 35 yrs, $25,000 debt, Owns a house, then four more. Ranks are derived by sorting, not stored |
| `Strategy` | 6 seeded (RMX1-RMX6) + local additions | `code, name, description, steps: string[], whenToUse, status('Active'\|'Testing'\|'Paused'\|'Draft'), uses, redirectPct, epcCents, revenueCents` |
| `StrategyDaily` | 84 (14 days x 6) | `date, code, redirects, revenueCents` |
| `BanditPosterior` | 6 | `code, a, b` (Beta(a,b)). A new strategy starts at Beta(1,1) |
| `DecisionContext` | 12 | `leadRef, buyerId, probs: Record<StrategyCode, number>` (sums to 1), `chosen, expectedAcceptance, perStrategyAcceptance: Record<StrategyCode, number>` |
| `Offer` | 6 | `id, name, vertical` |
| `FeedbackRecord` | 140 | `id, at, leadRef, offerId, buyerId, strategy, selectionProb, response('Yes'\|'No'), reason, notes?, features: { gender, age, state, debtAmountCents, homeowner, creditBand, employment, source }` |
| `FeedbackReason` (static) | 10 | Yes: Good rate, Fits need, Fast approval, Trusted brand. No: Rate too high, Not interested, Already has a loan, Wrong product, Too many questions, Bad timing |
| `TrainingRun` | 6 | `id, startedAt, rows, accuracy, auc, f1, status('Completed'\|'Running'\|'Failed')` (one Failed, so the pill set is visible) |

Fixture invariants (tested): selection probabilities per decision sum to 1 within 1e-6; every `FeedbackRecord.strategy` exists in the seeded strategies; every `buyerId` exists in `fixtures.buyers`; every `prod` lead ref exists in `fixtures.leads`; ensemble weights sum to 1; every training run accuracy is within 0.60-0.95.

Lead distribution (production, seeded): Today 0, last 7 days 4, last 30 days 11. Status mix 10 Sold, 1 Filtered. 0 redirect sales.

Keyboard shortcuts (static): `?` shortcuts help, `Ctrl/Cmd+K` command palette, `/` focus lead search, `g d` dashboard, `g l` leads, `g b` buyers, `Esc` close dialog/menu.

## 6. Shared components and props

Primitives are headless-ish Tailwind components, no UI kit. All accept `className`. All interactive ones are keyboard operable and have visible focus.

| Component | Props (contract) |
|---|---|
| `Button` | `variant: 'primary'\|'secondary'\|'ghost'\|'danger'`, `size: 'sm'\|'md'`, `icon?: LucideIcon`, `loading?`, native button props. Sentence-case labels only |
| `Card` | `title?`, `actions?: ReactNode`, `padded?: boolean`, `children` |
| `Table<T>` / `DataTable<T>` | `columns: Column<T>[]` (`{ id, header, cell, align?, sortable?, hideable?, helper? }`), `rows: T[]`, `rowKey`, `sort?`, `onSort?`, `onRowClick?`, `pageSize?` (default 25, security log 50), `emptyText` (nothing exists), `filteredEmptyText` (filters hide everything), `loading?`, `hiddenColumns?` |
| `ColumnsMenu` | `columns`, `hidden: Set<string>`, `onChange`. Button label always "Columns" or "Columns (n hidden)". Shown only where `hideable` columns exist |
| `FiltersBar` | `fields: FilterField[]` (`text\|select\|date-range\|multi`), `value`, `onApply`, `onClear`, `activeCount`, **`buttonLabel?: string`** (new). Default: "Filters" plus a count badge when `activeCount > 0`. Pages that must match production pass the literal observed label: Buyers `Filters · 2 hidden`, Campaigns `Filters · 7 hidden`, Channels `Filters 2` (section 8). The old rule "never `2 hidden`" is reverted |
| `DateRangePicker` | `value: DateRange`, `onChange`, `presets: ('Today'\|'Last 7 Days'\|'Last 30 Days'\|'Custom')[]`, `maxDays?`, **`zone?: 'IST' \| 'ET'`** (new, default `'IST'`). Custom shows two `<input type=date>`. Label shows "Last 7 Days · 1 Dec – 7 Dec" with day boundaries in `zone`. `rangeForPreset(preset, zone)` and `inRange` take the same zone. Leads and Redirect log pass `'ET'` |
| `StatCard` | `label`, `value: string`, `previous?: string`, `previousLabel?` ("Previous day"), `href?`, `help?`. Shows "No previous data" when `previous` is undefined |
| `Select` | `options`, `value`, `onChange`, `label?`, `placeholder?`, `size?`. Native `<select>` styled (accessible, cheap) |
| `Toggle` | `checked`, `onChange`, `label`, `disabled?` (`role="switch"`) |
| `Tabs` | `tabs: {id,label,count?}[]`, `value`, `onChange`; syncs to `?tab=` via `useSearchParams` when `syncUrl` |
| `Badge` / `Pill` | `tone: 'success'\|'warn'\|'danger'\|'ok'\|'info'`, `children`; plus `<StatusPill status={Status}/>` mapping per 2.1 |
| `Modal` | `open`, `onClose`, `title`, `footer?`, `size: 'sm'\|'md'\|'lg'`, focus trap, Esc closes, restores focus |
| `Drawer` | same as Modal, `side: 'right'`, used for row details (campaign, ping node) |
| `FormModal` | `open`, `title`, `fields: FormField[]`, `initial?`, `submitLabel`, `onSubmit(values)`; validation on submit; never calls network |
| `ConfirmModal` | `open`, `title`, `body`, `confirmLabel`, `tone`, `onConfirm` |
| `EmptyState` | `title`, `hint?`, `action?: {label,onClick}`, `icon?`. Used inside cards/tables |
| `Skeleton` | `rows?`, `variant: 'table'\|'cards'\|'text'` |
| `Pagination` | `page`, `pageCount`, `total`, `pageSize`, `onChange`; label "1-50 of 120" |
| `ProgressBar` | `value (0-100)`, `tone` auto: <70 success, 70-90 warn, >=90 danger; `aria-valuenow` |
| `ExportCsvButton` | `filename`, `rows`, `columns` -> client-side Blob download via `csv.ts`; disabled with title "Nothing to export" when `rows.length === 0` |
| `Toast` / `useToast()` | `toast({ tone, title, body? })`; auto-dismiss 4s, `aria-live="polite"` |
| `CommandPalette` | no props; reads `routeMeta.ts` (sidebar `label`, never `title`); `Ctrl/Cmd+K` and sidebar search focus open it; fuzzy match on label and group; Enter navigates, Esc closes |
| `PageShell` | H1 and tab title come from the route registry (`meta.title ?? meta.label`, and `meta.tabTitle`; not props). `description?`, `actions?`, `width: 'full'\|'contained'`, `info?: string` (the "(i)" icon), `heading?`/`tabTitle?` only for dynamic pages (lead detail, strategy detail, source detail). `usePageTitle(text, { bare? })`: `bare` sets `document.title` to `Lead Science` with no suffix (Security log). The lazy-route fallback in `routes.tsx` uses the same `tabTitle`, so the title is right before the chunk loads |
| `InfoTip` | `text`; the "?" circle beside column headers and the Dashboard title |
| `Logo` | renders the phone-icon + "Lead Science" | divider | `ZAPPIAN` SVG wordmark (blue text, orange arrow replacing the A) |

Header behavior:
- `LeadSearch`: mode select (Lead ID / Email / Phone) + input; Enter or `/` focus. Match in `fixtures.leads` navigates to `/leads/:id`; no match shows an inline popover "No lead found" (also in empty mode).
- `HelpMenu`: "Take a tour · 4 short tours" opens `ToursModal` listing the 4 tours with a "Start" button that toasts "Tour started (demo)"; "Keyboard shortcuts ?" opens `ShortcutsModal`. `?` key opens it unless focus is in an input.
- `ThemeToggle`: sun/moon icon cycles light/dark; the account menu has the full Light/Dark/System segmented control.
- `AccountMenu` (opens upward from the bottom button "S Shreya · Zappian Media"): email `shreya@example.com` (the one deliberate difference, section 0 item 6), "Admin · Zappian Media", My account, Light/Dark/System segmented control, Sign out (navigates to `/login`). **No Demo data row** (matches `account-menu.png`).
- `/login` offers "Sign in with Google" and "Use email and password"; both navigate to `/dashboard`.

## 7. Per-page spec

Conventions: every page = `PageShell` + optional one-line description + content. **Time zone is per page, as observed**: IST for Dashboard, all reports and Security log (`formatIST(iso)` -> `07 Dec 2026 16:42:57`, header suffix "(IST)"); US Eastern for Leads, Lead detail, Live Leads (unverified) and Redirect log (`formatET`, suffix "(ET)"); the browser's local zone for Mass pause (`formatLocal`). Pages with no observation (Cap-outs, PL/DNPL, Channel Mapping, Integrations call log) stay IST. Empty copy is exact as written. "Filtered-empty" copy shows when filters hide all rows. In this section "default" means production as observed; `?demo=empty` is the only other mode.

### 7.1 Dashboard
- Title row: "Dashboard" + InfoTip; right side tabs Today / Last 7 Days / Last 30 Days / Custom (Custom reveals two date inputs, max 93 days).
- Controls: Vertical select (All verticals + 4), "Include test leads" toggle, right-aligned "Last refreshed: HH:MM:SS IST" (real clock, updates on a refresh icon click) and "Days are counted in India time (IST)."
- 12 `StatCard`s in order: Received, Sold, Sell-through, Accept rate, Redirect sales, Redirect opened, Redirect %, Revenue, Avg sold price, EPL, Publisher payout, Admin margin. Each links to `/pub-report?from=&to=` ("Each figure opens Publisher Performance for these dates."). `previousLabel` is "Previous day" for Today, "Previous 7 days" / "Previous 30 days" otherwise.
- Formulas (in `aggregate.ts`, unit-tested in smoke): Sell-through = Sold/Received; Accept rate = Accepted posts/Posts (test leads excluded); EPL = Revenue/Received; Avg sold price = Revenue/Sold; Admin margin = Revenue - Publisher payout; Redirect % = opened/redirect sales, "-" when no redirect sales. `safeDiv` returns 0 or "-" and never NaN.
- Chart "Revenue and received over time": Recharts `ComposedChart`, bars = received (left axis), line = revenue (right axis), tooltips, note "Received and revenue each have their own scale." Hourly buckets for Today, daily otherwise.
- Tables: Top campaigns (Campaign, Buyer, Received, Sold, Sell-through, Revenue sorted desc, EPL, Publisher payout, Admin margin), Top buyers (Buyer, Posts, Accepted, Rejected, Errors, Accept rate, Revenue desc, Publisher payout, Admin margin, Cap usage with `ProgressBar`; footnote "Posts exclude test leads."), Top publishers (Publisher, Received, Sold, Sell-through, Revenue, Payout, Margin). Top 5 each, sortable by Revenue.
- "Last hour health" card: leads received last 60 min, accept rate, avg response ms, post errors, status dot (Healthy/Degraded) against the anchor time.
- **Today is the production default and is all zeros** (there are no leads today): the 12 cards show `0`, `0.0%`, `$0.00`, with Redirect % as `-` and the previous-period line "No previous data" (the previous day has no leads either, so `previous` is undefined). Below the cards: "No leads in this period. Try a longer range, or turn on Include test leads." Chart: "No data for this period". Tables: "No campaigns received leads in this period." / "No buyers were posted to in this period." / "No publishers sent leads in this period." Health: "No leads in the last hour."
- Last 7 Days and Last 30 Days show the small numbers derived from the 11 leads (7d: 4 leads, 3 Sold; 30d: 11 leads, 10 Sold). Revenue is the sum of Sold prices; accept rate and posts are 0 / `-` because there are no posts. Top publishers fills; Top campaigns and Top buyers fall back to their empty copy because the Sold leads carry no campaign or buyer (unverified, section 0).
- The old synthetic "Today has hourly points" chart data is removed. The chart derives from fixtures only, so Today has no data.
- Changing range, vertical or test toggle recomputes via `useMemo(() => selectDashboard(fixtures, params))`; params live in the URL query so the stat links and back button work. Stat links open `/pub-report` (H1 "Publisher analytics"); the helper sentence on the dashboard says "Publisher Performance" only if production does (unverified; keep the sentence as built).

### 7.2 Leads, Lead detail, Live Leads
- Leads: DateRangePicker (default Last 30 Days), Filters (Vertical, Publisher, Channel, Status, Campaign, Buyer, Include test leads), Columns control, Export CSV. Columns: Lead ID (mono, link), **Received (ET)**, Vertical, Publisher, Channel, Status pill, Campaign, Sold to, Price, Payout. **All 10 Sold rows show `—` in Campaign and Sold to** (production behavior, not fixed). The Filtered row shows `—` for campaign, buyer and price as well. Default range Last 30 Days via `DateRangePicker zone="ET"`, so the page lists 11 leads. Description line reuses the Redirect log wording: "Days and times are US Eastern (ET), both dates included, at most 93 days." (unverified). Footer "N leads". Empty: "No leads yet." hint "Leads appear here as publishers send them." Filtered-empty: "No leads match these filters." Cross-link: none.
- Lead detail `/leads/:id`: back link "Leads", header with ID, status pill, received (ET, unverified). **Cross-link:** a small text link "Lead Intelligence summary" in the header actions slot to `/engines/intelligence?lead=<id>` (section 9.9). Tabs (URL `?tab=`): Summary (key-value grid: vertical, publisher, channel, campaign, buyer, price, payout, margin, state, email, phone, test flag), Posts (table of `Post` rows: Buyer, Campaign, Posted (IST), Outcome, Response ms, Error code, Price), Postback & pixel log (`PixelEvent`: Kind, Fired (IST), URL, Status), Timeline (vertical list: Received, Filter checked, Posted to X, Sold, Redirect opened). Unknown id: "Lead not found" with a link back. Tab empties: "No posts for this lead.", "No postbacks or pixels fired.", "No events yet."
- Live Leads: indicator "Refreshes every 30s" with a countdown (29..0), Pause/Resume toggle button, table (Lead ID, Received (ET), Vertical, Publisher, Status, Price). **Empty in production today and therefore empty by default**: no reserve list, no prepending. The countdown and the Pause/Resume button still work. Empty: "No leads yet." hint "New leads appear here within 30 seconds."

### 7.3 Buyers area
- Buyers (19): **filter button reads `Filters · 2 hidden`**, Filters (Status, Vertical, Label, Tag), Columns, "Add buyer" button -> FormModal (name, verticals, contact email, labels). **Cross-links** (actions slot, secondary small buttons or text links): "Offer feedback" to `/engines/offer-feedback` and "Matching & ranking" to `/engines/buyer-matching`. Columns: Name, Status, Verticals, Campaigns (count), Labels, Tags, Cap usage (ProgressBar), Created. Row menu: Edit, Pause/Resume (local state), Delete (ConfirmModal). Empty: "No buyers yet." action "Add buyer".
- Campaigns (38): header buttons "Mass pause" (opens create-pause modal, same as 7.3 Mass pause) and "Add campaign" (FormModal). **Filter button reads `Filters · 7 hidden`**, Filters (Buyer, Vertical, Status, Tag), Columns. Columns: Name, Buyer, Vertical, Status, Bid, Ping tree, Tags, Cap. Row click opens a Drawer with details and Edit. Bulk select -> "Pause selected" (local). Empty: "No campaigns yet." action "Add campaign".
- PL/DNPL (**0 lists by default**; H1 "PL / DNPL"): table (Name, Type pill PL/DNPL, Entries, Status, Uploaded (IST), Uploaded by) and "Upload list" button -> modal with name, type select, file input (reads file name and line count locally with `FileReader`, no upload). Empty: "No lists yet." hint "Upload a PL or DNPL list to block or allow leads." Submit adds a row to local state and toasts "List added (demo)".
- Cap-outs (24 caps, **none full**): Tabs Live / History / Summary. Live: table (Campaign, Buyer, Scope, Metric, Used/Limit, ProgressBar, Resets (IST)) with "Capped" pill when >= 100% (never shown by default). History: `CapOutEvent` (Campaign, Hit (IST), Resumed (IST)), empty by default. Summary: per buyer totals (Caps, Avg usage, Capped now, Cap-outs last 30d) with Export CSV. Empty: "No caps configured." / "No cap-outs in this period." / "No cap data yet."
- Exit Offers (**0 by default**): table (Name, Buyer, Vertical, Status, Shown, Converted, Revenue), "Add exit offer" FormModal. Empty: "No exit offers yet." action "Add exit offer". **Cross-link:** "Offer feedback" to `/engines/offer-feedback`.
- Mass pause (**no pauses by default**): "Create pause" button -> modal (scope Buyer/Campaign/Publisher, targets multi-select, start/end `datetime-local` labelled "(local time)", reason). Two sections "Active and scheduled" and "Ended" (state pill, scope, targets, Starts (local time), Ends (local time), reason, "End now"/"Cancel"). Submitting adds a row to local state and toasts. Description line: "All times are in your local time." (wording unverified; production says "your local time"). Values go through `formatLocal`, which uses the browser's zone on purpose. The pause list is shared with Campaigns' Mass pause modal through `PausesProvider` (already built). Empty: "No pauses." hint "Create a pause to stop traffic to buyers, campaigns or publishers for a set time."

### 7.4 Publishers area
- Publishers (17, including "Zappian website (PLACEHOLDER)" and "QA – Mock Buyer …"): Filters (Status, Label, Tag), Columns, "Add publisher" modal. Columns: Name, Status, Channels (count), Payout model, Payout, Labels, Tags. Empty: "No publishers yet." **Cross-link:** "Lead acquisition" to `/engines/acquisition`.
- Channels (27): **filter button reads `Filters 2`**, Filters (Publisher, Method, Status, Label), "Add channel" modal. Columns: Name, Publisher, Marketing method (**raw values as stored: `web`, `Email`, `email`, `SEO`; no normalization**), URL (**raw; some lack `https://`**, plain text, not a live link), Labels, Status. The Method filter lists the raw distinct values, so `Email` and `email` appear as two options. Empty: "No channels yet." action "Add channel". **Cross-link:** "Lead acquisition" to `/engines/acquisition`.
- Channel Mapping (3): table (External key, Channel, Status, Updated (IST)), "Add mapping" modal, Edit/Delete. Empty: "No mappings yet." hint "Map an external source ID to a channel."

### 7.5 Ping Trees
- H1 "Pingtree". 22 trees with ids **1-16, 20, 21, 24, 26, 27, 28** (gaps are production's, not fixed), rendered `#1`, `#2`, ... `#28`. Segmented filter All / Redirect / Silent (counts in labels, e.g. "Silent 6"). Two views via Tabs "List" and "Canvas".
- List: Name, ID, Mode pill, Vertical, Nodes, Campaigns, Status. Row click opens the canvas for that tree.
- Canvas: left rail = tree list, right = SVG/flex diagram of nodes laid out by tier (columns), edges as SVG paths, node box shows campaign name, buyer, bid; click node opens a Drawer. Zoom +/- buttons and reset. No drag persistence.
- Empty: "No ping trees yet." hint "Ping trees decide the order buyers are offered a lead." Filtered-empty: "No ping trees match this filter."

### 7.6 Reports (shared `ReportPage`)
Config shape: `{ route, columns, summaryCards, filters, select(fixtures, params) => Row[], csvName, emptyText }`. Layout: DateRangePicker (default Today), FiltersBar, summary cards (where sensible), "N rows" count, table, `ExportCsvButton`. All times IST, shown "(IST)" and described once under the title: "Days are counted in India time (IST)." H1s come from the route table: Publisher analytics, Client analytics, Lead details for the three renamed reports. Rows are derived from the 11 leads and 0 posts only (no seeded rows), so **every report is empty for Today** (as observed) and shows at most lead-derived rows for 7d/30d. Export CSV is present on all nine and disabled when empty.

| Report | Summary cards | Columns |
|---|---|---|
| Publisher Performance | Received, Sold, Revenue, Payout, Margin | Publisher, Channel, Received, Sold, Sell-through, Revenue, Payout, Margin, EPL |
| Buyer Performance | Posts, Accepted, Accept rate, Revenue | Buyer, Campaign, Posts, Accepted, Rejected, Errors, Accept rate, Avg price, Revenue |
| Reject Reasons | Total rejects, Top reason | Reason, Buyer, Count, Share, Last seen (IST) |
| Response Times | Median ms, p95 ms | Buyer, Posts, Median ms, p95 ms, Timeouts |
| Lead Reports | Leads, Sold | Lead ID, Received (IST), Vertical, Publisher, State, Status, Price, Viewed link |
| State Report | States, Top state | State, Received, Sold, Sell-through, Revenue, EPL |
| Post Errors | Errors, Affected buyers | Time (IST), Buyer, Campaign, Code, Message, Lead ID |
| Filter Reasons | Filtered leads, Top reason | Reason, Publisher, Count, Share |
| Exit Offer Report | Shown, Converted, Revenue | Offer, Buyer, Shown, Converted, Rate, Revenue |

Empty copy per report: "No data for this period. Try a longer range." (all nine), Export CSV disabled with title "Nothing to export". Links from Dashboard cards hit `/pub-report?from=YYYY-MM-DD&to=YYYY-MM-DD` and the page honors them.

### 7.7 Labels and tags (6 pages, one `LabelsPage`, cfg per route)
H1 is "Channel Label" on `/labels/channel-labels` only; the other five match their sidebar labels (unverified). Table: Name, Color (swatch + token name), Usage (count, links to the filtered Buyers/Campaigns/etc. list), Actions. "Add label"/"Add tag" opens FormModal (name, color from 8 tokens); Edit prefilled; Delete uses ConfirmModal with usage warning ("Used by N buyers. They will lose this label."). Counts 3/4/3/4/3/3. Empty: "No labels yet." / "No tags yet." with action.

### 7.8 Integrations
Two cards (CRS, RRDB Live): name, description, status pill OFF/STUB, Toggle (enable stub, local state, toasts "CRS set to STUB (demo)"), "Test connection" button -> modal result "Stub: no request sent". Call log table: Time (IST), Integration, Request, Result, ms. Default: both cards OFF/STUB, call log with 2 stub entries dated 27 Nov 2026. Empty log (`?demo=empty`): "No calls logged." The two cards remain in empty mode (they are config).

### 7.9 Access (exactly `access.png`; no working manager)
One static view, the same in both modes, no tabs:
- Description: "Roles decide which modules and rights a person has. Only the Admin role manages access. Every change is written to the access history."
- One white card containing a red banner (`--alert-bg`/`--alert-fg`, circled "!" icon): "Only a signed-in Admin with an active Admin access record can change access. If you were just changed, sign out and in again."
- Below the banner two buttons: "Try again" (secondary) and "Create my Admin record" (primary, green).
- Helper text under the buttons: "The button works only while no Admin exists yet. Otherwise an existing Admin has to add your email under Users."
- The buttons do not change state. Each shows a toast "Demo: no action taken" and nothing else (the brief allows toast or no-op; a toast confirms the click registered). No Users, Roles, rights matrix or history. The `?denied=1` route variant is deleted because the banner is now the page.

### 7.10 Security log (slow, bare tab title, 701 events: as observed)
- Description verbatim from screenshot: "Every sensitive staff action and refusal, newest first: who did what, when, from which IP. Events are append only and hold no emails. Whole days in IST, both dates included; leave a date empty for no limit."
- Filters (always visible, two rows as in the screenshot): Date range (default Last 7 Days · 1 Dec – 7 Dec), Actor user ID, Actor type (All/user/system/api), Result (All/ok/denied), Action (select of codes), Module (placeholder "for example mod-leads"), Entity type, Entity ID, IP address, free-text Search, buttons Search (primary) and Clear. Filters apply on Search or Enter; Clear resets and re-runs.
- Result count "701 events" by default (the count line reads `Loading security log…` while loading), table 50 per page with `Pagination` (15 pages; the last holds 1 row; footer "1-50 of 701"). Columns: When (IST), Actor (id + second line "user · role-admin"), Action (label + code in muted mono), Module, Entity, Result pill (ok grey, denied red), IP, Details (e.g. `After: {"reason":"admin-only"}`, "-" when none). Columns control available.
- Load: `useFakeLoad(3000)`. For those 3 seconds the title bar and the filter card render at once (as in `security-log-loading.png`) and below them there is **only** the plain text `Loading security log…` (no skeleton, no table, no count). Then the count and the table appear. This is production's slowness reproduced on purpose; the 3 s is a shortened stand-in for the observed 12+ s. Empty: "No events match these filters." (and in `?demo=empty` "No security events yet.").
- `document.title` is exactly `Lead Science` (no suffix) from first paint, via `tabTitle: null`.
- Event content: actor column "17" with second line "user · role-admin"; action labels with codes `DENIED_ROUTE`, `LEAD_REPORT_VIEWED`, `STAFF_CHANGE`; modules `mod-access-admin`, `mod-lead-reports`, `mod-campaigns`. Denied rows get the red pill, ok rows the grey pill.

### 7.11 Redirect log (H1 "Redirect log", sidebar "Redirect Log", ET, 0 opens)
- Description, verbatim from `redirect-log.png`: "Every open of a redirect sale's short link, newest first: when, for which lead, and what LDS made of it. Days and times are US Eastern (ET), both dates included, at most 93 days."
- **Cross-link:** a small text link "Strategy library" in the actions slot to `/engines/redirectmax#strategy-library`.
- Filters: Date range (default Today · 7 Dec), Publisher, Channel, Buyer, Campaign (all selects with "All"), Lead ID (placeholder "one or more, comma separated"), Result, buttons Search and Clear.
- Seven summary cards: Opens, Redirected, Repeat, Suspect, Expired, Inactive, No lead.
- Section "Redirect % of sales in the range" with the explanatory sentence verbatim from the screenshot: "Redirect sales sold in these dates (by sale time, test leads excluded) with the same publisher, channel, buyer, campaign and lead filters, and how many of them were opened. The Result filter does not apply, so these figures are not a ratio of the rows below. "-" means no redirect sales." (the old build inserted "IST," after the opening parenthesis; remove it). Three cards: Redirect sales 0, Redirect opened 0, Redirect % `-`.
- "0 opens" count and table with header **Click time (ET)**, Lead, Publisher, Channel, Buyer, Campaign, Result, Seconds from sale, IP, User agent, Referrer, Buyer URL. Date range uses `zone="ET"`, default "Today · 7 Dec". Columns control and Export CSV only if production has them (unverified; the screenshot shows neither, so remove them from this page).
- There are **0 opens** (Opens, Redirected, Repeat, Suspect, Expired, Inactive, No lead all show 0). Empty copy: "No opens match these filters." Row rendering code stays so the table still works with data.

### 7.12 Portal access, Account, Login, 404
- Portal access: form with "User ID" and "Owner email", submit "Grant portal access". Validates both non-empty and email shape; success toast "Portal access granted (demo)"; form resets. No empty state (it is a form).
- My account: name, email, role (read only), theme control, "Sign out" button (no Demo data control). 
- Login: centered card, "Sign in with Google", divider, "Use email and password" (reveals two inputs and "Sign in"), all navigate to `/dashboard`.
- 404: "We couldn't find that page." with a link to Dashboard, inside the shell, title "Page not found · Lead Science".

## 8. Production fidelity: what to revert

Rule: the review's 8 "Notable issues" are production behavior and are **reproduced, not fixed**. The only intended differences from production are the Engines section, the cross-links in section 9.9, and the example.com email (section 0, item 6). This section is the Phase A work order. It lists what exists in commit `222afcc` and what it becomes.

### 8.1 Review issue by review issue

| # | Production behavior (reproduce) | Old fix to revert | Enforced by |
|---|---|---|---|
| 1 | Access shows the red 403-style banner with "Try again" and "Create my Admin record" | Working Users/Roles/History manager | Test: `/access` renders the banner text in both modes and has no tabs |
| 2 | Security log loads slowly, tab title is bare `Lead Science`, 701 events | 300 ms skeleton, 120 events, `Security log · Lead Science` | Fake-timer test: text `Loading security log…` at t=0, count `701 events` after 3000 ms; `document.title === 'Lead Science'` |
| 3 | 10 Sold leads show `—` for Campaign and Sold to | `Lead` union forcing campaign and buyer on Sold | Test: all 10 Sold rows show `—` in those two cells |
| 4 | Leads and Redirect log in ET, Mass pause in local time, rest IST | `formatIST()` everywhere; static guard banning other zones | Test per page: header suffix `(ET)` / `(IST)` / `(local time)`; guard allows zone APIs only in `lib/time.ts` |
| 5 | H1 differs from sidebar label (PL / DNPL, Pingtree, Publisher analytics, Client analytics, Lead details, Channel Label, Redirect log) | One `label` rendering both | Test: `EXPECTED_TITLES` table of H1 + tab title per route |
| 6 | Mixed marketing methods, URLs without `https://`, ping tree ids with gaps | Unions, `HttpsUrl`, contiguous 1..22 | Fixture test asserts the mess is present (section 12) |
| 7 | QA / PLACEHOLDER names | Fake plausible names, banned-name test | Fixture test asserts the names are present |
| 8 | `Filters · 2 hidden`, `Filters · 7 hidden`, `Filters 2` | One "Filters + badge" button everywhere | Test: those three literal labels on Buyers, Campaigns, Channels |

### 8.2 Per-file revert list

| Area | File | Change |
|---|---|---|
| Titles | `src/app/routeMeta.ts` | Add `title?` and `tabTitle?: string \| null` to `RouteMeta`; fill them from the route table in section 3; add `'Engines'` to `NavSection` and `NAV_SECTIONS` (after `'Distribution'`); spread engine entries from the registry. Rewrite the doc comment ("label = sidebar only") |
| Titles | `src/components/PageShell.tsx`, `src/hooks/usePageTitle.ts` | H1 = `heading ?? meta.title ?? meta.label`; tab = `meta.tabTitle`; `usePageTitle(text, { bare })` writes `Lead Science` when bare. `formatTitle` stays for the default suffix |
| Titles | `src/app/routes.tsx` | `PageFallback` uses the meta's tab title (and bare for Security log). Add engine routes and the two hidden engine sub-routes |
| Demo switch | `src/app/Controls.tsx` | Delete `DemoDataControl` |
| Demo switch | `src/app/AccountMenu.tsx`, `src/app/HelpMenu.tsx`, `src/pages/account/AccountPage.tsx` | Remove the Demo data row, the header chip and the My account control |
| Demo switch | `src/app/providers/DemoDataProvider.tsx` | Read `?demo=empty` once at mount; drop the localStorage read/write and the toast; `localStorage.removeItem('ls-demo-data')` on boot |
| Demo switch | `src/hooks/useFakeLoad.ts` | Add `{ runInTest?: boolean }` so the 3 s Security log delay is testable |
| Access | `src/pages/admin/AccessPage.tsx` | Replace with the static banner view of 7.9. Delete `DeniedView` and the `?denied=1` branch |
| Access | `src/pages/admin/UsersTab.tsx`, `RolesTab.tsx`, `RightsMatrix.tsx`, `AccessHistoryTab.tsx` | Delete (Subtract before add) |
| Access | `src/mocks/misc.ts`, `src/mocks/static.ts`, `src/types/index.ts` | Remove `buildAccessUsers`, `buildAccessChanges`, `roles`, `modules` and the `AccessUser`, `Role`, `Module`, `Right`, `AccessChange` types. Keep `me` |
| Security log | `src/pages/admin/SecurityLogPage.tsx` | `useFakeLoad(3000)`; while loading render only the filters and `Loading security log…`; no skeleton; `tabTitle: null` via registry |
| Security log | `src/mocks/misc.ts` (`buildSecurityEvents`) | 701 events in 1-7 Dec IST, codes and modules from 5.1 |
| Time | `src/lib/time.ts` | Add `formatET`, `formatETTime`, `formatLocal`; make `rangeForPreset`, `inRange`, `istDay`-style helpers take a `zone`. ET via `Intl.DateTimeFormat` with `timeZone: 'America/New_York'` inside this file only |
| Time | `src/components/DateRangePicker.tsx` | Add `zone` prop (section 6) |
| Time | `src/pages/leads/LeadsPage.tsx`, `LeadDetailPage.tsx`, `LiveLeadsPage.tsx` | `(ET)` headers and `formatET`; `—` for missing campaign/buyer; Leads description sentence (7.2) |
| Time | `src/pages/admin/RedirectLogPage.tsx` | `(ET)` header, ET description, remove "IST," from the Redirect % sentence, remove Columns and Export CSV (not in the screenshot) |
| Time | `src/pages/buyers/MassPausePage.tsx`, `CreatePauseModal.tsx` | `formatLocal`; labels `(local time)`; replace `IST_NOTE` with the local-time note; `toLocalInput` uses the browser zone |
| Filters | `src/components/FiltersBar.tsx` | Add `buttonLabel?` (section 6) |
| Filters | `src/pages/buyers/BuyersPage.tsx`, `CampaignsPage.tsx`, `src/pages/publishers/ChannelsPage.tsx` | Pass `Filters · 2 hidden`, `Filters · 7 hidden`, `Filters 2` |
| Data types | `src/types/index.ts` | Relax `Lead` (optional campaign/buyer on Sold), `marketingMethod: string`, `url: string`, drop `HttpsUrl` |
| Data | `src/mocks/leads.ts` | 11 leads per 5.1; `liveReserve = []`; `posts = []`; `pixelEvents = []` |
| Data | `src/mocks/buyers.ts` | 19 buyers with QA / PLACEHOLDER names; 38 campaigns; 24 caps, none full; `capOuts = []`; labels 3/4/3/4/3/3 unchanged |
| Data | `src/mocks/publishers.ts` | 17 publishers with PLACEHOLDER / QA names; 27 channels with raw mixed methods and 6 scheme-less URLs; 3 mappings. Remove any normalization in `ChannelsPage` |
| Data | `src/mocks/pingTrees.ts`, `src/pages/distribution/PingTreesPage.tsx` | Ids 1-16, 20, 21, 24, 26, 27, 28; render `#<id>`; filter counts derive |
| Data | `src/mocks/misc.ts` | `plDnpl = []`, `exitOffers = []`, `massPauses = []`, `redirectOpens = []`; keep integrations (OFF/STUB) and the 2 calls of 27 Nov; delete `buildReports` seeded rows |
| Data | `src/mocks/index.ts` | Drop removed keys; add `engines`; `empty` mirrors the new shape |
| Dashboard | `src/pages/dashboard/DashboardPage.tsx`, `RevenueChart.tsx`, `src/lib/aggregate.ts` | Remove any synthetic Today points; derive from the 11 leads; Today shows the zero state and `No previous data` |
| Reports | `src/pages/reports/selectors.ts`, `configs.tsx`, `ReportPage.tsx` | Compute only from leads and posts; route H1/tab titles from the registry (no per-config title); keep the 9 configs and Export CSV |
| Labels | `src/pages/setup/LabelsPage.tsx` | No code change; H1 comes from the registry (`Channel Label`) |
| Docs | `README.md` | Replace "Fixed vs. production" with "Differences from production: only the Engines section was added" (plus the example.com email and cross-links as the listed exceptions); document `?demo=empty` under "Empty mode"; remove the Demo data switch text |

### 8.3 Kept as built (not review fixes, not visible differences)

Route-level code splitting, `PausesProvider` (the Campaigns Mass pause modal and the Mass pause page share state), label usage links through `useQueryFilters`, `DateRangePicker allowOpen` (Security log "no limit" dates), the 224 px sidebar, sentence-case buttons the brief and screenshots already use, the `shreya@example.com` fixture email. If a screenshot contradicts any of these, the screenshot wins and the item moves to 8.2.

## 9. Engines (scope addition, 7 Dec)

The Engines section is built **inside this app**: same shell, sidebar, header, cards, tables, buttons, filter bars, colors, fonts, spacing and empty-state text style. No new visual language, no gradients, no hero banners, no separate "product" look. UI only: model cards, configs, mock predictions, metrics, training runs. No model call, no backend, no network.

### 9.0 Design reuse rule (enforced)

- Engine pages import UI only from `src/components` (the existing set in section 6) plus the thin compositions in `src/components/engines/`. Each composition is built from those primitives and `useChartColors()`. It adds no color, radius, shadow or font.
- Charts: Recharts, same axis/grid/tooltip styling as `RevenueChart.tsx` (it is refactored to use `useChartColors()` in Phase B so both share one source). Series colors come from `useChartColors().series`.
- Static guard test over `src/pages/engines` and `src/components/engines`: no `gradient`, no hex literal, no `shadow-` other than the existing `shadow-menu`, no `fetch`.
- Page structure is the same as everywhere: `PageShell` with a one-line description, then Cards. Titles are the sidebar labels (these pages are new, so there is no production title to copy).

### 9.1 Sidebar placement and route table

New sidebar section **Engines** between Distribution and Reports, flat like Buyers and Publishers (caption, six items, no count, no chevron). Items in this order. Icons are lucide, 16 px, same stroke as the others.

| Path | Sidebar label = H1 | Tab title | Component | URL state |
|---|---|---|---|---|
| `/engines` | Overview | Overview · Lead Science | `OverviewPage` | none |
| `/engines/acquisition` | Lead Acquisition | Lead Acquisition · Lead Science | `AcquisitionPage` | `?range=&type=` |
| `/engines/acquisition/:sourceId` | hidden; H1 = source name | `<source name> · Lead Science` | `SourceDetailPage` | none |
| `/engines/intelligence` | Lead Intelligence | Lead Intelligence · Lead Science | `IntelligencePage` | `?lead=<id>&tab=lead\|data&range=&vertical=` |
| `/engines/buyer-matching` | Matching & Ranking | Matching & Ranking · Lead Science | `BuyerMatchingPage` | `?tab=matching\|ranking` (default `matching`) |
| `/engines/redirectmax` | RedirectMax | RedirectMax · Lead Science | `RedirectMaxPage` | hash `#strategy-library` |
| `/engines/redirectmax/strategies/:code` | hidden; H1 = `<code> <name>` | `<code> <name> · Lead Science` | `StrategyDetailPage` | none |
| `/engines/offer-feedback` | Offer Feedback | Offer Feedback · Lead Science | `OfferFeedbackPage` | `?tab=log\|dataset\|model` (default `log`) |

The full names ("Lead Acquisition Engine", "Buyer Matching & Ranking Engine", ...) appear in each page's description line, not the sidebar. All six appear in the Ctrl K palette as "Engines · <label>" (the palette already matches on group). Active-item highlight matches by prefix, so the hidden sub-routes keep their parent highlighted. Sidebar total becomes 39 (section 3).

### 9.2 Registry: how a 6th engine is added

`src/engines/registry.ts` is the single source. Everything else (routes, sidebar items, palette entries, overview nodes, loop arrows, tests) is derived.

```ts
type EngineId = 'acquisition' | 'intelligence' | 'buyer-matching' | 'redirectmax' | 'offer-feedback'  // widen with the new id
interface Kpi { label: string; value: string }
interface PipelineNodeDef { key: string; label: string; blurb: string; order: number; kpi: (f: Fixtures) => Kpi }
interface EngineSubRoute { path: string; hiddenTitle: (params: Record<string,string>, f: Fixtures) => string; page: Loader }
interface EngineDef {
  id: EngineId
  path: string                 // '/engines/<slug>'
  label: string                // sidebar item, H1, palette
  fullName: string             // description line
  icon: LucideIcon
  page: Loader                 // lazy component
  subRoutes?: EngineSubRoute[]
  nodes: PipelineNodeDef[]     // 1+ pipeline nodes this engine contributes
  feeds?: EngineId[]           // loop-back arrows: this engine's last node -> those engines' nodes
}
export const ENGINES: readonly EngineDef[]
```

`src/engines/pipeline.ts` holds the two **static** nodes that belong to no engine: Buyer (`order 50`, links `/buyers`) and Offer accepted? Yes/No (`order 60`, links `/engines/offer-feedback`). Order values: Acquisition 10, Intelligence 20, Matching & Ranking 30, RedirectMax 40, Buyer 50, Offer accepted? 60, Feedback store 70, Model retraining 80 (the last two both come from the Offer Feedback engine's `nodes`). `feeds: ['buyer-matching', 'redirectmax']` on Offer Feedback draws the retrain loop arrow.

Add a 6th engine = three edits, nothing else:
1. `src/pages/engines/<name>/<Name>Page.tsx` (use `PageShell`, Cards, existing components).
2. One array in `EnginesFixtures` (+ type in `types/engines.ts`, + populated fixture). The compiler forces the `empty` entry.
3. One `EngineDef` object in `registry.ts` with an `order` between existing nodes.
Test (section 9.10) adds a fake engine to the registry inside the test and asserts it appears in the router, sidebar, palette and overview with no other file touched.

### 9.3 Types and pure functions (contracts, in `src/types/engines.ts` and `src/lib/engines/`)

```ts
type FieldKey = 'name' | 'gender' | 'age' | 'state' | 'debtAmount' | 'debtType' | 'homeowner' | 'income'
              | 'employment' | 'creditBand' | 'contactConsent' | 'tcpa' | 'phoneValid' | 'emailValid' | 'source' | 'vertical'
type FieldValue = { state: 'filled'; value: string } | { state: 'missing' }
interface Coverage { filled: number; total: number; pct: number }          // pct = Math.round(filled / total * 100)
coverage(fields: Record<FieldKey, FieldValue>): Coverage
ensemble(p: MatchPair, cfg: EnsembleConfig): { score: number; match: boolean }   // score = wXgb*xgb + wLgb*lgb; match = score >= threshold
rankByScore(scores: Record<BuyerId, number>): BuyerId[]                    // descending, ties broken by BuyerId (stable)
rankDeltas(prev: BuyerId[], next: BuyerId[]): Record<BuyerId, number>      // positive = moved up
nextRmxCode(strategies: { code: StrategyCode }[]): StrategyCode            // max existing number + 1, 'RMX1' if none
predictYes(i: PredictInput): number                                        // (0,1), deterministic logistic on fixed coefficients, no randomness
nextRun(runs: TrainingRun[], datasetRows: number): TrainingRun             // deterministic jitter from mulberry32(seed + runs.length), |delta accuracy| <= 0.015, clamped 0.60-0.95
buildSummary(stats: InputStats, variant: number): { paragraph: string; insights: string[] }   // 3 templates, variant % 3
summarizeInputs(leads: IntelligenceLead[], range: DateRange, vertical: Vertical | 'All'): InputStats
```

All of these are pure and unit-tested. Local engine state (added strategies, the auto/manual toggle, recorded feedback, new training runs) lives in `EnginesStateProvider`, keyed on demo mode like `useLocalList`, never persisted.

### 9.4 RMX strategy library (seeded; names and rules are placeholders for Shreya to replace)

| Code | Name (placeholder) | Status | Idea |
|---|---|---|---|
| RMX1 | Highest bid first | Active | Offer the highest-paying matched buyer first |
| RMX2 | Best acceptance first | Active | Offer the buyer with the highest predicted acceptance first |
| RMX3 | Fallback ladder | Active | Offer in rank order with a short timeout before moving to the next buyer |
| RMX4 | Delayed retry | Testing | Hold the lead briefly, then re-offer to buyers that were capped |
| RMX5 | Exclusive hold | Paused | Offer one buyer exclusively for a fixed window |
| RMX6 | Cross-vertical offer | Draft | Offer a related vertical when the match score is low |

Each has a description, 3-5 rule steps, a when-to-use sentence and stats (uses, redirect %, EPC, revenue). The decision model excludes Paused and Draft strategies (probability 0, shown as "excluded"). The "New strategy" modal adds RMX7, RMX8, ... locally.

### 9.5 Mock-loading behavior

All timers are cleared on unmount, honor `prefers-reduced-motion` for animation only (not for delays), and are skipped in tests unless the test enables fake timers.

| Where | Behavior | Duration |
|---|---|---|
| Any engine page, first mount | `useFakeLoad`: header and filters render at once; content area shows `Skeleton` | 350 ms |
| Overview | No loading state (static diagram) | 0 |
| Intelligence: Regenerate (both tabs) | Button shows `loading`, panel text dims; then the next canned variant (cycles `(variant + 1) % 3`) | 1500 ms |
| Intelligence: change Date range, Vertical or Lead | Immediate swap to the canned summary for that selection (no delay) | 0 |
| Progressive re-ranking: Step | One step immediately, rows animate | 300 ms transition |
| Progressive re-ranking: Play | One step every 900 ms until the last step, then stops. Pause by clicking Play again (button toggles Play / Pause) | 900 ms per step |
| Offer Feedback: Retrain | Progress bar 0 to 100 in 4 s (tick every 100 ms), button disabled and labelled "Training…", then a new run is appended and a toast shows | 4000 ms |
| Offer Feedback: Predict | Button `loading`, then the probability appears | 400 ms |
| Security log (existing page) | See 7.10 | 3000 ms |

### 9.6 Component reuse per page (design reuse rule)

| Page | Existing components used | Composition (new, no new styles) |
|---|---|---|
| Overview | `PageShell`, `Card`, `Button` | `PipelineDiagram` (flex boxes + one SVG overlay for arrows; each node is a router `Link` styled like a Card) |
| Lead Acquisition | `PageShell`, `StatCard`, `Card`, `DataTable`, `FiltersBar`, `DateRangePicker`, `ColumnsMenu`, `ExportCsvButton`, `EmptyState`, `Skeleton`, `ProgressBar` | stacked `BarChart` with `useChartColors().series` |
| Source detail | `PageShell`, `StatCard`, `Card`, `DataTable`, `ProgressBar`, `StatusPill` | line chart as the dashboard line |
| Lead Intelligence | `PageShell`, `Tabs`, `Select`, `DateRangePicker`, `Card`, `StatCard`, `Button`, `Badge`, `ProgressBar`, `EmptyState` | `QwenBadge` (a `Badge`, text exactly "Powered by Qwen 38B"), `FieldChecklist` (table-like rows with a check icon) |
| Matching & Ranking | `PageShell`, `Tabs`, `Card`, `StatCard`, `DataTable`, `FiltersBar`, `Select`, `Badge`, `Button`, `ProgressBar` | `ModelCard` (Card + stat grid), horizontal `BarChart`, `RankedList` (animated rows) |
| RedirectMax | `PageShell`, `StatCard`, `Card`, `DataTable`, `Badge`/`StatusPill`, `Toggle`, `Select`, `FormModal`, `Button`, `Tabs` | `ProbBars` (horizontal bar chart), stacked `BarChart` |
| Strategy detail | `PageShell`, `StatCard`, `Card`, `DataTable`, `StatusPill`, `EmptyState` | bar chart |
| Offer Feedback | `PageShell`, `Tabs`, `DataTable`, `FiltersBar`, `ColumnsMenu`, `DateRangePicker`, `FormModal`, `Card`, `StatCard`, `ProgressBar`, `ExportCsvButton`, `Select`, `Button`, `Toast`, `Pagination` | horizontal reason `BarChart` x2, `PredictForm` (form in a Card) |

### 9.7 Per-page spec

Common: description line "<Full name>: <one sentence>". Times via `formatIST()` with "(IST)" in headers. Money formatted by `format.ts`. All tables use `DataTable` with `emptyText` and `filteredEmptyText`. All "mutations" change `EnginesStateProvider` only and toast with "(demo)".

**Overview (`/engines`).** Description: "How a lead moves from acquisition to a recorded outcome, and how each outcome feeds the models." One Card "Pipeline" holds `PipelineDiagram`: eight nodes in two rows of four (row 1: Acquisition, Lead Intelligence, Matching & Ranking, RedirectMax; row 2: Buyer, Offer accepted? Yes / No, Feedback store, Model retraining). Arrows between nodes; a connector from the end of row 1 to the start of row 2; a loop arrow from Model retraining back to Matching & Ranking and RedirectMax labelled "Retrain". Sources inside the first node read "Form fill · Media buying · Web scrapers"; the Lead Intelligence node reads "Structured summary covering every field"; the RedirectMax node reads "Strategy RMX1 to RMX6". Each node is a `Link` to its page (Buyer to `/buyers`), shows a title, a one-line blurb and one muted KPI line from the registry (`Leads 30d`, `Avg coverage`, `Match AUC`, `Top strategy`, `Buyers`, `Yes rate`, `Feedback records`, `Last retrain (IST)`). KPIs derive from fixtures, so default and empty differ (empty shows `0` and `-`). Below the diagram one muted paragraph restates the loop in plain words. On screens under 768 px the diagram stacks vertically and the loop arrow becomes a text line.

**Lead Acquisition (`/engines/acquisition`).** Description: "Lead Acquisition Engine: where leads come from, by source type." Row 1: three `StatCard`s, one per type (value = leads in range, `previousLabel` "Quality score", `previous` = average quality). Row 2: Card "Leads by source type" with a stacked bar chart (30 daily bars, three series) and a `DateRangePicker` (presets Last 7 Days, Last 30 Days, Custom; default Last 30 Days; IST). Row 3: Card "Sources" with `FiltersBar` (Type), `ColumnsMenu`, `ExportCsvButton` and a `DataTable`: Source (link), Type (Badge), Leads, Sold, Revenue, Quality score (number with a small `ProgressBar`). Sortable, default Leads descending, row click opens the drill-down. Empty: "No sources yet." hint "Sources appear here once leads arrive." Filtered-empty: "No sources match these filters."

**Source detail (`/engines/acquisition/:sourceId`).** Back link "Lead Acquisition". Four `StatCard`s (Leads, Sold, Revenue, Quality). Card "Trend" (line chart of the source's daily leads, approximated as the type's daily leads times the source's share of that type; derived in a selector, not stored). Card "Quality breakdown": five labelled `ProgressBar` rows (Valid phone, Valid email, TCPA consent, Duplicates, Contactable) with percent values. Card "Recent leads": `DataTable` of the 8 rows (Received (IST), Lead, Vertical, Status, Price); the Lead cell links to `/leads/:id` for production leads. Unknown id: "Source not found" with a link back.

**Lead Intelligence (`/engines/intelligence`).** Description: "Lead Intelligence Engine: every lead is summarized against a fixed field schema so no main point is missed." `Tabs`: **Lead** and **Leads data** (default Lead; `?lead=` forces Lead).
- Lead tab. Top row: `Select` "Lead" (24 leads, default `?lead=` else the first production lead). Two cards side by side. Left, "Structured summary": header "Coverage 94%" and "15 of 16 fields", a `ProgressBar`, then 16 rows grouped by Identity, Contact, Financial, Compliance, Source. Each row: field label, value or the muted text "Missing", and a covered tick (check icon in `--success-fg`) or an empty dash for missing. Right, "Summary": `QwenBadge` "Powered by Qwen 38B", the short paragraph (2-3 sentences, mentions the missing field), 2-3 key insights as a bullet list, and a "Regenerate" button (1.5 s, cycles 3 canned variants built by `buildSummary`). Unknown `?lead=`: `EmptyState` "No summary for this lead." with a link to the Leads page.
- Leads data tab. Filters row: `DateRangePicker` (Today, Last 7 Days, Last 30 Days, Custom; IST; default Last 7 Days) and `Select` Vertical (All verticals + 4). Card "Input stats" of `StatCard`s: Leads, Average field coverage, Most-missing field, Sold share, Top state, Top vertical (all from `summarizeInputs`). Card with `QwenBadge`, the generated paragraph, key insights and "Regenerate". Changing range or vertical swaps to the matching summary immediately; Regenerate cycles variants for that selection.
- Empty (`?demo=empty` or no leads in the range): "No leads to summarize yet." hint "Summaries appear once leads arrive." `Regenerate` disabled.

**Matching & Ranking (`/engines/buyer-matching`).** Description: "Buyer Matching & Ranking Engine: which buyers will accept a lead, and in what order to offer it." `Tabs` Matching / Ranking, with the tab titles carrying the model names: "Matching · XGBoost + LightGBM" and "Ranking · XGBoost + LambdaMART".
- Matching tab. Row 1: two `ModelCard`s (XGBoost, LightGBM): name, version, Trained (IST), Rows, AUC, Precision, Recall. Row 2: Card "Ensemble" (weights "XGBoost 0.55 · LightGBM 0.45", a number `Input` "Match threshold" with local state, default 0.50) beside Card "Feature importance" (horizontal bar chart, 12 features, a `Tabs` size sm toggle XGBoost / LightGBM). Row 3: Card "Match scores" with `FiltersBar` (Lead, Match yes/no), `ExportCsvButton`, and a `DataTable`: Lead, Buyer, XGBoost score, LightGBM score, Ensemble score, Match (`Badge` Yes success / No ok). 120 rows, 25 per page, default Ensemble score descending. Changing the threshold recomputes the Match column live. Empty: "No match scores yet."
- Ranking tab. `Select` Lead (10) and a `Tabs` size sm model toggle (XGBoost ranker / LambdaMART). `StatCard`s NDCG@5, NDCG@10, MAP for the selected model. Card "Ranked buyers": `DataTable` Rank, Buyer, Score (value + thin bar). Card "Model comparison": 3 rows (XGBoost ranker, LambdaMART, Rule-based baseline) with NDCG@5, NDCG@10, MAP, Version; the best value per column is bold. Card **"Progressive re-ranking"**: `Select` Lead (3 demo leads), buttons **Step**, **Play** (toggles to **Pause**), **Reset**, a "Step 3 of 8" label, a chip row of the fields added so far (Female, 35 yrs, $25,000 debt, Owns a house, ...) and a hint "Next: Employment status". Below, `RankedList`: 8 rows (rank, rank-change arrow, buyer, score, score delta). Each Step recomputes ranks with `rankByScore` from the precomputed step scores; rows move with a 300 ms `transform` transition (none under `prefers-reduced-motion`); arrows read up-green with the places gained, down-red with the places lost, or a neutral dash; deltas read `+0.04` / `-0.02`. Step 0 shows baseline scores with no arrows. Step disabled at the last step, Reset returns to step 0. A visually hidden `aria-live="polite"` line announces "Step 3: added $25,000 debt. Top buyer: <name>." Empty: "No ranking data yet."

**RedirectMax (`/engines/redirectmax`).** Description: "RedirectMax Engine: a set of redirect strategies and the model that picks one per decision." Row 1: `StatCard`s Redirects (30d), Redirect rate, Revenue, Top strategy (by revenue). Row 2: Card "Redirects by strategy" (stacked bars, 14 days, 6 series). Row 3: Card with id `strategy-library` titled **"Strategy Library"** (the page scrolls to it on `#strategy-library` using `scrollIntoView`; the cross-link relies on this), action "New strategy" (primary), `DataTable`: Code (link), Name, Status (`StatusPill`: Active success, Testing warn, Paused ok, Draft ok outlined), Uses, Redirect %, EPC, Revenue. Row click opens the detail page. Row 4: Card **"Strategy decision model"**: `InfoTip` text "Contextual bandit using Thompson sampling: each strategy has a Beta(a, b) posterior; one value is sampled per strategy and the highest wins."
  - Controls: `Select` "Decision" (first option "Current lead (most recent)", then the other 11 contexts as "<lead id first 8> · <buyer>"); `Toggle` "Auto (dynamic) mode", default on.
  - Auto on: `ProbBars` shows the selection probability per strategy RMX1 to RMX6 (excluded ones labelled "excluded"); the chosen strategy is highlighted and named in a `Badge` ("Chosen: RMX2"); `StatCard` "Expected acceptance" (e.g. 63%).
  - Auto off: the chosen badge is replaced by a `Select` "Manual: pick strategy" (non-Draft strategies); Expected acceptance reads the per-strategy value; a muted note "Manual choice overrides the model for this decision (demo)."
  - Table "Posterior": Strategy, Beta(a, b), Mean `a/(a+b)`, Observations `a+b-2`. A newly added strategy shows Beta(1, 1), mean 0.50, observations 0.
  - Empty: Strategy Library "No strategies yet." action "New strategy" (adds RMX1); decision panel "No decisions yet."
- **New strategy modal** (`FormModal`): read-only "Code: RMX7" computed by `nextRmxCode`, Name *, Description *, Steps * (textarea, one step per line), When to use, Status (default Draft). Submit appends to local state, toasts "RMX7 added (demo)".

**Strategy detail (`/engines/redirectmax/strategies/:code`).** Back link "RedirectMax". Header: code, name, `StatusPill`. `StatCard`s Uses, Redirect %, EPC, Revenue. Cards: "Description", "Rules" (ordered list of steps), "When to use", "Usage, last 14 days" (bar chart; a locally added strategy shows `EmptyState` "No usage yet."), "Recent decisions" (`DataTable` of the feedback records that used this strategy: When (IST), Lead, Buyer, Selection probability, Response). Unknown code: "Strategy not found" with a link back.

**Offer Feedback (`/engines/offer-feedback`).** Description: "Offer Feedback Engine: every decision and its outcome, used to retrain the models." `Tabs` Feedback log / Training dataset / Model.
- Feedback log. Actions: "Record feedback" (primary). `FiltersBar` (Date range via `DateRangePicker`, default Last 30 Days; Offer; Response; Reason), `ColumnsMenu`, `ExportCsvButton`. Two side-by-side Cards "Why offers were accepted" and "Why offers were declined" (horizontal bar charts of the filtered rows by reason). `DataTable`: When (IST), Lead, Offer, Buyer, Strategy (RMX code), Selection probability, Response (`Badge` Yes success / No ok), Reason, Lead features (compact text such as "F · 35 · TX · $25,000 · owns"), Notes. 140 rows, 25 per page. Empty: "No feedback yet." hint "Record an offer response to start the training dataset." Filtered-empty: "No feedback matches these filters."
- **Record feedback modal** (`FormModal`): Lead * (select over all engine leads), Offer *, Buyer *, Strategy * (RMX list), Selection probability (0 to 1, default 0.50), Response * (Yes / No), Reason * (options depend on Response; changing Response clears Reason), Notes. A read-only line shows the lead's feature snapshot taken from its `IntelligenceLead` fields. Submit prepends the record (time = demo "now", IST), updates the charts, the dataset and the retrain row count, and toasts "Feedback recorded (demo)".
- Training dataset. `StatCard`s Rows, Features (8), Yes share, No share; a `ProgressBar` for class balance labelled "Yes 41% · No 59%". Card "Preview": `DataTable` of the first 20 rows with columns gender, age, state, debt_amount, homeowner, credit_band, employment, source, strategy, selection_prob, label (1 = Yes, 0 = No). `ExportCsvButton` "Export CSV" downloads all rows client-side as `training-dataset.csv`. Empty: "No training rows yet."
- Model. Card **"Offer response model"**: `StatCard`s Current accuracy, AUC, F1, Training rows (from the latest Completed run), and a primary **"Retrain"** button. Retrain shows a `ProgressBar` card ("Training on N rows…") for 4 s, then appends `Run <n>` to the top of the runs table (Started (IST) = demo now, Rows = current dataset rows, metrics from `nextRun`, Status Completed) and updates the stat cards. Retrain is disabled while running. Card "Training runs": `DataTable` Run, Started (IST), Rows, Accuracy, AUC, F1, Status. Card **"Predict"**: `PredictForm` with Offer, Vertical, Buyer, State, Strategy, Homeowner, Credit band and a "Predict" button; the result reads "Yes probability 63%" with a `ProgressBar` and the muted note "Mock estimate from fixed coefficients. No model is called." Empty: "No training runs yet." with Retrain disabled (title "Needs training data") and Predict disabled.

### 9.8 Empty mode (`?demo=empty`)

Every engine array is `[]`; static config stays. Overview still renders all eight nodes with `0` / `-` KPIs. Each page shows the empty copy given in 9.7. Nothing about the mode is visible in the UI.

### 9.9 Cross-links from existing pages (the only permitted edits to existing pages besides Phase A)

Each is one small element in the page's existing `PageShell` `actions` slot, placed before the existing actions: a `Button variant="secondary" size="sm"` rendered as a router `Link`. Nothing else on these pages changes.

| From (file) | Label | To |
|---|---|---|
| Redirect log (`pages/admin/RedirectLogPage.tsx`) | Strategy library | `/engines/redirectmax#strategy-library` |
| Lead detail (`pages/leads/LeadDetailPage.tsx`) | Lead Intelligence summary | `/engines/intelligence?lead=<lead id>` |
| Exit Offers (`pages/buyers/ExitOffersPage.tsx`) | Offer feedback | `/engines/offer-feedback` |
| Buyers (`pages/buyers/BuyersPage.tsx`) | Offer feedback | `/engines/offer-feedback` |
| Buyers (`pages/buyers/BuyersPage.tsx`) | Matching & ranking | `/engines/buyer-matching` |
| Publishers (`pages/publishers/PublishersPage.tsx`) | Lead acquisition | `/engines/acquisition` |
| Channels (`pages/publishers/ChannelsPage.tsx`) | Lead acquisition | `/engines/acquisition` |

Link labels use sentence case like the other buttons. The Lead detail link passes the full lead id; the 11 production leads each have an `IntelligenceLead`, so the link always lands on a summary. The Redirect log link only works if `RedirectMaxPage` scrolls to the hash on mount and on hash change.

### 9.10 Engine acceptance tests (vitest + Testing Library, in `scripts/engines.test.tsx` and `scripts/engines.fixtures.test.ts`)

- Routes: each engine route and both hidden sub-routes render in default and empty mode with no thrown error and no `console.error`; H1 and tab title match the 9.1 table.
- Registry: a fake engine added to the registry inside the test appears in the router, the sidebar "Engines" section, the palette and the overview diagram, with no other file edited. Removing it removes all four.
- Sidebar: the section "Engines" sits between "Distribution" and "Reports" and lists the six labels in order; the total sidebar page count is 39.
- Overview: eight nodes; each node link goes to the expected path; the loop arrow element exists; empty mode shows `0` KPIs without crashing.
- Acquisition: three type cards, 12 source rows in default, row click lands on the source page, unknown id shows "Source not found".
- Intelligence: the text "Powered by Qwen 38B" is present on both tabs; the default lead shows "Coverage 94%" and 16 checklist rows with 15 ticks; `?lead=<prod id>` selects that lead; Regenerate (fake timers, 1500 ms) changes the paragraph and cycles back after 3 presses.
- Matching: 2 model cards; threshold change flips the Match column for at least one row; ensemble equals `0.55*xgb + 0.45*lgb` for a sampled row.
- Ranking: metrics for each model; Progressive re-ranking: Step advances the label, Play (fake timers) advances every 900 ms and stops at the last step, Reset returns to step 0, and across the 8 steps at least one buyer changes rank (arrows rendered).
- RedirectMax: the Strategy Library lists exactly RMX1 to RMX6 in default mode; "New strategy" adds RMX7 and the detail route for RMX7 resolves; selection probabilities shown sum to 100%; toggling Auto off shows the manual select and removes the "Chosen" badge; `#strategy-library` scrolls (spy on `scrollIntoView`).
- Offer Feedback: 140 rows in default; Record feedback adds a row and increments the dataset row count; reason options follow the Response; reason charts reflect filters; dataset Export CSV produces a Blob whose row count equals the dataset (header + N lines); Retrain (fake timers, 4000 ms) adds a run with different accuracy and the run count goes 6 to 7; Predict returns a value in (0, 1) and the same inputs give the same value.
- Pure functions: `coverage`, `ensemble`, `rankByScore`, `rankDeltas`, `nextRmxCode`, `predictYes`, `nextRun`, `buildSummary` each have unit tests (determinism, bounds, empty input).
- Fixtures: the invariants in 5.2.
- Design guard: the static guard of 9.0.
- Cross-links: each of the 7 links in 9.9 is present on its page and points to the exact target; the Redirect log, Lead detail, Exit Offers, Buyers, Publishers and Channels pages render nothing else new (the existing smoke assertions still pass unchanged).

## 10. Automation and ownership

- Agent owns: Phase A reverts, all fixtures and engine pages, the registry, tests, README. Human (Shreya or a reviewer) owns: the section 0 decisions and the unverified list, the visual sign-off against `docs/reference`, the RMX strategy names and rules, and any decision to ship or share the repo. Checkpoint placement: after Phase A (fidelity review against screenshots) and after Phase B (registry and overview, before five engine pages are built on it).
- Levers built in this plan (so nobody re-checks by hand):
  - `scripts/fidelity.test.ts`: one `OBSERVED` object holding every string copied from `docs/reference` and the review (H1s, tab titles, counts, descriptions, banner and helper text, filter labels, column headers). Production checks later edit this one object.
  - `scripts/smoke.test.tsx`: iterates the registry x `['default','empty']`.
  - `scripts/engines.test.tsx`: section 9.10.
- Automation opportunities, not in this scope: (1) a Playwright pass that screenshots every route in light and dark and diffs the six reference images, with a human setting the tolerance; (2) a recurring read-only production capture (needs Shreya's sign-in, so a human starts it) that records H1, tab title and time-zone header per page and diffs them against `OBSERVED`, which would close the unverified list and catch production drift.
- `npm run lint` is added only if it passes clean (brief).

## 11. Implementation sequence

The original scaffold, shell and 33 pages already exist (commit `222afcc`). This sequence starts from that repo. Each phase ends with a check; do not start the next phase until it passes. One commit per phase (Phase A may be two: titles and data). Each phase is one verifiable unit, so a failing check points at one phase.

**Phase A. Revert to production fidelity (section 8).** Subtract first: delete the Access manager files, the demo switch UI, seeded report rows, synthetic chart points, the Live Leads reserve. Then change: `routeMeta.ts` titles, `PageShell`/`usePageTitle`, the time helpers and zone-aware `DateRangePicker`, `FiltersBar.buttonLabel`, the per-page changes, relaxed types, production fixtures (11 leads, 701 security events, ping tree ids, mixed channel data), the static Access banner, the 3 s Security log. Rewrite the existing tests that encoded the old fixes (section 12 list). Check: `npm run build` and `npm test` pass; `scripts/fidelity.test.ts` asserts the `OBSERVED` table (H1s, tab titles, counts, banner text, the 3 filter labels, `701 events` after 3000 ms, `Click time (ET)`); a human compares `/access`, `/security-log`, `/logs/redirect` and the dashboard Today view against `docs/reference` side by side. **Human checkpoint** before Phase B.

**Phase B. Engines registry, route plumbing, Overview.** `src/engines/registry.ts` and `pipeline.ts` (with the six `EngineDef`s whose pages are lazy placeholders), spread into `ROUTE_META` and `routes.tsx`, the `Engines` sidebar section, palette entries, `useChartColors()` extracted from `RevenueChart.tsx`, `types/engines.ts` with empty-but-typed `EnginesFixtures` in default and empty mode, `EnginesStateProvider`, `OverviewPage` + `PipelineDiagram`. Check: all 6 routes + 2 hidden routes render a titled placeholder; Overview shows 8 nodes and the loop arrow; the registry test with a fake engine passes; sidebar count is 39; `npm test` green. The dashboard chart looks unchanged (screenshot compare).

**Phases C to G are independent after B** (one agent and one worktree each, merged by a human). Each adds its fixtures under `src/mocks/engines/`, its pure functions with unit tests, its page(s), and its slice of section 9.10 tests.

- **Phase C. Lead Acquisition** (`AcquisitionPage`, `SourceDetailPage`, acquisition fixtures). Check: 12 sources, stacked chart, drill-down, filters, CSV, empty copy; tests for this page pass.
- **Phase D. Lead Intelligence** (`IntelligencePage`, `FieldChecklist`, `QwenBadge`, `coverage`, `buildSummary`, `summarizeInputs`, 24 leads). Check: default lead shows Coverage 94% and 15 of 16 ticks; both tabs show "Powered by Qwen 38B"; Regenerate cycles variants after 1.5 s; `?lead=` works for a production lead id.
- **Phase E. Matching & Ranking** (`BuyerMatchingPage`, `MatchingTab`, `RankingTab`, `ProgressiveReranking`, `RankedList`, `ensemble`, `rankByScore`, `rankDeltas`, match/rank/progressive fixtures). Check: ensemble math, threshold flips Match, metrics and comparison table, Step/Play/Reset behavior with fake timers, rank arrows and deltas.
- **Phase F. RedirectMax** (`RedirectMaxPage`, `StrategyLibrary`, `StrategyDetailPage`, `DecisionModelPanel`, `NewStrategyModal`, `ProbBars`, `nextRmxCode`, strategy/bandit fixtures). Check: RMX1-RMX6 listed, RMX7 added and routable, probabilities sum to 100%, Auto toggle behavior, `#strategy-library` scroll.
- **Phase G. Offer Feedback** (`OfferFeedbackPage` and its three tabs, `RecordFeedbackModal`, `PredictForm`, `predictYes`, `nextRun`, feedback and training fixtures). Check: 140 rows, filters, reason charts, Record feedback updates log, charts, dataset and retrain row count; dataset CSV row count; Retrain appends a run after 4 s; Predict determinism.

**Phase H. Cross-links** (section 9.9). Seven small additions on six existing pages plus hash-scroll support. Check: the seven link tests pass; a diff of the six existing page files shows only the added `Link` element and its import (reviewed by a human, since this is the "no other changes" promise).

**Phase I. Tests, hardening, README.** `scripts/smoke.test.tsx` iterates the registry (existing + engines) in both modes; `scripts/engines.test.tsx` complete; static guards updated (network, env, zones only in `lib/time.ts`, engine design guard); contrast and keyboard pass in both themes on the new pages; README with what it is, `npm install && npm run dev`, `npm run build`, page list (39 sidebar pages), folder structure, "Empty mode" (`?demo=empty`), "Differences from production: only the Engines section was added" (+ the example.com email, the cross-links, the mock-only engines), how to add an engine (section 9.2), and the list of unverified items from section 0. Optional `npm run lint` only if clean. Check: the acceptance list below, run in full, results recorded in the PR description.

Parallelization and ownership: A and B are sequential and agent-owned with a human checkpoint after each. C to G run as five agents in parallel (they share only B's primitives, registry and fixtures type, and touch disjoint folders; the one shared file is `EnginesFixtures` in `types/engines.ts` and `mocks/engines/index.ts`, so each agent appends its own key and the merge conflicts are one line each). H and I are agent-owned; a human merges C to G and signs off the visual match at the Phase I gate.

## 12. Acceptance checklist and test changes

### 12.1 Existing tests that must change in Phase A

| File | Test (old) | Change |
|---|---|---|
| `scripts/fixtures.test.ts` | "has the documented counts" | New counts: buyers 19, campaigns 38, caps 24, capOuts 0, publishers 17, channels 27, mappings 3, ping trees 22, leads 11, security events 701, redirect opens 0, PL/DNPL 0, exit offers 0, mass pauses 0, labels 3/4/3/4/3/3, integration calls 2 |
| `scripts/fixtures.test.ts` | "contiguous ping tree ids 1..22" | Ids equal `[1..16, 20, 21, 24, 26, 27, 28]` |
| `scripts/fixtures.test.ts` | "distributes leads across Today / 7d / 30d" | Today 0, 7d 4, 30d 11 (ET boundaries) |
| `scripts/fixtures.test.ts` | "keeps Sold leads complete (issue 3)" | Inverted: 10 Sold, none has `campaignId` or `buyerId`, all have price |
| `scripts/fixtures.test.ts` | "normalises channel data (issue 6)" | Inverted: methods include `web`, `Email`, `email`, `SEO`; at least one URL lacks `https://` |
| `scripts/fixtures.test.ts` | "has no QA / PLACEHOLDER / Mock names (issue 7)" | Inverted: at least 5 buyers and 2 publishers contain `QA` or `PLACEHOLDER`; the example.com email check stays |
| `scripts/fixtures.test.ts` | "has Today with 4 redirect opens" | Delete (0 opens) |
| `scripts/gaps.test.tsx` | "dashboard chart: Today has non-zero points" | Delete (Today is zero). Keep the security-log date-range, label-links and shared mass-pause tests |
| `scripts/smoke.test.tsx` | "Access has no 403 banner" | Inverted: the banner text, both buttons and the helper text are present in both modes |
| `scripts/smoke.test.tsx` | "Leads shows no `-` for Sold rows" | Inverted: 10 `—` pairs |
| `scripts/smoke.test.tsx` | "H1 equals sidebar label" | Replaced by `EXPECTED_TITLES` (H1 + tab title per route, section 3) |
| `scripts/smoke.test.tsx` | "no ambient-timezone APIs" | Allowed only in `src/lib/time.ts`; everywhere else still banned |
| `scripts/smoke.test.tsx` | mode loop `['populated','empty']` | Renders with `initialMode` default and `empty` (no localStorage involvement) |

Add `scripts/fidelity.test.ts` (the `OBSERVED` table), set `process.env.TZ` in the vitest config so the "local time" page is deterministic, and add the 3000 ms Security log test with fake timers and `useFakeLoad(…, { runInTest: true })`.

### 12.2 Checklist

Fidelity (existing app):
- [ ] `npm install && npm run build` passes (`tsc -b && vite build`) from a clean clone; no TypeScript errors under `strict`.
- [ ] `npm test` passes (smoke, fidelity, fixtures, engines, formatting).
- [ ] Titles: each existing route's H1 and `document.title` equal the `EXPECTED_TITLES` row. Verified rows: Dashboard (`Dashboard · Lead Science`), Security log (`Lead Science`), Publisher Performance (`Publisher analytics`, tab `Pub-Reports · Lead Science`), PL/DNPL (`PL / DNPL`), Ping Trees (`Pingtree`), Buyer Performance (`Client analytics`), Lead Reports (`Lead details`), Channel Labels (`Channel Label`), Redirect Log (`Redirect log`). Sidebar labels are unchanged from the screenshots.
- [ ] Time zones: Dashboard, reports and Security log headers say `(IST)`; Leads and Redirect log say `(ET)` and the Redirect log description says "US Eastern (ET)"; Mass pause uses "local time"; no page mixes zones inside one table.
- [ ] Filters wording: Buyers `Filters · 2 hidden`, Campaigns `Filters · 7 hidden`, Channels `Filters 2`.
- [ ] Access matches `access.png`: description, red banner text, "Try again", "Create my Admin record", helper text; the buttons only toast; no tabs.
- [ ] Security log: filters and `Loading security log…` appear at once; after about 3 s `701 events`, 50 per page, 15 pages; tab title is exactly `Lead Science`.
- [ ] Leads: 11 leads in Last 30 Days, 10 Sold with `—` in Campaign and Sold to, 1 Filtered. Dashboard Today is all zeros with `-` for Redirect %, "No previous data" and the exact empty sentence "No leads in this period. Try a longer range, or turn on Include test leads."; Last 7/30 Days show non-zero numbers from the 11 leads.
- [ ] Counts: buyers 19, campaigns 38, caps 24 (none full), publishers 17, channels 27, mappings 3, ping trees 22 (ids with the observed gaps), labels 3/4/3/4/3/3, PL/DNPL 0, exit offers 0, mass pauses 0, Redirect log 0 opens, integrations OFF/STUB with 2 calls from 27 Nov.
- [ ] No visible Populated/Empty switch anywhere (header, help menu, account menu, My account). `?demo=empty` switches every page including Engines to its empty state; a reload without the query returns to default; the old `ls-demo-data` key is removed on load.
- [ ] Header, help menu, account menu, sidebar order and layout match the screenshots, with only the Engines section added. The account email is `shreya@example.com` (documented exception).

Engines:
- [ ] Sidebar shows "Engines" between Distribution and Reports with 6 items (Overview, Lead Acquisition, Lead Intelligence, Matching & Ranking, RedirectMax, Offer Feedback); 39 sidebar pages; all in the Ctrl K palette.
- [ ] Overview shows the 8-node pipeline with clickable nodes, KPIs and the retrain loop arrow.
- [ ] Acquisition: 3 source types, 12 sources, stacked trend, drill-down page.
- [ ] Intelligence: "Powered by Qwen 38B", 16-field checklist with value and tick, "Coverage 94%" for the default lead, short summary, Regenerate (1.5 s, cycles), Date range and Vertical filters on the data tab.
- [ ] Matching tab: XGBoost + LightGBM cards, ensemble weight, feature importance, 120 score rows with Match yes/no. Ranking tab: NDCG@5, NDCG@10, MAP, comparison table, Progressive re-ranking with Step, Play, Reset, animated re-order, rank arrows and score deltas.
- [ ] RedirectMax: exactly RMX1 to RMX6, Strategy Library at `#strategy-library`, strategy detail pages, New strategy adds RMX7, Strategy decision model with Thompson-sampling panel, selection probabilities, posteriors, Auto / Manual toggle.
- [ ] Offer Feedback: 140-row log with lead features, buyer, strategy, selection probability, outcome and reason; filters; Record feedback modal; reason charts; Training dataset tab with class balance and client-side CSV export; training runs table, Retrain with progress appending a run; Predict form.
- [ ] Design reuse: engine pages use only shared components and `useChartColors()`; the design guard test passes; side-by-side screenshot of an engine page and the Buyers page shows the same header, card, table and button styles.
- [ ] Adding a 6th engine takes one registry entry, one page and one fixtures array (the fake-engine test passes).
- [ ] The seven cross-links of 9.9 exist and work; no other change on those pages.

Hygiene:
- [ ] No network: in a real browser (DevTools Network or a Playwright request log) on `/dashboard`, `/security-log`, `/leads`, `/engines` and a click-through of all engine pages, zero requests after the initial document, JS and CSS. `rg -n "fetch\(|XMLHttpRequest|WebSocket|sendBeacon|axios" src` returns nothing.
- [ ] No env secrets: no `import.meta.env` use other than `BASE_URL`/`MODE`; no `.env` committed.
- [ ] Mutating buttons (Save, Add, Mass pause, Create, Try again, Create my Admin record, Search, Clear, Export CSV, Upload list, Grant portal access, New strategy, Record feedback, Retrain, Predict, Regenerate) open a mock modal or change local state only. Export CSV downloads a client-side file and is disabled when there are no rows.
- [ ] Light, Dark and System themes legible on all pages including Engines; System follows the OS live.
- [ ] Ctrl/Cmd+K opens the palette; `?` opens shortcuts unless typing; Esc closes any dialog or menu.
- [ ] README has the required sections, including "Differences from production: only the Engines section was added"; `.gitignore` covers `node_modules` and `dist`; no license file.

## 13. Risks and open questions

- **Fidelity is only as good as the observations.** The review is a read-only tour; section 0 lists 8 things it does not show. Wrong guesses are single strings, but they will read as "not identical" to Shreya. The cheapest fix is one production screenshot per unverified page, or the capture automation in section 10.
- **We are knowingly reproducing production bugs** (403 on Access, 12 s Security log, `—` on Sold leads, mixed zones). That is the brief. The 3 s Security log delay is shorter than production's 12 s on purpose; say so in the README so nobody reads it as a performance claim.
- **Engine data inherits the PLACEHOLDER buyer names** (section 0, item 11). It is consistent and looks poor in demos; the alternative costs consistency.
- **RMX names and rules are invented placeholders.** Presenting them in a demo as the real strategies would be wrong; the README and the page description should say "illustrative".
- **Mock model numbers are not evidence.** AUC, NDCG, accuracy, acceptance probabilities and the Predict output are made up. The UI must not be shown to a client as model performance. A human owns that framing.
- Pixel parity: estimated colors and the system font stack are the most likely review comments. Cheap to change in `index.css`.
- Recharts adds bundle weight (~100-150 KB gz); engine pages are lazy chunks, so the dashboard weight does not grow. Swap to SVG only if Shreya objects.
- Seeded fixtures drift if someone reorders PRNG calls. Fixture tests pin counts and a checksum of the 7d/30d dashboard figures and the first Progressive re-ranking run.
- Parallel Phases C to G conflict on `EnginesFixtures`; mitigated by each agent adding only its own key.
- Open: should "Export CSV" keep its initialism casing as in the brief? Assumed yes (it is also the production label).
