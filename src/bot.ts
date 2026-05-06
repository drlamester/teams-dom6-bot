import {
  ActivityHandler,
  type ConversationReference,
  TurnContext,
} from "botbuilder";
import type { Dom6Status } from "./dom6Status.js";
import { formatStatusMessage } from "./messages.js";
import { StateStore } from "./stateStore.js";

function conversationName(context: TurnContext): string {
  const conversation = context.activity.conversation;
  return conversation.name ?? conversation.id ?? "Teams conversation";
}

export class Dom6TeamsBot extends ActivityHandler {
  public constructor(private readonly stateStore: StateStore) {
    super();

    this.onMessage(async (context, next) => {
      await this.saveConversation(context);

      const text = TurnContext.removeRecipientMention(context.activity)?.trim().toLowerCase() ?? "";
      if (text.includes("status")) {
        await context.sendActivity("I am subscribed here. I will post Dom6 turn and timer alerts when the watcher sees changes.");
      } else if (text.includes("help")) {
        await context.sendActivity("Commands: `status`, `help`. Add me to a chat/channel and message me once to subscribe this conversation.");
      } else {
        await context.sendActivity("Subscribed this conversation for Dom6 alerts. Send `help` for commands.");
      }

      await next();
    });

    this.onMembersAdded(async (context, next) => {
      await this.saveConversation(context);
      await context.sendActivity("Dom6 watcher online. Message `status` to confirm alerts are enabled here.");
      await next();
    });
  }

  private async saveConversation(context: TurnContext): Promise<void> {
    const reference = TurnContext.getConversationReference(context.activity);
    const id = context.activity.conversation.id;
    const now = new Date().toISOString();

    await this.stateStore.update((state) => {
      state.conversations[id] = {
        id,
        name: conversationName(context),
        conversationReference: reference,
        subscribedAt: state.conversations[id]?.subscribedAt ?? now,
        updatedAt: now,
      };
    });
  }
}

export type ProactiveAdapter = {
  continueConversationAsync(
    appId: string,
    reference: Partial<ConversationReference>,
    logic: (context: TurnContext) => Promise<void>,
  ): Promise<void>;
};

export async function sendToSubscribedConversations(
  adapter: ProactiveAdapter,
  appId: string,
  stateStore: StateStore,
  message: string,
): Promise<void> {
  const state = await stateStore.read();
  const conversations = Object.values(state.conversations);

  if (conversations.length === 0) {
    console.log("No Teams conversations subscribed yet; skipping proactive message.");
    return;
  }

  await Promise.all(
    conversations.map(async (conversation) => {
      try {
        await adapter.continueConversationAsync(
          appId,
          conversation.conversationReference,
          async (context) => {
            await context.sendActivity(message);
          },
        );
      } catch (error) {
        console.error(`Failed to notify ${conversation.name} (${conversation.id}).`, error);
      }
    }),
  );
}

export function buildManualStatusReply(status: Dom6Status): string {
  return formatStatusMessage("Current Dom6 status", status);
}
