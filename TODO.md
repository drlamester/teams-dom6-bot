# TODO

## 1. Prepare Local Config

- [ ] Open `C:\LocalSoftadmin\Teams Dom6 Bot`.
- [ ] Run `npm install` if dependencies are not already installed.
- [ ] Copy `.env.example` to `.env`.
- [ ] Confirm `DOM6_STATUS_URL` points to the correct Dom6 game.
- [ ] Choose timer warning thresholds in `TIMER_WARNING_HOURS`, for example `24,6,1`.

## 2. Create A Public HTTPS Tunnel

- [ ] Choose a tunnel solution for the always-on PC, such as Cloudflare Tunnel or ngrok.
- [ ] Start the bot locally with `npm run dev`.
- [ ] Expose local port `3978` over HTTPS.
- [ ] Save the public tunnel URL.
- [ ] Confirm the bot health endpoint works locally at `http://localhost:3978/healthz`.
- [ ] Confirm the tunnel can reach the bot at `https://<public-url>/healthz`.

## 3. Register The Bot In Azure/Bot Framework

- [ ] Create/register a bot app in Azure/Bot Framework tooling.
- [ ] Set the bot messaging endpoint to `https://<public-url>/api/messages`.
- [ ] Copy the bot's Microsoft App ID.
- [ ] Create/copy the bot client secret/password.
- [ ] Enable the Microsoft Teams channel for the bot.

## 4. Configure The Local Bot Secrets

- [ ] Fill in `MICROSOFT_APP_ID` in `.env`.
- [ ] Fill in `MICROSOFT_APP_PASSWORD` in `.env`.
- [ ] Set `MICROSOFT_APP_TYPE=MultiTenant`, unless the bot registration is single-tenant.
- [ ] Fill in `MICROSOFT_APP_TENANT_ID` if using single-tenant auth.
- [ ] Restart the local bot after changing `.env`.

## 5. Build The Teams App Package

- [ ] Generate a new Teams app package ID with `[guid]::NewGuid()`.
- [ ] Update `appPackage/manifest.template.json` field `id` with the new Teams app package ID.
- [ ] Update `appPackage/manifest.template.json` field `botId` with `MICROSOFT_APP_ID`.
- [ ] Replace placeholder developer URLs if required by the tenant.
- [ ] Copy `appPackage/manifest.template.json` to a build folder as `manifest.json`.
- [ ] Zip `manifest.json`, `color.png`, and `outline.png` at the root of the zip.

## 6. Install The Bot In Teams

- [ ] Upload or sideload the Teams app package in Teams.
- [ ] Add the bot to the target chat/channel.
- [ ] Send the bot `status` once in that chat/channel.
- [ ] Check `http://localhost:3978/healthz` and confirm `subscribedConversations` is at least `1`.
- [ ] Confirm `data/state.json` contains the saved conversation reference.

## 7. Test Dom6 Alerts

- [ ] Test Dom6 parsing with `npm run test:parse`.
- [ ] Force a watcher check with `POST http://localhost:3978/api/dom6/check`.
- [ ] Confirm the first watcher run records state without sending a fake new-turn alert.
- [ ] Keep `data/state.json` between restarts so duplicate alerts are avoided.
- [ ] Wait for a real turn change or timer threshold to confirm proactive Teams messages.

## 8. Make It Always-On

- [ ] Decide between Task Scheduler, NSSM, or another process manager for the bot.
- [ ] Configure the bot to start after Windows reboot.
- [ ] Configure the tunnel to start after Windows reboot.
- [ ] Test a full reboot and confirm the tunnel is reachable.
- [ ] Test a full reboot and confirm Teams messages still work.

## 9. Future Enhancements

- [ ] Add player-to-Teams-user mapping.
- [ ] Add real Teams @mentions for missing players.
- [ ] Add a `who` command to list missing nations.
- [ ] Add a `timer` command to show current time left.
- [ ] Add admin commands for changing thresholds without editing `.env`.
- [ ] Add persistent structured logs.
