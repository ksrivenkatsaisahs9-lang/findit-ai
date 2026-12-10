# FindIt AI — The Lost & Found Detective

**Tagline:** *Lost something? Let AI find it.*

FindIt AI is an intelligent Lost & Found platform that automatically matches lost and found items using descriptions, categories, locations, timestamps, and visual color signatures — then verifies ownership, notifies users, and tracks recovery through a 4-agent workflow.

---

## Problem Statement

Traditional lost-and-found boards are passive, unsearchable lists where owners and finders rarely connect. Valuable items sit unclaimed because:
- Descriptions vary in wording (e.g., *"MacBook Pro"* vs *"Dark Gray Laptop"*).
- Finders lack a safe way to verify true ownership before handing over an item.
- There is no automated notification or structured recovery tracking pipeline.

## Solution

FindIt AI transforms lost-and-found into an **autonomous detective pipeline**. Whenever a new Lost or Found report is submitted, four specialized agents run automatically to match, verify, notify, and track the item through physical recovery.

---

## Key Features

- **Premium SaaS Landing Page & Command Center Dashboard** in a dark navy & electric blue palette.
- **Lost & Found Reporting Forms** with drag-and-drop image upload, live preview, and automatic RGB color signature extraction.
- **Multi-Signal Automatic Matching** combining text/synonym similarity, category, location zone, timestamp alignment, and image color similarity.
- **Match Confidence Scores** with a transparent 5-signal breakdown.
- **Ownership Verification Questionnaire** generated from hidden finder details and scored automatically.
- **In-App Notification Inbox** with unread badges and direct jump-to-match links.
- **Claim Approval & Recovery Tracker** featuring a 4-step lifecycle (`Under Review` → `Claim Approved` → `Handoff Scheduled` → `Recovered`), 4-digit security handoff codes, and an audit trail.
- **Search & Multi-Facet Filtering** across type, category, status, and keywords.
- **Realistic Demo Data & LocalStorage Persistence** with one-click reset.

---

## Architecture & Tech Stack

- **Frontend:** React 19, Vite 6, Tailwind CSS v4, Lucide React
- **Persistence:** Browser `localStorage` (`findit_ai_state_v1`)
- **Optional Serverless AI Endpoint:** Vercel Serverless Function (`api/ai-match.js`) supporting `OPENAI_API_KEY` for semantic matching and verification question generation, with seamless **Rule-Based Fallback** when offline or unconfigured.

```
src/
├── agents/
│   ├── matchingAgent.js        # Multi-signal + optional AI semantic scoring
│   ├── verificationAgent.js    # Ownership question generation & answer scoring
│   ├── notificationAgent.js    # In-app alert generation
│   ├── recoveryAgent.js        # Claim lifecycle, handoff codes & audit trail
│   └── workflowOrchestrator.js # Automatic 4-agent trigger on new item reports
├── components/
│   ├── LandingPage.jsx
│   ├── Sidebar.jsx
│   ├── DashboardOverview.jsx
│   ├── ItemFeed.jsx
│   ├── ReportForm.jsx
│   ├── MatchesView.jsx
│   ├── MatchDetailModal.jsx
│   ├── NotificationsPanel.jsx
│   ├── RecoveryTracker.jsx
│   └── WorkflowResultModal.jsx
├── data/demoData.js
└── utils/
    ├── imageUtils.js
    └── storage.js
```

---

## Agentic Workflow

Every new Lost or Found report automatically triggers `executeReportingWorkflow`:

1. **Matching Agent (`matchingAgent.js`):** Evaluates the new item against opposite-type open items across 5 weighted signals (Text 40%, Category 20%, Location 20%, Timestamp 10%, Image Color Signature 10%) and optionally refines via `/api/ai-match`.
2. **Verification Agent (`verificationAgent.js`):** Generates 3 targeted ownership questions using hidden finder details (or AI API) and evaluates claimant responses.
3. **Notification Agent (`notificationAgent.js`):** Dispatches high/medium priority alerts to the in-app inbox.
4. **Recovery Agent (`recoveryAgent.js`):** Tracks claim review, issues a `FND-XXXX` handoff code upon approval, and logs every milestone until `Recovered`.

Every match and verification panel clearly labels whether it used **AI-Powered** mode or the **Rule-Based Fallback** engine.

---

## Running Locally & Deploying to Vercel

```bash
npm install
npm run dev
```

To build for production:
```bash
npm run build
```

### Vercel Deployment
1. Push this repository to GitHub/GitLab or deploy directly with `vercel`.
2. Framework preset: **Vite** (configured in `vercel.json`).
3. *(Optional)* Add `OPENAI_API_KEY` in Vercel Project Settings → Environment Variables to enable server-side AI semantic matching and verification questions. Without it, the app runs 100% reliably using the deterministic rule-based engine.

---

## Limitations

- **Client-Side Persistence:** Data is stored in `localStorage` per browser rather than a shared multi-user database.
- **Lightweight Visual Matching:** Offline image similarity uses average RGB color signatures rather than deep vision embeddings (unless paired with an AI vision API).
- **No Authentication:** Designed for rapid hackathon demonstration without user accounts.

## Future Scope

- Multimodal vision embeddings (CLIP / Gemini Vision) for fine-grained image matching.
- Shared cloud database (PostgreSQL / Supabase) with real-time WebSocket push notifications and email/SMS alerts.
- Campus/transit authority verification badges and QR-code handoff scanning.
