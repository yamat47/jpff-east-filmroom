import { byDateAndTeams, matchupOf, newGameId } from "../src/lib/game-id.ts";
import { japanDateOf } from "../src/lib/live.ts";
import { type Game, Games, type SiteData, type Team, type Video } from "../src/lib/schema.ts";
import { seasonOf } from "../src/lib/season.ts";
import { cell, count, matchupNames } from "./markdown.ts";
import { parseTitle } from "./parse-title.ts";
import { gameVideoIds } from "./removed-videos.ts";
import type { ChannelVideo } from "./youtube.ts";

/** A video the rules could not place in a game, and why. A person places it by hand. */
export type UnreadVideo = { readonly video: ChannelVideo; readonly reason: string };

export type Draft = {
  /** Every game that gained a video, whole: new games, and known ones with their new videos. */
  readonly games: readonly Game[];
  readonly unread: readonly UnreadVideo[];
};

/**
 * Places the channel's videos that the data does not know yet into games, by the rules alone.
 * The result is a draft: it reaches the site only through a pull request a person has checked.
 *
 * `pick` is the chance a new game takes its ID from (`newGameId`).
 */
export function draftGames(
  videos: readonly ChannelVideo[],
  data: SiteData,
  pick: (below: number) => number,
): Draft {
  const knownGames = data.seasons.flatMap((season) => season.games);
  const takenIds = new Set(knownGames.map((game) => game.id));
  const knownVideoIds = new Set([
    ...knownGames.flatMap((game) => game.videos.map((video) => video.videoId)),
    ...data.excluded.map((video) => video.videoId),
  ]);

  // Where a title leads. A game is found by its date and its two teams in either order, and
  // also by what the titles of its own videos say: a person may have corrected its date or its
  // teams against them, and another upload of the game carries the same uncorrected title.
  const gameOf = new Map(knownGames.map((game) => [matchupOf(game), game]));
  for (const game of knownGames) {
    for (const video of game.videos) {
      const titled = placeTitle(video, data.teams);
      if ("game" in titled && !gameOf.has(matchupOf(titled.game))) {
        gameOf.set(matchupOf(titled.game), game);
      }
    }
  }

  const gained = new Map<string, { game: Game; videos: NewVideo[]; offTitle: boolean }>();
  const unread: UnreadVideo[] = [];

  const oldestFirst = [...videos].sort((a, b) => a.publishedAt.localeCompare(b.publishedAt));
  for (const video of oldestFirst) {
    if (knownVideoIds.has(video.videoId)) continue;

    const placed = placeTitle(video, data.teams);
    if ("reason" in placed) {
      unread.push({ video, reason: placed.reason });
      continue;
    }

    // A game the data already has keeps what a person decided about it: its ID, its type, its
    // flag. Only a game no video led to before gets an ID.
    const matchup = matchupOf(placed.game);
    let game = gameOf.get(matchup);
    if (game === undefined) {
      game = { id: newGameId(takenIds, pick), ...placed.game };
      takenIds.add(game.id);
      gameOf.set(matchup, game);
    }

    const entry = gained.get(game.id) ?? { game, videos: [], offTitle: false };
    entry.videos.push({ video, part: placed.part });
    // The title alone would have made another game of this video.
    entry.offTitle ||= asTitled(game) !== asTitled(placed.game);
    gained.set(game.id, entry);
  }

  const drafted = [...gained.values()].map(({ game, videos, offTitle }) => {
    const withNew = withVideos(game, videos);
    return offTitle ? { ...withNew, needsReview: true } : withNew;
  });
  return { games: drafted.sort(byDateAndTeams), unread };
}

/** A game as a title gives it: everything but the ID, which no title holds. */
type TitledGame = Omit<Game, "id">;

/** The date and the two teams in the order a title names them. */
function asTitled(game: Pick<Game, "date" | "teams">): string {
  return [game.date, ...game.teams].join(" ");
}

type NewVideo = { readonly video: ChannelVideo; readonly part: number | null };

function placeTitle(
  { title, live }: Pick<Video, "title" | "live">,
  registered: readonly Team[],
): { game: TitledGame; part: number | null } | { reason: string } {
  const parsed = parseTitle(title, registered);
  if (parsed.sides === null) return { reason: "no matchup in the title" };

  const [first, second] = parsed.sides;
  if (first.teamId === null || second.teamId === null) {
    const unknown = parsed.sides.filter((side) => side.teamId === null);
    return {
      reason: `no team is spelled ${unknown.map((side) => `「${side.spelling}」`).join(" or ")}`,
    };
  }
  // A stream is announced before its game, and its title may name no day: the day it is
  // scheduled for, in Japan, is the game date then. That is a guess a person checks: YouTube
  // reports a video that was released as a premiere like a stream, and the day of a release
  // is not the day of a game.
  const date = parsed.date ?? (live === null ? null : japanDateOf(live.scheduledStartTime));
  if (date === null) return { reason: "no game date in the title" };

  const teams: [string, string] = [first.teamId, second.teamId];
  return {
    game: {
      date,
      season: seasonOf(date),
      // Without a keyword in the title the rules have no evidence, and most games are league
      // games. The game is not marked for review on that ground alone: nearly every game would
      // be, and the mark would no longer single out the ones with something to decide.
      type: parsed.type ?? "league",
      teams,
      needsReview: parsed.date === null,
      videos: [],
    },
    part: parsed.part,
  };
}

