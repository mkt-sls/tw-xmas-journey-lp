#!/usr/bin/env node
// Turns data/source/sheet.json (the Top Win texts sheet, see extract-sheet.mjs) into the JSON the page uses:
//   data/cards/<MARKET>.json  34 daily cards per market (RO_MDL, market off: 26)
//   data/ui/<lang>.json       UI strings per language
// Also writes the sheet-derived part of data/ISSUES.md (scripts/import-links.mjs adds the links part).
// Re-run: node scripts/extract-sheet.mjs <texts.xlsx> && node scripts/import-sheet.mjs && node scripts/import-links.mjs

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = path.join(root, 'data');
const tabs = JSON.parse(fs.readFileSync(path.join(dataDir, 'source', 'sheet.json'), 'utf8')).tabs;

const DAYS = 34; // 1 December 2026 - 3 January 2027 (owner 2026-12-23; 26 before)
const BASE_DAYS = 26; // days 27+ were added to the sheet later, in another layout: see normaliseExtraDays
const calDate = (d) => new Date(Date.UTC(2026, 11, d)); // campaign day -> calendar date (day 32 = 1 January 2027)
const domOf = (d) => calDate(d).getUTCDate(); // day of the month
const isJan = (d) => calDate(d).getUTCMonth() === 0;
// Tab RO has no days 27+ and the market is off: it stays at 26 days.
const daysOf = (market) => (market.id === 'RO_MDL' ? BASE_DAYS : DAYS);

// Market -> sheet tab, UI language file, currency. (markets.json and browser-map.json are kept by hand.)
// uiCol = column of the language in the UI ELEMENT UI block (A1:D19); locCol = column in the LOCATION table (rows 27-60):
// that table is ordered day | RU | RO | EN | DE | NL (RU is not used).
const MARKETS = [
  { id: 'DE', tab: 'DE', uiLang: 'DE', currency: 'EUR', uiCol: 1, locCol: 4 },
  { id: 'NL', tab: 'NL', uiLang: 'NL', currency: 'EUR', uiCol: 2, locCol: 5 },
  { id: 'EN_GBP', tab: 'EN', uiLang: 'EN', currency: 'GBP', uiCol: 0, locCol: 3 },
  { id: 'RO_MDL', tab: 'RO', uiLang: 'RO_MD', currency: 'MDL', uiCol: 3, locCol: 2 },
  // Poland (owner 2026-11-26): cards from tab PL; UI ELEMENT has no Polish column, so UI strings and place names are ours (PL_UI, PL_LOCATIONS).
  { id: 'PL', tab: 'PL', uiLang: 'PL', currency: 'PLN', uiCol: null, locCol: null },
  // Russia and Ukraine (owner 2026-12-02): the texts sheet has no RU / UA tab. Their cards are built below from tab DE (same EUR
  // numbers, games and days) with our own wording (CYR_CARD); UI strings are ours (OWN_UI). RU place names: LOCATION column
  // "Русский (RU)" of UI ELEMENT; UA place names: ours (UA_LOCATIONS).
  { id: 'RU', tab: 'RU', uiLang: 'RU', currency: 'EUR', uiCol: null, locCol: 1 },
  { id: 'UA', tab: 'UA', uiLang: 'UA', currency: 'EUR', uiCol: null, locCol: null },
];

// ---- explicit overrides of the sheets (owner decisions 2026-11-19). Each one is also listed in data/ISSUES.md. ------------
// Free-spin counts: numbers follow the links sheet (tab TW EUROPE).
// Day 12 = 78 FS: confirmed by owner 2026-11-19 (links sheet says 78, texts sheet says 75 in all four tabs). The client should correct the texts sheet.
const FS_OVERRIDES = { 12: { from: 75, to: 78 } };
// "How it works" step 1 says "1-26 December" in the sheet; the campaign runs 1 December - 3 January (owner 2026-12-23). Only the
// period changes. RO_MD is not extended (market off).
const STEP1_OVERRIDES = {
  EN: ['1–26 December', '1 December – 3 January'],
  DE: ['1. bis 26. Dezember', '1. Dezember bis 3. Januar'],
  NL: ['1 t/m 26 december', '1 december t/m 3 januari'],
  RO_MD: ['între 1 și 25 decembrie', 'între 1 și 26 decembrie'],
  PL: ['od 1 do 26 grudnia', 'od 1 grudnia do 3 stycznia'],
  RU: ['С 1 по 26 декабря', 'С 1 декабря по 3 января'],
  UA: ['З 1 по 26 грудня', 'З 1 грудня по 3 січня'],
};

