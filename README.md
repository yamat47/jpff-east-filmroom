# jpff-east-filmroom

The source of JPFF East 試合検索, an unofficial fan site that arranges the game videos of the
[J.P.F.F East](https://youtube.com/@jpffeast) YouTube channel by season, team and game type. The
videos are embedded from YouTube; the site hosts none of them and is not affiliated with JPFF.

The site is at <https://jpff-east-filmroom.yamat47.me/>. A merge into `main` publishes it.

What the site does, how its data is modelled and the order it is built in are in
[docs/requirements.md](docs/requirements.md).

## Data

The site is built from the files under [`data/`](data/): the teams, the games of each season with
their videos, and the videos that are in no game, because they are not game footage or because
the game was uploaded more than once. `make validate` checks them
against the schema in [`src/lib/schema.ts`](src/lib/schema.ts) and against each other.

## Pages

The top page is the way in: every team, every season and the newest games, and above them the
live streams that are scheduled or on air. The page of every
game lists them newest first under a heading per season, with a filter by team, season and game
type whose state is in the URL. A game page shows the video and links on to the other games
between its two teams, the other games of the day and each team's games around it. A team page
lists the team's games and narrows them to one opponent; a season page lists the games of the
season.
The player is a link to YouTube until a visitor starts it, and nothing but YouTube's thumbnails
is loaded from another site before that.

## Importing videos

`make sync` asks the YouTube Data API for the channel's uploads, places the ones the data does
not know yet into games by the rules in [`scripts/parse-title.ts`](scripts/parse-title.ts),
writes the season files and prints a draft for the pull request body. A video the rules cannot
read is listed as unread and placed by hand; `make game-id` prints the ID for a game that is
made that way. The import needs `YOUTUBE_API_KEY` in `.env`
([`.env.example`](.env.example) says where the key comes from).

Once a day a workflow ([`sync.yml`](.github/workflows/sync.yml)) runs the same import, lets
Claude Code decide what the title rules could not (the type of a game, an unknown spelling of
a team, whether a video is a game at all), and leaves the draft as a pull request with the
grounds of each decision. While that is open, the next runs add to it.
The check of the data refuses a game the import marked as needing review, until a person has
checked it and set `needsReview` to `false`.

Two more commands ask YouTube about the videos the data already has, with the same key.
`make check-removed` takes the videos that were deleted or made private out of the season files
and prints the removal for a pull request body. `make refresh-live` brings the live streams up
to date: scheduled, on air or ended, and the length once a stream is over.
The daily workflow runs both as well, and leaves a pull request for each when something changed.

## Development

Everything runs in Docker; only Docker and `make` are needed on the host.

```sh
make setup   # build the image and install the dependencies
make up      # dev server at http://localhost:4321 (make down stops it)
make check   # typecheck, lint, test, validate the data, and build
make help    # list the targets
```

## Agent skills

The skills under `.claude/skills/` are not written here. They are installed from
[yamat47/github-toolkit](https://github.com/yamat47/github-toolkit) and committed, so do not edit
them in place: change them upstream and wait for the release.

```sh
gh skill install yamat47/github-toolkit <skill-name> --agent claude-code --scope project
```

| Skill | Used for |
| --- | --- |
| `create-pr` | from uncommitted changes to a draft pull request |
| `review-pr` | local review of a diff before it is pushed |
| `writing-conventions` | house style for comments, commits, pull requests and docs |
| `github-actions-workflows` | rules for editing `.github/workflows/` |
| `review-dependency-bump` | reviewing Dependabot's dependency bumps |
| `review-skill-update` | reviewing the pull requests `update-skills` opens |
| `typescript-idioms` | language-level TypeScript rules |
| `react-patterns` | React rules for the interactive parts of the pages |

`update-skills.yml` runs `gh skill update --all` monthly and opens a pull request with
`github.token`, which the `jpff-east-filmroom` entry in yamat47/infra-github allows
(`actions_can_create_pull_requests`).
