import { describe, expect, it } from "vitest";
import { findDraftProblems, type Run } from "../scripts/additions.ts";
import type { ChannelVideo } from "../scripts/youtube.ts";
import type { ExcludedVideo, Game, SiteData, Team, Video } from "../src/lib/schema.ts";

const COLORS: Team["colors"] = ["#17181a", "#ffffff"];
const LAZARO: Team = {
  id: "kamakura-lazaro",
  name: "鎌倉ラザロ",
  colors: COLORS,
  aliases: ["鎌倉"],
};
const SEAGULLS: Team = {
  id: "tokai-seagulls",
  name: "東海シーガルズ",
  colors: COLORS,
  aliases: [],
};

function video(overrides: Partial<Video> = {}): Video {
  return {
    videoId: "aaaaaaaaaaa",
    part: 1,
    title: "2026 10 4 鎌倉ラザロvs東海シーガルズ",
    publishedAt: "2026-10-06T03:00:00Z",
    durationSec: 1797,
    live: null,
    ...overrides,
  };
}

function game(overrides: Partial<Game> = {}): Game {
  return {
    id: "gameaaaa",
    date: "2026-10-04",
    season: "2026-2027",
    type: "league",
    teams: ["kamakura-lazaro", "tokai-seagulls"],
    needsReview: false,
    videos: [video()],
    ...overrides,
  };
}

function data(
  parts: { teams?: Team[]; games?: Game[]; excluded?: ExcludedVideo[] } = {},
): SiteData {
  return {
    teams: parts.teams ?? [LAZARO, SEAGULLS],
    seasons: [{ season: "2026-2027", games: parts.games ?? [game()] }],
    excluded: parts.excluded ?? [],
  };
}

const CEREMONY: ExcludedVideo = { videoId: "ccccccccccc", title: "開会式", reason: "a ceremony" };

// A video of the run, as YouTube gave it: the rules left it unread.
function unread(videoId: string, overrides: Partial<ChannelVideo> = {}): ChannelVideo {
  const { part: _, ...given } = video({ videoId, ...overrides });
  return given;
}

// A run in which the rules placed nothing and left these videos unread.
function run(parts: Partial<Run> = {}): Run {
  return { rules: data(), unread: [], spareIds: [], ...parts };
}

