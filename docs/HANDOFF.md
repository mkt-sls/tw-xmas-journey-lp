# Top Win Christmas Journey — handoff 2026-12-23 (campaign extended to 3 January, 34 days)

For the next session. What is live, how the page behaves, what the owner decided.

## Read this first
- **TW is a redesign of the Jackpot page** `christmas_journey_lp` (GitHub repo of the same name under `mkt-sls`; local clone below). Same files, same logic; TW has its own Figma look, art and texts. TW was copied from JP commit `c77ebc4` (2026-11-18). **Before fixing anything, check whether JP already fixed it** (`git log` in JP) and port it, keeping TW's own art numbers. The owner's rule: check JP before asking the owner.
- Work rules of the owner: questions get answers; code changes only after the owner says "start"; pushes only after "push". Never run python in this repo.
- **Show before you ask** (owner 2026-11-26): every visual choice goes to the owner as before/after pictures FIRST, then the question. The owner cannot decide from text; a text-only question was rejected. Format: real-browser screenshots with phone emulation (390 and 320, every market), the option applied only in the browser DOM (repo untouched), options numbered side by side on one local HTML page, opened in the owner's browser; blur the focused element before the shot (the card close button keeps a focus ring after a click). After implementing: the same page again, with `main` vs the branch from the real code.

## Machines
Windows PC (used 2026-12-23): repo `D:\.claude\TW\tw-xmas-journey-lp`, Jackpot clone `D:\.claude\JP\christmas_journey_lp`. The check scripts find Playwright (npx cache) and Chrome by themselves. Low memory: with 4-5 browser checks at once some crashed ("Target crashed") and passed when run again in smaller parts. Parallel checks need separate copies of the repo with their own `node_modules`.

Mac (since 2026-11-26):
- Repo: `~/Documents/GitHub/tw/tw-xmas-journey-lp`. Jackpot reference clone: `~/Documents/GitHub/tw/christmas_journey_lp`.
- Playwright for the check scripts lives outside the repo, in `~/Documents/GitHub/tw/.tools`. Before any check:
  `export PLAYWRIGHT_MODULE=$HOME/Documents/GitHub/tw/.tools/node_modules/playwright/index.mjs CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"`
- A baseline of `main` in a git worktree needs a real copy of `node_modules`, not a symlink: with a symlink Vite refuses the web fonts and every measurement runs on the fallback font.

## Live state
- Live URL: https://mkt-sls.github.io/tw-xmas-journey-lp/ . GitHub Pages deploys on every push to `main`.
- Live page code = the merge `00fbcc4` (tw-days-27-34, 2026-12-23) plus docs commits after it. Checked on the live page: cards of days 25 and 27-34 in EN_GBP and DE show the offers and promo codes of the sheets.
- QA links: `?market=DE&date=2027-01-01` (any market id, any date). They work on GitHub Pages only, not in the zip.
- Markets on: DE, NL, EN_GBP, PL, RU, UA. Off: RO_MDL.

