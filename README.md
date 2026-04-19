# SE 4458 — AI Agent Flight Chat Application

A chat application where users interact with an **AI agent in natural language**
to search flights, book tickets, and check in. The agent uses OpenAI tool
calling over an internal **MCP (Model Context Protocol)** tool server, which
routes every tool call through an **API gateway** to the midterm project's
airline REST API deployed on Azure.

> Midterm REST API repo:
> https://github.com/berk4tes/SE4458-Midterm---Airline-Ticketing-API

---

## Architecture

```
┌──────────────┐     /api/chat      ┌────────────────────────────────┐
│  React UI    │ ─────────────────▶ │  Agent Backend (Node/Express)  │
│  (Tailwind)  │ ◀───────────────── │   • OpenAI tool-calling loop   │
└──────────────┘                    │   • MCP tool server (/mcp/*)   │
                                    │   • Gateway → Midterm API      │
                                    └───────────────┬────────────────┘
                                                    │ HTTPS + JWT
                                                    ▼
                                    ┌────────────────────────────────┐
                                    │  Midterm Airline API (Azure)   │
                                    │  Node/Express + Neon Postgres  │
                                    └────────────────────────────────┘
```

Request flow for one user turn:

1. UI posts the message + session id to `/api/chat`.
2. `agent.js` appends to conversation history, calls OpenAI with the MCP
   tool list converted to OpenAI function schemas.
3. When the model returns a `tool_call`, the agent posts
   `{name, arguments}` to its own `/mcp/tools/call` endpoint.
4. The MCP server runs the matching handler in `tools.js`, which calls the
   corresponding `gateway.js` function.
5. The gateway attaches a cached JWT (obtained once via `/api/v1/auth/login`)
   and talks to the midterm API.
6. The tool result is fed back to the model, which returns plain text and any
   structured data (flights, tickets, boarding pass) to the UI.

---

## Project structure

```
se4458-ai-agent/
├── .env                     # secrets & endpoints (not committed)
├── backend/
│   ├── server.js            # Express server, /api/chat, /mcp router
│   ├── agent.js             # OpenAI tool-calling loop, session memory
│   ├── mcp-server.js        # /mcp/tools, /mcp/tools/call
│   ├── tools.js             # Tool definitions + handlers
│   ├── gateway.js           # JWT login + midterm API proxy
│   └── package.json
└── frontend/
    ├── index.html
    ├── vite.config.js
    ├── tailwind.config.js
    ├── postcss.config.js
    ├── src/
    │   ├── main.jsx
    │   ├── App.jsx
    │   ├── index.css
    │   └── components/
    │       ├── ChatWindow.jsx
    │       ├── MessageBubble.jsx
    │       ├── ActionButtons.jsx
    │       └── FlightCard.jsx
    └── package.json
```

---

## Tech stack

| Layer    | Technology                              |
|----------|-----------------------------------------|
| Frontend | React 18 · Vite · Tailwind CSS          |
| Backend  | Node.js · Express · OpenAI SDK          |
| LLM      | OpenAI `gpt-4o-mini` (tool calling)     |
| Tooling  | MCP-style HTTP tool server              |
| API      | Midterm Node/Express + Neon PostgreSQL  |
| Deploy   | Azure App Service (midterm API)         |

---

## Tools exposed to the agent

All three are served by the local MCP server and defined in `backend/tools.js`.

| Tool            | Maps to midterm endpoint              | Auth |
|-----------------|---------------------------------------|------|
| `query_flights` | `GET  /api/v1/flights`                | No   |
| `book_flight`   | `POST /api/v1/tickets/buy`            | JWT  |
| `check_in`      | `POST /api/v1/tickets/checkin`        | No   |

The gateway logs in once with a constant username/password
(`airline` / `userpass`, see `.env`) and caches the JWT for 7 hours before
re-issuing.

---

## Setup

### 1. Prerequisites
- Node.js 18+
- An OpenAI API key

### 2. Configure environment
Edit `.env` at the repo root:

```ini
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini

MIDTERM_API_URL=https://berk-airline-api-dyg6fycfh5fwdqat.switzerlandnorth-01.azurewebsites.net
MIDTERM_USERNAME=airline
MIDTERM_PASSWORD=userpass

PORT=3001
```

### 3. Install & run

```bash
# Backend
cd backend
npm install
npm start            # http://localhost:3001

# Frontend (new terminal)
cd frontend
npm install
npm start            # http://localhost:3000
```

The Vite dev server proxies `/api/*` to `localhost:3001`, so no CORS setup is
needed for local dev.

### 4. Try it
Open http://localhost:3000 and say things like:
- "Find flights from Istanbul to Frankfurt on 2026-06-15"
- "Book flight TK101 on 2026-06-15 for John Doe"
- "Check me in. Flight TK101 on 2026-06-15, passenger John Doe"

---

## Screenshots

_Placeholder — add screenshots of the chat UI here._

![Chat UI](docs/screenshot-chat.png)
![Flight results](docs/screenshot-flights.png)

## Demo video

[Watch the demo on Google Drive](https://drive.google.com/file/d/1aXhHrSiA-xvOUt-5U5BvCeLa_mi87xLB/view?usp=sharing)

---

## Assumptions

1. **Credentials are constant.** The gateway logs in once with a baked-in
   username/password, exactly as the assignment instructs ("constant
   userid/password").
2. **Sessions are in-memory.** Conversation history lives in a `Map` keyed by
   `sessionId` generated client-side. Restarting the backend clears it. This is
   sufficient for the demo — a real deployment would use Redis or a database.
3. **Airport codes.** The midterm API expects IATA codes (`IST`, `LHR`, `FRA`).
   The system prompt instructs the LLM to convert city names itself; no lookup
   table is needed server-side.
4. **Date range = single day** when the user gives a single date. The gateway
   sets `dateFrom = dateTo = date` so the midterm API's date-range filter still
   matches.
5. **MCP layer is HTTP over localhost**, not stdio. The spirit of MCP — a
   tool-list + tool-call protocol — is preserved; we just transport it over the
   same Express server to keep the demo to two processes.
6. **Only the first passenger is tracked** in contextual "Check In" buttons
   after a booking with multiple passengers. The user can still type a full
   sentence to check in any other passenger.

---

## Issues encountered

- **Azure F1 free tier sleeps.** The midterm API can respond with
  `403 Web App Unavailable` HTML after periods of inactivity. The gateway
  surfaces this to the agent as a tool error, which the LLM then relays to the
  user. If this happens, wake the app by hitting its Swagger UI once.
- **Missing OpenAI key on startup.** The OpenAI client was being instantiated
  at module load, which crashed the server when the key was still a
  placeholder. Fixed by lazy-initializing the client on the first chat request.
- **3-per-day query rate limit.** The midterm API rate-limits `GET /flights`
  at 3 calls per IP per day. During a demo the 4th query will return `429`. Use
  the debug endpoint the midterm API exposes to reset, or wait until tomorrow.
- **Round-trip responses.** The midterm API returns `outbound` (and optionally
  `return`) arrays, not a flat `flights` array. The frontend `MessageBubble`
  detects both shapes.