describe("findDraftProblems", () => {
  it("accepts a draft that is the data it started from", () => {
    expect(findDraftProblems(data(), data(), run())).toEqual([]);
  });

  it("accepts a new game of an unread video under a drawn ID, a new team, an alias and an exclusion", () => {
    const titans: Team = {
      id: "kofu-atsugi-titans",
      name: "甲府厚木タイタンズ",
      colors: COLORS,
      aliases: [],
    };
    const added = game({
      id: "gamebbbb",
      date: "2026-10-11",
      teams: ["kofu-atsugi-titans", "tokai-seagulls"],
      videos: [video({ videoId: "bbbbbbbbbbb" })],
    });
    const draft = data({
      teams: [{ ...LAZARO, aliases: ["鎌倉", "ラザロ"] }, SEAGULLS, titans],
      games: [game(), added],
      excluded: [CEREMONY],
    });

    const problems = findDraftProblems(
      data(),
      draft,
      run({
        unread: [unread("bbbbbbbbbbb"), unread("ccccccccccc", { title: "開会式" })],
        spareIds: ["gamebbbb"],
      }),
    );

    expect(problems).toEqual([]);
  });

  it("accepts an unread video as the next part of a game the data has", () => {
    const split = game({ videos: [video(), video({ videoId: "bbbbbbbbbbb", part: 2 })] });

    const problems = findDraftProblems(
      data(),
      data({ games: [split] }),
      run({ unread: [unread("bbbbbbbbbbb")] }),
    );

    expect(problems).toEqual([]);
  });

  it("accepts the type and the mark of a game the rules drafted in this run", () => {
    const drafted = game({
      id: "gamebbbb",
      date: "2026-10-11",
      videos: [video({ videoId: "bbbbbbbbbbb" })],
    });
    const rules = data({ games: [game(), drafted] });
    const draft = data({ games: [game(), { ...drafted, type: "playoff", needsReview: true }] });

    expect(findDraftProblems(data(), draft, run({ rules }))).toEqual([]);
  });

  it("accepts a game the rules marked in this run, with the mark and without it", () => {
    const second = video({ videoId: "bbbbbbbbbbb", part: 2 });
    const marked = game({ needsReview: true, videos: [video(), second] });
    const rules = data({ games: [marked] });
    // The second upload went to the exclusion list, and the mark with it.
    const moved = data({
      excluded: [{ videoId: "bbbbbbbbbbb", title: second.title, reason: "uploaded twice" }],
    });

    expect(findDraftProblems(data(), rules, run({ rules }))).toEqual([]);
    expect(findDraftProblems(data(), moved, run({ rules }))).toEqual([]);
  });

  it("reports a game the data has whose type changed", () => {
    const draft = data({ games: [game({ type: "playoff" })] });

    expect(findDraftProblems(data(), draft, run())).toEqual([
      "game gameaaaa (2026-10-04 kamakura-lazaro vs tokai-seagulls): its date, season, type, teams or flag changed",
    ]);
  });

  it("reports a game the data has that was taken out", () => {
    const other = game({
      id: "gamebbbb",
      date: "2026-10-11",
      videos: [video({ videoId: "bbbbbbbbbbb" })],
    });

    const problems = findDraftProblems(
      data(),
      data({ games: [other] }),
      run({ unread: [unread("bbbbbbbbbbb")], spareIds: ["gamebbbb"] }),
    );

    expect(problems).toEqual([
      "game gameaaaa (2026-10-04 kamakura-lazaro vs tokai-seagulls): taken out",
    ]);
  });

  it("reports a video the data has that was renumbered, and one that was taken out", () => {
    const two = game({ videos: [video(), video({ videoId: "bbbbbbbbbbb", part: 2 })] });
    const draft = data({ games: [game({ videos: [video({ part: 3 })] })] });

    expect(findDraftProblems(data({ games: [two] }), draft, run())).toEqual([
      "game gameaaaa (2026-10-04 kamakura-lazaro vs tokai-seagulls): video aaaaaaaaaaa changed or was taken out",
      "game gameaaaa (2026-10-04 kamakura-lazaro vs tokai-seagulls): video bbbbbbbbbbb changed or was taken out",
    ]);
  });

  it("reports a video that is not of this run, and one that is not as YouTube gave it", () => {
    const foreign = game({
      id: "gamebbbb",
      date: "2026-10-11",
      videos: [video({ videoId: "zzzzzzzzzzz" })],
    });
    const retitled = game({
      id: "gamecccc",
      date: "2026-10-18",
      videos: [video({ videoId: "bbbbbbbbbbb", title: "another title" })],
    });

    const problems = findDraftProblems(
      data(),
      data({ games: [game(), foreign, retitled] }),
      run({ unread: [unread("bbbbbbbbbbb")], spareIds: ["gamebbbb", "gamecccc"] }),
    );

    expect(problems).toEqual([
      "game gamebbbb (2026-10-11 kamakura-lazaro vs tokai-seagulls): video zzzzzzzzzzz is not a video of this run, or not as YouTube gave it",
      "game gamecccc (2026-10-18 kamakura-lazaro vs tokai-seagulls): video bbbbbbbbbbb is not a video of this run, or not as YouTube gave it",
    ]);
  });

  it("reports a new game whose ID was not drawn for this run", () => {
    const added = game({
      id: "madeupid",
      date: "2026-10-11",
      videos: [video({ videoId: "bbbbbbbbbbb" })],
    });

    const problems = findDraftProblems(
      data(),
      data({ games: [game(), added] }),
      run({ unread: [unread("bbbbbbbbbbb")], spareIds: ["gamebbbb"] }),
    );

    expect(problems).toEqual([
      "game madeupid (2026-10-11 kamakura-lazaro vs tokai-seagulls): its ID was not drawn for this run",
    ]);
  });

  it("reports a team that was taken out, one that lost an alias, and one whose colours changed", () => {
    const titans: Team = { id: "titans", name: "タイタンズ", colors: COLORS, aliases: [] };
    const before = data({ teams: [LAZARO, SEAGULLS, titans] });
    const draft = data({
      teams: [
        { ...LAZARO, aliases: [] },
        { ...SEAGULLS, colors: ["#000000", "#ffffff"] },
      ],
    });

    expect(findDraftProblems(before, draft, run({ rules: before }))).toEqual([
      "team kamakura-lazaro: lost an alias",
      "team tokai-seagulls: its name or its colours changed",
      "team titans: taken out",
    ]);
  });

  it("reports an entry of the exclusion list that was edited, and one taken off it", () => {
    const opening: ExcludedVideo = { videoId: "ddddddddddd", title: "入場", reason: "a march" };
    const before = data({ excluded: [CEREMONY, opening] });
    const draft = data({ excluded: [{ ...CEREMONY, reason: "another reason" }] });

    expect(findDraftProblems(before, draft, run({ rules: before }))).toEqual([
      "excluded video ccccccccccc: changed or taken off the list",
      "excluded video ddddddddddd: changed or taken off the list",
    ]);
  });

  it("reports a new entry of the exclusion list that is not a video of this run", () => {
    expect(findDraftProblems(data(), data({ excluded: [CEREMONY] }), run())).toEqual([
      "excluded video ccccccccccc: not a video of this run, or not under its title",
    ]);
  });

  it("reports a draft that is inconsistent in itself", () => {
    const twice = game({ id: "gamebbbb", date: "2026-10-11" });

    const problems = findDraftProblems(
      data(),
      data({ games: [game(), twice] }),
      run({ spareIds: ["gamebbbb"] }),
    );

    expect(problems).toContain(
      "video aaaaaaaaaaa: listed in game gameaaaa (2026-10-04 kamakura-lazaro vs tokai-seagulls) and again in game gamebbbb (2026-10-11 kamakura-lazaro vs tokai-seagulls)",
    );
  });
});
