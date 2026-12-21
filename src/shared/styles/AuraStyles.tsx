import { choiceStyles } from './choice'
import { calendarStyles } from '../search/calendarStyles'
import { continentStyles } from '../../pages/home/continentStyles'
import { motionStyles } from '../../pages/home/motionStyles'
import { profileStyles } from '../../pages/profile/styles'
import React from 'react'
import { Global, css } from '@emotion/react'
import latin from '../../assets/fonts/onest-latin.woff2'
import cyrillic from '../../assets/fonts/onest-cyrillic.woff2'

import { adminStyles } from '../../pages/admin/adminStyles'
import { catalogCardStyles, catalogFilterStyles, catalogHeadingStyles, catalogToolsStyles } from '../../pages/catalog/catalogStyles'
import { homeCollectionStyles, homeHeroStyles, homeSearchContainerStyles, homeSearchFieldStyles } from '../../pages/home/homeStyles'
import { hotelStyles } from '../../pages/hotel/hotelStyles'
import { supportStyles } from '../../pages/support/supportStyles'
import { themeStyles } from './theme'

const styles = css`
  @font-face {
    font-family: Onest; src: url(${latin}) format('woff2'); font-weight: 400 800; font-display: swap;
  }
  @font-face {
    font-family: Onest; src: url(${cyrillic}) format('woff2'); font-weight: 400 800; font-display: swap;
    unicode-range: U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116;
  }

  ${themeStyles}
  ${profileStyles}

  .aura :focus-visible { outline: 2px solid currentColor; outline-offset: 4px; }
  .aura-skip-link {
    position: fixed; inset-block-start: .5rem; inset-inline-start: .5rem; z-index: 20;
    transform: translateY(calc(-100% - 1rem)); padding: .6rem 1rem;
    background: var(--surface); color: var(--ink); border-radius: .4rem;
  }
  .aura-skip-link:focus { transform: none; }
  .aura h1, .aura h2, .aura h3 { line-height: 1.09; font-weight: 560; letter-spacing: -.052em; }
  .aura h1 { font-size: clamp(2.5rem, 5vw, 4.65rem); }
  .aura h2 { font-size: clamp(1.7rem, 3.2vw, 2.85rem); }
  .aura h3 { font-size: 1.5rem; }
  .aura a:hover { text-decoration: underline; text-underline-offset: .24em; }
  .aura input:not([type='checkbox']):not([type='radio']):not([type='range']), .aura select, .aura textarea {
    min-height: 2.75rem; min-width: 0; width: 100%; padding: .5rem .65rem;
    border: 1px solid var(--line); border-radius: .4rem; color: var(--ink); background: var(--surface);
  }
  .aura input::placeholder { color: var(--muted); opacity: 1; }
  .aura input:is([type='checkbox'], [type='radio']) { flex: 0 0 1.05rem; width: 1.05rem; height: 1.05rem; accent-color: var(--accent); }
  .aura label { min-width: 0; }
  .aura-main { flex: 1; min-width: 0; }
  .aura {
    --section-width: min(100% - 4.25rem, 77rem); --header-height: 5.2rem;
    --header-gold: #ead5aa; --header-ink: #29231d;
  }
  .aura-section, .aura-footer-inner { width: var(--section-width); margin-inline: auto; }
  .aura-header {
    --header-inset: max(5%, (100% - 86rem) / 2);
    position: relative; z-index: 4; width: 100%; padding-inline: var(--header-inset);
    --header-line: #ead5aa80;
    color: var(--header-gold); background: var(--header-ink);
    min-height: var(--header-height); display: grid; grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center; gap: 1.5rem;
  }
  .aura-header::after {
    content: ''; position: absolute; inset: auto var(--header-inset) 0; height: 1px; background: #ead5aa40;
  }
  @media (min-width: 62.01rem) {
    .aura:has(.aura-welcome) .aura-header {
      margin-bottom: calc(-1 * var(--header-height)); background: transparent;
    }
  }
  .aura-brand { display: inline-flex; align-items: center; gap: .3rem; width: fit-content; white-space: nowrap; font-size: 1.1rem; letter-spacing: .22em; font-weight: 750; }
  .aura-brand > span { color: var(--header-gold); font-size: 1.35rem; margin-right: .25rem; }
  .aura-brand > small { font-size: .75rem; letter-spacing: .15em; font-weight: 600; }
  .aura-header nav { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: .55rem 1.2rem; }
  .aura-settings {
    --setting-width: 6rem; --setting-height: 2.55rem;
    position: relative; display: grid; grid-template-columns: repeat(2, var(--setting-width)) repeat(2, var(--setting-height));
    align-items: center; justify-self: end; gap: .55rem;
  }
  .aura-header nav a { white-space: nowrap; font-size: .9rem; font-weight: 600; }
  .aura-header nav a[aria-current='page']:not(.aura-access-link) { text-decoration: underline; text-underline-offset: .48em; }
  .aura-header nav .aura-access-link {
    display: inline-flex; align-items: center; min-height: 2.5rem; padding: .25rem .8rem;
    border-radius: 2rem;
  }
  .aura-header :is(.aura-access-link, .aura-settings button, .aura-setting-select select) {
    border: 1px solid var(--header-line); color: var(--header-gold); background: transparent;
  }
  .aura-header :is(.aura-access-link[aria-current='page'], .aura-support-trigger[aria-expanded='true']) {
    background: #ead5aa20; border-color: var(--header-gold);
  }
  .aura-header :is(.aura-access-link, .aura-settings button):is(:hover, :focus-visible, :active) {
    background: var(--header-gold); color: var(--header-ink); border-color: var(--header-gold);
    text-decoration: none; outline-color: var(--header-gold);
  }
  @keyframes aura-nav { from { opacity: 0; transform: translateY(-1rem); } }
  @media (prefers-reduced-motion: no-preference) {
    .aura-header :is(.aura-access-link, .aura-settings button) {
      transition: background-color .18s ease, color .18s ease, border-color .18s ease;
    }
    .aura:has(.aura-welcome) .aura-header { animation: aura-nav .8s .12s backwards; }
  }
  .aura-setting-select { display: grid; position: relative; }
  .aura-settings select {
    border-radius: 2rem;
    appearance: none; box-sizing: border-box; width: 100%; height: var(--setting-height); min-height: 0;
    padding: 0 1.65rem 0 .65rem; font: inherit; font-size: .875rem; line-height: 1.2; cursor: pointer;
  }
  .aura-settings select option { color: var(--ink); background: var(--surface); }
  .aura-setting-select svg {
    position: absolute; inset-inline-end: .55rem; top: 50%; transform: translateY(-50%);
    width: .85rem; height: .85rem; color: var(--header-gold); pointer-events: none;
  }
  .aura-settings button {
    display: grid; place-items: center; width: var(--setting-height); height: var(--setting-height);
    border-radius: 50%; font-size: 1.14rem;
  }
  .aura-support-control { position: relative; }
  .aura-settings .aura-support-trigger {
    font: 500 1.2rem / 1 Onest, system-ui, sans-serif;
  }
  .aura-support-menu {
    position: absolute; z-index: 8; inset-block-start: calc(100% + .65rem); inset-inline-end: 0;
    width: min(20rem, calc(100vw - 2rem)); overflow: hidden; border: 1px solid var(--line);
    border-radius: var(--radius); background: var(--surface); box-shadow: 0 .7rem 2rem rgb(23 17 12 / 18%);
  }
  .aura-support-menu > span, .aura-support-menu a {
    display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: .35rem .7rem;
    align-items: center; padding: .8rem 1rem; color: var(--accent); font-weight: 650;
  }
  .aura-support-menu > * + a { border-top: 1px solid var(--line); }
  .aura-support-menu a:hover { background: var(--accent-bg); text-decoration: none; }
  .aura-support-menu a:focus-visible { outline-offset: -3px; }
  .aura-support-menu small { grid-column: 1 / -1; color: var(--muted); font-weight: 500; }

  ${homeHeroStyles}

  .aura-search-wrap {
    --search-value-color: #746f69;
    position: relative; z-index: 1; width: min(100% - 4.25rem, 73rem); margin: clamp(1rem, 2.4vw, 1.6rem) auto 0;
    border: 1px solid var(--line); background: var(--surface); padding: .9rem;
    border-radius: var(--radius); box-shadow: 0 .45rem 2rem #25180d1c;
  }
  .aura[data-theme='dark'] .aura-search-wrap { --search-value-color: #aaa59f; }
  ${homeSearchContainerStyles}

  ${catalogHeadingStyles}

  .aura-search { display: grid; align-items: end; grid-template-columns: minmax(0, 1.65fr) repeat(2, minmax(0, 1fr)) minmax(0, .6fr) auto; gap: .75rem; }
  .aura-search > :is(label, .aura-destination) { display: grid; gap: .3rem; min-width: 0; }
  .aura-search > label > span, .aura-destination > label { color: var(--muted); font-size: .84rem; font-weight: 600; }
  .aura .aura-search-wrap .aura-search input:not([type='hidden']) { height: 2.75rem; font-size: .9rem; }
  :is(.aura-search, .aura-search-tools-actions) > .aura-button { min-height: 2.75rem; padding-block: .4rem; }
  .aura-destination { position: relative; }
  .aura-destination-field { position: relative; min-width: 0; }
  .aura .aura-destination-field input::placeholder,
  .aura .aura-search-wrap .aura-search input[name='guests'] { color: var(--search-value-color); }
  .aura .aura-search-wrap .aura-destination-field input[role='combobox'] { padding-inline-end: 2.45rem; }
  .aura-destination-toggle {
    position: absolute; inset-inline-end: .3rem; inset-block-start: 50%; translate: 0 -50%;
    display: grid; place-items: center; flex-shrink: 0; width: 2rem; height: 2rem;
    color: var(--accent); border-radius: .35rem;
  }
  .aura-destination-toggle:hover { background: var(--accent-bg); }
  .aura-destination-toggle[aria-expanded='true'] svg { transform: rotate(180deg); }
  ${homeSearchFieldStyles}

  .aura-destination-options {
    position: absolute; z-index: 3; inset: calc(100% + .35rem) 0 auto; max-height: 16rem; overflow-y: auto;
    background: var(--surface); border: 1px solid var(--line); border-radius: .55rem;
    padding: .3rem; list-style: none; box-shadow: 0 .45rem 1.15rem #25180d1c;
  }
  .aura-destination-options li { display: flex; justify-content: space-between; gap: .4rem; border-radius: .35rem; padding: .45rem .55rem; cursor: pointer; }
  .aura-destination-options li:is(:hover, [aria-selected='true']) { background: var(--accent-bg); }
  .aura-destination-options small { color: var(--muted); white-space: nowrap; }
  .aura-filter-shortcut {
    display: grid; place-items: center; padding-inline: .8rem; min-width: 2.85rem;
    border: 1px solid var(--line); border-radius: .45rem; color: var(--accent);
  }
  .aura-filter-shortcut:hover { background: var(--accent-bg); }
  .aura-button {
    display: inline-flex; align-items: center; justify-content: center; gap: .55rem;
    min-height: 3rem; padding: .65rem 1.2rem; border-radius: .45rem;
    background: var(--primary-button-bg); color: var(--primary-button-text); font-weight: 670; text-align: center;
  }
  .aura-button:hover { filter: brightness(1.09); }
  .aura-button:disabled { opacity: .55; cursor: not-allowed; }
  .aura-search-error, .aura-booking-error, .aura-review-error { color: var(--error); margin-top: .5rem; font-size: .9rem; }
  .aura-search-error { padding-inline: .5rem; }

  ${catalogToolsStyles}

  .aura-section { padding-block: clamp(2.4rem, 6vw, 5.25rem); scroll-margin-top: 1.5rem; }
  .aura-section-heading { display: flex; align-items: end; justify-content: space-between; gap: 1rem; margin-bottom: 1.5rem; }
  .aura-section-heading p { margin-top: .45rem; }
  .aura h1.aura-trip-results-title { font-size: clamp(1.7rem, 3.2vw, 2.85rem); }
  ${choiceStyles}
  .aura-muted, .aura-result-count { color: var(--muted); font-size: .9rem; }
  ${catalogFilterStyles}

  .aura-card-photo { display: block; overflow: hidden; position: relative; }
  .aura-card-photo span { position: absolute; inset: auto .45rem .45rem auto; padding: .25rem .4rem; color: #fff; background: #271d16d9; font-size: .8rem; }
  .aura-card-photo img { width: 100%; aspect-ratio: 1.86; object-fit: cover; background: #514133; transition: transform .24s; }
  .aura-card-photo:hover img, .aura-card:focus-within .aura-card-photo img { transform: scale(1.055); }
  .aura-card, .aura-featured-media { position: relative; }
  .aura-featured-media { display: grid; }
  .aura-favorite-heart {
    display: inline-grid; place-items: center; flex: none; width: 2.75rem; height: 2.75rem;
    border: 1px solid var(--line); border-radius: 50%; background: var(--surface); color: var(--ink);
  }
  .aura-favorite-heart svg { width: 1.24rem; height: 1.24rem; }
  .aura-favorite-heart:hover { background: var(--accent-bg); }
  .aura-favorite-heart[aria-pressed='true'] { color: #b83c52; }
  .aura[data-theme='dark'] .aura-favorite-heart[aria-pressed='true'] { color: #ff93a3; }
  .aura-favorite-heart[aria-pressed='true'] svg { fill: currentColor; }
  .aura-card > .aura-favorite-heart, .aura-featured-media > .aura-favorite-heart {
    position: absolute; z-index: 1; inset-block-start: .7rem; inset-inline-end: .7rem;
  }
  ${homeCollectionStyles}

  ${catalogCardStyles}

  ${hotelStyles}

  .aura-booking-panel, .aura-booking-card, .aura-review-form, .aura-review {
    border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); padding: 1.25rem;
  }
  .aura-booking-panel h2, .aura-booking-card h2 { margin: 0 0 .55rem; font-size: 1.55rem; }
  .aura-booking-panel .aura-button { width: 100%; }
  .aura-booking-form, .aura-booking-fields, .aura-booking-fields label, .aura-booking-success,
  .aura-bookings-list, .aura-review-fields, .aura-review-fields label { display: grid; gap: .65rem; }
  .aura-booking-form, .aura-booking-success, .aura-bookings-list { margin-top: .85rem; }
  .aura-booking-fields { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .aura-booking-fields > label:last-child { grid-column: 1 / -1; }
  .aura-confirmation { display: grid; gap: .45rem; border-inline-start: 2px solid var(--accent); padding-inline-start: .8rem; }
  .aura-confirmation small { color: var(--muted); line-height: 1.5; }
  .aura-confirmation button { justify-self: start; max-width: 100%; white-space: normal; }
  .aura-booking-total { display: grid; gap: .3rem; border-block: 1px solid var(--line); padding-block: .65rem; }
  .aura-review-notice { color: var(--muted); font-size: .9rem; }
  .aura-bookings-list, .aura-review-list, .aura-review-images { list-style: none; }
  .aura-booking-card { display: grid; gap: .65rem; }
  .aura-booking-details { display: flex; flex-wrap: wrap; gap: .7rem 1.4rem; }
  .aura-booking-details dt { font-size: .88rem; color: var(--muted); }
  .aura-booking-status { color: var(--accent); font-weight: 700; }
  .aura-booking-actions, .aura-booking-confirm { display: flex; align-items: center; flex-wrap: wrap; gap: .55rem; }
  .aura-quiet-button { padding: .55rem .8rem; border: 1px solid var(--line); border-radius: .4rem; color: var(--accent); font-weight: 640; }
  .aura-quiet-button:hover { background: var(--accent-bg); }
  .aura-empty p, .aura-review-list, .aura-review-form { margin: .65rem 0; }
  .aura-review-form, .aura-review-list { display: grid; gap: .7rem; }
  .aura-review-form .aura-button { justify-self: start; }
  .aura-review-form h3 { font-size: 1.21rem; }
  .aura-review-meta { color: var(--muted); display: flex; gap: .75rem; align-items: center; flex-wrap: wrap; }
  .aura-review-score { color: var(--accent); }
  .aura-review-rating { min-width: 0; padding: 0; border: 0; }
  .aura-review-rating legend { padding: 0; }
  .aura-review-stars { display: flex; flex-wrap: wrap; gap: .15rem; }
  .aura-review-stars label { position: relative; place-items: center; width: 2.65rem; height: 2.65rem; color: var(--accent); }
  .aura-review-stars input[type='radio'] { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
  .aura-review-stars svg { width: 1.55rem; height: 1.55rem; }
  .aura-review-stars label[data-filled='true'] svg { fill: currentColor; }
  .aura-review-stars label:has(input:focus-visible) { outline: 2px solid currentColor; border-radius: .35rem; }
  .aura-review-images { display: flex; gap: .45rem; flex-wrap: wrap; margin-top: .5rem; }
  .aura-review-images img { width: 5rem; height: 5rem; object-fit: cover; border-radius: .35rem; }
  .aura-review-remove { text-decoration: underline; color: var(--accent); }

  .aura-account-section { max-width: 35rem; }
  .aura-account-panel {
    display: grid; gap: 1rem; padding: clamp(1.25rem, 5vw, 2.6rem);
    border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface);
  }
  .aura-account-panel h1 { font-size: clamp(2rem, 5vw, 3rem); }
  .aura-account-panel p { color: var(--muted); }
  .aura-account-panel a { color: var(--accent); text-decoration: underline; text-underline-offset: .2em; }
  .aura-account-modes { display: flex; flex-wrap: wrap; gap: .65rem; align-items: center; color: var(--muted); }
  .aura-account-modes a { text-decoration: none; }
  .aura-account-modes a[aria-current='page'] { font-weight: 750; text-decoration: underline; }
  .aura-account-form, .aura-account-form label { display: grid; gap: .45rem; }
  .aura-account-form { gap: .85rem; }
  ${adminStyles}

  ${supportStyles}

  .aura-profile-heading, .aura-profile-tabs { display: flex; gap: .7rem; flex-wrap: wrap; align-items: center; }
  .aura-profile-heading { justify-content: space-between; margin-bottom: 1.35rem; }
  .aura-profile-heading p { color: var(--muted); margin-top: .55rem; overflow-wrap: anywhere; }
  .aura-profile-tabs button[aria-pressed='true'] { background: var(--accent-bg); border-color: var(--accent); }
  .aura-favorite-list { list-style: none; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); gap: .8rem; margin-top: 1rem; }
  .aura-favorite-list a { display: grid; gap: .7rem; padding: .8rem; border-radius: var(--radius); background: var(--surface); border: 1px solid var(--line); }
  .aura-favorite-list img { width: 100%; aspect-ratio: 2; object-fit: cover; border-radius: .35rem; }
  .aura-booking-panel > .aura-button { margin-top: .85rem; }
  .aura-footer { margin-top: 1.5rem; padding-block: clamp(2rem, 5vw, 4rem); background: var(--surface); border-top: 1px solid var(--line); }
  .aura-footer-inner { display: grid; grid-template-columns: 1.2fr 1fr .85fr; gap: 1.45rem; }
  .aura-footer h2, .aura-footer h3 { font-size: 1.28rem; margin-bottom: .55rem; }
  .aura-footer p, .aura-footer li { color: var(--muted); font-size: .92rem; }
  .aura-footer ul { list-style: none; }

  @media (max-width: 58rem) {
    .aura { --section-width: calc(100% - 2rem); }
    .aura-header { gap: .8rem; }
    .aura-header nav { gap: .8rem; }
    .aura-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .aura-search-wrap, .aura-search-tools { width: calc(100% - 4rem); }
    .aura-card-body { padding-inline: .75rem; }
  }
  @media (max-width: 62rem) {
    .aura-header { --header-inset: 1rem; grid-template-columns: 1fr auto; padding-block: .65rem; }
    .aura-header nav { grid-row: 2; grid-column: 1 / -1; justify-content: space-between; flex-wrap: wrap; }
  }
  @media (max-width: 52rem) {
    .aura-search { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .aura-search .aura-destination { grid-column: 1 / -1; }
  }
  @media (max-width: 43rem) {
    .aura-admin-fields, .aura-admin-choices { grid-template-columns: minmax(0, 1fr); }
    .aura-hero { padding: 3rem 1.3rem 6.5rem; min-height: 25.5rem; }
    .aura-slide-controls { bottom: 2.2rem; }
    .aura-search-wrap, .aura-search-tools { width: calc(100% - 2rem); }
    :is(.aura-search, .aura-search-tools-actions) > .aura-button { padding-inline: .5rem; gap: .35rem; font-size: .88rem; white-space: nowrap; }
    .aura-section-heading { flex-wrap: wrap; }
    .aura-featured-story { grid-template-columns: 1fr; }
    .aura-featured-photo { min-height: 0; aspect-ratio: 1.5; }
    .aura-trip-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .aura-detail-body, .aura-footer-inner { grid-template-columns: 1fr; }
    .aura-detail-title { align-items: start; flex-direction: column; }
  }
  @media (max-width: 34rem) {
    .aura-header .aura-brand { gap: .18rem; font-size: .9rem; letter-spacing: .12em; }
    .aura-header .aura-brand > span { margin-right: .1rem; }
    .aura-settings { --setting-width: 4.8rem; --setting-height: 2.35rem; gap: .3rem; }
    .aura-settings select { padding-inline: .4rem 1.15rem; font-size: .8rem; }
    .aura-setting-select svg { inset-inline-end: .3rem; width: .72rem; height: .72rem; }
  }
  @media (max-width: 32rem) {
    .aura-grid, .aura-booking-fields { grid-template-columns: 1fr; }
    .aura-ai-agent-form { flex-direction: column; align-items: stretch; }
  }
  @media (max-width: 29rem) {
    .aura-trip-grid { grid-template-columns: 1fr; }
  }
  @media (max-width: 26rem) {
    .aura-header { gap: .6rem .4rem; }
    .aura-header .aura-brand { display: grid; grid-template-columns: auto auto; gap: .08rem .28rem; line-height: 1.1; }
    .aura-header .aura-brand > span { grid-row: span 2; margin: 0; }
    .aura-header .aura-brand > small { grid-column: 2; font-size: .59rem; letter-spacing: .16em; }
    .aura-settings { grid-template-columns: var(--setting-width) 3.8rem repeat(2, var(--setting-height)); }
    .aura-header nav { gap: .35rem; }
    .aura-header nav a { font-size: clamp(.76rem, 3.65vw, .9rem); }
    .aura-header nav .aura-access-link { min-height: 2.35rem; padding-inline: .62rem; }
  }
  @media (max-width: 22rem) {
    .aura-header { --header-inset: .7rem; }
    .aura-settings { gap: .2rem; --setting-height: 2.2rem; }
    .aura-header .aura-brand { font-size: .8rem; }
    .aura-header .aura-brand > span { font-size: 1rem; }
    .aura-header .aura-brand > small { font-size: .53rem; }
    .aura-support-menu { inset-inline-end: .3rem; }
  }
  ${motionStyles}
  ${calendarStyles}
  ${continentStyles}
  @media (prefers-reduced-motion: reduce) {
    .aura-card-photo img, .aura-trip-card img { transition: none; }
    .aura-trip-card:hover img, .aura-trip-card:focus-within img { transform: none; }
  }
`

export function AuraStyles() {
  return <Global styles={styles} />
}
