# Brief: LeadScience admin UI replica (frontend only)

Owner: Shreya Sharma (shreyaprocoded). Built by Nori.

## Hard constraints
- UI ONLY. No backend, no API calls, no network fetches, no env secrets. All data comes from static, typed mock fixtures in `src/mocks/`.
- This is a brand new repo. Do not reference or modify any other repo.
- Every page must be able to show both a populated state and an empty state (add a small "Demo data: Populated / Empty" switch in the account menu or header that flips all fixtures to empty, persisted in localStorage).
- Mutating buttons (Save, Add, Mass pause, Create, Try again, Search, Clear, Export CSV etc.) open mock modals / act on local React state only. Export CSV may generate a client-side CSV download from the mock rows.

## Stack
React 18 + TypeScript (strict) + Vite + Tailwind CSS + React Router v6. Light / Dark / System theme (class strategy, persisted in localStorage). A small chart library is OK (recharts) or hand-rolled SVG. lucide-react for icons. No UI kit beyond that. `npm run build` (tsc -b && vite build) must pass; add `npm run lint` only if it passes.

## Visual reference (look at these files)
- docs/reference/dashboard.webp (dashboard, full layout)
- docs/reference/access.png, security-log-loading.png, redirect-log.png, help-menu-security-log.png (help dropdown: "Take a tour · 4 short tours", "Keyboard shortcuts ?"), account-menu.png (email, "Admin · Zappian Media", My account, Light/Dark/System segmented control, Sign out)
- docs/reference/ui-review-2026-12-07.md (pages, counts, issues)

