# Requirements

Agreed on 2026-11-14. This file is the source for what the site does and does not do. A change
of scope is a change to this file, in the same pull request as the code.

## 1. Purpose

An unofficial fan site that arranges the game videos on the J.P.F.F East YouTube channel by
season, team and game type, and lets a visitor move from one game to the next. On YouTube itself
a game is hard to find by opponent or by season.

| Item | Decision |
| --- | --- |
| Channel | [J.P.F.F East](https://youtube.com/@jpffeast), channel ID `UCgJ7OL5RIVnTI1MlRsy61ig` |
| Audience | Public: fans, players and staff of the teams, anyone |
| Standing | Unofficial fan site, not affiliated with JPFF |
| Videos | Embedded from YouTube only. Nothing is re-hosted or redistributed |
| Revenue | None. No advertising and no analytics |
| Language | Japanese only |
| Reference | Holodex, but only for "games are linked to each other and easy to follow" |
| Address | `jpff-east-filmroom` under the existing custom domain |
| Name | JPFF East 試合検索. The name does not carry 「非公式」: the footer of every page and the about page say that the site is unofficial |

The channel carries official games, filmed for scouting, with no commentary or captions. The
site adds no commentary or editing either: it arranges the videos and links them.

## 2. Scope

The site arranges game videos by game, and nothing else. It holds no scores and nothing about
single plays.

In scope:

- Every game video on the channel, past ones included.
- Three tags per game: season, the two teams, game type.
- A game split over several videos is one game page with the videos in order.
- A YouTube live stream is listed from "scheduled" through "live" and stays as an archive.
- New videos are fetched automatically and arrive as a pull request with draft tags. A person
  corrects and merges it.
- A video that was deleted or made private is detected, and a pull request removes it.

Out of scope:

- Scores, venues, standings, block assignments.
- Tags on plays or timestamps.
- Videos that are not games (they go to the exclusion list when found).
- A second upload of a game that is already shown: the same footage converted again, cut
  differently, or uploaded by mistake. One version is on the game page and the others go to the
  exclusion list, each naming the game. The site does not link to them.
- Linking a merged or joint team to the teams it came from.
- Favorites, multi-view, watch history, a page per matchup. The meetings of two teams are a team
  page narrowed to one opponent.
- Analytics, a contact form, login, comments.
- Downloading or re-uploading video files.
- A server or a database. The site is static.

## 3. Tags

There are three kinds of tag, season, game type and team, and each is attached to a game.

### Season

- A season runs from March 1 to the last day of February of the next year. Its label and its ID
  have the form `2026-2027`.
- It is derived from the game date in Japan time: March to December belong to "that year - next
  year", January and February to "previous year - that year".
- Spring league games and scrimmages go into the season their date falls in. Spring and autumn
  are not separate seasons.
- The season of a game can be overwritten by hand in the data, for exceptions such as a final
  that slips into March.

### Game type

| ID | Shown as | Covers |
| --- | --- | --- |
| `league` | リーグ戦 | Official regular season games, spring league included |
| `playoff` | プレーオフ | Playoffs, finals, bowl games, national tournaments (Ocean Bowl and the like) |
| `allstar` | オールスター | All-star and select games |
| `other` | その他 | Scrimmages and anything the three above do not cover |

### Team

- Each team that appears in a title is registered as one team.
- A merged team or a joint team is a team of its own, separate from the teams it came from. It
  is not shown on their pages.
- Different spellings of one team are registered as aliases of that team. 「WG＆ブロンコス合同」
  and 「ワイルドギース&東京ブロンコス」 are the same joint team.
- Whether a spelling is an alias or another team is decided by a person in pull request review.
- The select teams of an all-star game are teams like any other, with a page of their own.
- Each team has two colours, the main one first. They are drawn as a small mark beside the
  team's name wherever the name stands, and nowhere without the name. A joint team has the main
  colour of each of its two teams. The colours are those of the uniform or the logo, read from
  the team's own site or given by a person who knows the team. They are near values and not an
  official specification.

The seed is the ten teams of the 2026-2027 season on the
[official site](https://jpffeast.jimdofree.com/): 立川ファルコンズ, 鎌倉ラザロ, 群馬スタリオンズ,
浦和ウラワーズ, 川崎グリズリーズ, 東海シーガルズ, ギースブロンコス合同チーム, ブランディングス,
甲府厚木タイタンズ, 所沢アウトローズ. Teams of earlier seasons come out of the titles in the
first full import.

## 4. Pages and URLs

Four kinds of page carry the site: top, game, team and season. Every page links to game pages.
The design is for a phone first.

| Page | URL | Content |
| --- | --- | --- |
| Top | `/` | Live and scheduled games at the top, only when there are any. Then the ways into the games: every team, every season, and the four newest games |
| Games | `/games/` | Every game, newest first, under a heading per season, filtered by team, season and type |
| Game | `/games/{gameId}/` | The two teams, game date, type, season, player, the other meetings of the two teams, the other games of the day, each team's games around this one |
| Team | `/teams/{teamId}/` | Every game of the team, grouped by season, newest first, filtered by opponent |
| Season | `/seasons/{seasonId}/` | Every game of the season, newest first, filtered by type |
| Teams | `/teams/` | Every team with its number of games, and the last season of a team that plays no more |
| Seasons | `/seasons/` | Every season with its number of games |
| About | `/about/` | That the site is unofficial, where the videos come from, a link to the official channel |

### Top page

The page a visitor opens first shows what the site can be searched by, and not a list of every
game. Its sections stand one under the other, each as wide as the page. While a stream is
scheduled or on air, 「ライブ配信」 stands above them (section 8).

1. Teams (「チームから探す」): every team that has a game, the teams of the newest season first,
   then the teams that play no more, each group in the order of `data/teams.yaml`. A team is of
   the newest season once it has a game in it, so at the start of a season a team stands among
   the others until its first game is on the site. On a desk
   they are a grid of tiles, each with the number of games and, for a team that plays no more,
   its last season (「22試合・2025-2026まで」, or 「のみ」 for a team of one season). On a phone they
   are one row of chips to swipe, with the names alone. The heading links to the page of teams.
2. Seasons (「シーズンから探す」): every season with its number of games, as links.
3. The newest games (「最新の試合」): the four newest that are not under 「ライブ配信」, with a
   link to the page of the newest season. On a desk they are cards on the columns of the team
   tiles; on a phone they are rows.

### Game page

The centre of the site. After a video, the visitor goes straight on to the next game.

1. Heading: "A vs B" in the order of the title, each name a link to that team's page. The
   names read as the title they are: no blue and no line under them, and a line under the
   name only where a pointer is over it. Under the heading, in one line of text, the game
   date, the type and the season, which links to the season page.
2. Player: the YouTube embed. Split videos are stacked, each under a heading "Part 1", "Part 2".
3. Under each player, a link "YouTubeで開く". The original title of a video is not shown.
4. The other games between the same two teams (「この対戦のほかの試合」), newest first. A row
   shows the date and the type, because the teams are those of the page.
5. The other games of the same day (「同じ日の試合」).
6. For each of the two teams, its games around this one: the two that follow it and the five
   before it, newest first, under a heading per season. The game on the page is in the list,
   marked 「この試合」, so that a visitor sees where it stands. A row names the opponent alone.
   The list stands under the team's name, with a link 「全N試合」 to the team page.

On a desk the two lists of 6 stand in a column beside the video; on a phone they follow 5.
Lists 4 and 5 leave out the game on the page, and a list with no game in it is left out, heading
and all.

### Team page

The team's games stand under a heading per season. A row names the opponent alone (「vs 相手」),
because every game on the page is this team's. The opponents are the filter of the page: each is
a button with the number of games against it, the opponent met most often first, and 「すべて」
opens the filter again. On a desk the buttons are a column beside the list; on a phone they are
one row to swipe.

### Rules for every page

- A game is a row of a list: the thumbnail, the date, the two teams as 「A vs B」 and the type
  as text. On a desk that is one line; on a phone the two teams stand one above the other
  beside the thumbnail. A row leaves out what its page has already said: the date among the
  other games of a day, one of the two teams on that team's page. No type has a colour or a
  badge of its own. A split game adds the number of videos, and a live stream that has not
  ended its state on a line of its own, under the teams.
- A date is written `2026/10/04` wherever it stands: with its year, without a weekday and
  without the words for year, month and day, so that the line under a game's title fits a
  phone. A season spans two years, so a row under a season heading keeps the year too.
- A team's name is written in full and is not broken in the middle. Where it does not fit in a
  line it breaks at the sign that joins two names (「&」「・」).
- Bold type is for headings and for what is selected. A name in a list is not bold.
- The navigation has three entries: every game, teams and seasons. The name of the site leads
  to the top page. The about page is linked from the footer.
- Thumbnails point at YouTube's thumbnail URLs. No image is copied.
- The player loads its iframe only after the thumbnail is pressed, to keep the first paint light.
  Until then it is a link to the video on YouTube, so it works without JavaScript. The iframe
  comes from `youtube-nocookie.com`.
- The state of a filter is in the URL query, for example
  `/games/?season=2026-2027&team=kamakura-lazaro&type=league` on the page of every game and
  `/teams/tachikawa-falcons/?team=kawasaki-grizzlies` on a team page narrowed to one opponent.
- A select of a filter has no label beside it. Until a value is chosen it shows its own name
  (「チーム」「シーズン」「種別」), and choosing that entry again opens the filter. A select that
  narrows the list has a heavier border.
- `gameId` is eight lower-case letters and digits, for example `k7m2x9qd`, short enough to
  pass on. `0`, `o`, `1`, `l` and `i` are not among them: they are read as one another. It
  names the game, not a video, so a split game still has one URL.
- A correction does not break a published URL. The ID is drawn by chance when the game enters
  the data and says nothing of the game, so correcting the date or the teams leaves it, and
  with it the URL of the game page, as it is. An ID is never changed and never given to
  another game. A game whose videos are all gone is removed (section 6), and its URL goes
  with it. When such a game comes back, because its video is public again or was uploaded
  again, the import drafts it with a new ID, as it cannot know the old one; the person who
  merges that draft puts back the ID the game had, so that the links to it work again.
- Until 2026-11-17 an ID spelled out the date and the teams
  (`2026-10-04-kamakura-lazaro-vs-tokai-seagulls`). Those URLs were public for one day and
  lead nowhere now: no page forwards them.
- A link to a page shows, where it is shared, the page's own title and description and a
  picture of 1200 by 630 that says what the page is of. The picture stands beside the page,
  at `{path of the page}og-image.png`:
  - a game page: its date and its two teams, each with the mark of its colours;
  - a team page: the team, with its mark;
  - a season page and each of the pages there is one of (every game, teams, seasons, about):
    the title of the page;
  - the top page: the mark and the name of the site. A page without a picture of its own, as
    the not-found page, shows this one.

  Every picture carries the name of the site and says that it is unofficial. The build draws
  them, so a new game has its picture when its pull request is merged, and it stops for a
  page with an address that is not in the list the pictures are drawn from. A name stays on
  one line inside the picture: it is written smaller the longer it is, down to a smallest
  size that 24 letters fit in. A longer name would reach into the margin and then over the
  edges. A test draws every picture of the site and fails on such a name, so a team cannot be
  registered with one before a person has decided what the picture does with it. A game page
  does not use the thumbnail of its video for this.
- The footer of every page says in one sentence that the site is an unofficial fan site and
  that the videos are those of the official channel. It links to the official channel, the
  official site and the about page.

## 5. Data model

All data lives in files in this repository. A game is the unit, and videos are its children,
which is what makes a split game natural.

| File | Role |
| --- | --- |
| `data/teams.yaml` | The teams, their two colours and their aliases |
| `data/games/{seasonId}.json` | Games and their videos, one file per season so that a pull request diff stays readable |
| `data/excluded.json` | IDs of videos that are in no game, with the reason (not a game, or a second upload of one), so that they do not come back in a pull request |

A team:

```yaml
- id: geese-broncos            # lower-case letters and hyphens, used in URLs
  name: ギースブロンコス合同チーム   # shown on the site
  colors: ["#2459c9", "#d4232b"] # the mark beside the name, main colour first (section 3)
  aliases:                     # spellings found in titles, matched exactly after normalization
    - WG&ブロンコス合同
    - ワイルドギース&東京ブロンコス
```

A title names a team by its `name` or by one of its `aliases`; the two together are the alias
dictionary of section 7.

A game and its videos:

```json
{
  "id": "k7m2x9qd",
  "date": "2026-10-25",
  "season": "2026-2027",
  "type": "league",
  "teams": ["kofu-atsugi-titans", "geese-broncos"],
  "needsReview": false,
  "videos": [
    {
      "videoId": "XXXXXXXXXXX",
      "part": 1,
      "title": "2026/10/25 甲府厚木タイタンズvsWG＆ブロンコス合同",
      "publishedAt": "2026-10-27T03:00:00Z",
      "durationSec": 1797,
      "live": null
    }
  ]
}
```

| Field | Meaning |
| --- | --- |
| `id` | Eight lower-case letters and digits, without `0`, `o`, `1`, `l` and `i`, drawn by chance: by the import for a game it drafts, by `make game-id` for a game a person places by hand. It is the URL of the game page and never changes (section 4) |
| `date` | Game date in Japan time. The date in the title wins, unless the league's or a team's own record shows the title is wrong; such a date is set by hand |
| `season` | By default the value derived from `date`. Rewritten by hand only for an exception |
| `type` | `league` / `playoff` / `allstar` / `other` |
| `teams` | Two team IDs, in the order of the title |
| `needsReview` | `true` when the automatic judgement is unsure, or a person placing a game by hand leaves a decision open. A type of `league` by default does not set it (section 7). Set to `false` by the person who checks it in the pull request. A game that still has `true` is not merged: the check of the data refuses it |
| `videos[].part` | Order of split videos. `1` for a single video |
| `videos[].durationSec` | Length in seconds. `null` for a live stream that has not ended, or whose length YouTube does not give yet. Only a live stream is without a length |
| `videos[].title` | The title on YouTube as written. Used to verify the parsing, and as the name a screen reader gives the player. Not shown on the page |
| `videos[].live` | `null` for an ordinary video. For a live stream `{ "status": "upcoming" \| "live" \| "archived", "scheduledStartTime": "..." }`. A stream that was started without a schedule has the time it began at |

Checked by CI on every change:

- Every ID in `teams` exists in `teams.yaml`.
- No `videoId` appears twice across all games and the exclusion list.
- No game `id` appears twice, and no two games have the same date and the same two teams: the
  videos of one game are its parts, and the import finds the game of a new video by these.
- No alias is registered for more than one team.
- The season in a game file's name equals the `season` of every game in it.
- No game has `needsReview: true`. The schema allows the value, because the import writes it
  into a draft; the check is what keeps a draft from being merged before a person has looked.

View counts, descriptions, scores and venues are not stored.

## 6. Update flow

New videos are picked up automatically, and a person reviews and merges the pull request that
carries their draft tags. Nothing reaches the site without a person's check: every change the
automation makes is a pull request, and the automation never merges one, nor turns on
auto-merge for one.

One workflow, `sync.yml`, runs once a day and does the three things below. Each leaves a pull
request of its own, so that a removal or the state of a stream does not wait for the check of a
draft.

### Fetching new videos (GitHub Actions, once a day)

1. Get the channel's uploads with the YouTube Data API.
2. Compare with the known video IDs (games and exclusion list) and keep the unknown ones.
3. Get their details: title, publication time, length, live information.
4. Parse the title into a game date and two teams (section 7).
5. Let Claude decide what the rules could not: the game type, an unknown spelling, whether a
   video is a game (section 7).
6. If a game with the same date and the same two teams exists, add the video to it (a split
   game). Otherwise create a game, with a new ID.
7. Commit to a branch and open a pull request. If an import pull request is still open, update
   it.
8. When a person has checked, corrected and merged it, the build and the deployment run.

The pull request body has a table with, per video, the original title, the parse result, the
estimated type with its grounds, and whether it needs review. A video judged not to be a game is
in the same pull request as an addition to the exclusion list.

The workflow is `sync.yml`. Steps 1 to 4 and 6 are its first job, step 5 its second and step 7
its third (section 7 says why they are apart).

While the import's pull request is open, a run works on the branch of that pull request
(`import/new-videos`) and not on `main`. A person corrects the draft on that branch, and the
import only adds: a run that began again from `main` would drop the corrections and draw every
game ID anew. `main` is merged into the branch first, so that a title rule or an alias merged
since then reads the new videos. The body of the pull request is written again on every run. It
lists everything the pull request adds to `main` as it stands on the branch, not what the last
run added.

Only the data is corrected on that branch. The run executes what the branch holds, with the
keys of section 10, and nothing protects the branch as the ruleset protects `main`. So a run
refuses a branch that differs from `main` outside `data/`. A new alias is data
(`data/teams.yaml`). A title rule and its fixture are not: they reach `main` through a pull
request of their own, and the next run merges them into the branch.

A video the rules cannot read changes no file. It is listed in the body, and the run fails
while there is one, with a pull request open or without: the failed run is the notice that a
video waits for a person, who places it in a game or on the exclusion list.

The commits and the pull request are those of a GitHub App (section 10). A pull request opened
with the token of the workflow itself would start no CI, and the check of the data is what
lets a person merge it. GitHub signs the commits the App creates through its API, which `main`
asks of every commit.

### Detecting removed videos (GitHub Actions, once a day)

1. Ask the YouTube Data API for every video of every game. The exclusion list is not asked: a
   video that is gone is not offered by the import either way.
2. Find the ones that are not returned. A video that was deleted and one that was made private
   look the same: an API key gets neither.
3. Open a pull request that removes them. A game with no video left is removed whole. A video
   that stays keeps its part number, so that a part uploaded again takes the place of the one
   that went.
4. When a person merges it, they disappear from the site.

An answer without a single video fails the check: that is a fault of the key or of the API, and
a draft that removes every game helps nobody.

The pull request (`import/removed-videos`) is not corrected by hand. Every run starts from
`main` and asks again, writes the branch anew, and closes the pull request once nothing is to
be removed: a video that is public again stays. A pull request a person closed comes back with
the next run, as long as YouTube still does not return the video.

### Refreshing the live streams (GitHub Actions, once a day)

For games already merged, these mechanically determined values are brought up to date:

- The state of a live stream (scheduled, live, archived) and a change of its scheduled start.
- The length of the video, known once the stream has ended.

The refresh asks YouTube only for the streams the data does not have both the end and the
length of, and writes these values and nothing else. A stream YouTube no longer returns is
left to the removal check.

The values reach `main` through a pull request (`import/live-streams`) like every other change.
It holds no judgement and is written anew from `main` on every run, as the removal is. Once a
day is enough: the browser tells the state of a stream by the clock in the meantime
(section 8). Until 2026-12-13 the plan was to commit these values to `main` without a pull
request; that needed an identity the ruleset of `main` lets past, and a stream is not followed
closely enough to be worth one.

A stream that is put off to another day keeps its game date, which is not YouTube's to decide,
and changes no file. The job fails while there is one, which is the notice, until a person
has corrected the game.

### The first full import

- The same script runs from a local machine. It looks at every upload on every run, and
  `--season` limits which season's file it writes.
- One pull request per season, to keep each reviewable.
- The alias dictionary is made here: every spelling found in the titles is listed, and a
  person decides which team each names. The first import did this without Claude.

### By hand

- A data file can be edited and committed at any time.
- The daily workflow can also be started from the Actions page.
- `make sync`, `make check-removed` and `make refresh-live` run the import, the removal check
  and the refresh of the live streams from a local machine. Each writes the season files and
  prints what it did, as the body of a pull request.

## 7. Title parsing and Claude's judgement

Rules extract the game date and the teams. Only what rules cannot decide goes to Claude. Both
results pass pull request review.

Titles seen so far (October 2026):

```
2026/10/25 甲府厚木タイタンズvsWG＆ブロンコス合同
2026/10/11 ワイルドギース&東京ブロンコスvs所沢アウトローズ
2026/10/11 ブランディングスvs甲府厚木タイタンズ
2026 10 4 川崎グリズリーズvs群馬スタリオンズ
2026 10 4 鎌倉ラザロvs東海シーガルズ
```

Three habits show: the date is separated by slashes or by spaces, `vs` has spaces around it or
not, and one team appears under different spellings.

The channel's video list on 2026-11-15 showed more in the titles of 2025. The five titles above
are written here as that list has them; `vs` with spaces around it is in
`20251102 横浜甲府合同チーム vs ブランディングス`, which also writes its date as eight digits.
Playoff titles name the occasion first (`2025/12/07 プレーオフ 東海シーガルズvsワイルドギース`),
one kind with a year and no date (`2025準決勝　川崎グリズリーズvs浦和ウラワーズ`). A title without
a full date is read as having no date. The titles of that list are in
`tests/fixtures/titles.txt`.

### Rules

1. Normalize: Unicode NFKC turns full-width letters, digits and symbols into half-width ones,
   and runs of spaces become one.
2. Date: read "year month day" at the start. The separator may be `/`, a space, `-` or `.`, and
   month and day may have one digit or two. Eight digits with no separator (`20251102`) are a
   date too.
3. Matchup: split the rest at `vs`, in any case, with or without spaces around it.
4. Label: what stands between the date and the first team is not part of its name when it is
   the game's number on that day (`-1`, ` 2`, `①`, `2HD`), the round (`第4節`,
   `第13節第2試合`), the half the video covers (`前半`, `【後半】`), or a lone `-` or `_`.
5. Teams: match each side exactly against the alias dictionary. Words before the first team
   that name the occasion, as in 「プレーオフ 東海シーガルズ」 or 「2025準決勝 川崎グリズリーズ」,
   are not part of its name.
6. Split marker: words after the team name such as 「前半」「後半」「Part 2」「①」 become `part`.
   A number counts as a part only from 1 to 99, so a year at the end is not one. A quarter
   (`1Q` to `4Q`, before everything else or after the teams, also as `前半2Q`) is the part.
7. Type keywords: 「プレーオフ」「決勝」「ボウル」「オールスター」「練習試合」 and the like in the
   title decide the type.

The league's own result pages are the authority for the type: a game they list under a round
(第N節) is `league`, and one under プレーオフ, 準決勝 or ハーバーボウル is `playoff`. The first import
was checked against them game by game.

A title without a type keyword is drafted as `league`. Such a game is not marked `needsReview`
on that ground alone, by the rules or by Claude: nearly every game would be, and the mark would
no longer single out the games with something to decide.

A video whose date, `vs` or team could not be read is left unread by the rules and goes to
Claude. Older videos may be written differently, so the first import looked at the real data
and added rules.

### What Claude decides

Claude Code runs in the daily workflow, between the job that drafts by rule and the job that
opens the pull request. It is given the draft of that run and decides, for the games and the
videos of that run alone:

| Judgement | From | Written as |
| --- | --- | --- |
| Game type | The league's result pages, and the teams' own sites | The `type` of the drafted game. Left as drafted when nothing speaks against it |
| Unknown team spelling | The teams and their aliases, the league's page of teams, the teams' sites | An alias of a registered team, or a new team when its name and colours can be read |
| Game or not | Title and length | An entry of the exclusion list with the reason, or a game |
| A title the rules could not parse | Title, publication time, what the league and the teams publish | A game with its date and two teams |

It writes its decisions into the files under `data/` itself, and prints a report with the
grounds of each, which becomes part of the pull request body. A reply in a fixed shape that a
script applies was the first plan; it needs a piece of code per kind of decision, and adding a
team or placing a video that fits no rule is not one of a fixed set of kinds.

What limits Claude is what its job holds, since it reads titles and pages nobody here wrote and
any of them can carry instructions aimed at an agent:

- Its job has the token Claude Code signs in with and no other secret: no token that can write
  to GitHub, no YouTube key.
- It has no shell. It can read the checkout, write under `data/`, and fetch pages from the
  league's site and the sites of the teams that the league links to. Every other call is denied
  (`sync/judge/settings.json`). Instagram is not on the list: it refuses a request that is not
  a browser's (HTTP 429 on 2026-12-13).
- It works on a checkout of `main` with the draft's `data/` in it, so the instructions and
  settings Claude Code loads are code that was reviewed and merged.
- The job that opens the pull request takes nothing from it but `data/` and the report, and
  only after a check without a model (`scripts/accept.ts`). A game, a video, a team and an
  entry of the exclusion list that were there before the run are unchanged, except that a game
  may have gained videos and a team aliases. What is added is made of the run: a video the
  rules placed or left unread, as YouTube gave it, and for a new game an ID that was drawn for
  the run. No line of `teams.yaml` is changed or removed, no other file lies under `data/`, and
  the data is consistent. A draft that fails is dropped whole, and the pull request is opened
  from the rule results alone, with what was refused in its body.
- The body lists, in the part a script writes, every team, alias and entry of the exclusion
  list the pull request adds. They carry no mark, and Claude's own report is not what a check
  of Claude's decisions should rest on.
- A run in which Claude does not finish opens the pull request from the rule results alone too.

Claude marks `needsReview` on a game it created and on a game with a doubt it could not
settle. The check of the data keeps a marked game from being merged (section 5).

A title Claude had to read is listed in its report with the reading. The rule or the fixture
that makes the title rules read it next time is written by a person, in a pull request to
`main` of its own: the branch of the import may differ from `main` in the data alone
(section 6).

- The model is named by an environment variable of the workflow, never in the code.
- The CLI is pinned in `sync/judge-cli/package.json` at the root of the repository, and Dependabot
  bumps it. Under `.github/workflows/`, where the job's other files are, it cannot.
- Nothing reaches the site on Claude's judgement alone.

## 8. Live streams

A game streamed on YouTube Live gets its game page while it is scheduled, and the state moves on
to live and archived. Bowl games and a few others are expected.

| State | On the top page | On the game page |
| --- | --- | --- |
| `upcoming` | At the top, under 「ライブ配信」, with the scheduled start as 「13:00 配信予定」 | The embed (YouTube's waiting screen), and the scheduled start under the game date |
| `live` | At the top, under 「ライブ配信」, with 「配信中」 in red | The embed plays the stream, and 「配信中」 stands under the game date |
| `archived` | Not there: it is a game like any other, among the newest games while it is one of them | Like an ordinary game |

- State and scheduled start come from the video resource of the YouTube Data API
  (`snippet.liveBroadcastContent` and `liveStreamingDetails`). Check the field names against the
  API reference when implementing.
- The game date is the date in the title, or else the date of the scheduled start in Japan time.
  A game dated by its stream is drafted with `needsReview`: YouTube reports a video released
  as a premiere like a stream, and the day of a release is not the day of a game.
- A new stream goes through a pull request like any other video. After the merge its state
  changes arrive once a day as a pull request of their own (section 6).
- A deleted stream is caught by the removal check.
- YouTube gives the length of a stream some time after its end. Until then the length is
  unknown, and the stream is still asked for.

The state is that of the last build, so with one import a day it lags. On the day of a stream
the data may still say "scheduled". The browser makes up for it by the clock alone, and shows
the first of these that holds:

1. The data says `archived`: an ordinary game.
2. Four hours or more have passed since the scheduled start: an ordinary game.
3. The data says `live`, or the scheduled start has passed: 「配信中」.
4. Otherwise: 「配信予定」 with the scheduled start.

A stream that starts late, or is put off on the day, is shown as live from the start the data
has, and one that runs longer than four hours as an ordinary game before it ends. All of these
are accepted, because the rule reads nothing but the clock. Without JavaScript a page shows the
state of the last build. The API also reports a scheduled end
(`liveStreamingDetails.scheduledEndTime`), which the site neither stores nor uses.

The clock is read where the state matters: under 「ライブ配信」 and 「最新の試合」 of the top page,
which a stream moves between, under the date of its game page, and in the lists that have a
filter. The other lists of a game page, the games around it included, show the state of the
last build. A page is sent the
script for this only while the data has a stream that has not ended: on every other day the top
page and the game pages are plain HTML.

The player is YouTube's embed, so the stream itself plays correctly even when the page is
stale.

## 9. Stack and layout

A static site written in TypeScript, published on GitHub Pages under a custom domain. No server
and no database.

| Area | Choice | Reason |
| --- | --- | --- |
| Site generation | Astro, static output | Most pages are lists and details built from data, with little interaction |
| Interactive parts | React, as Astro islands | Only the filter of a list of games (the page of every game, a season page, a team page) and the live state switch |
| Data validation | Zod | One schema shared by the site and the import scripts |
| Pictures of a shared link | satori and resvg, with Noto Sans JP from a package | Drawn at build time from the data, so a new game needs no picture made by hand. The font is used by the build alone and is not served |
| Import scripts | Node.js and TypeScript | Same language and types as the site |
| Tests | Vitest | Title parsing and season derivation, verified on real titles |
| Automation | GitHub Actions | Import, removal check, validation, deployment |
| Hosting | GitHub Pages with a custom domain | The author's other sites are published the same way |
| External services | YouTube Data API v3, Claude Code | Video information, the judgement of what the title rules cannot decide |

```
.
├── data/
│   ├── teams.yaml
│   ├── excluded.json
│   └── games/
│       └── 2026-2027.json
├── src/
│   ├── pages/            index, games/ and games/[id], teams/ and teams/[id], seasons/ and seasons/[id], about,
│   │                     [...page]/og-image.png (the picture of a shared link, beside every page)
│   ├── components/       GameRow, GameList, TeamLabel, TeamTimeline, FilteredGames, LiveState, TopGames, Player, ExternalMark
│   └── lib/              schema (Zod), game IDs, season derivation, the state of a live stream, data loading,
│                         which page has which picture of a shared link, and the drawing of them
├── scripts/
│   ├── sync.ts           import of new videos (--season writes one season only)
│   ├── check-removed.ts  removal check
│   ├── refresh-live.ts   state and length of the live streams
│   ├── parse-title.ts    title parsing
│   ├── youtube.ts        YouTube Data API calls
│   ├── draft-games.ts    placing new videos into games by rule
│   ├── removed-videos.ts taking the videos YouTube no longer returns out of the games
│   ├── live-state.ts     what the refresh changes of a stream
│   ├── season-files.ts   writing the season files
│   ├── new-game-id.ts    an unused ID for a game placed by hand
│   ├── additions.ts      what keeps a completed draft out of a pull request
│   ├── accept.ts         accepting the files of a completed draft, or refusing them
│   ├── accept-draft.ts   the command that does so on data/
│   └── validate.ts       data validation
├── tests/
│   └── fixtures/titles.txt   real titles, collected over time
├── sync/judge-cli/       the pinned CLI of Claude Code that sync.yml installs
└── .github/workflows/
    ├── ci.yml            per pull request: validation, tests, build
    ├── deploy.yml        on push to main: build and publish
    ├── sync.yml          once a day, and by hand: the import, the removal check and the
    │                     refresh of the live streams, each as a pull request
    ├── sync/             the steps of sync.yml that are scripts: the branch the import works
    │                     on, the commit, and the pull requests
    ├── sync/judge/       what Claude Code runs with: its prompt and its settings
    └── update-skills.yml once a month: the agent skills under .claude/skills/
```

- `deploy.yml` checks the types and the data again before it builds the site and hands it to
  GitHub Pages. The Pages site and its custom domain are declared in yamat47/infra-github and
  the DNS record in yamat47/infra-yamat47, not in this repository.
- Title parsing and season derivation are pure functions with no external API, fixed by tests.
- A few hundred games are expected, so the page of every game receives them all and filters in
  the browser. No search server.
- With JavaScript off, the lists and the links to game pages still work.
- No team logos or photographs. Text, the mark of a team's two colours and YouTube thumbnails
  only. The site has a mark of its own, a football in the black and white of the pages, and
  uses it as its favicon and on the pictures of a shared link, and nowhere on a page. It is
  not the league's logo.
- The look: white, black and grey, text first, phone first. Two colours carry meaning, the blue
  of a link and the red of a live stream. The only other colour is the mark of a team's two
  colours beside its name, which is data and not a design value. System fonts only, so that no
  font is requested from another site. A list of games is rows with a small thumbnail, one
  line to a row on a wide screen; the matchup on a game page is the largest text on the site.
  Every design value is in `src/styles/tokens.css`. The favicon alone repeats two of them,
  the black of the text and the white of the page, because a file served on its own cannot
  read a variable. The pictures of a shared link take their colours, weights and line height
  from that file when they are drawn. Their measures are their own, as nothing else on the
  site is 1200 by 630, and so is their grey: a picture is the page turned over, white on
  black, and its grey is the white let through in part. They are also the one place with a font that is not the system's: the
  build draws their letters with Noto Sans JP, which it installs as a package, because the
  machine that builds the site has no Japanese font. The font is not served: only the drawn
  letters are in the pictures.

## 10. Operations

Day to day there is one task: check the pull requests that were opened and merge them. The
running cost is the domain. Claude Code runs on the owner's subscription.

| Secret | Used for | Kept in |
| --- | --- | --- |
| `YOUTUBE_API_KEY` | Video information | The `run` environment of GitHub Actions, a local `.env` |
| `CLAUDE_CODE_OAUTH_TOKEN` | Signs Claude Code in for the judgement (section 7). Issued with `claude setup-token`, valid for a year | The `run` environment |
| `APP_CLIENT_ID`, `APP_PRIVATE_KEY` | The GitHub App the daily workflow opens its pull requests as | The `run` environment |

`.env` is never committed. The repository is public, so no key may appear in code or logs.

The scheduled workflows read their secrets from the Actions environment `run`, which only
`main` may use, so a branch that edits a workflow reaches none of them. The one branch a
scheduled run checks out besides `main` is that of the import's open pull request, and only
while it differs from `main` in the data alone (section 6). The environment is declared in
yamat47/infra-github; the values are set by hand.

The GitHub App is registered by hand under the owner's account and installed on this
repository alone. It may read and write contents and pull requests, and nothing else.

The YouTube key: create a project in Google Cloud Console, enable "YouTube Data API v3", create
an API key under "Credentials", and restrict it to that API. Only public data is read, so no
OAuth is needed.

Quota, from the [official cost table](https://developers.google.com/youtube/v3/determine_quota_cost):
10,000 units a day by default, and `playlistItems.list` and `videos.list` cost one unit a call.
The import uses a few units a day and the removal check one unit per 50 videos. `search.list` is
limited to 100 calls a day and is not used. Claude is asked only when a run drafted a game or
left a video unread, a few times a week in a season. A trial on 2026-12-13 with two drafted
games and two unread videos took two and a half minutes.

When something fails:

- A failed import does not touch the published site. The next run retries.
- Failures are noticed through GitHub Actions notifications. No monitoring of its own.
- A pull request that fails data validation cannot be merged.
- GitHub disables the scheduled workflows of a public repository after 60 days without
  activity in the repository. Between two seasons the import changes nothing for months, and
  the schedule then lives on the other changes that reach the repository, such as the merges
  of dependency updates. A workflow that was disabled is enabled again from the Actions page.

On the site:

- The footer of every page and the about page say it is an unofficial fan site. The name of
  the site does not say it.
- The about page says that the site has no relation to JPFF, that the videos are embedded from
  the official channel and that the rights belong to their holders.
- Both link to the official channel and the official site.
- There is no contact form.

## 11. Acceptance and order of work

Done means: every game is listed, a visitor can move from game to game, and new videos arrive
as pull requests.

- Every game of the channel's videos has a game page, and a second upload of a game is the
  only game video that is on none. No other video is on a page.
- Every game page lists, as links, the other games between its two teams, the other games of
  its day, and each team's games around it, newest first.
- From the top page a visitor reaches every team and every season, and from there every game.
- The five titles in section 7 parse into the right date and teams (automated test).
- 「WG＆ブロンコス合同」 and 「ワイルドギース&東京ブロンコス」 resolve to the same team (automated
  test).
- Games on February 28 and March 1 fall into different seasons (automated test).
- Several videos of the same date and matchup appear on one game page in part order.
- A newly published video leads to a pull request on the next import, and merging it puts the
  game on the site.
- Reproducing a video that became private leads to a removal pull request.
- A scheduled live stream is at the top of the top page, and a game like any other once it has
  ended.
- At phone width the lists, the filter and playback work.

Order of work:

1. Repository skeleton, data schema, validation script, CI.
2. Title parsing and season derivation, with tests.
3. The fetch script and the first full import. The alias dictionary and the formats of old
   titles are settled here.
4. Pages: game, top, team, season.
5. Claude's judgement and the automated import pull request.
6. Live streams and the removal check.
7. Publication under the custom domain.

Step 3 can change the parsing rules, which is why real data comes before the pages.

Step 7 was done before steps 5 and 6, because the site is of use as soon as its pages are.

Step 5 is built (`sync.yml`).

Step 6 is built. The pages show a live stream, the import places one in a game, and the daily
workflow runs the removal check and the refresh of the live streams beside the import.

## 12. Open

Each has a working assumption so that the work does not stop.

| Item | Working assumption | Decided |
| --- | --- | --- |
| Renamed teams | One team with aliases. Only merged and joint teams are separate teams | When a renamed team first appears; the first import met none |
| Short aliases whose team depends on the year | Accepted, and left to pull request review. 「WG」「ギース」「東京」「ブロンコス」 name ワイルドギース and 東京ブロンコス, which play as one joint team from 2026-2027, and 「群馬」 names 群馬スタリオンズ, which played as a joint team in 2021-2022. The dictionary has no season, so a new title with such a name is drafted as the old team without a flag | When a title does it |

## Sources

- [J.P.F.F East on YouTube](https://youtube.com/@jpffeast): the channel and its ID.
- [JPFF East official site](https://jpffeast.jimdofree.com/): the teams of the 2026-2027 season
  and which are merged or joint.
- [JPFF East results of past seasons](https://jpffeast.jimdofree.com/過去のresult/), and the
  result pages of [2023-2024](https://jpffeast.jimdofree.com/2023-2024-seasonresult/),
  [2024-2025](https://jpffeast.jimdofree.com/2024-2025-seasonresult/) and
  [2025-2026](https://jpffeast.jimdofree.com/2025-2026-seasonresult/): every game by round, which
  decides league or playoff. Most give no dates.
- [JPFF East news](https://jpffeast.jimdofree.com/news/): the dates of the 2024 playoffs and of
  the 2018 all-star game.
- [東海シーガルズ, 試合](https://tokaiseagulls.com/試合/): the team's own record with the date of
  each of its games.
- [YouTube Data API quota costs](https://developers.google.com/youtube/v3/determine_quota_cost).
- The example titles are from the channel's video list as seen on 2026-11-14.
