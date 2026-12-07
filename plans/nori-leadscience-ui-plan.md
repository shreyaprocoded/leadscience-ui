# LeadScience admin UI replica: implementation plan

Goal: a frontend-only React 18 + TS (strict) + Vite + Tailwind + React Router v6 mock of the LeadScience admin. Static typed fixtures only. Every page renders populated and empty. Fixes the 8 review issues in `docs/reference/ui-review-2026-12-07.md`.
Sources: `docs/BRIEF.md` (wins on scope), `docs/reference/*` (wins on pixels). No application code is in this file; type signatures are contracts.

## 0. Decisions and conflicts to confirm

| # | Item | Decision | Owner to confirm |
|---|---|---|---|
| 1 | Sidebar width: brief says ~150px, screenshots measure ~216px (content starts at x=224) | Use 224px expanded, 56px collapsed | Shreya |
| 2 | Brief sidebar labels mix case ("Live Leads", "Redirect Log", "Security log"). Screenshot H1 says "Redirect log" while its sidebar says "Redirect Log" | Keep brief labels verbatim. H1 is always rendered from the same registry field as the sidebar, so they cannot differ | Shreya |
| 3 | Review shows 11 leads in 30 days, brief says "~11+" and dashboard numbers must react to range/vertical/test toggle | Populated demo has 64 leads (12 hand-authored, 52 seeded) so Today/7d/30d differ. Deviates from prod counts on purpose | Shreya |
| 4 | Security log: prod 701 events, brief ~120 | 120 events (brief wins) | none |
| 5 | Review shows PL/DNPL, Exit Offers, Mass pause as 0 | Populated demo has 4 lists, 5 exit offers, 3 pauses so those pages have something to show; empty mode shows prod state | none |
| 6 | `account-menu.png` shows a real staff email | Fixtures use `shreya@example.com`. Never commit a real address | none |
| 7 | Recharts vs hand-rolled SVG | Recharts for the one dashboard dual-axis chart; SVG/flex for ping tree canvas | none |
| 8 | Fonts | System stack only (`Inter, ui-sans-serif, system-ui, ...`). No Google Fonts, because "no network calls" is an acceptance item | none |

Human checkpoints: items 1-3 before phase 1 starts (cheap to change then, costly after). Nothing here is client-facing, spend, or legal.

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
      admin/ AccessPage.tsx UsersTab.tsx RolesTab.tsx RightsMatrix.tsx AccessHistoryTab.tsx
             SecurityLogPage.tsx RedirectLogPage.tsx PortalAccessPage.tsx
      account/ AccountPage.tsx LoginPage.tsx NotFoundPage.tsx
