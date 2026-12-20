# Tripwire — Backend API Contract

This document describes every endpoint the frontend expects from the Go backend.
The frontend currently resolves all data from `src/data/mockDashboard.ts` via
`src/services/api.ts` — replace those mocks with real HTTP calls against the
endpoints below.

## Conventions

- **Base path:** `/api/v1`
- **Content type:** `application/json` for all requests and responses
- **Dates:** ISO-8601 strings. `YYYY-MM-DD` for date-only fields, full
  timestamps (e.g. `2025-12-13T09:24:00Z`) for `detectedAt`.
- **IDs:** opaque strings (`d-1`, `f-104`, `tw-1`, `dc-1`, `dbt-1`). The backend
  may choose its own ID scheme; the frontend treats them as opaque.
- **Errors:** the frontend does not currently inspect error bodies. Return a
  sensible status code (`400` validation, `404` not found, `500` server error)
  with a JSON body like `{"error": "human readable message"}`.

## Enums

| Type | Values |
|---|---|
| `HealthStatus` | `Healthy`, `Watch`, `At Risk`, `Broken`, `Critical` |
| `LifecycleStatus` | `Active`, `Proposed`, `Under Review`, `Superseded`, `Reversed` |
| `FindingStatus` | `New`, `Acknowledged`, `Snoozed`, `Resolved` |
| `Severity` | `Critical`, `High`, `Medium`, `Low` |
| `TripwireStatus` | `Monitoring`, `Fired`, `Paused`, `Resolved` |
| `DataSource` | `Jira`, `Confluence`, `GitHub`, `Manual` |
| `Confidence` | `High`, `Medium`, `Low` |
| `AssumptionStatus` | `Valid`, `Invalidated`, `Unverified` |
| `EvidenceType` | `jira`, `confluence`, `commit`, `finding` |
| `HistoryType` | `health`, `review`, `update`, `finding`, `discovery` |
| `ActivityType` | `tripwire`, `finding`, `decision`, `discovery` |
| `DiscoveryStatus` | `Pending`, `Confirmed`, `Dismissed` |
| `DebtCategory` | `overdue-review`, `no-owner`, `invalidated-assumption`, `unresolved-finding`, `unmonitored` |
| `ConditionType` | `jira-overdue`, `bug-threshold`, `jira-blocked`, `scope-change`, `review-date`, `confluence-check`, `metric-threshold` |

---

## Shared JSON shapes

### `Decision`

```json
{
  "id": "d-1",
  "title": "MTN integration before launch",
  "reference": "NXP-12",
  "owner": "Amara Osei",
  "ownerRole": "Engineering Lead",
  "lifecycle": "Active",
  "health": "At Risk",
  "healthScore": 58,
  "createdAt": "2025-11-02",
  "lastReviewed": "2025-12-01",
  "nextReview": "2025-12-24",
  "project": "Payments",
  "whatDecided": "Integrate MTN Mobile Money as the primary payment rail for the first public release, targeting Ghana and Ivory Coast.",
  "whyDecided": "MTN covers ~62% of the target market and offers the most mature disbursement API in the region. Launch timing depends on it.",
  "alternatives": ["Launch with bank transfer only", "Use a single aggregator (e.g. Flutterwave) for all providers"],
  "rejected": [
    { "option": "Bank transfer only", "reason": "Conversion data shows mobile money drives 4× higher completion in target markets." }
  ],
  "assumptions": [
    {
      "id": "a-1",
      "statement": "MTN integration completes before launch",
      "confidence": "High",
      "status": "Invalidated",
      "description": "Integration epic slipped two sprints."
    }
  ],
  "tripwires": [ /* Tripwire[] — see shape below */ ],
  "evidence": [
    { "type": "jira", "label": "NXP-12", "detail": "MTN integration epic" },
    { "type": "confluence", "label": "Launch strategy v3", "detail": "Decision record page" }
  ],
  "findings": [ /* Finding[] — see shape below */ ],
  "history": [
    { "date": "2025-12-14", "type": "finding", "label": "Tripwire fired", "detail": "MTN delivery deadline missed" }
  ]
}
```

Field notes:

- `reference` — human-facing ticket key (e.g. `NXP-12`); may equal the first
  `jiraRefs` entry on creation.
- `healthScore` — integer 0–100 driving `health`.
- `assumptions[].description` is optional.
- `alternatives`, `rejected`, `evidence`, `findings`, `history` may be empty
  arrays. `tripwires` may be empty.
- `decisions[].findings` can be `[]` even when findings exist elsewhere — the
  frontend links findings to decisions via `finding.decisionId`, not via
  `decision.findings`.

### `Tripwire`

