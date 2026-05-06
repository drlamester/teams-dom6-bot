import type { CloudAdapter } from "botbuilder";
import type { AppConfig } from "./config.js";
import { fetchDom6Status, type Dom6Status } from "./dom6Status.js";
import { formatNewTurnMessage, formatTimerWarningMessage } from "./messages.js";
import { sendToSubscribedConversations } from "./bot.js";
import { StateStore } from "./stateStore.js";

function timerKey(turn: number, thresholdHours: number): string {
  return `${turn}:${thresholdHours}`;
}

export class Dom6Watcher {
  private interval: NodeJS.Timeout | undefined;
  private running = false;

  public constructor(
    private readonly config: AppConfig,
    private readonly adapter: CloudAdapter,
    private readonly stateStore: StateStore,
  ) {}

  public start(): void {
    void this.checkOnce();
    this.interval = setInterval(() => {
      void this.checkOnce();
    }, this.config.pollIntervalSeconds * 1000);
  }

  public stop(): void {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = undefined;
    }
  }

  public async checkOnce(): Promise<Dom6Status | undefined> {
    if (this.running) {
      return undefined;
    }

    this.running = true;
    try {
      const status = await fetchDom6Status(this.config.dom6StatusUrl);
      await this.processStatus(status);
      return status;
    } catch (error) {
      console.error("Dom6 watcher check failed.", error);
      return undefined;
    } finally {
      this.running = false;
    }
  }

  private async processStatus(status: Dom6Status): Promise<void> {
    const state = await this.stateStore.read();
    const messages: string[] = [];
    const currentAlertedKeys = new Set(state.watcher.alertedTimerKeys ?? []);

    if (state.watcher.lastTurn !== undefined && status.turn > state.watcher.lastTurn) {
      messages.push(formatNewTurnMessage(status));
      for (const key of [...currentAlertedKeys]) {
        if (!key.startsWith(`${status.turn}:`)) {
          currentAlertedKeys.delete(key);
        }
      }
    }

    if (state.watcher.lastTurn === undefined) {
      console.log(`Initial Dom6 status loaded: turn ${status.turn}.`);
    }

    if (status.timeLeftHours !== undefined) {
      for (const thresholdHours of this.config.timerWarningHours) {
        const key = timerKey(status.turn, thresholdHours);
        if (status.timeLeftHours <= thresholdHours && !currentAlertedKeys.has(key)) {
          messages.push(formatTimerWarningMessage(status, thresholdHours));
          currentAlertedKeys.add(key);
        }
      }
    }

    state.watcher = {
      lastTurn: status.turn,
      alertedTimerKeys: [...currentAlertedKeys],
      lastStatusText: `${status.gameName}, turn ${status.turn}, ${status.timeLeftText ?? "unknown timer"}`,
      lastCheckedAt: status.fetchedAt,
    };
    await this.stateStore.write(state);

    for (const message of messages) {
      await sendToSubscribedConversations(
        this.adapter,
        this.config.microsoftAppId,
        this.stateStore,
        message,
      );
    }
  }
}