// ---- Poland: our wording where the texts sheet has none (UI ELEMENT has no PL column). Listed in ISSUES.md. ----------------
const PL_UI = {
  cta_primary: 'Wpłać i odbierz', // same words as the CTA in tab PL
  processing: 'Przetwarzanie...',
  terms_conditions: 'Regulamin',
  how_it_works: 'Jak to działa',
  step1_title: 'Wracaj codziennie',
  step1_body: 'Każdego dnia, od 1 grudnia do 3 stycznia, odblokowuje się nowe miejsce.',
  step2_title: 'Otwórz prezent',
  step2_body: 'Dotknij świecącego prezentu dnia, aby odkryć swój bonus.',
  step3_title: 'Wpłać i odbierz',
};
// ---- Russia / Ukraine: our wording (no RU / UA column in UI ELEMENT). Listed in ISSUES.md. ---------------------------------
// Russian: Jackpot RU wording (christmas_journey_lp data/ui/RU.json), where TW has the same key. Ukrainian: our translation.
const RU_UI = {
  cta_primary: 'Пополнить и забрать',
  processing: 'Обработка...',
  terms_conditions: 'Правила и условия',
  how_it_works: 'Как это работает',
  step1_title: 'Заходи каждый день',
  step1_body: 'С 1 декабря по 3 января каждый день открывается новая локация.',
  step2_title: 'Открой подарок',
  step2_body: 'Нажми на сияющий подарок дня, чтобы узнать свой бонус.',
  step3_title: 'Пополнить и забрать',
};
const UA_UI = {
  cta_primary: 'Поповнити та забрати',
  processing: 'Обробка...',
  terms_conditions: 'Правила та умови',
  how_it_works: 'Як це працює',
  step1_title: 'Заходь щодня',
  step1_body: 'З 1 грудня по 3 січня щодня відкривається нова локація.',
  step2_title: 'Відкрий подарунок',
  step2_body: 'Натисни на сяйливий подарунок дня, щоб дізнатися свій бонус.',
  step3_title: 'Поповнити та забрати',
};
const UA_LOCATIONS = {
  1: 'Казкове село', 2: 'Вежа місячного сяйва', 3: 'Дім ельфів', 4: 'Золотий міст', 5: 'Снігова пошта',
  6: 'Пряникова вулиця', 7: 'Крижаний міст', 8: 'Зимовий маяк', 9: 'Дзеркальний лабіринт', 10: 'Сяйливий тунель',
  11: 'Хатинка гномів', 12: 'Карамельний острів', 13: 'Годинникова вежа', 14: 'Пряниковий потяг', 15: 'Казкова бібліотека',
  16: 'Підземний лабіринт', 17: 'Пекарня Санти', 18: 'Хмарний замок', 19: 'Квіткова долина', 20: 'Станція летючих саней',
  21: 'Зимова пристань', 22: 'Вежа різдвяних мелодій', 23: 'Зимовий театр', 24: 'Цукерковий палац', 25: 'Зоряна брама',
  26: 'Палац Санти',
};
const PL_LOCATIONS = {
  1: 'Bajkowa Wioska', 2: 'Wieża Księżycowego Blasku', 3: 'Domek Elfów', 4: 'Złoty Most', 5: 'Śnieżna Poczta',
  6: 'Piernikowa Ulica', 7: 'Lodowy Most', 8: 'Zimowa Latarnia', 9: 'Labirynt Luster', 10: 'Świetlisty Tunel',
  11: 'Chatka Krasnali', 12: 'Karmelowa Wyspa', 13: 'Wieża Zegarowa', 14: 'Piernikowy Pociąg', 15: 'Bajkowa Biblioteka',
  16: 'Podziemny Labirynt', 17: 'Piekarnia Mikołaja', 18: 'Zamek w Chmurach', 19: 'Dolina Kwiatów', 20: 'Stacja Latających Sań',
  21: 'Zimowa Przystań', 22: 'Wieża Świątecznych Melodii', 23: 'Zimowy Teatr', 24: 'Pałac Słodyczy', 25: 'Gwiezdna Brama',
  26: 'Pałac Świętego Mikołaja',
};

// Tab PL is written differently from DE / NL / EN / RO. Brought to their layout here, the client's words kept (listed in ISSUES.md):
// - "Min. depozyt 155 PLN", "Wymagany obrót x20", "Ważne do 23:59, 1 gru" get the colon the card needs to split label and value;
// - free-spin cards get the game line the other tabs have ("na <game>", game name from tab EN);
// - Polish plural after 2-4 (not 12-14): "83 DARMOWYCH SPINÓW" -> "83 DARMOWE SPINY" (the sheet has the genitive for every number).
const plFsWords = (n) => (n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? 'DARMOWE SPINY' : 'DARMOWYCH SPINÓW');
const plFixes = { colon: 0, game: 0, plural: [] };
function normalisePl() {
  const rows = tabs.PL;
  for (let d = 1; d <= BASE_DAYS; d++) {
    for (let i = 0; i < 3; i++) {
      const l = String(rows[d][i] ?? '').split('\n');
      const fix = (re, to) => l.forEach((x, k) => { if (re.test(x)) { l[k] = x.replace(re, to); plFixes.colon += 1; } });
      fix(/^(Min\. depozyt) (?=\d)/, '$1: ');
      fix(/^(Wymagany obrót) (?=x\d)/, '$1: ');
      fix(/^(Ważne do) (?=\d{1,2}:\d{2},)/, '$1: ');
      const fs = l[2].match(/^(\d+) DARMOWYCH SPINÓW$/);
      if (fs) {
        const want = `${fs[1]} ${plFsWords(Number(fs[1]))}`;
        if (want !== l[2]) { if (i === 0) plFixes.plural.push(`${l[2]} -> ${want}`); l[2] = want; }
        const enGame = String(tabs.EN[d][0]).split('\n').map((x) => x.trim()).filter(Boolean)[3];
        if (!/^on /.test(enGame ?? '')) throw new Error(`EN day ${d}: expected a game line, got "${enGame}"`);
        if (!/^na /.test(l[3])) { l.splice(3, 0, enGame.replace(/^on /, 'na ')); plFixes.game += 1; }
      }
      rows[d][i] = l.join('\n');
    }
  }
}
normalisePl();

