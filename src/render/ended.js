import { linkFor } from '../config.js';
import { introTitle } from './intro.js';
import { asset, esc, escNb } from './util.js';

// Final page, from 4 January 2027 (owner 2026-12-23): replaces intro + route + how it works. The button uses the logo link, no promo code.
// No date pill here (owner 2026-12-23).
export function renderEnded({ ui, marketId }) {
  return `
  <div class="intro">
    ${introTitle(ui)}
  </div>
  <section class="ended" aria-labelledby="ended-title">
    <h2 class="ended__title" id="ended-title">${escNb(ui.ended_title)}</h2>
    <p class="ended__text">${escNb(ui.ended_text)}</p>
    <a class="btn-primary ended__cta" href="${esc(linkFor('logo', marketId))}" data-track="ended_cta_click">${escNb(ui.ended_cta)}</a>
    <img class="ended__santa" src="${asset('hero-santa-desktop@2x.webp')}" width="440" height="327" alt="">
  </section>`;
}
