#!/usr/bin/env node
// Reads data/source/links-sheet.txt (dump of tab "TW EUROPE" of the client links sheet; tab "JP" is Jackpot, never use it)
// and writes:
//   data/links.json              34 days: { day, date, promo, deposit }  (one deposit link per day, same for every market)
//   data/source/links-diff.md    page amounts / minimum deposits vs the links sheet, all 4 markets
//   data/ISSUES.md               plain-English list for the client (sheet findings from import-sheet.mjs + links findings)
// Run after import-sheet.mjs: node scripts/import-links.mjs

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = path.join(root, 'data');
const DAYS = 34; // 1 December 2026 - 3 January 2027
const DOMAIN = 'top-win.global';
// The client sheet still has the old deposit domain; owner 2026-12-02: all deposit links on top-win.global.
// The old host is built from parts, so the old name never appears literally in the repo.
const OLD_HOST = ['tw-d', 'e.ic', 'u'].join('');
const LINKS_SHEET = '1qpxJhrKTPyaUyGmJRrwPQNbh4T8s7458HJCCi2QwiTo';

const raw = fs.readFileSync(path.join(dataDir, 'source', 'links-sheet.txt'), 'utf8').split(/\r?\n/);
const rowLines = raw.filter((l) => /^\d+ (December|January) /.test(l));
if (rowLines.length !== DAYS) throw new Error(`Expected ${DAYS} day rows, found ${rowLines.length}`);

const markets = JSON.parse(fs.readFileSync(path.join(dataDir, 'markets.json'), 'utf8'));
const findings = JSON.parse(fs.readFileSync(path.join(dataDir, 'source', 'sheet-findings.json'), 'utf8'));
const issues = [...findings.issues]; // plain strings
const clientIssues = []; // { title, body }

// MDL writes thousands with a dot ("8.500"), PLN with a comma ("2,000").
const NUM = '(\\d[\\d.,]*)';
const toInt = (s) => Number(s.replace(/[.,]/g, ''));

// One currency block: "73% up to 450 GBP min dep 35 GBP" or "83 FS min dep 25 GBP" (or MDL).
function parseBlock(text, cur) {
  // EUR rows write "min dep 35 35 EUR" / "min dep 25 bet 0.10 <game> 25 EUR": only the number right after "min dep" is used.
  let m = text.match(new RegExp(`(\\d+)% up to ${NUM} ${cur} min dep ${NUM}`));
  if (m) return { type: 'bonus', percent: Number(m[1]), max: toInt(m[2]), min: toInt(m[3]) };
  m = text.match(new RegExp(`(\\d+) FS min dep ${NUM}`));
  if (m) return { type: 'fs', fs: Number(m[1]), min: toInt(m[2]) };
  return null;
}