// Days 27-34 (27 December - 3 January, added by the client 2026-12-23) are written differently from days 1-26 in every tab: other
// labels ("Minimum deposit", "STORT & CLAIM"), free spins under "CHRISTMAS BONUS", the game line after the min deposit without "on".
// One page needs one wording, so they are rebuilt on the client's own cards of the same tab: day 26 (bonus) and day 25 (free spins),
// with the day, date, amount, min deposit and game of the new row. Numbers are taken as they are, per tab.
// "Bet per free spin" exists only in tabs DE and NL and stays there as its own row after the min deposit.
const JANUARY = {
  DE: [['DEZ.', 'JAN.'], ['Dez.', 'Jan.']],
  NL: [['DEC.', 'JAN.'], ['dec.', 'jan.']],
  EN: [['DEC', 'JAN'], ['Dec', 'Jan']],
  PL: [['GRUDNIA', 'STYCZNIA'], ['grudnia', 'stycznia'], ['gru', 'sty']],
};
function normaliseExtraDays(tab, currency) {
  const rows = tabs[tab];
  const split = (cell) => String(cell ?? '').split('\n').map((x) => x.trim()).filter(Boolean);
  for (let d = BASE_DAYS + 1; d <= DAYS; d++) {
    const where = `${tab} day ${d}`;
    const states = [0, 1, 2].map((i) => split(rows[d]?.[i]));
    const src = states[0];
    // same offer in the three states (only the line before the terms differs)
    for (const s of states) if (s.slice(0, -2).join() !== src.slice(0, -2).join()) throw new Error(`${where}: the card states differ`);
    const dom = domOf(d);
    const jan = /JAN|STY/.test(src[0]);
    if (!new RegExp(`^\\S+ ${d} · ${dom} `).test(src[0]) || jan !== isJan(d)) throw new Error(`${where}: unexpected day label "${src[0]}"`);
    const pct = src[2].match(new RegExp(`^(\\d+)% .*?(\\d+) ${currency}$`));
    const spins = src[2].match(/^(\d+) \D+$/);
    const min = src[3].match(new RegExp(`: (\\d+) ${currency}$`));
    const rest = src.slice(4, -2);
    const game = spins ? rest.shift() : null;
    const bet = spins && /: \d,\d\d [A-Z]{3}$/.test(rest[0]) ? rest.shift() : null;
    if (!(pct || spins) || !min || rest.length !== 2 || !/: x20$/.test(rest[0]) || !new RegExp(`: 23:59, ${dom} `).test(rest[1])) {
      throw new Error(`${where}: unexpected rows ${JSON.stringify(src)}`);
    }
    const from = spins ? 25 : 26;
    const tpl = rows[from];
    const redate = (line) => {
      let out = line.replace(new RegExp(`· ${from}\\b`), `· ${dom}`).replace(new RegExp(`^(\\S+) ${from} ·`), `$1 ${d} ·`);
      out = out.replace(new RegExp(`(23:59, )${from}\\b`), `$1${dom}`).replace(new RegExp(`^(\\D+)${from}( \\p{L}+\\.?)$`, 'u'), `$1${dom}$2`);
      if (isJan(d)) for (const [a, b] of JANUARY[tab]) out = out.replace(new RegExp(`(\\d\\.? )${a.replace('.', '\\.')}$`), `$1${b}`);
      return out;
    };
    const group = (n) => (currency === 'PLN' ? String(n).replace(/(\d)(?=\d{3}$)/, '$1 ') : String(n)); // tab PL: "2 200 PLN"
    const offer = (line) =>
      spins
        ? tab === 'PL' ? `${spins[1]} ${plFsWords(Number(spins[1]))}` : line.replace(/^\d+/, spins[1])
        : line.replace(/^\d+%/, `${pct[1]}%`).replace(new RegExp(`\\d[\\d ]* ${currency}$`), `${group(pct[2])} ${currency}`);
    rows[d] = [0, 1, 2, 3].map((i) => {
      const l = split(tpl[i]);
      l[0] = redate(l[0]);
      if (i === 3) return l.map((x, k) => (k ? redate(x) : x)).join('\n');
      l[2] = offer(l[2]);
      if (game) l[3] = l[3].replace(/^(\S+) .*$/, (_, on) => `${on} ${game}`);
      const m = game ? 4 : 3;
      l[m] = l[m].replace(new RegExp(`: \\d+ ${currency}$`), `: ${min[1]} ${currency}`);
      l[m + 2] = redate(l[m + 2]);
      if (bet) l.splice(m + 1, 0, bet);
      return l.join('\n');
    });
  }
}
for (const [tab, currency] of [['DE', 'EUR'], ['NL', 'EUR'], ['EN', 'GBP'], ['PL', 'PLN']]) normaliseExtraDays(tab, currency);
// UI strings the sheet has no column for: per market id (PL, RU, UA).
const OWN_UI = { PL: PL_UI, RU: RU_UI, UA: UA_UI };

// ---- Russia / Ukraine: cards built from tab DE (no RU / UA tab in the texts sheet). ---------------------------------------
// Same layout as tab DE, so buildCards reads them like any tab. Numbers, games and days come from tab DE (EUR); only the words
// are ours. RU card wording follows Jackpot RU (labels, CTA, locked texts); UA is our translation. Listed in ISSUES.md.
// Plural of the free-spin count (same rule in RU and UA): 1, 21, 81, 101 (not 11) -> one; 2-4 (not 12-14) -> few; else many.
const slavicPlural = (n, [one, few, many]) =>
  n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? few : many;
