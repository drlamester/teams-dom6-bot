import * as cheerio from "cheerio";

export type PlayerStatus = {
  nation: string;
  played: boolean;
  statusText: string;
};

export type Dom6Status = {
  gameName: string;
  turn: number;
  timeLeftText?: string;
  timeLeftHours?: number;
  players: PlayerStatus[];
  fetchedAt: string;
  sourceUrl: string;
};

const timeUnitHours: Record<string, number> = {
  day: 24,
  days: 24,
  hour: 1,
  hours: 1,
  minute: 1 / 60,
  minutes: 1 / 60,
};

export function parseTimeLeftHours(timeLeftText: string): number | undefined {
  const matches = [...timeLeftText.matchAll(/(\d+(?:\.\d+)?)\s+(days?|hours?|minutes?)/gi)];
  if (matches.length === 0) {
    return undefined;
  }

  return matches.reduce((total, match) => {
    const value = Number.parseFloat(match[1]);
    const unit = match[2].toLowerCase();
    return total + value * timeUnitHours[unit];
  }, 0);
}

export function parseDom6Status(html: string, sourceUrl: string): Dom6Status {
  const $ = cheerio.load(html);
  $("script, style").remove();

  const cells = $("td")
    .toArray()
    .map((cell) => $(cell).text().replace(/\s+/g, " ").trim())
    .filter(Boolean);

  const header = cells.find((cell) => /,\s*turn\s+\d+/i.test(cell));
  if (!header) {
    throw new Error("Could not find Dom6 game header in status page.");
  }

  const headerMatch = header.match(/^(.+?),\s*turn\s+(\d+)(?:\s*\(([^)]*)\))?/i);
  if (!headerMatch) {
    throw new Error(`Could not parse Dom6 game header: ${header}`);
  }

  const gameName = headerMatch[1].trim();
  const turn = Number.parseInt(headerMatch[2], 10);
  const timeLeftText = headerMatch[3]?.replace(/^time left:\s*/i, "").trim();
  const headerIndex = cells.indexOf(header);
  const playerCells = cells.slice(headerIndex + 1);
  const players: PlayerStatus[] = [];

  for (let index = 0; index < playerCells.length; index += 2) {
    const nation = playerCells[index];
    const statusText = playerCells[index + 1];
    if (!nation || !statusText) {
      continue;
    }

    players.push({
      nation,
      played: /turn played/i.test(statusText),
      statusText,
    });
  }

  return {
    gameName,
    turn,
    timeLeftText,
    timeLeftHours: timeLeftText ? parseTimeLeftHours(timeLeftText) : undefined,
    players,
    fetchedAt: new Date().toISOString(),
    sourceUrl,
  };
}

export async function fetchDom6Status(sourceUrl: string): Promise<Dom6Status> {
  const response = await fetch(sourceUrl, {
    headers: {
      "user-agent": "teams-dom6-bot/0.1 (+https://local)",
    },
  });

  if (!response.ok) {
    throw new Error(`Dom6 status request failed: ${response.status} ${response.statusText}`);
  }

  return parseDom6Status(await response.text(), sourceUrl);
}