```

Rules: pages import fixtures only via `useFixtures()`. Nothing imports `src/mocks/*` directly except `DemoDataProvider`. No `fetch`, `XMLHttpRequest`, `WebSocket`, `navigator.sendBeacon`, remote `<img>`/fonts anywhere.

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
Contrast target: body text and pills >= 4.5:1 in both themes. Check in phase 9 with the browser, not by eye.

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

One registry (`src/app/routes.ts`) drives router, sidebar, command palette, H1 and `document.title`. A route's `label` is used for the sidebar item and the H1, so they match by construction. Tab title: `<label> · Lead Science` (middle dot U+00B7, spaces around).

| Path | Group | Sidebar label = page title | Component |
|---|---|---|---|
| `/` | n/a | n/a (redirect to `/dashboard`) | `Navigate` |
| `/dashboard` | top | Dashboard | `DashboardPage` |
| `/leads` | top | Leads | `LeadsPage` |
| `/leads/:id` | hidden | `Lead <id>` (dynamic title) | `LeadDetailPage` |
| `/live-leads` | top | Live Leads | `LiveLeadsPage` |
| `/buyers` | Buyers | Buyers | `BuyersPage` |
| `/campaigns` | Buyers | Campaigns | `CampaignsPage` |
| `/pldnpl` | Buyers | PL/DNPL | `PlDnplPage` |
| `/cap-outs` | Buyers | Cap-outs | `CapOutsPage` |
| `/exit-offers` | Buyers | Exit Offers | `ExitOffersPage` |
| `/mass-pause` | Buyers | Mass pause | `MassPausePage` |
| `/publisher` | Publishers | Publishers | `PublishersPage` |
| `/channel` | Publishers | Channels | `ChannelsPage` |
| `/channel-mapping` | Publishers | Channel Mapping | `ChannelMappingPage` |
| `/ping-tree` | Distribution | Ping Trees | `PingTreesPage` |
| `/pub-report` | Reports | Publisher Performance | `ReportPage` (cfg `publisherPerformance`) |
| `/buyer-report` | Reports | Buyer Performance | `ReportPage` (cfg `buyerPerformance`) |
| `/buyer-report/reject-reasons` | Reports | Reject Reasons | `ReportPage` (cfg `rejectReasons`) |
| `/buyer-report/response-times` | Reports | Response Times | `ReportPage` (cfg `responseTimes`) |
| `/lead-reports` | Reports | Lead Reports | `ReportPage` (cfg `leadReports`) |
| `/state-report` | Reports | State Report | `ReportPage` (cfg `stateReport`) |
| `/post-errors` | Reports | Post Errors | `ReportPage` (cfg `postErrors`) |
| `/filter-reasons` | Reports | Filter Reasons | `ReportPage` (cfg `filterReasons`) |
| `/exit-offers/report` | Reports | Exit Offer Report | `ReportPage` (cfg `exitOfferReport`) |
| `/labels/buyer-labels` | Setup > Labels and tags | Buyer Labels | `LabelsPage` (cfg) |
| `/labels/buyer-tags` | Setup > Labels and tags | Buyer Tags | `LabelsPage` |
| `/labels/campaign-tags` | Setup > Labels and tags | Campaign Tags | `LabelsPage` |
| `/labels/channel-labels` | Setup > Labels and tags | Channel Labels | `LabelsPage` |
| `/labels/publisher-labels` | Setup > Labels and tags | Publisher Labels | `LabelsPage` |
| `/labels/publisher-tags` | Setup > Labels and tags | Publisher Tags | `LabelsPage` |
| `/integrations` | Setup | Integrations | `IntegrationsPage` |
| `/access` | Admin | Access | `AccessPage` |
| `/security-log` | Admin | Security log | `SecurityLogPage` |
| `/logs/redirect` | Admin | Redirect Log | `RedirectLogPage` |
| `/portal-access` | bottom | Portal access | `PortalAccessPage` |
| `/account` | account menu | My account | `AccountPage` |
| `/login` | outside shell | Sign in | `LoginPage` (no sidebar/header) |
| `*` | n/a | Page not found | `NotFoundPage` inside shell |

Count: 33 sidebar pages (matches the review's "33 pages visited"; Dashboard, Leads, Live Leads = 3; Buyers section 6; Publishers 3; Ping Trees 1; reports 9; labels 6; Integrations 1; Admin 3; Portal access 1 = 33). Extra non-sidebar routes: `/leads/:id`, `/account`, `/login`, `*`.
Sidebar groups "All reports 9" and "Labels and tags 6" are collapsible; auto-expand when the active route is inside. Open/closed state and collapsed-sidebar state persist in localStorage (`ls-nav`).
`Lead <id>` title uses the first 8 chars of the id plus ellipsis in the tab, full id in the H1 area.

## 4. Demo data switch and shared mock state

- `DemoDataProvider` holds `mode: 'populated' | 'empty'` in localStorage key `ls-demo-data` (default `populated`). Control: segmented "Demo data: Populated / Empty" inside the account menu (below theme control) and mirrored as a small chip in the header's help cluster so it is findable from every page.
- `mocks/index.ts` exports `type Fixtures` (one array per entity) and two constants: `populated: Fixtures` and `empty: Fixtures`. `empty` is typed `Fixtures` with every key present as `[]` (compiler enforces coverage when an entity is added). Exceptions kept in empty mode because they are config, not data: the signed-in user (Shreya, Admin), the 4 built-in roles + module list, tours, shortcuts, verticals list, US states.
- `useFixtures()` returns the active `Fixtures`. `useLocalList<T>(seed: T[])` gives mutable page state (add/edit/delete/pause) seeded from fixtures and reset when `mode` flips (keyed on mode). Mutations never write back to fixtures and never persist, so a reload restores seed data.
- Flipping the switch re-renders in place (no reload), toast "Demo data: Empty".
- Determinism: all generated fixtures use `mulberry32(seed)` and a fixed anchor `NOW_IST = 2026-12-07T16:40:00+05:30`. "Today" = 7 Dec 2026. Output never depends on the real clock except the Live Leads countdown and the "Last refreshed" clock, which use real time for display only.
- `useFakeLoad(ms)` returns `loading` for 250-400ms on first mount of heavy pages (Security log, reports) to show skeletons, then renders. Never a spinner over 500ms (issue 2).

## 5. Typed mock data model

All timestamps are `IsoUtc` (branded string) and formatted only via `formatIST()`. Money is integer cents in fixtures and formatted by `format.ts`. IDs are branded string types (`LeadId`, `BuyerId`, ...). Enums are string-literal unions, never free strings (fixes issue 6 at the type level).

| Entity | Counts (populated / empty) | Key fields |
|---|---|---|
| `Vertical` | 4 / 4 (static) | `'Personal Loans' \| 'Debt Relief' \| 'Auto Insurance' \| 'Payday'` |
| `Buyer` | 19 / 0 | `id, name, vertical[], status('Active'\|'Paused'), labelIds[], tagIds[], capUsagePct, createdAt, contactEmail (example.com)` |
| `Campaign` | 38 / 0 (2 per buyer) | `id, name, buyerId, vertical, status('Active'\|'Paused'\|'Capped'), bid (cents), tagIds[], pingTreeId, pausedUntil?` |
| `Cap` | 24 / 0 | `id, campaignId, scope('Daily'\|'Weekly'\|'Monthly'), metric('Leads'\|'Revenue'), limit, used, resetsAt`. 22 below 100%, 2 full (so the Capped state is visible) |
| `CapOutEvent` (history) | 12 / 0 | `id, capId, hitAt, resumedAt?` |
| `Publisher` | 17 / 0 | `id, name, status, labelIds[], tagIds[], payoutModel('Fixed'\|'Rev share'), payoutValue, contactEmail` |
| `Channel` | 27 / 0 (10 publishers x2, 7 x1) | `id, name, publisherId, marketingMethod('Web'\|'Email'\|'SEO'\|'SMS'\|'Push'\|'Social'), url (always https://), labelIds[], status` |
| `ChannelMapping` | 3 / 0 | `id, externalKey, channelId, status('Active'\|'Inactive'), updatedAt` |
| `PingTree` | 22 / 0 | `id: number` (1..22, sequential), `name, mode('Redirect'\|'Silent'\|'Standard'), vertical, nodes: PingNode[]`. `PingNode = { id, campaignId, tier, kind('ping'\|'post'\|'redirect'), parentId? }`, 3-7 nodes each |
| `Lead` | 64 / 0 | `id (24-hex), receivedAt, vertical, publisherId, channelId, status('Sold'\|'Filtered'\|'Rejected'\|'Error'), isTest, campaignId?, buyerId?, price?, payout?, email, phone, state, filterReason?, rejectReason?, redirect?: {sold, opened}`. Sold rows always have campaignId, buyerId, price, payout (issue 3) |
| `Post` | ~120 / 0 | `id, leadId, buyerId, campaignId, postedAt, outcome('Accepted'\|'Rejected'\|'Error'), responseMs, errorCode?, price?` |
| `PixelEvent` | ~40 / 0 | `id, leadId, kind('Postback'\|'Pixel'), firedAt, url (https), httpStatus` |
| `PlDnplList` | 4 / 0 | `id, name, kind('PL'\|'DNPL'), entries, uploadedAt, uploadedBy, status('Active'\|'Processing')` |
| `ExitOffer` | 5 / 0 | `id, name, buyerId, vertical, status, shown, converted, revenue` |
| `MassPause` | 3 / 0 | `id, scope('Buyer'\|'Campaign'\|'Publisher'), targetIds[], startsAt, endsAt, reason, state('Active'\|'Scheduled'\|'Ended'), createdBy` (all times IST) |
| `Label` / `Tag` | 3 / 4 / 3 / 4 / 3 / 3 (= 20) / 0 | `id, kind, scope, name, color (token key), usageCount` |
| `Integration` | 2 / 2 (CRS, RRDB Live; state kept) | `id, name, status('OFF'\|'STUB'\|'LIVE'), enabled, description` |
| `IntegrationCall` | 2 / 0 | `id, integrationId, at (27 Nov 2026), request, result('stub'), ms` |
| `AccessUser` | 6 / 1 (self) | `id, name, email (example.com), roleId, status('Active'\|'Invited'\|'Disabled'), lastSeenAt` |
| `Role` | 4 / 4 (static) | `Admin, Ops manager, Analyst, Support`; `rights: Record<ModuleId, Right[]>` |
| `Module` / `Right` | 12 / 12 (static) | modules `mod-leads, mod-campaigns, mod-buyers, mod-publishers, mod-reports, mod-lead-reports, mod-ping-trees, mod-labels, mod-integrations, mod-access-admin, mod-security-log, mod-redirect-log`; rights `'view'\|'edit'\|'export'\|'admin'` |
| `AccessChange` | 8 / 0 | `id, at, actorId, targetUserId, change, before, after` |
| `SecurityEvent` | 120 / 0 | `id, at, actorId, actorType('user'\|'system'\|'api'), roleId, actionLabel, actionCode, module, entityType, entityId?, result('ok'\|'denied'), ip, details?`. About 12% denied, codes `DENIED_ROUTE, STAFF_CHANGE, LEAD_REPORT_VIEWED, LOGIN, EXPORT_CSV` |
| `RedirectOpen` | 40 / 0 | `id, at, leadId?, publisherId, channelId, buyerId, campaignId, result('Redirected'\|'Repeat'\|'Suspect'\|'Expired'\|'Inactive'\|'No lead'), secondsFromSale?, ip, userAgent, referrer, buyerUrl (https)` |
| `RejectReasonRow`, `ResponseTimeRow`, `StateRow`, `PostErrorRow`, `FilterReasonRow` | 8 / 19 / 20 / 15 / 10 rows; 0 | derived or seeded for the report pages; where a report can be computed from `Lead` and `Post` it is (via `aggregate.ts`), otherwise seeded with the same PRNG |
| `Tour`, `Shortcut` | 4 / ~8 (static) | `Tours: First lead, Reading the dashboard, Setting a cap, Mass pause`; shortcuts below |

Names (clearly fake, no QA/PLACEHOLDER; issue 7):
- Buyers (19): Northwind Lending, Harbor Light Financial, Cedar Peak Loans, Bluebird Debt Solutions, Summit Relief Partners, Redwood Auto Cover, Maple Street Insurance, Quickstep Payday, Granite Capital, Lakeshore Credit, Pinecrest Funding, Ironbridge Debt Group, Sunrise Auto Direct, Copperline Loans, Willow Financial, Evergreen Relief, Falcon Auto Quotes, Brightpath Lending, Stonegate Cash.
- Publishers (17): Zappian Direct, Clearview Media, Orbit Leads, Pixel Harbor, Tandem Traffic, Mosaic Digital, Kestrel Affiliates, Lumen Network, Arrowhead Performance, Beacon Click, Nimbus Media, Quartz Leads, Riverbend Digital, Saffron Traffic, Tidewater Marketing, Vantage Reach, Wren Interactive.
- Campaigns: `<buyer short name> <vertical code> <Prime|Standard>`, for example "Northwind PL Prime". Channels: `<publisher short> <method> <n>`, URLs `https://<slug>.example.com/...`.
- Users: Shreya Sharma (Admin, self), plus 5 fake names. Sold-lead prices 8-95 USD by vertical; payout 55-70% of price; margin = price - payout.

Lead distribution (seeded): Today 6 (4 Sold), last 7 days 24, last 30 days 64; ~12% `isTest`; status mix 62% Sold, 14% Filtered, 14% Rejected, 10% Error; 2 redirect sales opened.

Keyboard shortcuts (static): `?` shortcuts help, `Ctrl/Cmd+K` command palette, `/` focus lead search, `g d` dashboard, `g l` leads, `g b` buyers, `Esc` close dialog/menu.

## 6. Shared components and props

Primitives are headless-ish Tailwind components, no UI kit. All accept `className`. All interactive ones are keyboard operable and have visible focus.

| Component | Props (contract) |
|---|---|
| `Button` | `variant: 'primary'\|'secondary'\|'ghost'\|'danger'`, `size: 'sm'\|'md'`, `icon?: LucideIcon`, `loading?`, native button props. Sentence-case labels only |
| `Card` | `title?`, `actions?: ReactNode`, `padded?: boolean`, `children` |
| `Table<T>` / `DataTable<T>` | `columns: Column<T>[]` (`{ id, header, cell, align?, sortable?, hideable?, helper? }`), `rows: T[]`, `rowKey`, `sort?`, `onSort?`, `onRowClick?`, `pageSize?` (default 25, security log 50), `emptyText` (nothing exists), `filteredEmptyText` (filters hide everything), `loading?`, `hiddenColumns?` |
| `ColumnsMenu` | `columns`, `hidden: Set<string>`, `onChange`. Button label always "Columns" or "Columns (n hidden)". Shown only where `hideable` columns exist |
| `FiltersBar` | `fields: FilterField[]` (`text\|select\|date-range\|multi`), `value`, `onApply`, `onClear`, `activeCount`. Renders button "Filters" plus count badge only when `activeCount > 0` (never "2 hidden"; issue 8). Search and Clear buttons inside the panel |
| `DateRangePicker` | `value: DateRange`, `onChange`, `presets: ('Today'\|'Last 7 Days'\|'Last 30 Days'\|'Custom')[]`, `maxDays?`. Custom shows two `<input type=date>`. Label shows "Last 7 Days · 1 Dec – 7 Dec" (IST days) |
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
| `CommandPalette` | no props; reads `routes.ts`; `Ctrl/Cmd+K` and sidebar search focus open it; fuzzy match on label and group; Enter navigates, Esc closes |
| `PageShell` | `title` comes from route registry (not a prop), `description?`, `actions?`, `width: 'full'\|'contained'`, `info?: string` (the "(i)" icon). Renders H1, sets `document.title` via `usePageTitle` |
| `InfoTip` | `text`; the "?" circle beside column headers and the Dashboard title |
| `Logo` | renders the phone-icon + "Lead Science" | divider | `ZAPPIAN` SVG wordmark (blue text, orange arrow replacing the A) |

Header behavior:
- `LeadSearch`: mode select (Lead ID / Email / Phone) + input; Enter or `/` focus. Match in `fixtures.leads` navigates to `/leads/:id`; no match shows an inline popover "No lead found" (also in empty mode).
- `HelpMenu`: "Take a tour · 4 short tours" opens `ToursModal` listing the 4 tours with a "Start" button that toasts "Tour started (demo)"; "Keyboard shortcuts ?" opens `ShortcutsModal`. `?` key opens it unless focus is in an input.
- `ThemeToggle`: sun/moon icon cycles light/dark; the account menu has the full Light/Dark/System segmented control.
- `AccountMenu` (opens upward from the bottom button "S Shreya · Zappian Media"): email `shreya@example.com`, "Admin · Zappian Media", My account, Light/Dark/System, Demo data switch, Sign out (navigates to `/login`).
- `/login` offers "Sign in with Google" and "Use email and password"; both navigate to `/dashboard`.

## 7. Per-page spec

Conventions: every page = `PageShell` + optional one-line description + content. Dates/times IST with "(IST)" in the column header, via `formatIST(iso)` -> `07 Dec 2026 16:42:57`. Empty-mode copy is exact as written. "Filtered-empty" copy is used when filters hide all rows in populated mode.

### 7.1 Dashboard
- Title row: "Dashboard" + InfoTip; right side tabs Today / Last 7 Days / Last 30 Days / Custom (Custom reveals two date inputs, max 93 days).
- Controls: Vertical select (All verticals + 4), "Include test leads" toggle, right-aligned "Last refreshed: HH:MM:SS IST" (real clock, updates on a refresh icon click) and "Days are counted in India time (IST)."
- 12 `StatCard`s in order: Received, Sold, Sell-through, Accept rate, Redirect sales, Redirect opened, Redirect %, Revenue, Avg sold price, EPL, Publisher payout, Admin margin. Each links to `/pub-report?from=&to=` ("Each figure opens Publisher Performance for these dates."). `previousLabel` is "Previous day" for Today, "Previous 7 days" / "Previous 30 days" otherwise.
- Formulas (in `aggregate.ts`, unit-tested in smoke): Sell-through = Sold/Received; Accept rate = Accepted posts/Posts (test leads excluded); EPL = Revenue/Received; Avg sold price = Revenue/Sold; Admin margin = Revenue - Publisher payout; Redirect % = opened/redirect sales, "-" when no redirect sales. `safeDiv` returns 0 or "-" and never NaN.
- Chart "Revenue and received over time": Recharts `ComposedChart`, bars = received (left axis), line = revenue (right axis), tooltips, note "Received and revenue each have their own scale." Hourly buckets for Today, daily otherwise.
- Tables: Top campaigns (Campaign, Buyer, Received, Sold, Sell-through, Revenue sorted desc, EPL, Publisher payout, Admin margin), Top buyers (Buyer, Posts, Accepted, Rejected, Errors, Accept rate, Revenue desc, Publisher payout, Admin margin, Cap usage with `ProgressBar`; footnote "Posts exclude test leads."), Top publishers (Publisher, Received, Sold, Sell-through, Revenue, Payout, Margin). Top 5 each, sortable by Revenue.
- "Last hour health" card: leads received last 60 min, accept rate, avg response ms, post errors, status dot (Healthy/Degraded) against the anchor time.
- Empty/zero state (no leads in range): the 12 cards show zeros as in the screenshot (`0`, `0.0%`, `$0.00`, `-`), and below them the text "No leads in this period. Try a longer range, or turn on Include test leads." Chart: "No data for this period". Tables: "No campaigns received leads in this period." / "No buyers were posted to in this period." / "No publishers sent leads in this period." Health: "No leads in the last hour."
- Changing range, vertical or test toggle recomputes via `useMemo(() => selectDashboard(fixtures, params))`; params live in the URL query so the stat links and back button work.

### 7.2 Leads, Lead detail, Live Leads
- Leads: DateRangePicker (default Last 30 Days), Filters (Vertical, Publisher, Channel, Status, Campaign, Buyer, Include test leads), Columns control, Export CSV. Columns: Lead ID (mono, link), Received (IST), Vertical, Publisher, Channel, Status pill, Campaign, Sold to, Price, Payout. Non-Sold rows show "-" for campaign/buyer/price. Footer "N leads". Empty: "No leads yet." hint "Leads appear here as publishers send them." Filtered-empty: "No leads match these filters."
- Lead detail `/leads/:id`: back link "Leads", header with ID, status pill, received (IST). Tabs (URL `?tab=`): Summary (key-value grid: vertical, publisher, channel, campaign, buyer, price, payout, margin, state, email, phone, test flag), Posts (table of `Post` rows: Buyer, Campaign, Posted (IST), Outcome, Response ms, Error code, Price), Postback & pixel log (`PixelEvent`: Kind, Fired (IST), URL, Status), Timeline (vertical list: Received, Filter checked, Posted to X, Sold, Redirect opened). Unknown id: "Lead not found" with a link back. Tab empties: "No posts for this lead.", "No postbacks or pixels fired.", "No events yet."
- Live Leads: indicator "Refreshes every 30s" with a countdown (29..0), Pause/Resume toggle button, table (Lead ID, Received (IST), Vertical, Publisher, Status, Price). On each tick, one more seeded lead is prepended from a reserve list (populated mode only) so the page visibly moves; paused stops the countdown. Empty: "No leads yet." hint "New leads appear here within 30 seconds."

### 7.3 Buyers area
- Buyers (19): Filters (Status, Vertical, Label, Tag), Columns, "Add buyer" button -> FormModal (name, verticals, contact email, labels). Columns: Name, Status, Verticals, Campaigns (count), Labels, Tags, Cap usage (ProgressBar), Created. Row menu: Edit, Pause/Resume (local state), Delete (ConfirmModal). Empty: "No buyers yet." action "Add buyer".
- Campaigns (38): header buttons "Mass pause" (opens create-pause modal, same as 7.3 Mass pause) and "Add campaign" (FormModal). Filters (Buyer, Vertical, Status, Tag), Columns. Columns: Name, Buyer, Vertical, Status, Bid, Ping tree, Tags, Cap. Row click opens a Drawer with details and Edit. Bulk select -> "Pause selected" (local). Empty: "No campaigns yet." action "Add campaign".
- PL/DNPL (4): table (Name, Type pill PL/DNPL, Entries, Status, Uploaded (IST), Uploaded by) and "Upload list" button -> modal with name, type select, file input (reads file name and line count locally with `FileReader`, no upload). Empty: "No lists yet." hint "Upload a PL or DNPL list to block or allow leads." Submit adds a row to local state and toasts "List added (demo)".
- Cap-outs (24): Tabs Live / History / Summary. Live: table (Campaign, Buyer, Scope, Metric, Used/Limit, ProgressBar, Resets (IST)) with "Capped" pill when >= 100%. History: `CapOutEvent` (Campaign, Hit (IST), Resumed (IST)). Summary: per buyer totals (Caps, Avg usage, Capped now, Cap-outs last 30d) with Export CSV. Empty: "No caps configured." / "No cap-outs in this period." / "No cap data yet."
- Exit Offers (5): table (Name, Buyer, Vertical, Status, Shown, Converted, Revenue), "Add exit offer" FormModal. Empty: "No exit offers yet." action "Add exit offer".
- Mass pause: "Create pause" button -> modal (scope Buyer/Campaign/Publisher, targets multi-select, start/end `datetime-local` labelled "(IST)", reason). Two sections "Active and scheduled" and "Ended" (state pill, scope, targets, Starts (IST), Ends (IST), reason, "End now"/"Cancel"). Submitting adds a row to local state and toasts. Description line: "All times are in India time (IST)." Empty: "No pauses." hint "Create a pause to stop traffic to buyers, campaigns or publishers for a set time."

### 7.4 Publishers area
- Publishers (17): Filters (Status, Label, Tag), Columns, "Add publisher" modal. Columns: Name, Status, Channels (count), Payout model, Payout, Labels, Tags. Empty: "No publishers yet."
- Channels (27): Filters (Publisher, Method, Status, Label) with count badge, Columns (n hidden), "Add channel" modal. Columns: Name, Publisher, Marketing method (normalized union, one casing), URL (always `https://`, rendered as plain text, not a live link), Labels, Status. Empty: "No channels yet." action "Add channel".
- Channel Mapping (3): table (External key, Channel, Status, Updated (IST)), "Add mapping" modal, Edit/Delete. Empty: "No mappings yet." hint "Map an external source ID to a channel."

### 7.5 Ping Trees
- 22 trees, ids 1-22 contiguous, rendered `#1`..`#22` (issue 6). Segmented filter All / Redirect / Silent (counts in labels, e.g. "Silent 6"). Two views via Tabs "List" and "Canvas".
- List: Name, ID, Mode pill, Vertical, Nodes, Campaigns, Status. Row click opens the canvas for that tree.
- Canvas: left rail = tree list, right = SVG/flex diagram of nodes laid out by tier (columns), edges as SVG paths, node box shows campaign name, buyer, bid; click node opens a Drawer. Zoom +/- buttons and reset. No drag persistence.
- Empty: "No ping trees yet." hint "Ping trees decide the order buyers are offered a lead." Filtered-empty: "No ping trees match this filter."

### 7.6 Reports (shared `ReportPage`)
Config shape: `{ route, columns, summaryCards, filters, select(fixtures, params) => Row[], csvName, emptyText }`. Layout: DateRangePicker (default Today), FiltersBar, summary cards (where sensible), "N rows" count, table, `ExportCsvButton`. All times IST, shown "(IST)" and described once under the title: "Days are counted in India time (IST)."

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
Table: Name, Color (swatch + token name), Usage (count, links to the filtered Buyers/Campaigns/etc. list), Actions. "Add label"/"Add tag" opens FormModal (name, color from 8 tokens); Edit prefilled; Delete uses ConfirmModal with usage warning ("Used by N buyers. They will lose this label."). Counts 3/4/3/4/3/3. Empty: "No labels yet." / "No tags yet." with action.

### 7.8 Integrations
Two cards (CRS, RRDB Live): name, description, status pill OFF/STUB, Toggle (enable stub, local state, toasts "CRS set to STUB (demo)"), "Test connection" button -> modal result "Stub: no request sent". Call log table: Time (IST), Integration, Request, Result, ms. Populated: 2 stub entries dated 27 Nov 2026. Empty log: "No calls logged." The two cards remain in empty mode (they are config).

### 7.9 Access (fixes issue 1)
Description kept: "Roles decide which modules and rights a person has. Only the Admin role manages access. Every change is written to the access history." No red banner in the default flow. Tabs: Users, Roles, Access history.
- Users: table (Name, Email, Role, Status, Last seen (IST)); "Add user" FormModal (name, email, role); inline role `Select` assignment with toast "Role updated (demo)" and an `AccessChange` appended to local history; Disable/Enable. Empty mode: only Shreya exists; copy "Only you have access yet." hint "Add a user to share access."
- Roles: list of 4 roles with member count; selecting a role shows `RightsMatrix` (rows = 12 modules, columns = View/Edit/Export/Admin checkboxes; Admin role locked on). "Save rights" button commits to local state and logs a change.
- Access history: table (When (IST), Actor, Change, Before, After). Empty: "No access changes yet."
- Edge-case demo (optional, hidden): `?denied=1` renders the original red banner with "Try again" (re-renders) and "Create my Admin record" (opens ConfirmModal) so the old state is still reviewable. Not linked anywhere in the UI.

### 7.10 Security log (fixes issue 2)
- Description verbatim from screenshot: "Every sensitive staff action and refusal, newest first: who did what, when, from which IP. Events are append only and hold no emails. Whole days in IST, both dates included; leave a date empty for no limit."
- Filters (always visible, two rows as in the screenshot): Date range (default Last 7 Days · 1 Dec – 7 Dec), Actor user ID, Actor type (All/user/system/api), Result (All/ok/denied), Action (select of codes), Module (placeholder "for example mod-leads"), Entity type, Entity ID, IP address, free-text Search, buttons Search (primary) and Clear. Filters apply on Search or Enter; Clear resets and re-runs.
- Result count "N events" (e.g. "120 events"), table 50 per page with `Pagination`. Columns: When (IST), Actor (id + second line "user · role-admin"), Action (label + code in muted mono), Module, Entity, Result pill (ok grey, denied red), IP, Details (e.g. `After: {"reason":"admin-only"}`, "-" when none). Columns control available.
- Load: `useFakeLoad(300)` shows a 10-row `Skeleton` and the title bar plus filters immediately, so the page is usable at once. Empty: "No events match these filters." (and in empty demo mode "No security events yet.").
- `document.title` = "Security log · Lead Science" from first paint.

### 7.11 Redirect Log (fixes issue 4)
- Description: "Every open of a redirect sale's short link, newest first: when, for which lead, and what LDS made of it. Days and times are India time (IST), both dates included, at most 93 days." (ET in the original is replaced by IST.)
- Filters: Date range (default Today · 7 Dec), Publisher, Channel, Buyer, Campaign (all selects with "All"), Lead ID (placeholder "one or more, comma separated"), Result, buttons Search and Clear.
- Seven summary cards: Opens, Redirected, Repeat, Suspect, Expired, Inactive, No lead.
- Section "Redirect % of sales in the range" with the explanatory sentence from the screenshot (IST wording) and three cards: Redirect sales, Redirect opened, Redirect %. "-" when no redirect sales.
- "N opens" count and table: Click time (IST), Lead (link when it exists), Publisher, Channel, Buyer, Campaign, Result pill, Seconds from sale, IP, User agent (truncate with title), Referrer, Buyer URL. Columns control. Export CSV.
- Today (7 Dec) has 4 of the 40 opens in populated mode; the full set spans 30 days. Empty: "No opens match these filters."

### 7.12 Portal access, Account, Login, 404
- Portal access: form with "User ID" and "Owner email", submit "Grant portal access". Validates both non-empty and email shape; success toast "Portal access granted (demo)"; form resets. No empty state (it is a form).
- My account: name, email, role (read only), theme control, Demo data control, "Sign out" button. 
- Login: centered card, "Sign in with Google", divider, "Use email and password" (reveals two inputs and "Sign in"), all navigate to `/dashboard`.
- 404: "We couldn't find that page." with a link to Dashboard, inside the shell, title "Page not found · Lead Science".

## 8. Review issues fixed and how

| # | Issue (review) | Fix | How it is enforced |
|---|---|---|---|
| 1 | Access 403 for Admin | Working mock access manager (Users, Roles with rights matrix, Access history) | Smoke test asserts no element with the 403 banner text on `/access` in both modes |
| 2 | Security log slow load, bare tab title | Local fixtures, 300ms skeleton, filters visible at once, title from the route registry | Smoke asserts title; manual timing check in phase 9 (< 1s to first rows) |
| 3 | Sold leads show "-" campaign/buyer | `Lead` type makes `campaignId`, `buyerId`, `price`, `payout` required when `status === 'Sold'` (discriminated union) | Compile-time; smoke asserts no Sold row contains "-" in those cells |
| 4 | Mixed time zones (ET, local, IST) | `formatIST()` is the only formatter; smoke test greps `src/` for `toLocaleString`, `toLocaleTimeString`, `getTimezoneOffset`, `America/` | Column headers carry "(IST)"; Redirect Log and Mass pause copy says IST |
| 5 | Titles differ from sidebar labels | One `label` per route renders both | Smoke asserts `h1.textContent === sidebar label` for every route |
| 6 | Inconsistent formatting (method casing, http, ping tree ids) | Unions for `marketingMethod`; `https://` required by the `HttpsUrl` template-literal type; ping tree ids generated 1..22 and asserted contiguous | Compile-time plus a fixture sanity test |
| 7 | QA/PLACEHOLDER names | Fake but plausible names in section 5 | Smoke greps fixtures for `QA`, `PLACEHOLDER`, `Mock` and fails on a hit |
| 8 | Filters button reads "2 hidden"/"7 hidden"/"2" | `FiltersBar` shows "Filters" + badge of active filter count; `ColumnsMenu` shows "Columns (n hidden)"; same two components on every page | Single implementation, no per-page buttons |
Also fixed: sentence-case buttons ("Add buyer", "Create pause", "Export CSV" is the brief's wording and the one allowed all-caps-initialism exception), `Mass pause` IST copy, and the Dashboard stat label "Previous day" wording scaled by range.

## 9. Automation and ownership

- Agent owns: scaffolding, fixtures, components, pages, README, the smoke test. Human (Shreya or a reviewer) owns: the section 0 decisions, the visual sign-off against the screenshots, and any decision to ship or share the repo.
- Lever built in phase 9: `scripts/smoke.test.tsx` (vitest + jsdom + Testing Library, `npm test`). It iterates `routes.ts` x `['populated','empty']`, renders with `MemoryRouter`, asserts: renders without throwing, H1 equals the sidebar label, `document.title` format, no `fetch`/`XMLHttpRequest`/`WebSocket` calls (spied), no unexpected `console.error`. Also asserts the lint-like greps from section 8. Automation opportunity: a headless-browser pass (Playwright) that screenshots every route in both modes and themes for human review; propose after phase 9, not part of this scope.
- `npm run lint` is added only if it passes clean (brief).

## 10. Implementation sequence

Each phase ends with a check; do not start the next phase until it passes. Commits at phase boundaries.

1. Scaffold. `npm create vite` (react-ts), add tailwind + postcss, react-router-dom 6, lucide-react, recharts; dev: vitest, jsdom, @testing-library/react. Strict tsconfig (`strict`, `noUncheckedIndexedAccess`). Scripts: `dev`, `build` = `tsc -b && vite build`, `preview`, `test`. `.gitignore` (node_modules, dist). Check: `npm run build` passes on the empty shell.
2. Types and mock foundation. `src/types/*` for every entity in section 5 (including the `Lead` discriminated union and `HttpsUrl`), `lib/time.ts` (`NOW_IST`, `formatIST`, ranges), `format.ts`, `csv.ts`, `prng.ts`. Check: `tsc -b` passes; a unit test formats a known ISO to `07 Dec 2026 16:42:57`.
3. Fixtures and demo switch. All `src/mocks/*.ts`, `Fixtures`, `populated`, `empty`, `DemoDataProvider`, `useFixtures`, `useLocalList`. Check: a fixture test asserts every count in section 5, ping tree ids 1..22, no banned names, Sold-lead invariants, and `empty` has zero rows per data entity.
4. Tokens, theme, primitives. `index.css` variables, tailwind mapping, `ThemeProvider`, all `components/ui/*`, `StatusPill`. Check: a temporary `/__kit` route (deleted before phase 11) renders every primitive in light and dark and is compared with the screenshots.
5. Route registry and shell. `routes.ts`, `router.tsx`, `Shell`, `Header` (Logo, LeadSearch, HelpMenu, ThemeToggle), `Sidebar` (groups, counts, collapse, search), `AccountMenu`, modals (tours, shortcuts), `CommandPalette`, `ToastProvider`, `PageShell`, 404, login, `/` redirect. Check: every route renders a placeholder with the right H1 and tab title; Ctrl/Cmd+K and `?` work; sidebar matches `access.png` pixel layout.
6. Dashboard, Leads, Lead detail, Live Leads, plus `aggregate.ts`. Shared `DataTable`, `FiltersBar`, `ColumnsMenu`, `DateRangePicker`, `EmptyState`, `ExportCsvButton` land here and are reused after. Check: numbers change across Today/7d/30d, Vertical and test toggle; empty mode matches `dashboard.webp` text; header lead search opens detail.
7. Buyers area (Buyers, Campaigns, PL/DNPL, Cap-outs, Exit Offers, Mass pause). Check: modals open and mutate local state only; Mass pause shows IST; counts 19/38/24.
8. Publishers area and Ping Trees (Publishers, Channels, Channel Mapping, Ping Trees list + canvas). Check: counts 17/27/3/22; formatting rules from issue 6.
9. Reports (`ReportPage` + 9 configs). Check: each has date range, filters, cards, table, working Export CSV (download contains the visible rows).
10. Setup and Admin (Labels x6, Integrations, Access, Security log, Redirect Log, Portal access, Account). Check: Access has no 403 banner; Security log shows 120 events in 3 pages of 50/50/20 and loads with skeleton; Redirect Log matches `redirect-log.png` in empty mode.
11. Hardening and docs. Delete `/__kit`; `scripts/smoke.test.tsx`; contrast and keyboard pass in both themes; `README.md` with what it is, `npm install && npm run dev`, `npm run build`, page list, folder structure, demo data switch, and a "Fixed vs. production" section built from section 8; optional `npm run lint` only if clean. Check: the acceptance list below, run in full.

Suggested split if parallelized (agents, one worktree each): after phase 5 lands, phases 6-10 are independent and can run as separate agents because they share only already-finished primitives and fixtures. A human merges and reviews at the phase 11 gate.

## 11. Acceptance checklist

- [ ] `npm install && npm run build` passes (`tsc -b && vite build`) from a clean clone; no TypeScript errors under `strict`.
- [ ] `npm test` passes (smoke + fixtures + formatting).
- [ ] All 33 sidebar routes, plus `/leads/:id`, `/account`, `/login`, and an unknown path, render in `populated` and in `empty` mode with no thrown errors and no console errors.
- [ ] Switching Demo data in the account menu changes every page in place and survives reload (`ls-demo-data`). Theme (`ls-theme`) likewise.
- [ ] No network: in a real browser with the DevTools Network tab (or Playwright request log) on `/dashboard`, `/security-log`, `/leads` and a full click-through, zero requests after the initial document, JS, CSS bundle. No fonts, images, or analytics from other origins. `rg -n "fetch\(|XMLHttpRequest|WebSocket|sendBeacon|axios" src` returns nothing.
- [ ] No env secrets: no `import.meta.env` use other than `BASE_URL`/`MODE`; no `.env` file committed.
- [ ] Title format: every route's `document.title` is exactly `<label> · Lead Science`; `/leads/:id` is `Lead <id…> · Lead Science`; 404 is `Page not found · Lead Science`; first paint already has the title (checked in the smoke test and by viewing the tab).
- [ ] Every H1 equals its sidebar label (including PL/DNPL, Ping Trees, Publisher Performance, Buyer Performance, Lead Reports, Channel Labels).
- [ ] One timezone: every time column header ends with "(IST)", all values go through `formatIST()`, no ET or local-time wording anywhere (including Redirect Log and Mass pause).
- [ ] Filters wording: "Filters" + count badge and "Columns (n hidden)" behave identically on Leads, Buyers, Campaigns, Publishers, Channels, Security log, Redirect Log.
- [ ] Mutating buttons (Save, Add, Mass pause, Create, Try again, Search, Clear, Export CSV, Upload list, Add user, Save rights, Grant portal access) open a mock modal or change local state only; Export CSV downloads a client-side CSV of the visible rows and is disabled when there are none.
- [ ] Dashboard figures change with range, vertical and test toggle; empty text is exactly "No leads in this period. Try a longer range, or turn on Include test leads."
- [ ] Counts match section 5 (buyers 19, campaigns 38, caps 24, publishers 17, channels 27, mappings 3, ping trees 22, labels 3/4/3/4/3/3, security events 120, leads 64).
- [ ] Review issues 1-8 each verified against section 8 evidence (smoke assertion or manual check recorded in the PR description).
- [ ] Light, Dark and System themes all legible; System follows the OS setting live.
- [ ] Ctrl/Cmd+K opens the palette and jumps to any page; `?` opens shortcuts unless typing in a field; Esc closes any dialog or menu.
- [ ] README.md contains the required sections; `.gitignore` covers `node_modules` and `dist`; no license file.

## 12. Risks and open questions

- Pixel parity: the sidebar width conflict (section 0, item 1) and estimated colors are the most likely review comments. Cheap to change because they live in `index.css` and one `Sidebar` constant.
- Recharts adds bundle weight (~100-150 KB gz). Acceptable for an internal mock; swap to SVG only if Shreya objects.
- Seeded fixtures drift if someone reorders PRNG calls. Fixture tests pin counts and a checksum of the Today dashboard figures so accidental changes are visible in review.
- Open: should "Export CSV" keep its initialism casing as in the brief? Assumed yes.
