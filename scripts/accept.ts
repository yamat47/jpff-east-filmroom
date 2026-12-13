import { readdir, readFile, writeFile } from "node:fs/promises";
import { byDateAndTeams } from "../src/lib/game-id.ts";
import { DataFileError, loadData } from "../src/lib/load-data.ts";
import { ExcludedVideos } from "../src/lib/schema.ts";
import { findDraftProblems, type Run } from "./additions.ts";
import { writeSeasonFiles } from "./season-files.ts";

// The files the data consists of, by their path under data/.
const DATA_FILE = /^(?:teams\.yaml|excluded\.json|games\/\d{4}-\d{4}\.json)$/;

/**
 * Accepts the completed draft in `draftDir`, or says what it refuses. An accepted draft is
 * left in the form every other script writes the data in; a refused one is left as it is.
 *
 * The check of the data (`findDraftProblems`) reads what the files parse to. A commit takes
 * the files themselves, so the rest is checked or put right here:
 *
 * - Nothing may lie under the directory but the files the data consists of. Anything else
 *   would be committed without ever being read.
 * - teams.yaml carries a person's notes as comments, so no line of it may be changed or taken
 *   out: lines are added.
 * - A season file whose games did not change is put back as it was, a changed one is written
 *   with its games in order, and the exclusion list is written from what it parses to.
 */
export async function acceptDraft(beforeDir: URL, draftDir: URL, run: Run): Promise<string[]> {
  const strays = (await filesUnder(draftDir)).filter((path) => !DATA_FILE.test(path));
  if (strays.length > 0) return strays.map((path) => `${path}: not a file of the data`);

  let before: Awaited<ReturnType<typeof loadData>>;
  let draft: typeof before;
  try {
    before = await loadData(beforeDir);
    draft = await loadData(draftDir);
  } catch (error) {
    // A file that does not fit its schema is one more thing to refuse, not a fault of the check.
    if (!(error instanceof DataFileError)) throw error;
    return [error.message];
  }

  const problems = findDraftProblems(before, draft, run);
  if (!(await keepsEveryLine(beforeDir, draftDir, "teams.yaml"))) {
    problems.push("teams.yaml: a line of the file was changed or taken out");
  }
  if (problems.length > 0) return problems;

  const known = new Map(before.seasons.map(({ season, games }) => [season, games]));
  const changed = new Map<string, (typeof draft.seasons)[number]["games"]>();
  for (const { season, games } of draft.seasons) {
    if (JSON.stringify(games) === JSON.stringify(known.get(season))) {
      const file = `games/${season}.json`;
      // Written, not copied over: a copy also takes the mode of the file with it, which only
      // the owner of the file in the draft may set.
      await writeFile(new URL(file, draftDir), await readFile(new URL(file, beforeDir)));
    } else {
      changed.set(season, [...games].sort(byDateAndTeams));
    }
  }
  await writeSeasonFiles(draftDir, changed);
  await writeFile(
    new URL("excluded.json", draftDir),
    `${JSON.stringify(ExcludedVideos.parse(draft.excluded), null, 2)}\n`,
  );
  return [];
}

/** Every entry under the directory that is not a directory, by its path from there. */
async function filesUnder(dir: URL): Promise<string[]> {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  const root = dir.pathname;
  return entries
    .filter((entry) => !entry.isDirectory())
    .map((entry) => `${entry.parentPath}/${entry.name}`.replace(root, "").replace(/^\//, ""))
    .sort();
}

/** Whether the lines of the file before are all in the draft's, in their order. */
async function keepsEveryLine(beforeDir: URL, draftDir: URL, file: string): Promise<boolean> {
  const linesOf = async (dir: URL) => (await readFile(new URL(file, dir), "utf8")).split("\n");
  const drafted = await linesOf(draftDir);
  let at = 0;
  for (const line of await linesOf(beforeDir)) {
    at = drafted.indexOf(line, at) + 1;
    if (at === 0) return false;
  }
  return true;
}