const CYR_CARD = {
  RU: {
    day: 'ДЕНЬ', monthCaps: 'ДЕКАБРЯ', monthShort: 'дек.', monthLong: 'декабря',
    bonusType: 'РОЖДЕСТВЕНСКИЙ БОНУС', fsType: 'РОЖДЕСТВЕНСКИЕ ФРИСПИНЫ', upTo: 'ДО', fs: ['ФРИСПИН', 'ФРИСПИНА', 'ФРИСПИНОВ'], on: 'в',
    min: 'Мин. депозит', wagering: 'Вейджер', validUntil: 'Действует до', cta: 'ПОПОЛНИТЬ И ЗАБРАТЬ', credited: '✓ Бонус начислен',
    expired: 'Срок подарка истёк', terms: 'Полные правила и условия', surprise: 'ПОДАРОК-СЮРПРИЗ', opens: 'Откроется',
    comeBack: 'Возвращайся завтра, чтобы открыть подарок', locked: 'Закрыто', bet: 'Ставка за фриспин',
    jan: { monthCaps: 'ЯНВАРЯ', monthShort: 'янв.', monthLong: 'января' },
  },
  UA: {
    day: 'ДЕНЬ', monthCaps: 'ГРУДНЯ', monthShort: 'груд.', monthLong: 'грудня',
    bonusType: 'РІЗДВЯНИЙ БОНУС', fsType: 'РІЗДВЯНІ ФРІСПІНИ', upTo: 'ДО', fs: ['ФРІСПІН', 'ФРІСПІНИ', 'ФРІСПІНІВ'], on: 'у',
    min: 'Мін. депозит', wagering: 'Вейджер', validUntil: 'Діє до', cta: 'ПОПОВНИТИ ТА ЗАБРАТИ', credited: '✓ Бонус нараховано',
    expired: 'Термін дії подарунка минув', terms: 'Повні правила та умови', surprise: 'ПОДАРУНОК-СЮРПРИЗ', opens: 'Відкриється',
    comeBack: 'Повертайся завтра, щоб відкрити подарунок', locked: 'Закрито', bet: 'Ставка за фріспін',
    jan: { monthCaps: 'СІЧНЯ', monthShort: 'січ.', monthLong: 'січня' },
  },
};
function buildCyrTab(lang) {
  const rows = [tabs.DE[0]];
  for (let d = 1; d <= DAYS; d++) {
    const w = { ...CYR_CARD[lang], ...(isJan(d) ? CYR_CARD[lang].jan : {}) };
    const dom = domOf(d);
    const de = String(tabs.DE[d][0]).split('\n').map((x) => x.trim()).filter(Boolean);
    const pct = de[2].match(/^(\d+)% BIS ZU (\d+) EUR$/);
    const fsN = de[2].match(/^(\d+) FREISPIELE$/);
    if (!pct && !fsN) throw new Error(`DE day ${d}: cannot read amount "${de[2]}"`);
    const game = fsN ? de[3].match(/^in (.+)$/)?.[1] : null;
    if (fsN && !game) throw new Error(`DE day ${d}: expected a game line, got "${de[3]}"`);
    const at = fsN ? 4 : 3;
    const min = de[at].match(/^Mindesteinzahlung: (\d+) EUR$/)?.[1];
    const bet = de[at + 1].match(/^Einsatz pro Freispiel: (\d,\d\d EUR)$/)?.[1];
    if (bet) de.splice(at + 1, 1);
    const wager = de[at + 1].match(/^Umsatzanforderung: (x\d+)$/)?.[1];
    const valid = de[at + 2].match(/^Gültig bis: (\d{1,2}:\d{2}), (\d+)\. (Dez|Jan)\.$/);
    if (!min || !wager || !valid || Number(valid[2]) !== dom || (valid[3] === 'Jan') !== isJan(d)) throw new Error(`DE day ${d}: unexpected rows ${JSON.stringify(de)}`);
    const label = `${w.day} ${d} · ${dom} ${w.monthCaps}`;
    const body = [
      label,
      fsN ? w.fsType : w.bonusType,
      fsN ? `${fsN[1]} ${slavicPlural(Number(fsN[1]), w.fs)}` : `${pct[1]}% ${w.upTo} ${pct[2]} EUR`,
      ...(game ? [`${w.on} ${game}`] : []),
      `${w.min}: ${min} EUR`,
      ...(bet ? [`${w.bet}: ${bet}`] : []),
      `${w.wagering}: ${wager}`,
      `${w.validUntil}: ${valid[1]}, ${dom} ${w.monthShort}`,
    ];
    const locked = [label, w.surprise, `${w.opens} ${dom} ${w.monthLong}`, w.comeBack, `${w.locked} · ${dom} ${w.monthShort}`, w.terms];
    rows.push([[...body, w.cta, w.terms], [...body, w.credited, w.terms], [...body, w.expired, w.terms], locked].map((l) => l.join('\n')));
  }
  return rows;
}
tabs.RU = buildCyrTab('RU');
tabs.UA = buildCyrTab('UA');
// Day 21 RO has no minimum-deposit line anywhere: see MDL_FOR_EUR below (22 -> 300 MDL).

// Place names: UI ELEMENT, LOCATION title in A24, header in row 26, days 1-34 in rows 27-60 (column A = day of the month).
// Days 27+ reuse names of earlier days (sheet 2026-12-23), so our PL and UA names are taken from the day with the same EN name.
function readLocations(market) {
  const ui = tabs['UI ELEMENT'];
  const own = { PL: PL_LOCATIONS, UA: UA_LOCATIONS }[market.id];
  if (!/LOCATION/i.test(ui[23]?.[0] ?? '')) throw new Error('UI ELEMENT A24 is not the LOCATION title');
  const out = {};
  const enName = (d) => String(ui[25 + d]?.[3] ?? '').trim();
  const sameEn = (d) => Array.from({ length: BASE_DAYS }, (_, i) => i + 1).find((b) => enName(b) === enName(d));
  for (let d = 1; d <= daysOf(market); d++) {
    const row = ui[25 + d];
    if (Number(row?.[0]) !== domOf(d)) throw new Error(`UI ELEMENT row ${26 + d}: expected ${domOf(d)}, got "${row?.[0]}"`);
    const name = own ? own[d] ?? own[sameEn(d)] : String(row[market.locCol] ?? '').trim();
    if (!name) throw new Error(`UI ELEMENT row ${26 + d}: empty place name for ${market.uiLang}`);
    out[String(d)] = name;
  }
  return out;
}

