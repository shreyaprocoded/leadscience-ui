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

## Scope addition (7 Dec 2026, from Shreya): "Engines" sidebar section
UI-only with static mock data. ML models are shown as UI only (model cards, configs, mock predictions, metrics, training runs). No real model calls, no backend, no network. New sidebar section "Engines" (place it after Distribution, before Reports). The user may add a 6th engine later, so make the section data-driven (adding an engine = one route entry + one page).
1. Lead Acquisition Engine (/engines/acquisition): where leads come from, by source type: Form fill, Media buying, Web scrapers. Source-type breakdown cards, a trend chart (stacked by type), a table of sources (Source, Type, Leads, Sold, Revenue, Quality score), and per-source drill-down (/engines/acquisition/:sourceId or a drawer) with that source's trend, recent leads and quality breakdown.
2. Lead Intelligence Engine (/engines/intelligence): AI summary panel labelled exactly "Powered by Qwen 38B", that summarizes leads data: mock generated summary paragraph, key insights list, a Regenerate button (mock loading ~1.5s then a canned alternative result, cycling through several canned summaries), and Date range + Vertical filters that change which canned summary/inputs are shown. Show the input stats the summary is based on.
3. Buyer Matching & Ranking Engine (/engines/buyer-matching): Tabs.
   - Matching tab, "XGBoost + LightGBM": two model cards with mock AUC / precision / recall / version / trained-at, an ensemble weight, a feature importance horizontal bar chart, and a table of match scores per lead-buyer pair (Lead, Buyer, XGBoost score, LightGBM score, Ensemble score, Match yes/no threshold).
   - Ranking tab, "XGBoost + LambdaMART": choose a lead -> ranked buyer list with scores and rank; NDCG@5 / NDCG@10 / MAP metrics; model comparison table (XGBoost ranker vs LambdaMART vs baseline).
4. RedirectMax Engine (/engines/redirectmax): overview (cards: redirects, redirect rate, revenue, top strategy, a small chart) plus a "Strategy Library" section listing at least 6 strategies RMX1, RMX2, RMX3, ... each with code, name, description, rules/steps, when to use, status (Active/Testing/Paused/Draft) and performance stats (uses, redirect %, EPC, revenue). Strategy detail view (/engines/redirectmax/strategies/:code) and a "New strategy" modal that adds to local state (auto-assigns next RMX code).
5. Offer Feedback Engine (/engines/offer-feedback): records offer responses (Yes/No + reason). Feedback log table (When (IST), Lead, Offer, Buyer, Response, Reason, Notes) with filters (date, offer, response, reason), a reason breakdown chart (yes reasons vs no reasons), a "Record feedback" modal (local state). ML section: "Offer response model" trained on the responses: training runs table (Run, Started (IST), Rows, Accuracy, AUC, F1, Status), current accuracy, a Train/Retrain button with mock progress bar that appends a new run with slightly different metrics, and a "Predict" form (offer, vertical, buyer, state...) that returns a mock yes-probability.
All Engines pages follow the existing design system, have empty states with the Populated/Empty switch, titles = sidebar labels, IST times, and appear in the Ctrl K palette.