/**
 * The game with the new videos added. A video keeps the part its title names. One whose title
 * names none, or names a part that is taken, gets the next free number, and the game is marked
 * for review unless that video is the only one: two unmarked videos of one game are a split the
 * titles do not explain, or the same game uploaded twice.
 */
function withVideos(game: Game, added: readonly NewVideo[]): Game {
  const videos: Video[] = [...game.videos];
  let needsReview = game.needsReview;

  const marked = added.filter((entry) => entry.part !== null);
  const unmarked = added.filter((entry) => entry.part === null);
  for (const { video, part } of [...marked, ...unmarked]) {
    const taken = new Set(videos.map((existing) => existing.part));
    const free = part !== null && !taken.has(part);
    if (!free && videos.length > 0) needsReview = true;

    videos.push({
      videoId: video.videoId,
      part: free ? part : nextFree(taken),
      title: video.title,
      publishedAt: video.publishedAt,
      durationSec: video.durationSec,
      live: video.live,
    });
  }
  return { ...game, needsReview, videos: videos.sort((a, b) => a.part - b.part) };
}

function nextFree(taken: ReadonlySet<number>): number {
  let part = 1;
  while (taken.has(part)) part++;
  return part;
}

/**
 * The whole content of every season file the drafted games belong to: the games the file has,
 * with the drafted ones added or put in the place of their earlier version. A file no drafted
 * game belongs to is not in the result, so it is not rewritten.
 */
export function seasonFilesOf(data: SiteData, drafted: readonly Game[]): Map<string, Game[]> {
  const files = new Map<string, Game[]>();
  for (const season of new Set(drafted.map((game) => game.season))) {
    const known = data.seasons.find((file) => file.season === season)?.games ?? [];
    const games = new Map(
      [...known, ...drafted.filter((game) => game.season === season)].map((game) => [
        game.id,
        game,
      ]),
    );
    // Through the schema, so that the keys are written in its order whatever built the game, and
    // a file that does not fit the schema is not written at all.
    files.set(season, Games.parse([...games.values()].sort(byDateAndTeams)));
  }
  return files;
}

/**
 * The games that hold a video `base` has in no game, whole and in the order of a season file.
 * Against the data a run began with, they are the games that run drafted. Against the data of
 * `main`, they are everything an open pull request adds, whichever run drafted it and whatever
 * a person has corrected since.
 */
export function gamesAheadOf(base: SiteData, games: readonly Game[]): Game[] {
  const inBase = new Set(gameVideoIds(base));
  return games
    .filter((game) => game.videos.some((video) => !inBase.has(video.videoId)))
    .sort(byDateAndTeams);
}

/**
 * What the data has ahead of `base` beside its games, as Markdown for a pull request body: new
 * teams, new aliases and new entries of the exclusion list. None of them carries a mark like
 * `needsReview`, and an exclusion is the quiet one: the video is never shown and never offered
 * again. Empty when there is nothing.
 */
export function renderOtherAdditions(base: SiteData, data: SiteData): string {
  const knownTeams = new Map(base.teams.map((team) => [team.id, team]));
  const knownExclusions = new Set(base.excluded.map((video) => video.videoId));

  const lines: string[] = [];
  for (const team of data.teams) {
    const known = knownTeams.get(team.id);
    if (known === undefined) {
      const spellings = team.aliases.map((alias) => `「${alias}」`).join(", ");
      lines.push(
        `- New team \`${team.id}\`: ${team.name}, ${team.colors.join(" and ")}${spellings === "" ? "" : `, also spelled ${spellings}`}`,
      );
      continue;
    }
    for (const alias of team.aliases.filter((alias) => !known.aliases.includes(alias))) {
      lines.push(`- New alias of ${team.name} (\`${team.id}\`): 「${alias}」`);
    }
  }
  for (const video of data.excluded.filter((video) => !knownExclusions.has(video.videoId))) {
    lines.push(
      `- On the exclusion list: \`${video.videoId}\` ${video.title.trim()} (${video.reason})`,
    );
  }
  return lines.length === 0 ? "" : ["Beside the games:", "", ...lines, ""].join("\n");
}

// What the person who checks a draft cannot read from the title: that the video is a stream,
// and where it stands.
function streamNote({ live }: Pick<Video, "live">): string {
  return live === null ? "" : ` (live stream, ${live.status}, ${live.scheduledStartTime})`;
}

/** The draft as the Markdown a pull request body carries, for the person who checks it. */
export function renderDraft(draft: Draft, teams: readonly Team[]): string {
  const games = count(draft.games.length, "game", "games");
  const videos = count(draft.unread.length, "video was", "videos were");
  const lines = [`${games} gained a video, ${videos} left unread.`, ""];
  if (draft.games.length > 0) {
    lines.push("| Date | Game | Type | Videos | Needs review |", "| --- | --- | --- | --- | --- |");
    for (const game of draft.games) {
      const matchup = matchupNames(game, teams);
      const videos = game.videos
        .map((video) => `${video.part}: ${cell(video.title)}${streamNote(video)}`)
        .join("<br>");
      lines.push(
        `| ${game.date} | ${cell(matchup)} | ${game.type} | ${videos} | ${game.needsReview ? "yes" : ""} |`,
      );
    }
    lines.push("");
  }
  if (draft.unread.length > 0) {
    lines.push("Unread:", "");
    for (const { video, reason } of draft.unread) {
      lines.push(`- \`${video.videoId}\` ${video.title.trim()} (${reason})`);
    }
    lines.push("");
  }
  return lines.join("\n");
}
