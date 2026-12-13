import { findInconsistencies } from "../src/lib/data-problems.ts";
import type { ExcludedVideo, Game, SiteData, Team, Video } from "../src/lib/schema.ts";
import type { ChannelVideo } from "./youtube.ts";

/** What one run of the import brought, which is all its draft may be made of. */
export type Run = {
  /** The data as the title rules left it: what the run started from, with their draft in it. */
  readonly rules: SiteData;
  /** The videos the rules left unread, as YouTube gave them. */
  readonly unread: readonly ChannelVideo[];
  /** The IDs that were drawn for the games someone places by hand. */
  readonly spareIds: readonly string[];
};

/**
 * What keeps a completed draft out of a pull request. The import only adds, and so does
 * whatever completes its draft:
 *
 * - A game, a team and an entry of the exclusion list that were there before the run stay as
 *   they were, except that a game may gain videos and a team aliases. A game the title rules
 *   marked in this run may keep that mark or lose it again.
 * - What is added is made of this run: a video is one the rules placed or left unread, as
 *   YouTube gave it, and a new game has an ID that was drawn for the run.
 * - The draft is consistent in itself.
 *
 * This is the check of what Claude wrote into the draft (requirements, section 7). It reads
 * the data and knows nothing of who wrote it, so it holds whatever Claude was talked into.
 * An empty result means the draft may go into a pull request.
 */
export function findDraftProblems(before: SiteData, draft: SiteData, run: Run): string[] {
  const knownVideoIds = new Set(gamesOf(before).flatMap((game) => game.videos.map(idOf)));
  const videosOfRun = new Map<string, ChannelVideo>([
    ...gamesOf(run.rules)
      .flatMap((game) => game.videos)
      .filter((video) => !knownVideoIds.has(video.videoId))
      .map((video) => [video.videoId, asGiven(video)] as const),
    ...run.unread.map((video) => [video.videoId, asGiven(video)] as const),
  ]);
  const knownGameIds = new Set(gamesOf(before).map((game) => game.id));
  const drawnIds = new Set([
    ...gamesOf(run.rules)
      .map((game) => game.id)
      .filter((id) => !knownGameIds.has(id)),
    ...run.spareIds,
  ]);

  return [
    ...teamChanges(before.teams, draft.teams),
    ...gameChanges(gamesOf(before), gamesOf(draft), gamesOf(run.rules)),
    ...gamesNotOfRun(gamesOf(before), gamesOf(draft), videosOfRun, drawnIds),
    ...exclusionChanges(before.excluded, draft.excluded, videosOfRun),
    ...findInconsistencies(draft),
  ];
}

function gamesOf(data: SiteData): Game[] {
  return data.seasons.flatMap((season) => season.games);
}

function idOf(video: Pick<Video, "videoId">): string {
  return video.videoId;
}

/** What YouTube gives of a video, without the part it has in a game. */
function asGiven({ videoId, title, publishedAt, durationSec, live }: ChannelVideo): ChannelVideo {
  return { videoId, title, publishedAt, durationSec, live };
}

function same(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function nameOf(game: Game): string {
  return `game ${game.id} (${game.date} ${game.teams.join(" vs ")})`;
}

function teamChanges(before: readonly Team[], draft: readonly Team[]): string[] {
  const drafted = new Map(draft.map((team) => [team.id, team]));
  const problems: string[] = [];
  for (const team of before) {
    const now = drafted.get(team.id);
    if (now === undefined) {
      problems.push(`team ${team.id}: taken out`);
    } else if (now.name !== team.name || !same(now.colors, team.colors)) {
      problems.push(`team ${team.id}: its name or its colours changed`);
    } else if (team.aliases.some((alias) => !now.aliases.includes(alias))) {
      problems.push(`team ${team.id}: lost an alias`);
    }
  }
  return problems;
}

/** Everything of a game but its videos. */
function fieldsOf({ videos: _, ...fields }: Game): Omit<Game, "videos"> {
  return fields;
}

function gameChanges(
  before: readonly Game[],
  draft: readonly Game[],
  rules: readonly Game[],
): string[] {
  const drafted = new Map(draft.map((game) => [game.id, game]));
  const ruled = new Map(rules.map((game) => [game.id, game]));
  const problems: string[] = [];
  for (const game of before) {
    const now = drafted.get(game.id);
    if (now === undefined) {
      problems.push(`${nameOf(game)}: taken out`);
      continue;
    }
    // The rules mark a game the data has when a video they add to it does not fit. Whoever
    // completes the draft may leave that mark, or take the video elsewhere and the mark with it.
    const asRuled = ruled.get(game.id);
    const allowed = [fieldsOf(game), ...(asRuled === undefined ? [] : [fieldsOf(asRuled)])];
    if (!allowed.some((fields) => same(fields, fieldsOf(now)))) {
      problems.push(`${nameOf(game)}: its date, season, type, teams or flag changed`);
    }
    const videoNow = new Map(now.videos.map((video) => [video.videoId, video]));
    for (const video of game.videos) {
      if (!same(video, videoNow.get(video.videoId))) {
        problems.push(`${nameOf(game)}: video ${video.videoId} changed or was taken out`);
      }
    }
  }
  return problems;
}

function gamesNotOfRun(
  before: readonly Game[],
  draft: readonly Game[],
  videosOfRun: ReadonlyMap<string, ChannelVideo>,
  drawnIds: ReadonlySet<string>,
): string[] {
  const known = new Map(before.map((game) => [game.id, game]));
  const problems: string[] = [];
  for (const game of draft) {
    const was = known.get(game.id);
    if (was === undefined && !drawnIds.has(game.id)) {
      problems.push(`${nameOf(game)}: its ID was not drawn for this run`);
    }
    const had = new Set(was?.videos.map(idOf));
    for (const video of game.videos) {
      if (had.has(video.videoId)) continue;
      if (!same(asGiven(video), videosOfRun.get(video.videoId))) {
        problems.push(
          `${nameOf(game)}: video ${video.videoId} is not a video of this run, or not as YouTube gave it`,
        );
      }
    }
  }
  return problems;
}

function exclusionChanges(
  before: readonly ExcludedVideo[],
  draft: readonly ExcludedVideo[],
  videosOfRun: ReadonlyMap<string, ChannelVideo>,
): string[] {
  const drafted = new Map(draft.map((video) => [video.videoId, video]));
  const known = new Set(before.map(idOf));
  return [
    ...before
      .filter((video) => !same(video, drafted.get(video.videoId)))
      .map((video) => `excluded video ${video.videoId}: changed or taken off the list`),
    ...draft
      .filter((video) => !known.has(video.videoId))
      .filter((video) => videosOfRun.get(video.videoId)?.title !== video.title)
      .map(
        (video) =>
          `excluded video ${video.videoId}: not a video of this run, or not under its title`,
      ),
  ];
}