```json
{
  "id": "tw-1",
  "name": "MTN delivery deadline",
  "description": "Monitors whether the MTN integration Jira epic stays on schedule before launch.",
  "decisionId": "d-1",
  "decisionTitle": "MTN integration before launch",
  "conditionType": "jira-overdue",
  "conditionSummary": "Jira issue NXP-12 becomes overdue",
  "dataSource": "Jira",
  "lastChecked": "12 min ago",
  "lastResult": "Deadline missed — fired",
  "status": "Fired"
}
```

- `decisionTitle` is denormalized — the backend must populate it (join on
  `decisionId`).
- `lastChecked` is a **display string** ("12 min ago", "just now"). The backend
  may return a human-readable relative string or an ISO timestamp the frontend
  formats — currently the frontend renders it verbatim, so a relative string is
  safest.
- `lastResult` is a free-text summary of the most recent evaluation.
- `conditionType` must be one of the `ConditionType` enum values above.

### `Finding`

```json
{
  "id": "f-104",
  "title": "Duplicate transaction risk in retry handler",
  "description": "Idempotency gap allows a retried authorisation to create a second ledger entry.",
  "decisionId": "d-2",
  "decisionTitle": "Transaction retry strategy",
  "severity": "Critical",
  "status": "Acknowledged",
  "detectedAt": "2025-12-13T09:24:00Z",
  "whatHappened": "PAY-441 postmortem identified that webhook retries bypass the idempotency-key check when the provider does not echo the key.",
  "whyItMatters": "This directly invalidates the core assumption behind the retry strategy — retries can produce duplicate charges.",
  "evidence": [
    { "type": "jira", "label": "PAY-441", "detail": "Duplicate charge incident postmortem" },
    { "type": "commit", "label": "a3f9c21", "detail": "Webhook handler change introducing the gap" }
  ],
  "detectionMethod": "Tripwire TW-7 threshold crossed + manual review of PAY-441",
  "recommendation": "Add idempotency enforcement at the ledger-write layer and re-review the retry decision within 7 days.",
  "aiExplanation": "Generated summary: the finding suggests the retry design assumed provider idempotency that does not hold under webhook retries."
}
```

- `decisionTitle` is denormalized (join on `decisionId`).
- `aiExplanation` is **optional** — omit or send `null` when unavailable.
- `detectedAt` is a full ISO timestamp (frontend renders with `toLocaleString`).

### `DiscoveryCandidate`

```json
{
  "id": "dc-1",
  "statement": "We will use MTN as the primary payment provider for the first release.",
  "source": "NXP-12 description and comments",
  "sourceType": "jira",
  "rationale": "Extracted from epic description: \"MTN first because of market coverage; Airtel follows in wave 2.\"",
  "owner": "Amara Osei",
  "confidence": "High",
  "suggestedAssumptions": ["MTN certification completes before launch", "Airtel integration is not required for GA"],
  "status": "Pending"
}
```

- `sourceType` is `jira` or `confluence` only.
- `suggestedAssumptions` may be an empty array.
- `status` starts as `Pending`; user actions move it to `Confirmed` or
  `Dismissed` via PATCH (below).

### `DebtItem`

```json
{
  "id": "dbt-1",
  "decisionTitle": "Payout cutoff times",
  "decisionReference": "NXP-37",
  "category": "overdue-review",
  "detail": "Review was due 2025-12-01; no activity since.",
  "severity": "High",
  "ageDays": 14
}
```

- `category` must be one of the `DebtCategory` enum values.
- `ageDays` is an integer.

### `ActivityEvent`

```json
{
  "id": "act-1",
  "type": "tripwire",
  "title": "Tripwire fired",
  "description": "MTN integration deadline missed",
  "timestamp": "12 min ago",
  "href": "/decisions/d-1"
}
```

- `type` is one of `tripwire`, `finding`, `decision`, `discovery`.
- `timestamp` is a display string rendered verbatim.
- `href` is optional; when present it is an in-app route like
  `/decisions/d-1` or `/findings/f-104`.

### `MetricCardData` / `DashboardOverview`