## CORRECTION (7 Dec 2026, 5:25 PM IST, from Shreya) — overrides earlier sections
"Jo sab pehle ka hai usko waisa hi rakhna hai, bas inn sab ko add karna hai." Keep the existing LeadScience UI EXACTLY as it is in production today. The ONLY change versus production is ADDING the new "Engines" section and its 5 pages.
- REVERT every "fix the review inconsistencies" change. Do NOT fix anything from the review's "Notable issues". Reproduce production as observed:
  - Page H1/titles as observed in production, not the sidebar label: PL/DNPL page heading "PL / DNPL"; Ping Trees heading "Pingtree"; Publisher Performance heading "Publisher analytics" (tab/breadcrumb "Pub-Reports"); Buyer Performance heading "Client analytics"; Lead Reports heading "Lead details"; Channel Labels heading "Channel Label"; Redirect Log heading "Redirect log" (sidebar keeps "Redirect Log"); others match screenshots.
  - Browser tab title: "<Page> · Lead Science" as production shows (e.g. "Dashboard · Lead Science"), except Security log whose tab title is just "Lead Science".
  - Time zones as observed: Dashboard, reports and Security log use IST; Leads and Redirect log use ET (e.g. "Click time (ET)", description "Days and times are US Eastern (ET), both dates included, at most 93 days."); Mass pause uses "your local time".
  - Filters button wording as observed: "Filters · 2 hidden" on Buyers, "Filters · 7 hidden" on Campaigns, just "Filters 2" on Channels.
  - Access page: show the red banner exactly like docs/reference/access.png ("Only a signed-in Admin with an active Admin access record can change access. If you were just changed, sign out and in again.", buttons "Try again" and "Create my Admin record", helper text). No working access manager. Buttons only show a mock toast/no-op.
  - Security log: shows "Loading security log…" first (a few seconds, mock delay ~3s is fine) then "701 events" with the table as in the screenshots (use 701 generated events, paginated). Actions/codes like DENIED_ROUTE, LEAD_REPORT_VIEWED, STAFF_CHANGE, modules mod-access-admin, mod-lead-reports, mod-campaigns; actor "17 / user · role-admin".
  - Leads: 11 leads in last 30 days (10 Sold with Campaign and Sold to shown as "—", 1 Filtered).
  - Data as observed: 19 buyers mostly test/PLACEHOLDER names (e.g. "QA – Mock Buyer …", "… (PLACEHOLDER)"), 38 campaigns, 0 PL/DNPL lists, 24 caps none full, 0 exit offers, no mass pauses, 17 publishers incl. "Zappian website (PLACEHOLDER)" and "QA – Mock Buyer …" names, 27 channels with mixed marketing methods web/Email/email/SEO and some URLs without https://, 3 channel mappings, 22 ping trees with skipping IDs (#17-19, #22-23, #25 gaps), labels 3/4/3/4/3/3, Integrations CRS and RRDB Live OFF/STUB with 2 stub call-log entries from 27 Nov, Redirect log 0 opens, Today dashboard all zeros with "No leads in this period…" text.
  - Dashboard Today = all zeros like the screenshot (Redirect % shows "-" and "No previous data"); Last 7/30 Days show the small real-looking numbers derived from the 11 leads.
  - Sidebar order, labels, widths, header, help menu, account menu, layout: identical to screenshots.
- Remove any visible UI that production does not have (e.g. the Populated/Empty switch in the header). Keep an empty-data mode only via URL query `?demo=empty` (documented in the README), not visible in the UI.
- Engines section is the only addition: sidebar group "Engines" (after Distribution, before Reports) with the 5 pages from the scope addition. Engines pages may use their own richer mock data and IST.
- README "Fixed vs production" section must be replaced by "Differences from production: only the Engines section was added".

