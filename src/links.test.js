import { describe, expect, it } from 'vitest';
import links from '../data/links.json';
import markets from '../data/markets.json';
import { CAMPAIGN, depositLinkFor, linkFor, links as cfgLinks } from './config.js';

describe('per-day deposit links', () => {
  it('has one link per campaign day, in order, 1 December 2026 - 3 January 2027', () => {
    expect(links).toHaveLength(CAMPAIGN.days);
    expect(links.map((l) => l.day)).toEqual(Array.from({ length: CAMPAIGN.days }, (_, i) => i + 1));
    links.forEach((l) => expect(l.date).toBe(new Date(Date.UTC(2026, 11, l.day)).toISOString().slice(0, 10)));
  });
  it('every link is on top-win.global (the only deposit host) and its promocode param equals the day promo code', () => {
    for (const l of links) {
      const u = new URL(l.deposit);
      expect(u.hostname, `day ${l.day}`).toBe('top-win.global');
      expect(u.pathname).toBe('/casino');
      expect(u.searchParams.get('modal')).toBe('deposit');
      expect(u.searchParams.get('promocode'), `day ${l.day}`).toBe(l.promo);
      expect(l.promo).toMatch(/^[A-Z0-9]+$/);
      expect(l.deposit).not.toMatch(/\s/);
    }
  });
  it('promo codes and links are unique, no placeholder left', () => {
    expect(new Set(links.map((l) => l.promo)).size).toBe(CAMPAIGN.days);
    expect(new Set(links.map((l) => l.deposit)).size).toBe(CAMPAIGN.days);
    expect(links.some((l) => l.promo === 'TBD')).toBe(false);
  });
  it('depositLinkFor returns the same day link for every market', () => {
    for (const l of links) for (const m of markets) expect(depositLinkFor(l.day, m.id)).toBe(l.deposit);
  });
});

describe('T&C link', () => {
  const TC = 'https://top-win-uk.top/en/bonus-policy';
  it('is the bonus-policy URL on every market and every day, not the day link', () => {
    for (const m of markets) for (let d = 1; d <= CAMPAIGN.days; d++) expect(linkFor('terms', m.id, d)).toBe(TC);
  });
  it('campaignTerms equals terms', () => {
    expect(cfgLinks.campaignTerms).toBe(TC);
  });
});