const issues = []; // sheet findings for the client, plain English
const selfTranslated = []; // { lang, key, value }

// ---- self-translated / skeleton UI strings -------------------------------------------------
// Keys the texts sheet does not carry. English = text from Figma file s2CqwGqe0O0FcALhBNlTRe (canvas 58:332, nodes 58:511 / 58:808 / 58:875 / 58:672); DE/NL/RO/PL/RU/UA are OUR translation (listed in ISSUES.md;
// RU mostly from Jackpot RU with Top Win in place of Jackpot).
const OWN = {
  brand: { EN: 'Top Win', DE: 'Top Win', NL: 'Top Win', RO_MD: 'Top Win', PL: 'Top Win', RU: 'Top Win', UA: 'Top Win' },
  login: { EN: 'Log in', DE: 'Anmelden', NL: 'Inloggen', RO_MD: 'Autentificare', PL: 'Zaloguj się', RU: 'Войти', UA: 'Увійти' },
  register: { EN: 'Register', DE: 'Registrieren', NL: 'Registreren', RO_MD: 'Înregistrare', PL: 'Zarejestruj się', RU: 'Регистрация', UA: 'Реєстрація' },
  campaign_dates: {
    EN: '1 December – 3 January · 34 gifts',
    DE: '1. Dezember – 3. Januar · 34 Geschenke',
    NL: '1 december – 3 januari · 34 cadeaus',
    RO_MD: '1–26 decembrie · 26 cadouri', PL: '1 grudnia – 3 stycznia · 34 prezenty', RU: '1 декабря – 3 января · 34 подарка', UA: '1 грудня – 3 січня · 34 подарунки',
  },
  campaign_title: { EN: 'TOPWIN CHRISTMAS', DE: 'TOPWIN WEIHNACHTEN', NL: 'TOPWIN KERST', RO_MD: 'Călătoria de Crăciun', PL: 'TOPWIN ŚWIĘTA', RU: 'TOPWIN РОЖДЕСТВО', UA: 'TOPWIN РІЗДВО' },
  // title in two parts so each language picks its own break: part A white, part B orange gradient. title_join = '1': no gap between the parts on desktop (one word).
  title_a: { EN: 'TOPWIN', DE: 'TOPWIN', NL: 'TOPWIN', RO_MD: 'Călătoria de', PL: 'TOPWIN', RU: 'TOPWIN', UA: 'TOPWIN' },
  title_b: { EN: 'CHRISTMAS', DE: 'WEIHNACHTEN', NL: 'KERST', RO_MD: 'Crăciun', PL: 'ŚWIĘTA', RU: 'РОЖДЕСТВО', UA: 'РІЗДВО' },
  title_join: { EN: undefined, DE: undefined, NL: undefined, RO_MD: undefined, PL: undefined, RU: undefined, UA: undefined },
  // Owner texts 2026-12-02 (override of the old skeleton line; RO_MD stays, market is off).
  subtitle: {
    EN: 'Discover a new festive bonus every day and unwrap your special reward before the day is over!',
    DE: 'Entdecke jeden Tag einen neuen festlichen Bonus und sichere dir deine besondere Belohnung, bevor der Tag zu Ende geht!',
    NL: 'Ontdek elke dag een nieuwe feestelijke bonus en claim je speciale beloning voordat de dag voorbij is!',
    RO_MD: 'Urmează-l pe Moș Crăciun printr-un sat englezesc acoperit de zăpadă. În fiecare zi se deblochează un cadou nou – deschide-l și revendică-ți bonusul.',
    PL: 'Odkrywaj codziennie nowy świąteczny bonus i odbierz swoją wyjątkową nagrodę przed końcem dnia!',
    RU: 'Каждый день открывай новый праздничный бонус и успей забрать свой подарок до конца дня!',
    UA: 'Щодня відкривай новий святковий бонус і встигни забрати свій подарунок до кінця дня!',
  },
  today: { EN: 'TODAY', DE: 'HEUTE', NL: 'VANDAAG', RO_MD: 'AZI', PL: 'DZIŚ', RU: 'СЕГОДНЯ', UA: 'СЬОГОДНІ' },
  yesterday: { EN: 'YESTERDAY · {date}', DE: 'GESTERN · {date}', NL: 'GISTEREN · {date}', RO_MD: 'IERI · {date}', PL: 'WCZORAJ · {date}', RU: 'ВЧЕРА · {date}', UA: 'ВЧОРА · {date}' },
  todays_stop: {
    EN: 'TODAY’S STOP · {date}',
    DE: 'HEUTIGER HALT · {date}',
    NL: 'STOP VAN VANDAAG · {date}',
    RO_MD: 'OPRIREA DE AZI · {date}', PL: 'PRZYSTANEK DNIA · {date}', RU: 'ОСТАНОВКА ДНЯ · {date}', UA: 'ЗУПИНКА ДНЯ · {date}',
  },
  tomorrow: { EN: 'TOMORROW · {date}', DE: 'MORGEN · {date}', NL: 'MORGEN · {date}', RO_MD: 'MÂINE · {date}', PL: 'JUTRO · {date}', RU: 'ЗАВТРА · {date}', UA: 'ЗАВТРА · {date}' },
  in_two_days: { EN: 'IN 2 DAYS · {date}', DE: 'IN 2 TAGEN · {date}', NL: 'OVER 2 DAGEN · {date}', RO_MD: 'PESTE 2 ZILE · {date}', PL: 'ZA 2 DNI · {date}', RU: 'ЧЕРЕЗ 2 ДНЯ · {date}', UA: 'ЧЕРЕЗ 2 ДНІ · {date}' },
  missed: { EN: 'MISSED · {date}', DE: 'VERPASST · {date}', NL: 'GEMIST · {date}', RO_MD: 'PIERDUT · {date}', PL: 'PRZEGAPIONY · {date}', RU: 'ПРОПУЩЕНО · {date}', UA: 'ПРОПУЩЕНО · {date}' },
  // Locked card, gift 2 or more days away: the sheet's "Come back tomorrow" would be wrong there (owner 2026-11-26, option 2).
  come_back_on: {
    EN: 'Come back on {date} to unlock this gift',
    DE: 'Komm am {date} wieder und schalte dieses Geschenk frei',
    NL: 'Kom op {date} terug om dit cadeau te ontgrendelen',
    RO_MD: 'Revino pe {date} pentru a debloca acest cadou', PL: 'Wróć {date}, aby odblokować ten prezent', RU: 'Возвращайся {date}, чтобы открыть подарок', UA: 'Повертайся {date}, щоб відкрити подарунок',
  },
  open_gift: { EN: 'OPEN GIFT', DE: 'GESCHENK ÖFFNEN', NL: 'CADEAU OPENEN', RO_MD: 'DESCHIDE CADOUL', PL: 'OTWÓRZ PREZENT', RU: 'ОТКРЫТЬ ПОДАРОК', UA: 'ВІДКРИЙ ПОДАРУНОК' },
  unlocks_in: {
    EN: 'Unlocks in {time}',
    DE: 'Wird freigeschaltet in {time}',
    NL: 'Wordt ontgrendeld over {time}',
    RO_MD: 'Se deblochează în {time}', PL: 'Odblokowanie za {time}', RU: 'Откроется через {time}', UA: 'Відкриється через {time}',
  },
  responsible: {
    EN: '18+ · Play responsibly',
    DE: '18+ · Verantwortungsvoll spielen',
    NL: '18+ · Speel verantwoord',
    RO_MD: '18+ · Joacă responsabil', PL: '18+ · Graj odpowiedzialnie', RU: '18+ · Играйте ответственно', UA: '18+ · Грайте відповідально',
  },
  // Final page from 4 January (owner 2026-12-23), wording based on Jackpot's campaign_ended.
  ended_title: { EN: 'The campaign has ended', DE: 'Die Aktion ist zu Ende', NL: 'De actie is afgelopen', RO_MD: 'Campania s-a încheiat', PL: 'Akcja dobiegła końca', RU: 'Акция завершена', UA: 'Акцію завершено' },
  ended_text: { EN: 'Thank you for celebrating with us!', DE: 'Danke, dass du mit uns gefeiert hast!', NL: 'Bedankt dat je met ons hebt gevierd!', RO_MD: 'Îți mulțumim că ai sărbătorit cu noi!', PL: 'Dziękujemy za wspólne święta!', RU: 'Спасибо за праздник с нами!', UA: 'Дякуємо, що святкували з нами!' },
  ended_cta: { EN: 'Go to Top Win', DE: 'Zu Top Win', NL: 'Naar Top Win', RO_MD: 'Mergi la Top Win', PL: 'Przejdź do Top Win', RU: 'Перейти в Top Win', UA: 'Перейти до Top Win' },
  legend_available: { EN: 'Available today', DE: 'Heute verfügbar', NL: 'Vandaag beschikbaar', RO_MD: 'Disponibil azi', PL: 'Dostępny dziś', RU: 'Доступно сегодня', UA: 'Доступно сьогодні' },
  legend_missed: { EN: 'Missed', DE: 'Verpasst', NL: 'Gemist', RO_MD: 'Pierdut', PL: 'Przegapiony', RU: 'Пропущено', UA: 'Пропущено' },
};