```json
{
  "metrics": [
    { "key": "total", "label": "Total Decisions", "value": 24, "supporting": "Registered decisions", "icon": "scale", "href": "/decisions" },
    { "key": "risk", "label": "At Risk", "value": 5, "supporting": "Require attention", "icon": "alert", "href": "/decisions?health=At%20Risk" },
    { "key": "tripwires", "label": "Active Tripwires", "value": 18, "supporting": "Currently monitoring", "icon": "zap", "href": "/tripwires" },
    { "key": "findings", "label": "Open Findings", "value": 7, "supporting": "Awaiting review", "icon": "scan", "href": "/findings" }
  ],
  "healthBreakdown": [
    { "status": "Healthy", "count": 12 },
    { "status": "Watch", "count": 5 },
    { "status": "At Risk", "count": 5 },
    { "status": "Broken", "count": 2 }
  ],
  "healthTotal": 24,
  "activity": [ /* ActivityEvent[] */ ],
  "criticalDecisions": [ /* Decision[] — currently the 3 worst-health decisions */ ],
  "workspaceHealth": 72,
  "workspaceHealthLabel": "Needs attention",
  "decisions": [ /* Decision[] — full list */ ],
  "tripwires": [ /* Tripwire[] */ ],
  "findings": [ /* Finding[] */ ],
  "discovery": [ /* DiscoveryCandidate[] */ ],
  "debt": [ /* DebtItem[] */ ],
  "debtTrend": [
    { "label": "Jul", "value": 3 }, { "label": "Aug", "value": 5 },
    { "label": "Sep", "value": 4 }, { "label": "Oct", "value": 7 },
    { "label": "Nov", "value": 6 }, { "label": "Dec", "value": 9 }
  ]
}
```

- `icon` is one of `scale`, `alert`, `zap`, `scan` (frontend maps to icons).
- `healthBreakdown` only includes statuses with count > 0.
- `healthTotal` = sum of `healthBreakdown[].count` = total decisions.
- `workspaceHealth` is 0–100; `workspaceHealthLabel` is free text
  (e.g. `Needs attention`, `Healthy`).
- `criticalDecisions` is a **subset** of `decisions` (frontend dedupes by id,
  typically the 3 lowest-health / most-critical).
- `debtTrend` is monthly buckets, oldest → newest.

---

## Endpoints

### 1. `GET /api/v1/dashboard/overview`

Returns the full dashboard payload. The frontend calls this **once on app load**
alongside the list endpoints below (see note on redundancy at the end).

**Response `200`:** `DashboardOverview` (shape above).

---

### 2. `GET /api/v1/decisions`

List all decisions. Used by the Decisions page, the "register decision" and
"create tripwire" pickers, the sidebar, and the header search.

**Query params:** none currently. (Frontend filters client-side; the Decisions
page supports `?health=` via URL but filters locally.)

**Response `200`:** `Decision[]` — array of the full `Decision` shape, each with
its nested `tripwires`, `assumptions`, `evidence`, `findings`, `history`.

---

### 3. `GET /api/v1/decisions/:id`

Single decision detail. The frontend currently finds decisions in the list, but
`api.getDecision(id)` exists for the detail page — `:id` may be either the
internal `id` (`d-1`) or the `reference` (`NXP-12`); the mock matches both.

**Response `200`:** `Decision` object.
**Response `404`:** `{"error": "decision not found"}`

---

### 4. `POST /api/v1/decisions`

Register a new decision (the "Register a decision" modal).

**Request body:**

```json
{
  "title": "Use MongoDB for transaction records",
  "whatDecided": "Store all transaction records in MongoDB Atlas with a 7-year retention policy.",
  "rationale": "Document model fits heterogeneous payment-provider payloads.",
  "owner": "Sara Lindqvist",
  "lifecycle": "Active",
  "reviewDate": "2026-03-01",
  "jiraRefs": ["NXP-09", "PAY-441"],
  "confluenceRefs": ["Data architecture RFC"],
  "assumptions": [
    {
      "statement": "Replica lag stays under 5s at peak",
      "confidence": "High",
      "description": "Optional context"
    }
  ]
}
```

Field notes:
- `title`, `whatDecided`, `owner`, `reviewDate` are **required** (frontend
  validates before submit).
- `rationale` may be an empty string.
- `lifecycle` ∈ `LifecycleStatus`.
- `jiraRefs` / `confluenceRefs` are arrays of strings (comma-separated input is
  split client-side).
- `assumptions[].description` is optional; empty assumptions are filtered out
  client-side.
- `confidence` ∈ `High | Medium | Low`.

**Response `201`:** the created `Decision` object. Expected server-populated
defaults (matching current mock behaviour):

- `health: "Healthy"`, `healthScore: 100`
- `createdAt` / `lastReviewed`: today's date (`YYYY-MM-DD`)
- `nextReview`: the submitted `reviewDate`
- `ownerRole`: e.g. `"Engineering Lead"` (may be looked up or defaulted)
- `project`: e.g. `"General"` (may be inferred or defaulted)
- `reference`: first `jiraRefs` entry, else a generated `DEC-N`
- `alternatives: []`, `rejected: []`, `tripwires: []`, `findings: []`
- each assumption gets `status: "Unverified"` and a generated `id`
- `evidence` contains one `{type:"jira", label, detail:"Linked Jira issue"}`
  per `jiraRefs` entry
