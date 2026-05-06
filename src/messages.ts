import type { Dom6Status } from "./dom6Status.js";

export function missingPlayers(status: Dom6Status): string[] {
  return status.players
    .filter((player) => !player.played)
    .map((player) => player.nation);
}

export function formatStatusMessage(title: string, status: Dom6Status): string {
  const missing = missingPlayers(status);
  const timer = status.timeLeftText ? `Time left: ${status.timeLeftText}` : "Time left: unknown";
  const missingLine = missing.length > 0 ? `Waiting for: ${missing.join(", ")}` : "All known players have submitted turns.";

  return [
    `**${title}**`,
    `${status.gameName}, turn ${status.turn}`,
    timer,
    missingLine,
    `[Open status page](${status.sourceUrl})`,
  ].join("\n\n");
}

export function formatNewTurnMessage(status: Dom6Status): string {
  return formatStatusMessage("New Dominions 6 turn is up", status);
}

export function formatTimerWarningMessage(status: Dom6Status, thresholdHours: number): string {
  const label = thresholdHours >= 1 ? `${thresholdHours}h` : `${Math.round(thresholdHours * 60)}m`;
  return formatStatusMessage(`Dom6 timer warning: under ${label} left`, status);
}
