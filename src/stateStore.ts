import type { ConversationReference } from "botbuilder";
import { promises as fs } from "node:fs";
import path from "node:path";

export type StoredConversation = {
  id: string;
  name: string;
  conversationReference: Partial<ConversationReference>;
  subscribedAt: string;
  updatedAt: string;
};

export type WatcherMemory = {
  lastTurn?: number;
  alertedTimerKeys: string[];
  lastStatusText?: string;
  lastCheckedAt?: string;
};

export type BotState = {
  conversations: Record<string, StoredConversation>;
  watcher: WatcherMemory;
};

const emptyState: BotState = {
  conversations: {},
  watcher: {
    alertedTimerKeys: [],
  },
};

export class StateStore {
  public constructor(private readonly filePath: string) {}

  public async read(): Promise<BotState> {
    try {
      const content = await fs.readFile(this.filePath, "utf8");
      const parsed = JSON.parse(content) as Partial<BotState>;
      return {
        conversations: parsed.conversations ?? {},
        watcher: {
          alertedTimerKeys: parsed.watcher?.alertedTimerKeys ?? [],
          lastTurn: parsed.watcher?.lastTurn,
          lastStatusText: parsed.watcher?.lastStatusText,
          lastCheckedAt: parsed.watcher?.lastCheckedAt,
        },
      };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        return structuredClone(emptyState);
      }

      throw error;
    }
  }

  public async write(state: BotState): Promise<void> {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    await fs.writeFile(this.filePath, `${JSON.stringify(state, null, 2)}\n`, "utf8");
  }

  public async update(mutator: (state: BotState) => void | Promise<void>): Promise<BotState> {
    const state = await this.read();
    await mutator(state);
    await this.write(state);
    return state;
  }
}