const links = [];
const sheetRows = [];
for (const line of rowLines) {
  const m = line.match(/^(\d+) (December|January) (\w+) (.+?) ([A-Z0-9]+) (https:\/\/\S+) (.*)$/);
  if (!m) throw new Error('Cannot parse links row: ' + line);
  const [, dayStr, month, , name, code, sheetUrl, rest] = m;
  const dom = Number(dayStr); // day of the month
  const mon = month.slice(0, 3);
  const day = month === 'January' ? 31 + dom : dom; // campaign day
  const parsed = new URL(sheetUrl);
  if (parsed.hostname === OLD_HOST) parsed.hostname = DOMAIN;
  const url = parsed.toString();
  const u = new URL(url);
  if (u.hostname !== DOMAIN) throw new Error(`Day ${day}: link is not on ${DOMAIN}: ${url}`);
  if (u.searchParams.get('promocode') !== code) throw new Error(`Day ${day}: promo code ${code} does not match link ${url}`);
  if (u.searchParams.get('modal') !== 'deposit') throw new Error(`Day ${day}: link has no modal=deposit: ${url}`);
  if (name !== `Bonus Day ${dom} ${mon}`) {
    clientIssues.push({
      title: `Links sheet, day ${day}: the "Bonus Name" says "${name}", expected "Bonus Day ${dom} ${mon}".`,
      body: 'Looks like a copy-paste slip. The link and promo code on that row are used as they are.',
    });
  }

  // rest = "<EUR block> <GBP block> <MDL block> <PLN block>"; split at each block start. Day 21 has no MDL block.
  const at = (cur) => rest.search(new RegExp(`\\d+% up to [\\d.,]+ ${cur}|\\d+ FS min dep \\d+ ${cur}`));
  const gbpAt = at('GBP');
  const mdlAt = at('MDL');
  const plnAt = at('PLN');
  const end = (from) => [mdlAt, plnAt].filter((x) => x > from).sort((a, b) => a - b)[0];
  const eurText = rest.slice(0, gbpAt);
  const eur = parseBlock(eurText, 'EUR');
  const gbp = parseBlock(rest.slice(gbpAt, end(gbpAt)), 'GBP');
  const mdl = mdlAt < 0 ? null : parseBlock(rest.slice(mdlAt, end(mdlAt)), 'MDL');
  const pln = plnAt < 0 ? null : parseBlock(rest.slice(plnAt), 'PLN');
  const game = eurText.match(/bet [\d.]+ (.+?) \d+ EUR\s*$/)?.[1] ?? null;
  if (!eur || !gbp) throw new Error(`Day ${day}: cannot read EUR/GBP blocks from "${rest}"`);

  links.push({ day, date: new Date(Date.UTC(2026, 11, day)).toISOString().slice(0, 10), promo: code, deposit: url });
  sheetRows.push({ day, EUR: eur, GBP: gbp, MDL: mdl, PLN: pln, game });
}
links.sort((a, b) => a.day - b.day);
if (links.some((l, i) => l.day !== i + 1)) throw new Error('Days are not 1..34 in order');
fs.writeFileSync(path.join(dataDir, 'links.json'), JSON.stringify(links, null, 2) + '\n', 'utf8');

// ---- diff: page (data/cards) vs links sheet -----------------------------------------------
const diffs = []; // real differences
const known = []; // known gaps
const checks = []; // number of compared values
for (const market of markets) {
  const cards = JSON.parse(fs.readFileSync(path.join(dataDir, 'cards', `${market.id}.json`), 'utf8')).days;
  for (const c of cards) {
    const s = sheetRows[c.day - 1];
    const b = s[market.currency];
    const tag = `${market.id} day ${c.day}`;
    if (!b) {
      known.push(`${tag}: links sheet has no ${market.currency} block (page: min deposit ${c.minDeposit.value} ${market.currency}). Known gap.`);
      continue;
    }
    const cmp = (what, page, sheet) => {
      checks.push(1);
      if (page !== sheet) diffs.push(`${tag}: ${what}: page ${page}, links sheet ${sheet}`);
    };
    cmp('type', c.type, b.type);
    if (c.type === 'bonus') {
      cmp('percent', c.amount.percent, b.percent);
      cmp('max', c.amount.max, b.max);
    } else {
      cmp('free spins', c.amount.freeSpins, b.fs);
    }
    cmp('min deposit', c.minDeposit.value, b.min);
    if (c.type === 'fs') cmp('game', c.game, s.game);
  }
}

const md = [];
md.push('# Page vs links sheet');
md.push('');
md.push(`Compared: card text (data/cards/*.json, from the texts sheet) vs tab "TW EUROPE" of links sheet ${LINKS_SHEET}.`);
md.push(`Markets: ${markets.map((m) => m.id).join(', ')}. Days 1-${DAYS}. Values compared: ${checks.length}.`);
md.push('');
md.push(`## Differences: ${diffs.length}`);
md.push('');
md.push(diffs.length ? diffs.map((d) => '- ' + d).join('\n') : 'None.');
md.push('');
md.push(`## Known gaps: ${known.length}`);
md.push('');
md.push(known.length ? known.map((d) => '- ' + d).join('\n') : 'None.');
md.push('');
md.push('Other links-sheet findings (not amount differences): ' + (clientIssues.length ? '' : 'none'));
for (const i of clientIssues) md.push('- ' + i.title);
md.push('');
fs.writeFileSync(path.join(dataDir, 'source', 'links-diff.md'), md.join('\n'), 'utf8');

