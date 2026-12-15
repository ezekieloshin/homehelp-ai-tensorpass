# HomeHelp AI — TensorPass AI Connect Demo

**Repository:** `homehelp-ai-tensorpass`  
**Description:** An AI-powered home services support assistant built with React, TypeScript, TensorPass AI Connect and Model Context Protocol (MCP).

HomeHelp AI is a demonstration customer-support experience for common home-service questions. It combines a local help guide and clearly marked sample records with an optional TensorPass-connected AI chat that can discover and call the project's MCP tools.

> This project was built as a TensorPass AI Connect demonstration. It is a prototype, not a live home-services business. Live AI generation has not been verified as part of this project's implementation review, and the application is not deployed.

## Problem being demonstrated

Home-service customers often need a clear first step for a repair question, appointment, booking, or service request. This prototype demonstrates how a customer-facing support interface can present safe local guidance and, when the visitor connects their own AI through TensorPass, make relevant support capabilities available to the model through MCP.

## Features

- Responsive homepage with service categories for plumbing, electrical, HVAC, and appliance repair.
- Multi-message local demo chat with suggested questions and a built-in help guide.
- Optional TensorPass AI Connect chat using the visitor's connected AI account.
- Five HomeHelp MCP tools served from a separate Node.js/Express backend.
- Demonstration booking lookup and in-memory demonstration support requests.
- Accurate connection status; a successful TensorPass connection is never simulated.

## Technology

- React 19, TypeScript, and Vite
- Node.js and Express
- TensorPass AI Connect: `@tensorpass/aiconnect` and `@tensorpass/aiconnect-react`
- Model Context Protocol TypeScript SDK: `@modelcontextprotocol/sdk`
- Zod input validation

## Architecture

```text
React/Vite customer interface
  ├─ Local demo support logic and sample records
  ├─ TensorPass useAiChat (only while a TensorPass AI account is connected)
  └─ McpToolSource at /api/mcp
       └─ Vite development proxy
            └─ Express MCP server (127.0.0.1:3001 by default)
                 ├─ MCP Streamable HTTP, stateless JSON responses
                 ├─ 64kb request-body limit, host/origin checks, and per-process rate limit
                 ├─ Zod-validated tools
                 └─ Local catalogue, help content, demo bookings, category-only demo tickets
```

The TensorPass SDK discovers the MCP tool definitions and routes tool calls from the visitor's connected model to the backend. The backend returns tool results to the SDK, which makes them available to the model during its conversation. The local demo chat remains available while disconnected and uses local support logic, not an AI model.

The backend binds to loopback by default. The Vite proxy is configured for development at `/api/mcp` → `http://127.0.0.1:3001/api/mcp`. In production, Express serves the Vite build from `dist/` and returns the application shell for frontend routes; `/api/mcp` remains exclusively the MCP endpoint. The Vite proxy is development-only.

The app intentionally does not enable cross-origin resource sharing (CORS). Same-origin proxying avoids the need for CORS headers. The backend validates browser `Origin` headers against an explicit allowlist; non-browser MCP clients without an `Origin` header are still accepted.

## MCP tools

| Tool | Purpose |
| --- | --- |
| `search_services` | Searches the home-services catalogue by category and keywords. Optional location is accepted but does not verify coverage. |
| `search_help_articles` | Searches the local help centre, optionally filtered by support category. |
| `lookup_booking` | Looks up a reference in the explicitly marked demonstration bookings only. |
| `troubleshooting_guide` | Returns cautious, fixed guidance and escalates recognized hazards to qualified professionals or emergency services. |
| `create_support_request` | Creates a demonstration reference from an issue category only. It accepts no name, email, credentials, or issue description; only the category and reference are retained in a bounded in-memory map. It does not contact a real support team. |

## Run locally

### Requirements

- Node.js and npm versions compatible with the project's Vite and TensorPass SDK dependencies.
- A desktop browser for the homepage. Connecting a real AI account requires a TensorPass-supported wallet or account flow.

### Install and start

```sh
npm install
npm run dev
```

This starts the Vite frontend and MCP backend together. Vite prints the frontend URL; the backend listens at `http://127.0.0.1:3001/api/mcp` by default.

To run either process separately:

```sh
npm run dev:client
npm run dev:server
```

The backend bind host and port can be set with `MCP_HOST` and `MCP_PORT`. In production, the host defaults to `0.0.0.0`; `PORT` takes precedence over `MCP_PORT` when supplied by the hosting platform. For local development, the allowed hosts and origins default to the localhost Vite setup. If you change the Vite dev-server port, add its origin to `MCP_ALLOWED_ORIGINS`. If you change the MCP backend port, update the Vite proxy target in `vite.config.ts`.

### Public demonstration startup

The backend can be built and started independently of Vite:

```sh
npm run build
npm run start:server
```

`npm run build` emits the static frontend to `dist/` and the compiled backend to `dist-server/`; `npm run start:server` starts the compiled backend without Vite.

### Deploy to Render (one web service)

The repository includes a free-tier Render Blueprint in `render.yaml`. In Render, create a new Blueprint from this repository and deploy its `homehelp-ai` web service. The Blueprint uses `npm ci && npm run build` and `npm run start:server`; it does not provision a database or any other paid service. Render supplies `PORT` at runtime, and the server binds to `0.0.0.0`.

The service uses Render's assigned `RENDER_EXTERNAL_HOSTNAME` to allow exactly that hostname and its `https://` origin by default. The MCP host/origin middleware remains enabled and rejects other hosts and browser origins. To use a custom domain, set both environment variables in the Render service settings to comma-separated exact values, including the Render hostname if you intend to keep it working:

- `MCP_ALLOWED_HOSTS`: hostnames only, no scheme or port (for example `homehelp-ai.onrender.com,www.example.com`).
- `MCP_ALLOWED_ORIGINS`: complete origins (for example `https://homehelp-ai.onrender.com,https://www.example.com`), with no paths.

Set these only after Render has assigned the service hostname and any custom domain. Do not use `*` or wildcard entries. `MCP_TRUST_PROXY_HOPS=1` is configured in the Blueprint for the Render proxy; only change it when the trusted proxy topology changes.

Render's free web services spin down after 15 minutes without inbound requests, so the first visit or MCP call after idle time can be delayed while the service starts. Support-request demo records are held only in process memory and disappear on restart or spin-down. This is a demonstration deployment, not an always-on or production customer-support service: the MCP endpoint is unauthenticated, does not persist data, and the app has no live booking/support integrations.

### Other production hosting

For another hosting platform or reverse proxy, set explicit bind host, port, allowed hostnames and browser origins. Example PowerShell configuration:

```powershell
$env:MCP_HOST = "0.0.0.0"
$env:MCP_PORT = "3001"
$env:MCP_ALLOWED_HOSTS = "demo.example.com"
$env:MCP_ALLOWED_ORIGINS = "https://demo.example.com"
$env:MCP_TRUST_PROXY_HOPS = "1"
npm run start:server
```

Use the actual public hostname/origin and the correct trusted-proxy hop count for the hosting topology. Do not set `MCP_TRUST_PROXY_HOPS` unless the backend is behind a trusted proxy. `MCP_ALLOWED_HOSTS` is a comma-separated list of hostnames without ports. `MCP_ALLOWED_ORIGINS` is a comma-separated list of complete origins (scheme and host, no path). Binding to a non-loopback host requires both allowlists. This demo has no authentication; the allowlists are not an authentication system.

The backend permits up to 60 requests per minute per client IP in each server process. If deployed behind a proxy, configure `MCP_TRUST_PROXY_HOPS` so rate limiting uses the client address provided by the trusted proxy. This in-memory limit is not shared across instances and is not sufficient protection against distributed abuse.

### TensorPass AI Connect

The app creates one `AiConnect` client and provides it through the existing `AiConnectProvider`. The chat uses the official `useAiChat` hook with a reusable `McpToolSource` for `/api/mcp`. Choose **Connect AI** in the interface and follow the TensorPass connection flow to use an available account. No model provider API key is bundled in this repository.

When disconnected, the local demo assistant remains usable. Its answers are explicitly labeled as local demo responses. When connected, the UI labels responses as TensorPass AI and shows MCP tool activity. A live model response, model-selected tool invocation, and incorporation of tool results into a generated answer have not been verified because no connected TensorPass wallet/account was available during review.

## Tests and verification

```sh
npm run build
npm run lint
npm run verify:mcp
```

The most recent implementation checks passed:

- Production build and TypeScript checks (`npm run build`).
- ESLint (`npm run lint`).
- MCP smoke test (`npm run verify:mcp`): official MCP client handshake, discovery of all five tools, realistic sample calls, hazard handling, and invalid input checks.
- HTTP checks in the MCP verifier: disallowed origins, request bodies over 64kb, malformed JSON, and unsupported content types are rejected.
- TensorPass `McpToolSource` tool discovery and calls through the Vite development proxy.

The tests above do not establish that live AI generation works; that requires an actual TensorPass account connection and a successful model response.

## Demonstration data and limitations

- Booking references beginning with `DEMO-` are sample records; they do not represent real bookings or appointments.
- The local support-reference button asks for no personal information. The MCP support-request tool accepts only an issue category and stores a category/reference pair in bounded backend process memory; entries are lost when the process restarts and are not sent to a support team.
- Do not enter personal, sensitive, financial, or account credential information into the chat. When connected, questions are sent to the visitor's TensorPass-connected AI account.
- Pricing, appointment availability, live service coverage, and real booking systems are not connected.
- The backend has no authentication or persistent storage. Public demonstration hosting exposes an unauthenticated MCP endpoint; allowlists, request-size limits, and per-process rate limiting reduce some risks but do not make this a production customer-support platform.
- The TensorPass-connected model path still needs an end-to-end test with an actual supported wallet/account.

## Future improvements

- Verify connected AI generation, model-selected tool calls, and final answers using a TensorPass test account.
- Add appropriate authentication, privacy controls, and durable storage before handling real customer requests.
- Connect verified pricing, service coverage, scheduling, and booking systems.
- Add automated UI and backend tests for additional failure and edge cases.
- Tune frontend bundle splitting; the current production build reports some generated chunks above Vite's default size advisory threshold.

## Project layout

```text
.
├── public/                 # Static icons
├── scripts/                # MCP verification script
├── server/                 # Express MCP backend and tool registration
├── src/
│   ├── components/         # Homepage and support UI components
│   ├── data/               # Service catalogue, help content, demo records
│   ├── lib/                 # Local support and TensorPass integration logic
│   └── types/               # Shared TypeScript types
├── package.json
├── tsconfig*.json
└── vite.config.ts
```

The `src/assets/vite.svg`, `src/assets/react.svg`, and `src/assets/hero.png` files are currently unreferenced by the application source. They are retained in this preparation pass and can be reviewed for removal separately.
