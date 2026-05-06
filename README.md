# Teams Dom6 Bot

Microsoft Teams bot that watches a Dominions 6 server status page and proactively posts alerts when:

- A new turn appears.
- The turn timer drops below configured thresholds.
- Players/nations are still missing turns.

Default watched game:

```text
http://ulm.illwinter.com/dom6/server/MS_DOM6_ThirdTimeCharm.html
```

## How It Works

1. The bot runs an HTTP endpoint at `/api/messages` for Microsoft Teams/Bot Framework traffic.
2. A watcher polls the Dom6 status page every `POLL_INTERVAL_SECONDS`.
3. Conversation references are saved when someone messages the bot in Teams.
4. When the watcher detects a new turn or timer warning, it sends proactive messages to subscribed conversations.

State is stored in `data/state.json` by default.

## Local Setup

Install dependencies:

```powershell
npm install
```

Create local config:

```powershell
Copy-Item .env.example .env
```

Edit `.env` with the bot registration values:

```text
MICROSOFT_APP_ID=<app/client id>
MICROSOFT_APP_PASSWORD=<client secret>
MICROSOFT_APP_TYPE=MultiTenant
MICROSOFT_APP_TENANT_ID=<tenant id if single tenant>
```

Run locally:

```powershell
npm run dev
```

Health check:

```text
http://localhost:3978/healthz
```

Parse the current Dom6 status without starting the bot:

```powershell
npm run test:parse
```

## Teams Setup Summary

1. Create a Bot registration in Azure or Microsoft Bot Framework tooling.
2. Set the messaging endpoint to your public HTTPS URL plus `/api/messages`.
3. Put the app id and secret into `.env`.
4. Update `appPackage/manifest.template.json` with your Teams app id and bot app id.
5. Zip the manifest and icon files, then upload/sideload the app in Teams.
6. Add the bot to a chat/channel and send it any message once to subscribe that conversation.

For local development, expose the app with a tunnel such as Dev Tunnels or ngrok:

```powershell
ngrok http 3978
```

Then configure the Bot messaging endpoint as:

```text
https://<your-tunnel-host>/api/messages
```

## Commands

In Teams:

- `status` — confirms the conversation is subscribed.
- `help` — shows available commands.

Local HTTP endpoints:

- `GET /healthz` — bot health and watcher state.
- `GET /api/dom6/status` — current parsed Dom6 status.
- `POST /api/dom6/check` — force a watcher check.

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3978` | Local HTTP port. |
| `MICROSOFT_APP_ID` | empty | Bot app/client id. |
| `MICROSOFT_APP_PASSWORD` | empty | Bot client secret. |
| `MICROSOFT_APP_TYPE` | `MultiTenant` | Bot auth type. |
| `MICROSOFT_APP_TENANT_ID` | empty | Tenant id for single-tenant bots. |
| `DOM6_STATUS_URL` | ThirdTimeCharm URL | Dom6 status page to poll. |
| `DOM6_GAME_NAME` | `MS_DOM6_ThirdTimeCharm` | Friendly game name. |
| `POLL_INTERVAL_SECONDS` | `300` | Polling interval. |
| `TIMER_WARNING_HOURS` | `24,6,1` | Alert thresholds, sent once per turn. |
| `STATE_FILE` | `data/state.json` | Local persisted bot/watcher state. |

## Docker

Build:

```powershell
docker build -t teams-dom6-bot .
```

Run:

```powershell
docker run --rm --env-file .env -p 3978:3978 -v ${PWD}\data:/app/data teams-dom6-bot
```

## Notes

- The first watcher poll only records the current turn. It does not spam a "new turn" message on startup.
- Timer warnings are sent once per threshold per turn.
- The bot can only proactively message Teams conversations that have installed/interacted with it at least once.