// ---- helpers -------------------------------------------------------------------------------
const lines = (cell) => String(cell ?? '').split('\n').map((s) => s.trim()).filter(Boolean);
const NUM = '(\\d[\\d.]*)';

function parseAmount(line, currency) {
  // PL writes thousands with a space ("2 000 PLN"): read the number without it.
  const pct = line.replace(/(\d)[ \u00a0](?=\d{3}\b)/g, '$1').match(new RegExp(`^(\\d+)%.*?${NUM}\\s+([A-Z]{3})$`));
  if (pct) {
    return { kind: 'bonus', amount: { percent: Number(pct[1]), max: Number(pct[2].replace(/\./g, '')), currency: pct[3], text: line } };
  }
  const fs = line.match(/^(\d+)\s+\S/);
  if (fs) return { kind: 'fs', amount: { freeSpins: Number(fs[1]), text: line } };
  throw new Error(`Cannot read amount line "${line}"`);
}

function parseMin(line) {
  const m = line.match(new RegExp(`:\\s*${NUM}\\s+([A-Z]{3})$`));
  return m ? { value: Number(m[1].replace(/\./g, '')), currency: m[2], text: line } : null;
}

// Minimum deposit of the "side table" in the links sheet (EUR/GBP -> MDL); used when a MDL cell is empty.
const MDL_FOR_EUR = { 22: 300, 25: 350, 28: 400, 30: 450, 35: 500 };

