# jpff-east-filmroom

An unofficial fan site that arranges the game videos of the J.P.F.F East YouTube channel by
season, team and game type, so that a visitor can move from one game to the next. A static site:
the data is files in this repository, and the videos stay on YouTube.

What the site does and does not do, the data model and the order of work are in
[docs/requirements.md](docs/requirements.md). Read it before changing anything. A change of
scope changes that file in the same pull request.

## Layout

| Path | Contents |
|---|---|
| `data/teams.yaml` | The teams, their two colours, and the spellings their names take in video titles |
| `data/games/{seasonId}.json` | The games of one season and their videos |
| `data/excluded.json` | Videos that are in no game, with the reason: not game footage, or one game uploaded again. Listed so that the import does not offer them again |
| `src/lib/schema.ts` | The Zod schema of those files; the types are derived from it |
| `src/lib/` | Loading the data (`load-data.ts`), the rules that span files (`data-problems.ts`), the making of a game ID and the order of games in a file (`game-id.ts`), season derivation (`season.ts`), team spellings and their normalization |
| `src/lib/catalog.ts`, `src/lib/site-data.ts` | The data as the pages read it: every game newest first, the games of a team or a season, the teams with what their games say of them, the lists a game page links on to. `site-data.ts` reads `data/` once per build |
| `src/lib/game-summary.ts`, `src/lib/labels.ts`, `src/lib/youtube-urls.ts` | What a row shows of a game and of a team, the form of a date (`2026/10/04`), the Japanese words for types and a team's seasons, and the YouTube addresses of thumbnails, videos and the player |
| `src/lib/game-filter.ts`, `src/lib/opponents.ts`, `src/lib/season-groups.ts`, `src/lib/game-types.ts` | The rules of the filter of a list (what a URL query selects, which games it leaves), the opponents a team page offers as its filter, the cut of a list into one list per season, and the closed sets of the model without the schema library |
| `src/lib/live.ts` | What a page says of a live stream at a given time (scheduled, on air, or over and a game like any other), the cut of the top page's games by it, and the date and time of day in Japan |
| `src/pages/`, `src/site.ts` | The routes (top, `games/`, `games/[id]`, `teams/`, `seasons/`, about, 404), and the site's name, address and official links, with the titles and addresses of the pages there is one of (`PAGES`) |
| `src/layouts/Base.astro` | The shell of every page: the head with what a shared link shows, header, navigation, and the footer with the unofficial notice |
| `src/components/` | `GameRow` and `GameList` (a game as a row of a list), `TeamLabel` (a team's mark and name) and `TeamTimeline` (a team's games around one, beside the video), all React and rendered to HTML at build time; `FilteredGames` and `TeamGames` (React, in one file, sent to the browser: a list with selects above it, and a team's games with its opponents beside them); `LiveState` (the state of a live stream, by the clock) and `TopGames` (`LiveGames` and `NewestGames`, the two lists of the top page a stream moves between), sent to the browser only while the data has a stream that has not ended; `Player.astro` (the click-to-load YouTube player); `ExternalMark.astro` (the arrow after a link that leaves the site) |
| `src/styles/` | `tokens.css` holds every design value; `global.css` uses them |
| `public/` | The site's mark as its favicon: `favicon.svg` is the drawing, `favicon.ico` (32 px) and `apple-touch-icon.png` (180 px, with no rounded corners, which a phone cuts itself) are pictures of it. Nothing else is served as it is |
| `src/lib/share-cards.ts`, `src/lib/share-image.tsx`, `src/pages/[...page]/og-image.png.ts` | The picture a shared link shows, one beside every page (`{path}og-image.png`): which page has which (`share-cards.ts`, plain data that the page shell reads too), and the drawing of them at build time (`share-image.tsx`: satori, resvg, and Noto Sans JP from a package). A game shows its date and teams, a team its name, a season and a list their title, the top page the site. `tests/share-image.test.ts` draws every picture of the site and fails when a name runs over the edge |
| `scripts/validate.ts` | Checks `data/` against the schema and against itself. CI runs it on every pull request |
| `scripts/parse-title.ts` | Reads the game date, the two teams, the part and the game type from a video title, by rule |
| `scripts/youtube.ts` | The YouTube Data API calls the import makes: the channel's uploads and the details of videos |
| `scripts/draft-games.ts` | Places videos the data does not know yet into games, by the rules alone, and renders the draft for a pull request body |
| `scripts/sync.ts` | The import: fetches, drafts, writes the season files, prints the draft. `make sync` |
| `scripts/removed-videos.ts`, `scripts/check-removed.ts` | The removal check: takes the videos YouTube no longer returns out of their games, and renders the removal for a pull request body. `make check-removed` |
| `scripts/live-state.ts`, `scripts/refresh-live.ts` | The refresh of the live streams: their state, scheduled start and length as YouTube reports them now. `make refresh-live` |
| `scripts/season-files.ts` | Writes the season files, for every script that changes one |
| `scripts/additions.ts`, `scripts/accept.ts`, `scripts/accept-draft.ts` | The check of what Claude wrote into the import's draft, which the daily workflow runs before it opens the pull request: the draft may only add to the data it started from, and only what the run brought (`additions.ts`, on the parsed data), and its files are checked and put into the form the other scripts write (`accept.ts`) |
| `scripts/new-game-id.ts` | Prints an unused game ID, for a game a person places by hand. `make game-id` |
| `tests/` | Vitest tests of the functions under `src/lib/` and `scripts/` |
| `tests/fixtures/titles.txt` | Real titles from the channel, one per line, each followed by the date, the two team IDs and the part the rules must read from it (tab-separated, `-` for what they leave unread). Add a title as written when a new way of writing one turns up, and replace a `-` when its team is registered |
| `docker/`, `Makefile` | Development image and compose, and the entry point for development commands |
| `sync/judge-cli/` | The pinned Claude Code CLI that `sync.yml` installs. Outside `.github/workflows/`, where Dependabot cannot bump it |
| `.github/workflows/` | `ci.yml` (the checks of a pull request), `deploy.yml` (a merge into `main` builds the site and publishes it on GitHub Pages), `sync.yml` (once a day the import, the removal check and the refresh of the live streams, each as a pull request; the steps that are scripts are in `sync/`, and what Claude Code completes the import's draft with is in `sync/judge/`), `update-skills.yml` (the agent skills, once a month) |

## Always run commands through make

Node and pnpm are not used on the host. The toolchain exists only inside the Docker container, and
the `Makefile` invokes it with `docker compose -f docker/compose.yaml run`.
**Do not run `pnpm` `npm` `npx` `node` `tsc` `biome` `astro` `vitest` directly on the host**
(`permissions.deny` in `.claude/settings.json` rejects them).

| Goal | Command |
|---|---|
| Typecheck, lint, test, validate and build in one go | `make check` (CI runs the same, plus zizmor on the workflows) |
| Type check / lint / auto-fix / test | `make typecheck` / `make lint` / `make fix` / `make test` |
| Check the data | `make validate` (always after editing a file under `data/`) |
| Get an ID for a game placed by hand | `make game-id` (the import gives the games it drafts theirs) |
| Import new videos | `make sync` (needs `YOUTUBE_API_KEY` in `.env`; `ARGS="--season=2026-2027"` writes one season only) |
| Draft the removal of videos that are gone from YouTube | `make check-removed` (needs the key too) |
| Bring the live streams up to date | `make refresh-live` (needs the key too) |
| Build the site | `make build` (`dist/`) |
| Dev server | `make up` (http://localhost:4321) / `make logs` / `make down`. The pages themselves have no tests: after changing one, look at it there at phone width |
| Add or update dependencies | `make pnpm ARGS="add -D <pkg>"` (the lockfile is also updated on the host) |
| First run, or after changing the Dockerfile | `make setup` |

## Rules that are easy to break

- **Videos are embedded, never copied.** No video file and no thumbnail enters the repository
  or the built site. Thumbnails are YouTube's URLs.
- **Nothing reaches the site without a person's check.** A new game, a new team, an alias and a
  removal arrive as a pull request that a person merges. An automatic judgement, by rule or by
  Claude, is a draft: when it is unsure it sets `needsReview` and never decides alone.
  `make validate` refuses a game that still has the flag, so a draft is not merged before a
  person has checked it and set the flag to `false`.
  One default is not marked: a game whose title names no occasion is drafted as `league`
  without the flag (requirements, section 7).
  What YouTube reports about a live stream (its state, its scheduled start, the length of the
  video) is a pull request too. The automation opens pull requests and never merges one, nor
  turns on auto-merge.
- **A game ID never changes.** It is the URL of the game's page (`/games/{gameId}/`): eight
  letters and digits drawn by chance, which say nothing of the game, so that a correction of
  its date or its teams leaves the URL as it is. Do not rewrite the ID of a merged game, and
  do not make one up: the import draws them, and `make game-id` prints one for a game placed
  by hand (requirements, section 4). Two games never share a date and the same two teams;
  `make validate` refuses it. A game that was removed and comes back gets the ID it had
  (`git log -S` on its season file finds it), not the new one the import drafts.
- **No analytics, no advertising, no contact form, no login.** Do not add a script from another
  site other than YouTube's player.
- **The site says it is unofficial on every page.** The footer and the about page carry the
  notice and the link to the official channel. The name of the site does not say it, so the
  footer is the only place a page other than the about page does.
- **No secret in code, data or logs.** The repository is public. `YOUTUBE_API_KEY` and
  `CLAUDE_CODE_OAUTH_TOKEN` come from the environment: the first from `.env` locally, which git
  ignores, and both from Actions secrets in CI. No local command reads the second. The model
  Claude Code runs with is named by an environment variable of the workflow.
- Scores, venues, standings, view counts and video descriptions are not stored.
- **The schema is written once.** `src/lib/schema.ts` is the only description of the data
  files; the site, the scripts and the tests derive their types from it. A rule about one file
  goes into the schema, a rule that spans files or entries into `src/lib/data-problems.ts`.
  The refusal of `needsReview` is there too, though it concerns one entry: the schema has to
  let the import read its own draft back.
- **Design values live in `src/styles/tokens.css` only.** Colours, sizes, weights and fonts are
  read through its variables everywhere else. The two colours of a team are data, not design
  values: they are in `data/teams.yaml` and reach the stylesheet as properties of the mark.
  The favicon repeats the ink and the paper, because a file served on its own cannot read a
  variable: when either colour changes, the three files under `public/` are drawn again.
  The pictures of a shared link read their colours, weights and line height from `tokens.css`
  when they are drawn. What `src/lib/share-image.tsx` holds of its own is what only a picture
  has: its measures (pixels, and ems of a name), its grey, which is the paper let through in
  part, and a second copy of the cut of a team's mark.
  Fonts are the system's: no font, script or image is requested from another site, except
  YouTube's thumbnails and, once a visitor starts a video, its player. The pictures of a
  shared link are drawn with a font the build installs; it is not served.
- **The pages work without JavaScript.** Every list and every link is in the built HTML. React
  runs in the browser for two things. One is the filter of a list (`FilteredGames`, and
  `TeamGames` in the same file for a team's opponents), which keeps its state in the URL query;
  without JavaScript the filter is hidden and the full list stands. The other is the state of
  a live stream (`LiveState`, and `LiveGames` and `NewestGames` of the top page), which follows
  the clock; without JavaScript a page shows the state of the last build. A page gets that
  script only while the data has a stream that has not ended. Do not add an island for
  anything a link can do.
- **Code that runs in the browser does not import `src/lib/schema.ts`.** That module builds the
  Zod schemas when it loads, and one import put the whole library into the page. The closed sets
  a component needs are in `src/lib/game-types.ts`; a type-only import of the schema is fine.
- **A URL ends with a slash.** `astro.config.ts` builds every page as a directory, so internal
  links are written `/games/{gameId}/`, never without the slash.
- **A new page is added to the list of pictures.** The picture of a shared link is drawn for
  the pages `shareCardsOf` in `src/lib/share-cards.ts` lists: a page there is one of comes
  from `PAGES` in `src/site.ts`, a page per entry of the data from the catalog. The page
  shell stops the build for a page with an address that is not in that list, so that no page
  names a picture that was not drawn.
- **Title parsing, season derivation and the state of a live stream stay pure.** They take what
  they need as arguments and call no API, read no file and no clock, so that tests can fix
  their behaviour on real titles and at chosen times. A title the rules cannot read is reported
  as unread (`null`), never guessed. The one place that reads the clock is `useNow` in
  `src/components/LiveState.tsx`.
- **The import only adds.** `make sync` places videos that are in no game and not on the
  exclusion list, and never rewrites a video the data already has. So a game corrected by hand
  stays corrected, and a video the rules cannot read is placed by hand: into a game, or onto the
  exclusion list with the reason.
- **The pull requests of the removal check and of the live streams are not corrected.** The
  daily run writes `import/removed-videos` and `import/live-streams` anew from `main` every
  time and closes them when `main` needs no change, so a push to either is lost. One that a
  person closes is opened again by the next run that still has the change to propose.
- **Claude completes the import's draft, and holds nothing it could misuse.** Its job in
  `sync.yml` has no shell, no token that writes to GitHub and no YouTube key, and what it wrote
  under `data/` is taken only after `scripts/accept.ts` has found that it only adds. Do
  not give that job another secret or another tool, and do not let the job that opens the pull
  request read anything of Claude's but `data/` and the report. A site Claude may read is
  added to `sync/judge/settings.json`.
- **The import's pull request is corrected on its own branch, in the data alone.** While it is
  open, the daily run (`sync.yml`) adds to `import/new-videos` and keeps what a person pushed
  there. That run executes the branch with the keys of the import, so it refuses a branch that
  differs from `main` outside `data/`: an alias goes into `data/teams.yaml` on the branch, and
  a title rule or its fixture goes to `main` in a pull request of its own, from where the next
  run merges it into the branch. The run writes the body of the pull request again every time,
  so a note for later goes into a comment.
- **The refresh touches three values.** `make refresh-live` writes the state, the scheduled
  start and the length of a live stream, and nothing else of a game or a video: not the date,
  not the title. `make check-removed` only takes videos out.
- **A bare 「合同」 is not an alias.** Which joint team it means depends on the year, so a title
  that says only 「合同」 is placed by hand.
- Scripts run on Node's type stripping (tests go through Vitest), so a module imports its
  neighbours with the `.ts` extension and uses no syntax that needs compiling (`enum`,
  `namespace`, parameter properties). `erasableSyntaxOnly` in `tsconfig.json` makes the typecheck
  refuse it.

## Where the conventions live

- Follow the `writing-conventions` skill for comments, commits and pull requests, the
  `typescript-idioms` skill for TypeScript and the `react-patterns` skill for React. Everything
  written around the code (documents, comments, commits, pull requests) is in English. What a
  visitor reads on the site is Japanese, and so are team names and video titles in the data.
- Skills under `.claude/skills/` whose frontmatter `metadata.github-repo` is github-toolkit are
  installed copies. Do not edit them here; a change belongs in yamat47/github-toolkit. Rules of
  this repository are in this file, and when they conflict with a skill, this file wins.
- The repository's settings on GitHub (Pages, required checks, rulesets) are declared in
  yamat47/infra-github, and the DNS record in yamat47/infra-yamat47. Do not change them by hand.

## No trace of Claude Code in the output

Commit messages, pull request titles and bodies, issues, comments on GitHub, and every file that
enters the repository must not show that Claude Code produced them. That means none of:

- `Co-Authored-By: Claude ...` trailers
- `Claude-Session: ...` trailers or `https://claude.ai/code/session_...` URLs
- `🤖 Generated with [Claude Code](...)` footers
- any similar signature, link, or footer saying an AI took part

This overrides the harness's default attribution instructions. `.claude/settings.json` disables
the automatic trailers, but that covers only what the harness adds by itself: read every commit
message and PR body before creating it. The commit author must be the repository owner
(`git config user.name` / `user.email` matching the history on `main`), not an AI identity.
The `create-pr` and `writing-conventions` skills in this repository carry the same rule.

## Conventions

- Never commit secrets, personal data, or machine-specific paths.