- `history` contains `{date: today, type:"discovery", label:"Decision
  registered", detail:"Registered via TRIPWIRE"}`

---

### 5. `GET /api/v1/tripwires`

List all tripwires.

**Response `200`:** `Tripwire[]`.

---

### 6. `POST /api/v1/tripwires`

Create a tripwire (the 4-step "Create tripwire" modal).

**Request body:**

```json
{
  "decisionId": "d-1",
  "name": "MTN delivery deadline",
  "description": "Monitors whether the MTN integration Jira epic stays on schedule before launch.",
  "conditionType": "jira-overdue",
  "conditionSummary": "Jira issue NXP-12 becomes overdue",
  "dataSource": "Jira"
}
```

Field notes:
- `conditionType` ∈ `ConditionType` enum (see table above — note
  `metric-threshold` exists in mock data but is not selectable in the UI yet).
- `conditionSummary` is a human-readable description of the configured rule.
  For `bug-threshold` the frontend builds it as `"Unresolved bugs exceed {N}"`.
- `dataSource` ∈ `DataSource`, derived from the condition type:
  `jira-overdue`/`bug-threshold`/`jira-blocked`/`scope-change` → `Jira`,
  `confluence-check` → `Confluence`, `review-date` → `Manual`.
- `description` falls back to the condition's default description when empty.

**Response `201`:** the created `Tripwire` object. Server-populated fields:

- `decisionTitle`: resolved from `decisionId`
- `status: "Monitoring"`
- `lastChecked: "just now"`
- `lastResult: "Awaiting first check"`

---

### 7. `GET /api/v1/findings`

List all findings.

**Response `200`:** `Finding[]`.

---

### 8. `PATCH /api/v1/findings/:id/status`

Update a finding's status (Acknowledge / Snooze / Resolve buttons on the
finding detail page). The exact route is not yet defined in `api.ts` — this is
the suggested contract.

**Request body:**

```json
{ "status": "Acknowledged" }
```

`status` ∈ `Acknowledged | Snoozed | Resolved` (the UI never sends `New`).

**Response `200`:** the updated `Finding` object.
**Response `404`:** `{"error": "finding not found"}`

*(Alternative acceptable shape: `PUT /api/v1/findings/:id` with the full
Finding body, or `POST /api/v1/findings/:id/acknowledge|snooze|resolve` — pick
one and I'll wire the frontend to it.)*

---

### 9. `GET /api/v1/discovery`

List discovery candidates (potential decisions mined from Jira/Confluence).

**Response `200`:** `DiscoveryCandidate[]`.

---

### 10. `PATCH /api/v1/discovery/:id/status`

Confirm or dismiss a discovery candidate. Suggested contract (not yet wired in
`api.ts`).

**Request body:**

```json
{ "status": "Confirmed" }
```

`status` ∈ `Confirmed | Dismissed`. (`Pending` is the initial state; the UI
never sends it back.)

**Response `200`:** the updated `DiscoveryCandidate` object (or `204 No
Content` — frontend ignores the body).
**Response `404`:** `{"error": "candidate not found"}`

*("Confirm as Decision" currently only flips the status; if you want it to also
create a `Decision` from the candidate, a `POST /api/v1/decisions` with a
pre-filled payload works with the existing contract.)*

---

### 11. `GET /api/v1/decision-debt`

Optional dedicated endpoint for the Decision Debt page. The frontend
currently reads `overview.debt` instead — implementing this endpoint is only
needed if you want to split the payload. If implemented:

**Response `200`:** `DebtItem[]` (optionally wrapped, e.g.
`{"items": [...], "trend": [{"label":"Jul","value":3}, ...]}`).

---

## Notes on redundancy

`GET /dashboard/overview` returns the full `decisions`, `tripwires`, `findings`,
`discovery`, `debt` arrays **in addition to** the aggregate fields. The frontend
store currently fetches overview + all list endpoints in parallel. Two options
for the backend:

1. **Keep it simple:** have overview return everything; the frontend can later
   drop the redundant list calls.
2. **Split it:** overview returns only aggregates (`metrics`,
   `healthBreakdown`, `activity`, `criticalDecisions`, `workspaceHealth`,
   `debtTrend`), and the list endpoints serve the arrays. In that case the
   frontend needs a small change so `overview.decisions` etc. arenclear't required —
   or the backend can keep returning them anyway; extra fields are harmless.

Safest: return the complete `DashboardOverview` as documented; the frontend
will work unchanged.