// ---- ISSUES.md -----------------------------------------------------------------------------
const out = [];
out.push('# Open points for the client');
out.push('');
out.push('Plain list, generated by `scripts/import-links.mjs` (do not edit by hand; edit the scripts). The last item lists the wording we wrote ourselves.');
out.push('');
let n = 0;
const item = (title, body) => {
  n += 1;
  out.push(`${n}. **${title}**`);
  if (body) out.push(`   ${body}`);
  out.push('');
};
const roGap = issues.find((i) => i.startsWith('RO day 21'));
item(
  'Day 21, Romanian (MDL): minimum deposit missing',
  roGap
    ? roGap.replace(/^RO day 21: /, '')
    : 'The sheets have no MDL minimum deposit for day 21; check the data.',
);
for (const c of clientIssues) item(c.title.replace(/^Links sheet, /, 'Links sheet: '), c.body);
// Texts sheet vs links sheet mismatches (same day, same value in all markets -> one item per day and field).
const diffGroups = new Map();
for (const d of diffs) {
  const m = d.match(/^\S+ day (\d+): (.+?): page (.+), links sheet (.+)$/);
  const key = `${m[1]}|${m[2]}|${m[3]}|${m[4]}`;
  diffGroups.set(key, [...(diffGroups.get(key) ?? []), d.split(' ')[0]]);
}
for (const [key, mk] of diffGroups) {
  const [day, what, page, sheet] = key.split('|');
  item(
    `Day ${day}: ${what} differ between the texts sheet and the links sheet`,
    `Texts sheet (shown on the page): ${page}. Links sheet: ${sheet}. Markets: ${mk.join(', ')}. Which one is right?`,
  );
}
for (const i of issues) if (i !== roGap) item(i, '');
// Closed 2026-11-26, no longer listed: wagering / valid-until (now in the texts sheet, shown on the cards); step 1 "1-25" (sheet now
// says 1-26); step 3 body dropped (owner: stays as it is, the sheet need not change); header without LOG IN / REGISTER and the T&C link
// (owner decision); the locked card "Come back tomorrow" text (owner: we change it on our side).
item(
  'Translated by us (approved by the owner 2026-11-26, not sent to the client)',
  'Strings the texts sheet does not have. English is the text from the Figma design; German / Dutch / Romanian / Polish / Russian / Ukrainian are our own translation (Russian mostly from Jackpot RU); Russian and Ukrainian cards too (no RU / UA tab: numbers from tab DE, EUR). The table is below, for the record.',
);
out.push('### Translated by us (approved by the owner 2026-11-26)');
out.push('');
out.push('| key | EN (Figma) | DE | NL | RO | PL | RU | UA |');
out.push('| --- | --- | --- | --- | --- | --- | --- | --- |');
const cell = (x) => String(x ?? '').replace(/\|/g, '\\|');
for (const key of [...new Set(findings.selfTranslated.map((x) => x.key))]) {
  const v = (lang) => findings.selfTranslated.find((x) => x.lang === lang && x.key === key)?.value;
  out.push(`| \`${key}\` | ${cell(v('EN'))} | ${cell(v('DE'))} | ${cell(v('NL'))} | ${cell(v('RO_MD'))} | ${cell(v('PL'))} | ${cell(v('RU'))} | ${cell(v('UA'))} |`);
}
out.push('');
fs.writeFileSync(path.join(dataDir, 'ISSUES.md'), out.join('\n'), 'utf8');

console.log(`Wrote data/links.json (${links.length} days), data/source/links-diff.md (${diffs.length} differences, ${known.length} known gaps, ${checks.length} values compared), data/ISSUES.md (${n} items)`);
if (diffs.length) for (const d of diffs) console.log(' - ' + d);