Look: off-white page background (#f4f3ef-ish), white rounded cards with thin borders, small 13px type, dark green primary buttons (#14532d-ish / emerald-800), red pill "denied", grey pill "ok". Sidebar ~150px wide, white-ish, active item has white rounded background.

## Layout
- Top header: phone-icon "Lead Science" logo | vertical divider | "ZAPPIAN" wordmark (blue, with an orange A-like accent; recreate with text/SVG). Right side: "Lead ID ▾" dropdown (Lead ID / Email / Phone) + "Search lead id" box (searching opens a mock lead detail drawer/route /leads/:id if found in fixtures, else "No lead found"), Help (?) menu (Take a tour -> modal listing 4 tours; Keyboard shortcuts -> modal; "?" key opens it), theme toggle (sun/moon).
- Left sidebar: search box with "Ctrl K" hint (Ctrl/Cmd+K opens a command palette that jumps to any page), collapse button. Sections:
  - Dashboard (/dashboard), Leads (/leads), Live Leads (/live-leads)
  - Buyers: Buyers (/buyers), Campaigns (/campaigns), PL/DNPL (/pldnpl), Cap-outs (/cap-outs), Exit Offers (/exit-offers), Mass pause (/mass-pause)
  - Publishers: Publishers (/publisher), Channels (/channel), Channel Mapping (/channel-mapping)
  - Distribution: Ping Trees (/ping-tree)
  - Reports: "All reports 9" collapsible: Publisher Performance (/pub-report), Buyer Performance (/buyer-report), Reject Reasons (/buyer-report/reject-reasons), Response Times (/buyer-report/response-times), Lead Reports (/lead-reports), State Report (/state-report), Post Errors (/post-errors), Filter Reasons (/filter-reasons), Exit Offer Report (/exit-offers/report)
  - Setup: "Labels and tags 6" collapsible: Buyer Labels (/labels/buyer-labels), Buyer Tags (/labels/buyer-tags), Campaign Tags (/labels/campaign-tags), Channel Labels (/labels/channel-labels), Publisher Labels (/labels/publisher-labels), Publisher Tags (/labels/publisher-tags); Integrations (/integrations)
  - Admin: Access (/access), Security log (/security-log), Redirect Log (/logs/redirect)
  - Bottom: Portal access (/portal-access), account button "S Shreya · Zappian Media ▾" opening the account menu (also has "My account" -> /account mock page, Sign out -> mock /login page with "Sign in with Google" and "Use email and password" that just navigates back to /dashboard).
- `/` redirects to /dashboard. Unknown routes -> friendly 404 inside the shell.
- Browser tab title on every page: "<Page title> · Lead Science" (fixes review issue 2).

## Pages (content)
- Dashboard: title "Dashboard (i)", date range tabs Today / Last 7 Days / Last 30 Days / Custom (custom = two date inputs), Vertical select (All verticals, Personal Loans, Debt Relief, Auto Insurance, Payday), Include test leads toggle, "Last refreshed: HH:MM:SS IST" + "Days are counted in India time (IST)". 12 stat cards with "Previous day: x": Received, Sold, Sell-through, Accept rate, Redirect sales, Redirect opened, Redirect %, Revenue, Avg sold price, EPL, Publisher payout, Admin margin. Cards link to Publisher Performance. "Revenue and received over time" dual-axis chart. Tables: Top campaigns (Campaign, Buyer, Received, Sold, Sell-through, Revenue↓, EPL, Publisher payout, Admin margin), Top buyers (Buyer, Posts, Accepted, Rejected, Errors, Accept rate, Revenue↓, Publisher payout, Admin margin, Cap usage), Top publishers (Publisher, Received, Sold, Sell-through, Revenue, Payout, Margin), and a "Last hour health" card. Numbers must change with the date range / vertical / test toggle (derive from fixtures). Empty-state text exactly like the screenshot ("No leads in this period. Try a longer range, or turn on Include test leads.").
- Leads: filters + table (Lead ID, Received (IST), Vertical, Publisher, Channel, Status [Sold/Filtered/Rejected/Error], Campaign, Sold to, Price, Payout). ~11+ leads with real campaign/buyer names for Sold rows (fix review issue 3). Row click -> lead detail page /leads/:id with tabs (Summary, Posts, Postback & pixel log, Timeline).
- Live Leads: "Refreshes every 30s" indicator with countdown, table, pause/resume toggle.
- Buyers (19), Campaigns (38, with Mass pause and Add buttons), PL/DNPL (lists, upload modal), Cap-outs (Live / History / Summary tabs, 24 caps with progress bars), Exit Offers, Mass pause (create pause modal, list active/scheduled pauses), Publishers (17), Channels (27; normalize marketing method values and https URLs), Channel Mapping (3), Ping Trees (22 trees, All/Redirect/Silent filter, list + a simple node/canvas view per tree using SVG/flex boxes, sequential IDs).
- Use realistic but clearly fake names (no "PLACEHOLDER" / "QA – Mock Buyer" names; fixes review issue 7).
- Filters button wording consistent everywhere: "Filters" plus a count badge of active filters, plus a "Columns (n hidden)" control where columns are hideable (fixes issue 8).
- Reports: each has date range, filters, summary cards where sensible, a table, and Export CSV.
- Labels and tags pages: table of name/color/usage count with Add/Edit/Delete modals (counts 3/4/3/4/3/3).
- Integrations: CRS and RRDB Live cards with status (OFF/STUB toggles, mock), call log table.
- Access: render a WORKING mock access manager (Users tab and Roles tab, add user, assign role, module rights matrix) instead of the 403 banner (fixes issue 1); keep an "Access history" tab.
- Security log: description text, filters (Date range, Actor user ID, Actor type, Result, Action, Module, Entity type, Entity ID, IP address, Search, Clear), "N events" count, table (When (IST), Actor, Action w/ code, Module, Entity, Result pill, IP, Details), paginated (50/page), ~120 generated mock events. Load instantly with a short skeleton (fixes issue 2).
- Redirect Log: filters (Date range, Publisher, Channel, Buyer, Campaign, Lead ID, Result), 7 summary cards (Opens, Redirected, Repeat, Suspect, Expired, Inactive, No lead), "Redirect % of sales in the range" 3 cards, table (Click time (IST), Lead, Publisher, Channel, Buyer, Campaign, Result, Seconds from sale, IP, User agent, Referrer, Buyer URL).
- Portal access: User ID + Owner email form, mock submit with success toast.

## Fix the review inconsistencies
- Page H1 titles exactly equal sidebar labels (PL/DNPL, Ping Trees, Publisher Performance, Buyer Performance, Lead Reports, Channel Labels...).
- ONE timezone everywhere: IST, with a column suffix "(IST)" and a shared `formatIST()` helper. Mass pause also IST.
- Consistent capitalization: sentence case for buttons, title case only where the sidebar uses it.

## Repo deliverables
- README.md: what this is (UI-only mock of LeadScience admin, no backend, static fixtures), `npm install && npm run dev`, `npm run build`, page list, folder structure, how to switch demo data empty/populated, and a "Fixed vs. production" section listing the review issues fixed.
- .gitignore (node_modules, dist), MIT-free (no license file needed; private).
- Code structure: src/app (router, layout), src/components (ui primitives: Button, Card, Table, Modal, Drawer, Select, Toggle, Tabs, Badge, StatCard, FiltersBar, DateRangePicker, EmptyState, Toast, CommandPalette), src/pages/<area>/..., src/mocks/<entity>.ts with types in src/types.
