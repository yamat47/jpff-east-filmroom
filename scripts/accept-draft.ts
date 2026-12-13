// Accepts what was written into the import's draft under data/, or refuses it.
//
//   node scripts/accept-draft.ts --before=<directory> --rules=<directory>
//                                --unread=<file> --ids=<file>
//
// The daily workflow runs it on what Claude wrote, before that goes into a pull request
// (requirements, section 7). `--before` is the data the run started from, `--rules` the data as
// the title rules left it, `--unread` the videos they left unread (`sync --save-unread`), and
// `--ids` the game IDs that were drawn for the run, one to a line. What is refused is printed,
// and the status is then 1.
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { z } from "zod";
import { loadData } from "../src/lib/load-data.ts";
import { LIVE_STATUSES } from "../src/lib/schema.ts";
import { acceptDraft } from "./accept.ts";

const DATA_DIR = new URL("../data/", import.meta.url);

// What `sync --save-unread` writes: each unread video as YouTube gave it, and the reason.
const Unread = z.array(
  z.object({
    video: z.strictObject({
      videoId: z.string(),
      title: z.string(),
      publishedAt: z.string(),
      durationSec: z.number().nullable(),
      live: z
        .strictObject({ status: z.enum(LIVE_STATUSES), scheduledStartTime: z.string() })
        .nullable(),
    }),
  }),
);

const { values } = parseArgs({
  options: {
    before: { type: "string" },
    rules: { type: "string" },
    unread: { type: "string" },
    ids: { type: "string" },
  },
});
const { before, rules, unread, ids } = values;
if (before === undefined || rules === undefined || unread === undefined || ids === undefined) {
  throw new Error("--before, --rules, --unread and --ids are all required");
}

const problems = await acceptDraft(pathToFileURL(`${before}/`), DATA_DIR, {
  rules: await loadData(pathToFileURL(`${rules}/`)),
  unread: Unread.parse(JSON.parse(await readFile(unread, "utf8"))).map(({ video }) => video),
  spareIds: (await readFile(ids, "utf8")).split("\n").filter((id) => id !== ""),
});
for (const problem of problems) console.error(problem);
if (problems.length > 0) process.exitCode = 1;