## Extended to 3 January (owner 2026-12-23)
- The campaign has 34 days: 27 December - 3 January added (`CAMPAIGN.days` in `src/config.js`). Offers of days 1-26 are unchanged. Same extension as Jackpot `c3c9c9e`. Statements below about "26 days" describe the state before this change.
- Source: texts sheet, rows 28-35 of tabs DE, NL, EN, PL and place names in UI ELEMENT rows 53-60 (the names repeat earlier days). RU / UA are built from tab DE. RO_MDL (off) stays at 26 days: extend it before turning it on.
- The client wrote the new rows in another layout ("Minimum deposit", "STORT & CLAIM", free spins under "CHRISTMAS BONUS"). `normaliseExtraDays()` in `scripts/import-sheet.mjs` puts them in the wording of days 1-26. The row "bet per free spin" (only in DE / NL, so also RU / UA) is kept.
- Header pill "1 December – 3 January · 34 gifts" and step 1 of "How it works" are our wording in every language (the sheet still says 1-26).
- Links and promo codes of days 27-34: tab TW EUROPE, read 2026-12-23, saved in `data/source/links-sheet.txt`. The host is rewritten to `top-win.global` like on days 1-26.
- **To confirm with the client, numbers:** all eight new offers differ between EUR (DE / NL) and EN / PL, e.g. 29 December 80% vs 45%. Both client sheets (texts and TW EUROPE) say the same, so the page shows each currency as it is. The EN / PL offers equal those of days 21, 2, 11, 12, 4, 23, 18, 20.
- The link preview image was made again (1 December – 3 January, 34 gifts).
- Eyebrow at 340 px and narrower: smaller type and padding (`src/styles/layout.css`), so the longer DE / PL period stays on one line at 320.
- Checks on 2026-12-23 (six markets on): `npm test` 152/152; check-santa 240/240 (26 December - 3 January + ended, 320/390/768/1366); check-label-centre 0 fails (320/360/390); check-header --labels at 320 all pass; check-pulse 4/4; check-modal-jump 36 cycles, 0 jumps (DE, 390 and 1440); check-texts 320/390/768 only the known title box, 1440 clean. Not new, also on days 1-26: check-line-ink at 320 reports PL title and "DARMOWYCH / SPINÓW" (1.4 and 2.4 px); check-headline at 320 reports two-line card buttons on DE, RU, UA (measured with the 15 px scrollbar gutter; on a 320 phone emulation the DE deposit button is one line, RU / UA were not looked at).

