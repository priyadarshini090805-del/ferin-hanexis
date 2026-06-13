# HaneXes — API Reference

All endpoints live under `/api/` (Next.js App Router). Auth is via session cookie
(set by login or OAuth) or `Authorization: Bearer <jwt>`. The plan's "sample" paths
map to these. Total route handlers: see end.

## Auth
### POST /api/auth/login   (plan: POST /login)
Headers: `x-csrf-token` (GET `/api/auth/csrf-token` first). Body: `{ email, password, rememberMe? }`.
→ sets `accessToken` httpOnly cookie; `{ success, data:{ user, accessToken } }`.

### POST /api/auth/register   (plan: POST /register)
Headers: `x-csrf-token`. Body: `{ firstName, lastName, email, password, confirmPassword }`.
→ creates user (role from `ADMIN_EMAILS`); `{ success, data:{ user } }`.

Also: `POST /api/auth/logout`, `POST /api/auth/refresh`, `GET/DELETE /api/auth/sessions`,
`POST /api/auth/change-password`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`,
`GET /api/auth/csrf-token`, OAuth via `GET /api/auth/[...nextauth]` + `/api/integrations/*/authorize`.

## Leads
### GET /api/leads   (plan: GET /leads)
Query: `status, tag, search, page, pageSize`. → `{ items, total, page, pageSize, totalPages }`.
### POST /api/leads   (plan: POST /leads)
Body: `{ firstName, lastName, email, company?, phone?, jobTitle? }` → created lead.
### PUT /api/leads/:id   (plan: PUT /leads/:id)
Body: any updatable field → updated lead. Also `GET /api/leads/:id`, `DELETE /api/leads/:id`.
Extras: `POST /api/leads/import` (CSV/XLSX), `GET /api/leads/export` (CSV),
`POST /api/leads/:id/status`, `POST /api/leads/:id/tags`, `GET /api/leads/:id/activities`.

## AI
### POST /api/ai/generate-message   (plan: POST /ai/generate-message)
Body: `{ leadId, messageType, tone, length, productName, valueProposition, industry? }`.
→ `{ message, tokensUsed, warnings[] }` (validated output). `GET` returns usage + history.
### POST /api/ai/generate-content   (plan: POST /ai/generate-content)
Body: `{ type, topic, tone?, save? }` → `{ content, saved? }`.
Extras: `POST /api/content/poster` (SVG poster), `GET/POST /api/ai/prompts` (prompt library).

## Outreach
### POST /api/outreach/send   (plan: POST /outreach/send)
Body: `{ leadId, content?, generate?, messageType?, tone?, length?, productName?, valueProposition? }`.
→ drafts a message into the approval queue (`approvalStatus: PENDING_APPROVAL`).
### GET /api/outreach/history   (plan: GET /outreach/history)
Query: `status, page, pageSize` → `{ items, total, ... }`.
Extra: `POST /api/outreach/:id/approve` (body `{ action: 'approve' | 'reject' }`).

## Other module APIs
Campaigns `/api/campaigns*`, Workflows `/api/workflows*` (+ `/execute`, `/executions`),
Content `/api/content*`, Scheduler `/api/scheduler*`, Conversations `/api/conversations*`
(+ `/generate-suggestions`), Integrations `/api/integrations/*` (authorize/callback/publish/sync),
Webhooks `/api/webhooks/{linkedin,instagram}`, Analytics `/api/analytics/{kpi,funnel,campaigns,export}`,
Activities `/api/activities`, Notifications `/api/notifications`, Users (admin) `/api/users`,
Settings `/api/settings`, Cron `/api/cron/{process-scheduled,poll-gmail}`, Health `/api/health`.

## Conventions
- Success: `{ success: true, message?, data }`. Error: `{ success: false, error }` with HTTP status.
- Ownership: every resource route is scoped to the authenticated user's id.
- Rate limiting: AI endpoint is DB-backed limited; auth has brute-force lockout.