## More product context (7 Dec 2026, 5:27 PM IST, from Shreya) — Engines only, still UI-only mock
Product: a lead distribution system that takes leads from different platforms and redirects them to the best-matching buyers. Lead info is complex, so it must be summarized so every main point is covered and nothing is missed; the summary is used to route to best-match buyers; RedirectMax is a set of strategies (RMX1..RMX6) with a decision model choosing the strategy so the buyer's offer acceptance is "yes"; outcomes are recorded and used to retrain; strategy selection becomes dynamic per decision.
Add/extend:
6. Engines overview / Pipeline (/engines, sidebar first item in Engines: "Overview"): end-to-end flow diagram (SVG/flex boxes with arrows): Acquisition (Form fill, Media buying, Scrapers) -> Lead Intelligence (structured summary that covers every field) -> Buyer Matching & Ranking -> RedirectMax strategy selection (RMX1..RMX6) -> Buyer -> Offer accepted Yes/No -> Feedback store -> Model retraining (loop arrow back to Matching/RedirectMax). Each node clickable to its engine page, with small mock KPI under each node.
- Lead Intelligence: show the structured summary as a checklist of ALL lead fields (e.g. name present, gender, age, state, debt amount, debt type, homeowner, income, employment, credit band, contact consent, TCPA, phone valid, email valid, source, vertical...) each with value + covered tick, plus "Coverage 94%" style metric, alongside the short text summary "Powered by Qwen 38B".
- Buyer Matching & Ranking, Ranking tab: "Progressive re-ranking" demo: a lead's fields are added one at a time (Female -> 35 yrs -> $25,000 debt -> Owns a house -> ...), with Step / Play / Reset buttons; after each step the ranked buyer list re-orders (animated) and shows score deltas and rank change arrows. Mock precomputed scores per step.
- RedirectMax: strategies exactly RMX1-RMX6 in the Strategy Library (New strategy modal may add RMX7+ locally). Add a "Strategy decision model" panel: contextual bandit (Thompson sampling) — pick a lead (or use current), show per-strategy selection probabilities RMX1-6 (bar chart), the chosen strategy, expected acceptance probability, posterior Beta(a,b) per strategy, and an "Auto / dynamic mode" toggle (local state) plus "Manual: pick strategy" when off.
- Offer Feedback: each feedback record stores lead features (key fields), buyer, strategy chosen (RMX#), selection probability, outcome Yes/No and reason. Add a "Training dataset" tab/view (feature columns + label, row count, class balance, export CSV client-side) and the Retrain button (mock progress, appends training run).

## Product context — the WHY (7 Dec 2026, 5:28 PM IST, from Shreya). Put this in the plan.
LeadScience is a lead distribution system. Leads come in from different platforms (form fills, media buying, web scrapers) and are directed to buyers. Lead information is complex, so it is summarized so that every main point is covered and nothing is missed (structured LLM summary: a fixed field schema where each field is filled or marked missing, plus a short readable summary). The summarized lead is routed to the buyers that are the best match: LightGBM/XGBoost predict acceptance per lead-buyer pair (matching) and LambdaMART/XGBoost rank buyers; as each field of the lead is parsed (Female -> 35 yrs -> $25,000 debt -> owns a house ...), buyers are re-scored and the priority list re-orders. RedirectMax is not a product but a set of strategies (RMX1..RMX6); a decision model (contextual bandit, Thompson sampling / LinUCB) picks the strategy per lead+buyer so that the buyer's offer acceptance is "yes". Every decision's outcome is recorded (lead features, buyer, strategy chosen, selection probability, outcome yes/no, reason) in a feedback store and used to retrain the ranking models and the bandit, so strategy selection changes dynamically for every decision. Jev (team policy bot) stays as guardrails/policy checks; models do the numeric decisions.

## SAME APP, SAME DESIGN (critical, from Shreya: "ussi me change karna hai, alag se nhi banana hai kuch")
- The new features are built INSIDE this same LeadScience replica: same app shell, same sidebar, header, cards, tables, buttons, filter bars, colors, fonts, spacing, empty-state text style as the real site (https://leadscience.zappian.in; screenshots in docs/reference). Reuse the existing shared components only; no new visual language, no gradients, no separate "product" look, no hero banners. Charts use the same muted palette as the dashboard chart.
- Cross-link from related existing pages with minimal, native-looking additions (a small text link or secondary button only; do not otherwise change those pages):
  - Redirect Log page -> "Strategy library" link to /engines/redirectmax#strategy-library.
  - Lead detail view (/leads/:id) -> "Lead Intelligence summary" link/tab to /engines/intelligence?lead=<id>.
  - Exit Offers and Buyers pages -> "Offer feedback" link to /engines/offer-feedback.
  - Buyers page -> "Matching & ranking" link to /engines/buyer-matching.
  - Publishers/Channels -> "Lead acquisition" link to /engines/acquisition.
  These links are the only permitted changes to existing pages besides reverting to production fidelity.
