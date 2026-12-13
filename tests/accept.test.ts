import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { beforeEach, describe, expect, it } from "vitest";
import { acceptDraft } from "../scripts/accept.ts";
import type { Run } from "../scripts/additions.ts";

const TEAMS = `# The teams.
- id: kamakura-lazaro
  name: 鎌倉ラザロ
  colors: ["#17181a", "#ffffff"]
  # 「鎌倉」 alone is how the titles of 2021 spell it.
  aliases:
    - 鎌倉

- id: tokai-seagulls
  name: 東海シーガルズ
  colors: ["#17181a", "#ffffff"]
`;

const GAME = {
  id: "gameaaaa",
  date: "2026-10-04",
  season: "2026-2027",
  type: "league",
  teams: ["kamakura-lazaro", "tokai-seagulls"],
  needsReview: false,
  videos: [
    {
      videoId: "aaaaaaaaaaa",
      part: 1,
      title: "2026 10 4 鎌倉ラザロvs東海シーガルズ",
      publishedAt: "2026-10-06T03:00:00Z",
      durationSec: 1797,
      live: null,
    },
  ],
};
const SEASON_FILE = `${JSON.stringify([GAME], null, 2)}\n`;

const NEW_VIDEO = {
  videoId: "bbbbbbbbbbb",
  title: "2026 10 11 鎌倉ラザロvs東海シーガルズ",
  publishedAt: "2026-10-13T03:00:00Z",
  durationSec: 1700,
  live: null,
};
const NEW_GAME = {
  ...GAME,
  id: "gamebbbb",
  date: "2026-10-11",
  // In the order a season file keeps the keys of a video in.
  videos: [
    {
      videoId: NEW_VIDEO.videoId,
      part: 1,
      title: NEW_VIDEO.title,
      publishedAt: NEW_VIDEO.publishedAt,
      durationSec: NEW_VIDEO.durationSec,
      live: NEW_VIDEO.live,
    },
  ],
};

// Each test gets the data before the run and a draft that is a copy of it.
let before: URL;
let draft: URL;
let run: Run;

async function writeData(root: string): Promise<URL> {
  await mkdir(join(root, "games"), { recursive: true });
  await writeFile(join(root, "teams.yaml"), TEAMS);
  await writeFile(join(root, "excluded.json"), "[]\n");
  await writeFile(join(root, "games/2026-2027.json"), SEASON_FILE);
  return pathToFileURL(`${root}/`);
}

beforeEach(async () => {
  const root = await mkdtemp(join(tmpdir(), "accept-draft-"));
  before = await writeData(join(root, "before"));
  draft = await writeData(join(root, "draft"));
  run = {
    rules: { teams: [], seasons: [], excluded: [] },
    unread: [NEW_VIDEO],
    spareIds: ["gamebbbb"],
  };
});

const draftFile = (file: string) => new URL(file, draft);

describe("acceptDraft", () => {
  it("accepts a new game, and writes its season file with the games in order", async () => {
    await writeFile(draftFile("games/2026-2027.json"), JSON.stringify([NEW_GAME, GAME]));

    expect(await acceptDraft(before, draft, run)).toEqual([]);
    expect(await readFile(draftFile("games/2026-2027.json"), "utf8")).toBe(
      `${JSON.stringify([GAME, NEW_GAME], null, 2)}\n`,
    );
  });

  it("puts a season file whose games did not change back as it was", async () => {
    await writeFile(draftFile("games/2026-2027.json"), JSON.stringify([GAME]));

    expect(await acceptDraft(before, draft, run)).toEqual([]);
    expect(await readFile(draftFile("games/2026-2027.json"), "utf8")).toBe(SEASON_FILE);
  });

  it("accepts an alias added to teams.yaml, and leaves the file as the draft has it", async () => {
    const withAlias = TEAMS.replace("    - 鎌倉\n", "    - 鎌倉\n    - ラザロ\n");
    await writeFile(draftFile("teams.yaml"), withAlias);

    expect(await acceptDraft(before, draft, run)).toEqual([]);
    expect(await readFile(draftFile("teams.yaml"), "utf8")).toBe(withAlias);
  });

  it("refuses a teams.yaml that lost a comment, though it parses to the same teams", async () => {
    await writeFile(draftFile("teams.yaml"), TEAMS.replace(/^ {2}# .*\n/m, ""));

    expect(await acceptDraft(before, draft, run)).toEqual([
      "teams.yaml: a line of the file was changed or taken out",
    ]);
  });

  it("refuses a file that is not one of the data, hidden or in a directory of its own", async () => {
    await mkdir(draftFile("games/.notes/"), { recursive: true });
    await writeFile(draftFile("games/.notes/x.json"), "[]");
    await writeFile(draftFile("games/.hidden.json"), "[]");
    await writeFile(draftFile("run.sh"), "echo");

    expect(await acceptDraft(before, draft, run)).toEqual([
      "games/.hidden.json: not a file of the data",
      "games/.notes/x.json: not a file of the data",
      "run.sh: not a file of the data",
    ]);
  });

  it("refuses a file that does not fit its schema, and leaves the draft as it is", async () => {
    await writeFile(draftFile("games/2026-2027.json"), JSON.stringify([{ ...GAME, type: "cup" }]));

    const problems = await acceptDraft(before, draft, run);

    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/^games\/2026-2027\.json:/);
  });

  it("refuses what the data may not change, and writes nothing", async () => {
    const changed = JSON.stringify([{ ...GAME, type: "playoff" }]);
    await writeFile(draftFile("games/2026-2027.json"), changed);

    expect(await acceptDraft(before, draft, run)).toEqual([
      "game gameaaaa (2026-10-04 kamakura-lazaro vs tokai-seagulls): its date, season, type, teams or flag changed",
    ]);
    expect(await readFile(draftFile("games/2026-2027.json"), "utf8")).toBe(changed);
  });
});