// ---- cards ---------------------------------------------------------------------------------
function buildCards(market) {
  const rows = tabs[market.tab];
  const count = daysOf(market);
  if (!rows || rows.length < count + 1) throw new Error(`Tab ${market.tab}: expected ${count + 1} rows, got ${rows?.length}`);
  const locations = readLocations(market);
  const days = [];
  let minLinePrefix = null;
  for (let d = 1; d <= count; d++) {
    const row = rows[d];
    const [active, credited, expired, locked] = [0, 1, 2, 3].map((i) => lines(row[i]));
    // Override: free-spin count follows the links sheet (see FS_OVERRIDES). The amount is line 3 (index 2) of every card state.
    const fsFix = FS_OVERRIDES[d];
    if (fsFix) {
      let fixed = false;
      for (const l of [active, credited, expired]) {
        if (l[2].startsWith(`${fsFix.to} `)) continue; // the sheet was already corrected (texts sheet 2026-11-26: 78)
        if (!l[2].startsWith(`${fsFix.from} `)) throw new Error(`${market.tab} day ${d}: expected ${fsFix.from} free spins, got "${l[2]}"`);
        l[2] = l[2].replace(String(fsFix.from), String(fsFix.to));
        fixed = true;
      }
      if (fixed && market.id === 'DE') {
        issues.push(
          `Day ${d}: the texts sheet says ${fsFix.from} free spins in all four languages, the links sheet says ${fsFix.to}. ` +
            `Confirmed by the owner (2026-11-19): the page shows ${fsFix.to}. Not a question: please correct the texts sheet to ${fsFix.to}.`,
        );
      }
    }
    // The first line of every state carries the same "DAY n · date" label.
    for (const [name, l] of [['credited', credited], ['expired', expired], ['locked', locked]]) {
      if (l[0] !== active[0]) issues.push(`${market.tab} day ${d}: the "${name}" text starts with a different day label than the "deposit & claim" text.`);
    }
    if (!new RegExp(`\\b${d}\\b`).test(active[0])) issues.push(`${market.tab} row ${d + 1}: day label "${active[0]}" does not contain day number ${d}.`);

    const { kind, amount } = parseAmount(active[2], market.currency);
    const game = kind === 'fs' ? active[3].replace(/^\S+\s+/, '') : null;
    const minIdx = kind === 'fs' ? 4 : 3;
    let minDeposit = parseMin(active[minIdx] ?? '');

    if (minDeposit) minLinePrefix = minLinePrefix ?? active[minIdx].replace(/:.*$/, '');
    if (!minDeposit) {
      // Day 21 RO: the sheet has no "minimum deposit" line. Use the side table of the links sheet (22 -> 300 MDL) and flag it.
      // Card without the min line: [.., amount, (game), wagering, valid until, CTA, terms] (texts sheet since 2026-11-26).
      if (market.currency === 'MDL' && active.length === minIdx + 4) {
        const eurMin = parseMin(tabs.DE[d][0].split('\n').find((x) => /:\s*\d+\s*EUR$/.test(x)) ?? '');
        const mdl = eurMin && MDL_FOR_EUR[eurMin.value];
        if (!mdl) throw new Error(`Day ${d}: no minimum deposit and no side-table value`);
        const prefix = minLinePrefix ?? tabs.RO[1][0].split('\n').find((x) => x.includes(':') && /MDL$/.test(x)).replace(/:.*$/, '');
        const text = `${prefix}: ${mdl} MDL`;
        minDeposit = { value: mdl, currency: 'MDL', text };
        for (const l of [active, credited, expired]) l.splice(minIdx, 0, text);
        issues.push(
          `RO day ${d}: the texts sheet has no "minimum deposit" line (the MDL cell in the links sheet is empty too). ` +
            `The page shows "${text}" (the links sheet side table says ${eurMin.value} EUR/GBP -> ${mdl} MDL). Confirmed by the owner (2026-11-26): not a question, listed for the record.`,
        );
      } else {
        throw new Error(`${market.tab} day ${d}: cannot find the minimum deposit line in ${JSON.stringify(active)}`);
      }
    }
    // Layout check (after a patch the arrays are one line longer than the sheet's).
    const n = active.length;
    const hasBet = /: \d,\d\d [A-Z]{3}$/.test(active[minIdx + 1]); // "bet per free spin" row, days 27+ of DE / NL / RU / UA
    if (n !== (kind === 'fs' ? 9 : 8) + (hasBet ? 1 : 0)) throw new Error(`${market.tab} day ${d}: unexpected active line count ${n}`);
    if (locked.length !== 6) throw new Error(`${market.tab} day ${d}: unexpected locked line count ${locked.length}`);
    if (expired.length !== n || credited.length !== n) throw new Error(`${market.tab} day ${d}: states differ in line count`);
    // Wagering and valid-until rows follow the min deposit (texts sheet 2026-11-26): "Wagering: x20", "Valid until: 23:59, 1 Dec".
    // The card draws every row between the min deposit and the CTA from raw (card.js), so these fields only check the layout.
    const wagering = active[minIdx + (hasBet ? 2 : 1)];
    const validUntil = active[minIdx + (hasBet ? 3 : 2)];
    if (!/:\s*x\d+$/.test(wagering)) throw new Error(`${market.tab} day ${d}: expected a wagering row, got "${wagering}"`);
    if (!/:\s*\d{1,2}:\d{2},\s/.test(validUntil)) throw new Error(`${market.tab} day ${d}: expected a valid-until row, got "${validUntil}"`);
    if (!new RegExp(`\\b${domOf(d)}\\b`).test(validUntil.replace(/^.*?:\s*\d{1,2}:\d{2},/, ''))) throw new Error(`${market.tab} day ${d}: valid-until row is for another day: "${validUntil}"`);

    days.push({
      day: d,
      date: calDate(d).toISOString().slice(0, 10),
      location: locations[String(d)], // UI ELEMENT, LOCATION table
      type: kind,
      amount,
      game,
      minDeposit,
      wagering,
      validUntil,
      raw: { active, expired, locked },
    });
  }
  return { market: market.id, uiLang: market.uiLang, currency: market.currency, days };
}