## Final page from 4 January (owner 2026-12-23)
- Approved and pushed by the owner on 2026-12-23 (merge of `tw-campaign-ended`); the zip was rebuilt from it.
- Replaces the decision of 2026-11-19 ("no message after the campaign"). From local midnight of 4 January (`campaignOver()` in `src/date.js`) the page shows `src/render/ended.js`: title (no date pill, owner), "The campaign has ended", thank-you line, button, Santa. No route, gifts or "How it works". An open card is closed at that midnight.
- Button: `links.logo` (https://top-win.global), same tab, no promo code.
- Texts `ended_title`, `ended_text`, `ended_cta`: table `OWN` in `scripts/import-sheet.mjs`, our wording, based on the Jackpot message.
- `route.js` still has the unused 'end' mode, kept so the file stays comparable with Jackpot. `check-santa` and `check-label-centre` no longer test a date after the campaign.
- QA: `?date=2027-01-04`; live switch: `?date=2027-01-03T23:59:50`.

## How the page behaves (owner decisions, with the code that does it)
- **Moldova (RO_MDL) is off** (owner 2026-11-26). `"enabled": false` in `data/markets.json`: not in the selector; `?market=RO_MDL`, a saved RO_MDL choice and a Romanian browser all get EN_GBP (`src/market.js`). Not in the build: the plugin in `vite.config.js` drops the market entry, its browser-map languages and its flag; the glob list in `src/i18n.js` excludes `data/cards/RO_MDL.json` and `data/ui/RO_MD.json`. Its data stays in the repo and the import scripts and tests still cover it. To turn it back on: remove `"enabled": false` and the two `!` patterns in `src/i18n.js`, update `src/market.test.js` and the `ro-MD` row in `src/date.test.js`. The locale tables in `src/i18n.js` / `src/market.js` still name `ro-MD` (generic language tables, like TR or IT).
- **Header**: logo + market selector only, like Jackpot. No LOG IN, no REGISTER. Logo centred on every layout, links to https://top-win.global in the same tab (owner 2026-12-02) (`links.logo` in `src/config.js`; where it lands per country is not our task). Selector button at 80% size, tap area 44 px. Styled scrollbars, page scrollbar 8 px. The ui strings `login` / `register` stay in `data/ui` but are not rendered.
- **Favicon**: `favicon.ico` (16, 32, 48 px), the same file as topwin-bet.icu.
- **Card T&C link**: "Full terms & conditions" opens https://top-win-uk.top/en/bonus-policy on every market and day, same tab (owner 2026-12-02).
- **Card rows**: every row between the min deposit and the CTA comes from the sheet (`raw`), incl. "Wagering: x20" and "Valid until: 23:59, <day> Dec". At 320 x 568 the deposit button is cut at the bottom of the card (the card scrolls); owner chose to keep it over a shorter card art.
- **Card dates** (render-time only, `data/cards` stays as imported):
  - Pill shows only the day ("DAY 8", "TAG 8", "DAG 8", "ZIUA 8") on every state (`dayOnly()` in `src/render/card.js`).
  - Locked title with the long month: "Opens: 8 December" (`opensLong()` + `longDate()` from `src/i18n.js`, no-break space).
  - Locked button shows only `ui.locked`.
  - Locked "come back" line: tomorrow keeps the sheet line; 2+ days away says "Come back on 9 December to unlock this gift" (`ui.come_back_on`, `comeBack()`). On phones only on Dec 1; on desktop every day.
- **Route labels** keep the short month ("IERI · 6 DEC.", "TODAY’S STOP · DEC 8"). Long month overflowed NL labels. Do not re-ask.
- **RO_MDL title on mobile**: `fitTitle()` in `src/render/intro.js` shrinks the title 0.5 px at a time (min 30) until `.intro__title-a` is one line (320 = 39.5 px, 360 = 45 px). Accent margin is in em (`calc(-0.087em - 0.2em + 0.19em)`) so the Ă breve stays clear of line 1.
- **Dec 1 mobile Santa**: `SANTA_SPOT.mobile.today[0]` = `[0, 0.28]` in `src/render/route.js` (0.27 breaks the 4 px board-to-line limit). Keeps the NL glove clear of the VANDAAG pill.
- **Valid until 23:59** = local time of each geo. Gifts open and close by the visitor's local day; nothing to change.
- **Data overrides** (kept in the importer, listed in `data/ISSUES.md`): day 21 RO min deposit 300 MDL (owner confirmed); day 12 = 78 free spins (the sheet now says the same); step 1 period "1 December – 3 January" (the sheet says 1–26). "How it works" step 3 stays title-only.
- **Our DE/NL/RO/PL translations** (strings not in the sheet, incl. `come_back_on`): approved by the owner, not sent to the client. Table in `data/ISSUES.md`.
- **Poland (PL, PLN)**, added 2026-11-26 (owner): cards from tab PL of the texts sheet, numbers checked against the PLN column of TW EUROPE (0 differences). UI ELEMENT has no PL column, so the UI strings (`PL_UI`, `OWN`) and the 26 place names (`PL_LOCATIONS`) in `scripts/import-sheet.mjs` are ours (owner approved; days 8 and 17 shortened to "Zimowa Latarnia" and "Piekarnia Mikołaja"). `normalisePl()` fixes tab PL on import (owner: use the client's text with these fixes): the plural after 2-4 ("83 DARMOWE SPINY", not "DARMOWYCH SPINÓW", 6 cards), the missing game line ("na <game>", from tab EN), and the missing colon after "Min. depozyt", "Wymagany obrót", "Ważne do" (without it the card drops those rows). Locked title keeps the client's "Otwiera się 8 grudnia" (no colon; `opensLong()` handles it). Short date without a dot ("8 GRU"), like tab PL. Selector: "Polski", after English; browser language `pl` picks PL.
- Kept on purpose vs Jackpot / Figma: Santa scale 0.8 (JP 0.62); footer gap 96 px (JP 74); footer colour lighter than Figma for contrast; today's golden ring fades with the pulse and is hidden under reduced motion.

## Changed on 2026-12-02 (all live after the push of 5375c29)
- **f37917e promotion renamed**: titles TOPWIN CHRISTMAS / WEIHNACHTEN / KERST / ŚWIĘTA (EN/DE/NL/PL; RO_MDL unchanged, market off). The browser tab = `campaign_title` per market. A long single word shrinks on phones (DE at 320 = 40.5 px). Logo link and card terms link now open in the same tab (owner).
- **ebae128 RU and UA markets** (EUR, same links as all markets, no GEO links). The client sheet has no RU/UA tabs: RU place names come from the sheet UI ELEMENT LOCATION column, RU UI mostly from Jackpot RU, UA is all our translation (owner: the client checks the translations; no review tables). Titles TOPWIN РОЖДЕСТВО / TOPWIN РІЗДВО; today label ОСТАНОВКА ДНЯ / ЗУПИНКА ДНЯ; UA button ВІДКРИЙ ПОДАРУНОК. Plural rule for free spins: 1 / 2–4 / 5+, except 11–14. Onest variable font for Cyrillic only (unicode-range U+0400-04FF under the 'Outfit Variable' family; Latin stays Outfit). New Christmas header logo `public/assets/logo-topwin-xmas.svg` (owner file), widths 124 mobile / 169 desktop so the letters match the old logo. Accepted case: RU Dec 22, Santa touches the today label at 390 and 768.
- **3eb74f5 hero subtitle** (owner texts, 6 languages, desktop only, one line at 1024 and 1440) and **link preview**: og/twitter tags in `index.html` + `public/assets/og/link-preview.jpg` 1200x630. `og:url` / `og:image` use the GitHub Pages origin; the LAUNCH comment in `index.html` says to change them when the final domain is known (the zip has the same GitHub Pages URLs).
- **5375c29 selector label** "English" (was "English (UK)", left over from the four English markets of Jackpot).
- **Deposit domain** (owner 2026-12-02): all 26 deposit links moved to `top-win.global` (path and query unchanged). The client sheet still has the old domain; `scripts/import-links.mjs` rewrites that host on import and fails if a link is not on `top-win.global`.
- **Trap for workers**: never link a temp worktree's `node_modules` as a junction to the main repo's `node_modules`. `git worktree remove --force` followed the junction and emptied the main `node_modules` (restored with `npm ci`).

## Client
- Waiting on the client: are the EN / PL offers of days 27-34 meant to differ from EUR? (see "Extended to 3 January"). RU and UA translations are ours; the client checks them (owner 2026-12-02).
- Tab PL issues (`data/ISSUES.md` items 2 and 3: plural "DARMOWE SPINY" on 6 cards, missing colons and game lines) are fixed on our side in the importer. Not sent to the client; the owner decides whether to tell them. If the client corrects tab PL, the importer accepts both forms.
- Last sheet reads 2026-12-23: texts sheet through the Drive connector (xlsx export), TW EUROPE in Chrome. TW EUROPE no longer has the MDL column and has a new "Newsletter link" column: do not paste a full new dump over `data/source/links-sheet.txt`, or the MDL numbers of RO_MDL are lost; add or change only the rows that differ. Before that: 2026-11-26 (RU/UA do not come from sheet tabs): texts sheet edited by the client 12:50 UTC, imported in `3604306`; links sheet tab TW EUROPE re-read in Chrome (via `/gviz/tq?tqx=out:html&gid=524100056` + get_page_text), only change was the day 3 bonus name (not shown on the page). Tab PL and the PLN column are used since 2026-11-26 (Poland added).

## Zip for IT (they put the landing on the domain)
- `node scripts/package.mjs` (Playwright + Chrome exports) -> `TopWin-ChristmasJourney.zip` in the repo root (gitignored). Ported from Jackpot (owner 2026-11-27, option 1): files at the zip root, `status.json` = `{ "available": "true" }`, `image.jpg` = 1920x930 desktop shot (EN_GBP, clock faked to 5 Dec 2026 12:00).
- The zip is a `VITE_CLIENT=1` build: `?date=` is compiled out (`src/main.js`, `parseNow(..., allowOverride)` in `src/date.js`), so a visitor on the domain cannot open a future day. The script proves it (`?date=2026-12-24` still shows day 5). The GitHub Pages build keeps `?date=` for QA.
- The script fails on unexpected file types (the asset notes moved from `public/assets/README.md` to `docs/assets-README.md`, as Jackpot `cf4d094`; they were on the live site before) and on files of a market that is off (RO_MDL). No link obfuscation (Jackpot has it; not asked for TW).
- Delivered 2026-11-27 (markets DE, NL, EN_GBP, PL) and again 2026-12-02 after the push of 5375c29: markets DE, NL, EN_GBP, PL, RU, UA; includes og/link-preview.jpg and the Onest font. Rebuilt 2026-12-23 from `00fbcc4` with days 27-34 and their links (828 KB); the owner sends it to IT. Rebuild the zip after any change to the page.

## Next tasks
0. IT must have the zip WITH the final page on the domain before 4 January. Two zips were made on 2026-12-23: the one of 15:37 (828 550 bytes) does not have it.
1. IT must put the 2026-12-23 zip on the domain before 25 December: that day the desktop route shows day 27 for the first time. Client answer on the EN / PL offers is open. Nothing else is started. If either sheet changes again, re-import as in docs/PLAN.md and compare cell by cell first. The links sheet dump now has the PLN column: copy it too.
2. Optional, for completeness: check-texts and check-modal-jump on `aac130e`, all markets (PL never ran them); check-line-ink on PL at the other widths (360, 375, 414, 1024, 1440, 1920; only 320 and 390 ran).
   Last results (2026-11-26, PL branch): `npm test` 124/124, build ok; on PL: check-santa 112/112, check-label-centre --mobile 0 fails, check-header all pass, check-line-ink 320 + 390 only the title pair below (known non-issue). Earlier markets: unchanged since the card-dates branch, where all checks passed.

## Known non-issues (measured, do not re-chase)
- PL title: check-line-ink reports "ŚWIĄTECZNA" / "PODRÓŻ" gap -7 px at every width (18 pairs at 320 + 390). It compares whole lines: the Ą tail (left) and the Ż dot (right) are in different columns. Measured on screenshots: about 6 px from the Ą tail to "D" at 320, the Ż dot clear of "N". Not a touch.
- PL card amounts with "SPINÓW" get `data-accent` (line-height 1.12, `src/styles/components.css`): at 1.05 the Ó accent came 1.4 px under line 1. Only PL has marks in amounts (RO_MDL too, but it is off).
- Two-part title boxes (`.intro__title-a` / `-b`) overlap at 375–768 px but glyphs never touch (gap 5–12 px; at 390: 4.3–6.7 px, 0 shared pixels). check-texts reports it as 1 overlap per market at widths 768 or less.
- Desktop label tag "HEUTIGER HALT" overlaps only the transparent glow of the gift button.
- DE title "Weihnachts" is cut by 1 px only at viewport 315 px or narrower. Owner choice.
- Without `--mobile`, check-texts keeps a 15 px scrollbar gutter and shows a 1 px DE cut at 320 that a real phone does not have.
- Jackpot also has Santa on today's label for long names Dec 2–25 — owner: leave JP alone.
- Figma has frames only for EN Dec 7 (desktop and mobile 390). No frame for Dec 1, Dec 26, the ended state, DE/NL/RO or 320.

## Sources
- Texts and place names: Google Sheet `1OfbBN6d6mei4t0iReU_ZNNVelqjQwl3fBxh-aGpzwAY` (tabs DE, NL, EN, RO, PL; UI ELEMENT with LOCATION table rows 27–60, no PL column).
- Numbers and links: sheet `1qpxJhrKTPyaUyGmJRrwPQNbh4T8s7458HJCCi2QwiTo`, tab **TW EUROPE** only (tab JP = Jackpot, never).
- Figma: file `s2CqwGqe0O0FcALhBNlTRe`, canvas `58:332`. Asset map: `docs/assets-README.md`.
- Markets: DE (EUR), NL (EUR), EN_GBP (GBP), PL (PLN), RU (EUR), UA (EUR), RO_MDL (MDL, off). 34 days, 1 December 2026 – 3 January 2027 (RO_MDL: 26). One deposit link per day on `top-win.global` with the day code (card deposit button). Footer "18+ · Play responsibly".

## How to run
`npm ci`, then `npm run dev`, `npm test`, `npm run build`. Re-import steps: `docs/PLAN.md`.
Check scripts need the Playwright + Chrome exports from the Machine section.
```
node scripts/check-santa.mjs [--sweep --fails-only]
node scripts/check-header.mjs [--labels] [--resize]   # fresh load per width (~8 min with --labels)
node scripts/check-pulse.mjs
node scripts/check-modal-jump.mjs                     # one market and width per process if memory is low
node scripts/check-line-ink.mjs
node scripts/check-label-centre.mjs [--mobile]
node scripts/check-texts.mjs --widths=390 --mobile    # ~6 min per width, one width per process
```
Run ONE check at a time: several Vite servers together hit an EPERM on node_modules/.vite/deps. Narrow long runs with `--markets` / `--widths`.
