// Fetches the channel's videos, places the ones the data does not know yet into games by rule,
// writes the season files, and prints the draft for the pull request body. Every run looks at
// every upload; `make sync ARGS="--season=2021-2022"` writes that season's file only, which is
// how the first import was cut into one pull request per season.
//
// `--base=<directory>` names another copy of data/ for the draft to be told against. The daily
// workflow runs the import on the branch of the pull request it left open, and gives the data
// of main: the draft then lists everything that pull request adds, not this run's part of it.
//
// `--fail-if-waiting` ends the run with the status WAITS_FOR_A_PERSON when a video was left
// unread, after the files are written and the draft is printed.
//
// `--save-unread=<file>` writes the unread videos there as YouTube gave them, with the reason
// of each. The draft names them by ID and title alone, and whoever places one by hand, a
// person or Claude in the daily workflow, needs the rest of what a video holds in the data.
import { randomInt } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { z } from "zod";
import { loadData } from "../src/lib/load-data.ts";
import { SeasonId } from "../src/lib/schema.ts";
import { SITE } from "../src/site.ts";
import {
  draftGames,
  gamesAheadOf,
  renderDraft,
  renderOtherAdditions,
  seasonFilesOf,
} from "./draft-games.ts";
import { WAITS_FOR_A_PERSON } from "./exit-status.ts";
import { writeSeasonFiles } from "./season-files.ts";
import { createYoutubeClient, requireApiKey } from "./youtube.ts";

const DATA_DIR = new URL("../data/", import.meta.url);

const { values } = parseArgs({
  options: {
    season: { type: "string", multiple: true },
    base: { type: "string" },
    "fail-if-waiting": { type: "boolean", default: false },
    "save-unread": { type: "string" },
  },
});
// A mistyped season would otherwise match nothing and write nothing, without a word.
const onlySeasons =
  values.season === undefined ? null : new Set(z.array(SeasonId).parse(values.season));

const youtube = createYoutubeClient({ apiKey: requireApiKey(process.env) });
const data = await loadData(DATA_DIR);

// Details are asked only for the videos the data does not have yet.
const known = new Set(
  [
    ...data.seasons.flatMap((season) => season.games.flatMap((game) => game.videos)),
    ...data.excluded,
  ].map((video) => video.videoId),
);
const uploads = await youtube.listUploadIds(SITE.channelId);
const videos = await youtube.getVideos(uploads.filter((videoId) => !known.has(videoId)));

const draft = draftGames(videos, data, randomInt);
const written = draft.games.filter((game) => onlySeasons === null || onlySeasons.has(game.season));

await writeSeasonFiles(DATA_DIR, seasonFilesOf(data, written));

const base = values.base === undefined ? data : await loadData(pathToFileURL(`${values.base}/`));
// Read back, because the data may hold more than this script wrote: what a person, or Claude
// in the daily workflow, put into the draft between two runs.
const after = await loadData(DATA_DIR);
const games = after.seasons.flatMap((season) => season.games);

console.log(renderDraft({ games: gamesAheadOf(base, games), unread: draft.unread }, after.teams));
console.log(renderOtherAdditions(base, after));

if (values["save-unread"] !== undefined) {
  await writeFile(values["save-unread"], `${JSON.stringify(draft.unread, null, 2)}\n`);
}

if (values["fail-if-waiting"] && draft.unread.length > 0) process.exitCode = WAITS_FOR_A_PERSON;