// ---- UI strings ----------------------------------------------------------------------------
function buildUi(market, cards) {
  const lang = market.uiLang;
  const ui = tabs['UI ELEMENT'];
  const col = market.uiCol;
  const sheetUi = OWN_UI[market.id] ? { ...OWN_UI[market.id] } : {
    cta_primary: ui[1][col],
    processing: ui[2][col],
    terms_conditions: ui[3][col],
    how_it_works: ui[11][col],
    step1_title: ui[12][col],
    step1_body: ui[13][col],
    step2_title: ui[14][col],
    step2_body: ui[15][col],
    step3_title: ui[16][col],
  };
  for (const [k, v] of Object.entries(sheetUi)) if (!v) throw new Error(`UI ELEMENT: missing ${k} for ${lang}`);

  // Step 1 body in the sheet says "1–26 December"; the campaign runs until 3 January (see STEP1_OVERRIDES). Everything else stays as in the sheet.
  const [from, to] = STEP1_OVERRIDES[lang];
  if (!sheetUi.step1_body.includes(to)) {
    if (!sheetUi.step1_body.includes(from)) throw new Error(`UI ELEMENT step1_body for ${lang} has neither "${from}" nor "${to}": ${sheetUi.step1_body}`);
    sheetUi.step1_body = sheetUi.step1_body.replace(from, to);
  }
  // No other "25" day range may be left in the UI texts.
  for (const [k, v] of Object.entries(sheetUi)) if (/\b25\b/.test(v)) throw new Error(`UI ELEMENT ${k} for ${lang} still has a "25": ${v}`);

  // Card-state words come from the card texts themselves, so page and card always agree.
  const d1 = cards.days[0].raw;
  const locked = d1.locked;
  const strings = {
    ...pick(OWN, lang),
    ...sheetUi,
    gift_expired: d1.expired[d1.expired.length - 2],
    locked: locked[4].split(' · ')[0],
    full_terms: d1.active.at(-1),
    surprise_gift: locked[1],
    opens_dec8: (locked[2].includes(':') ? locked[2].replace(/:.*$/, '') : locked[2].replace(/\s+\d.*$/, '')) + ' {date}',
    come_back_tomorrow: locked[3],
    legend_locked: locked[4].split(' · ')[0],
  };
  // No tracking system exists (owner 2026-11-19): step 3 of "How it works" has only its title (no step3_body key); the sheet's body
  // ("the gift turns green when the bonus is credited") is dropped on purpose.
  // Everything from OWN is our wording (English = skeleton text, other languages = our translation): list it for the client.
  if (OWN_UI[market.id]) for (const [k, v] of Object.entries(OWN_UI[market.id])) selfTranslated.push({ lang, key: k, value: v });
  for (const k of Object.keys(OWN)) {
    if (k !== 'brand' && !k.startsWith('title_') && !NOT_SHOWN.has(k)) selfTranslated.push({ lang, key: k, value: OWN[k][lang] });
  }

  const locations = readLocations(market);
  return { lang, strings, locations };
}

// Kept in data/ui like Jackpot, but the page does not render them (header without LOG IN / REGISTER since 2026-11-24, route legend
// removed 2026-11-23): not listed for the client to check.
const NOT_SHOWN = new Set(['login', 'register', 'legend_available', 'legend_missed']);

function pick(table, lang) {
  return Object.fromEntries(Object.entries(table).filter(([, v]) => v[lang] !== undefined).map(([k, v]) => [k, v[lang]]));
}

// ---- run -----------------------------------------------------------------------------------
fs.mkdirSync(path.join(dataDir, 'cards'), { recursive: true });
fs.mkdirSync(path.join(dataDir, 'ui'), { recursive: true });
const written = new Set();
for (const market of MARKETS) {
  const cards = buildCards(market);
  fs.writeFileSync(path.join(dataDir, 'cards', `${market.id}.json`), JSON.stringify(cards, null, 2) + '\n', 'utf8');
  if (!written.has(market.uiLang)) {
    written.add(market.uiLang);
    fs.writeFileSync(path.join(dataDir, 'ui', `${market.uiLang}.json`), JSON.stringify(buildUi(market, cards), null, 2) + '\n', 'utf8');
  }
  console.log(`Wrote cards/${market.id}.json and ui/${market.uiLang}.json`);
}

if (plFixes.plural.length) {
  issues.push(
    `PL: Polish plural after 2, 3, 4 (not 12-14) is "darmowe spiny", not "darmowych spinów". The page shows: ${plFixes.plural.join('; ')}. Please correct tab PL.`,
  );
}
issues.push(
  'PL: tab PL has no colon after "Min. depozyt", "Wymagany obrót" and "Ważne do", and no game line on free-spin cards. ' +
    'The page adds the colon and the game line ("na <game>", as in the other languages). Listed for the record.',
);
// Findings for ISSUES.md: handed to import-links.mjs, which writes the whole file.
fs.writeFileSync(
  path.join(dataDir, 'source', 'sheet-findings.json'),
  JSON.stringify({ issues, selfTranslated }, null, 2) + '\n',
  'utf8',
);
console.log(`${issues.length} sheet findings, ${selfTranslated.length} self-translated strings (data/source/sheet-findings.json)`);
