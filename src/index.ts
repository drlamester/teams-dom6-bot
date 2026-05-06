import "dotenv/config";
import {
  CloudAdapter,
  ConfigurationBotFrameworkAuthentication,
  type ConfigurationBotFrameworkAuthenticationOptions,
} from "botbuilder";
import express from "express";
import { Dom6TeamsBot } from "./bot.js";
import { loadConfig } from "./config.js";
import { fetchDom6Status } from "./dom6Status.js";
import { formatStatusMessage } from "./messages.js";
import { StateStore } from "./stateStore.js";
import { Dom6Watcher } from "./watcher.js";

const config = loadConfig();
const stateStore = new StateStore(config.stateFile);

const authConfig: ConfigurationBotFrameworkAuthenticationOptions = {
  MicrosoftAppId: config.microsoftAppId,
  MicrosoftAppPassword: config.microsoftAppPassword,
  MicrosoftAppType: config.microsoftAppType,
};

if (config.microsoftAppTenantId) {
  authConfig.MicrosoftAppTenantId = config.microsoftAppTenantId;
}

const botFrameworkAuthentication = new ConfigurationBotFrameworkAuthentication(authConfig);
const adapter = new CloudAdapter(botFrameworkAuthentication);
const bot = new Dom6TeamsBot(stateStore);
const watcher = new Dom6Watcher(config, adapter, stateStore);

adapter.onTurnError = async (context, error) => {
  console.error("Bot turn failed.", error);
  await context.sendActivity("The Dom6 bot hit an error while handling that message.");
};

const app = express();
app.use(express.json());

app.get("/healthz", async (_request, response, next) => {
  try {
    const state = await stateStore.read();
    response.json({
      ok: true,
      game: config.dom6GameName,
      subscribedConversations: Object.keys(state.conversations).length,
      watcher: state.watcher,
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/dom6/status", async (_request, response, next) => {
  try {
    const status = await fetchDom6Status(config.dom6StatusUrl);
    response.json(status);
  } catch (error) {
    next(error);
  }
});

app.post("/api/dom6/check", async (_request, response, next) => {
  try {
    const status = await watcher.checkOnce();
    response.json({
      checked: Boolean(status),
      status,
    });
  } catch (error) {
    next(error);
  }
});

app.post("/api/messages", async (request, response) => {
  await adapter.process(request, response, async (context) => {
    await bot.run(context);
  });
});

const server = app.listen(config.port, () => {
  console.log(`teams-dom6-bot listening on http://localhost:${config.port}`);
  console.log(`Watching ${config.dom6StatusUrl} every ${config.pollIntervalSeconds}s.`);
  watcher.start();
});

process.on("SIGINT", () => {
  watcher.stop();
  server.close();
  process.exit(0);
});

process.on("SIGTERM", () => {
  watcher.stop();
  server.close();
  process.exit(0);
});

export { formatStatusMessage };
