export const calendarStyles = `
  .aura .aura-date-field {
    min-width: 0; grid-template-columns: minmax(0, 1fr);
    container-type: inline-size;
  }
  .aura-date-display {
    display: flex; width: 100%; max-width: 100%; min-width: 0; box-sizing: border-box;
    align-items: center; gap: .48rem; height: 2.75rem; padding: 0 .65rem;
    color: var(--ink); background: var(--surface); border: 1px solid var(--line); border-radius: .4rem;
    font: 450 .9rem/1.2 Onest, sans-serif; white-space: nowrap; text-align: left;
  }
  .aura-date-display[data-empty='true'] { color: var(--muted); }
  .aura-date-display svg { flex: 0 0 1.08rem; width: 1.08rem; height: 1.08rem; color: var(--accent); }
  .aura-date-display:hover { border-color: var(--accent); }
  @container (max-width: 9.5rem) {
    .aura-date-display { font-size: .82rem; padding: 0 .45rem; gap: .3rem; }
  }
  @container (max-width: 8.3rem) {
    .aura-date-display svg { display: none; }
    .aura-date-display { justify-content: center; }
  }
  .aura :is(.aura-search, .aura-search-tools-actions) > .aura-button {
    background: var(--header-ink); color: var(--header-gold); border: 1px solid #ead5aa55;
  }
  .aura :is(.aura-search, .aura-search-tools-actions) > .aura-button:is(:hover, :focus-visible) {
    background: var(--header-gold); color: var(--header-ink); filter: none;
  }

  html:has(.aura-calendar[open]) { overflow: hidden; }
  .aura dialog.aura-calendar:not([open]) { display: none; }
  .aura dialog.aura-calendar {
    position: fixed; inset: 0; margin: auto; padding: 0; box-sizing: border-box;
    width: min(28rem, 100% - 2rem); max-width: none; height: fit-content;
    max-height: calc(100vh - 2rem); max-height: calc(100dvh - 2rem);
    border: 0; border-radius: 1.4rem; overflow: auto; overscroll-behavior: contain;
    background: var(--surface); color: var(--ink); box-shadow: 0 1rem 5rem #18130940;
    text-align: left; font: 450 1rem/1.3 Onest, system-ui, sans-serif;
  }
  .aura-calendar::backdrop { background: rgb(21 17 12 / 52%); backdrop-filter: blur(5px); }
  .aura-calendar-panel { --day: 2.55rem; padding: 1.4rem 1.7rem; }
  .aura-calendar button { font: inherit; color: inherit; cursor: pointer; border: 0; background: none; padding: 0; }
  .aura-calendar button:disabled { cursor: default; opacity: .35; }
  .aura-calendar .aura-calendar-heading, .aura-calendar-foot, .aura-calendar-foot > span {
    display: flex; align-items: center; gap: .7rem;
  }
  .aura-calendar-heading { justify-content: space-between; }
  .aura .aura-calendar .aura-calendar-heading h2 {
    margin: 0; padding: 0; color: var(--ink); background: none; font-size: 1.75rem; letter-spacing: -.045em; font-weight: 550;
  }
  .aura-calendar .aura-cal-icon {
    display: grid; place-items: center; width: 2.5rem; height: 2.5rem; border-radius: 50%;
    color: var(--accent); font-size: 1.25rem;
  }
  .aura-calendar .aura-cal-icon:hover:enabled, .aura-calendar-heading .aura-cal-icon { background: var(--paper); }
  .aura-range {
    display: grid; grid-template-columns: minmax(0,1fr) auto minmax(0,1fr);
    align-items: center; gap: .9rem; margin-block: 1rem 1.25rem; color: var(--accent);
  }
  .aura .aura-calendar .aura-range label {
    display: grid; gap: .15rem; min-width: 0; cursor: text;
    border-radius: .85rem; padding: .6rem .75rem; border: 1px solid var(--line); text-align: left;
    color: var(--ink);
  }
  .aura .aura-calendar .aura-range label[data-active=true] { border-color: var(--accent); background: var(--accent-bg); }
  .aura-range label:focus-within { outline: 2px solid var(--accent); outline-offset: 1px; }
  .aura-range small { color: var(--muted); font-size: .82rem; }
  .aura .aura-calendar .aura-range label input[type=text] {
    min-height: 0; height: 1.4rem; width: 100%; padding: 0; border: 0; outline: none;
    color: var(--ink); background: transparent; font: 530 1rem/1.35 Onest, sans-serif;
    font-variant-numeric: tabular-nums; border-radius: 0;
  }
  .aura .aura-calendar .aura-range input::placeholder { font-size: .85rem; font-weight: 450; }
  .aura-months { position: relative; }
  .aura-months > button { position: absolute; top: 0; z-index: 1; }
  .aura-months > button:first-child { left: 0; }
  .aura-months > button:last-child { right: 0; }

  .aura-month-title { display: block; text-align: center; line-height: 2.5rem; font-size: 1.1rem; font-weight: 620; }
  .aura-month-title::first-letter { text-transform: uppercase; }
  .aura-days {
    display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); row-gap: .17rem;
    min-height: calc(6 * (var(--day) + .17rem) + 2.3rem); align-content: start; font-variant-numeric: tabular-nums;
  }
  .aura-days > span { text-align: center; line-height: 2.3rem; font-size: .78rem; font-weight: 560; color: var(--muted); }
  .aura-days > span:nth-child(n+6) { color: var(--accent); }
  .aura-days button { height: var(--day); display: grid; grid-template-columns: minmax(0, 1fr); place-items: center; position: relative; font-size: .94rem; }
  .aura-days button[data-range] { background: var(--accent-bg); }
  .aura-days button[data-range=start] { background: linear-gradient(90deg, transparent 50%, var(--accent-bg) 50%); }
  .aura-days button[data-range=end] { background: linear-gradient(90deg, var(--accent-bg) 50%, transparent 50%); }
  .aura-days button:is([data-weekday="0"], :first-of-type) { border-start-start-radius: .65rem; border-end-start-radius: .65rem; }
  .aura-days button:is([data-weekday="6"], :last-of-type) { border-start-end-radius: .65rem; border-end-end-radius: .65rem; }
  .aura-days button span {
    display: grid; place-items: center; width: min(var(--day), 100%); aspect-ratio: 1;
    border-radius: 50%; min-width: 0;
  }
  .aura-days button[aria-current=date] span::after {
    content: ''; position: absolute; bottom: .17rem; width: .25rem; height: .25rem; background: currentColor; border-radius: 50%;
  }
  .aura-days button:focus-visible { outline-offset: -2px; border-radius: 50%; outline-color: var(--accent); }
  @media (hover: hover) {
    .aura-days button:enabled:hover span { box-shadow: inset 0 0 0 1px var(--accent); }
  }
  .aura-days button[data-highlight=true] span { background: var(--header-ink); color: var(--header-gold); font-weight: 650; }
  .aura[data-theme=dark] .aura-days button[data-highlight=true] span { background: var(--header-gold); color: var(--header-ink); }
  .aura-calendar-foot {
    margin-top: .75rem; padding-top: .85rem; border-top: 1px solid var(--line);
    font-size: .88rem; flex-wrap: wrap; gap: .3rem;
  }
  .aura-calendar-foot > span { margin-right: auto; gap: .45rem; color: var(--muted); }
  .aura-calendar-foot svg { color: var(--accent); }
  .aura-calendar-foot button { min-height: 2.75rem; font-weight: 580; }
  .aura-calendar-foot .aura-calendar-clear { padding: .2rem .65rem; color: var(--accent); text-decoration: underline; text-underline-offset: .22rem; }
  .aura-calendar-foot .aura-calendar-apply {
    border: 1px solid #ead5aa55; background: var(--header-ink); color: var(--header-gold);
    border-radius: 2rem; padding-inline: 1.25rem;
  }
  @media (max-width: 46.99rem) {
    .aura dialog.aura-calendar { width: min(26rem, 100% - 1.5rem); }
    .aura-calendar-panel { padding: 1rem; --day: clamp(2.2rem, 10.8vw, 2.8rem); }
    .aura-range { margin-block: .7rem; gap: .5rem; }
    .aura .aura-calendar .aura-range label { padding: .55rem .6rem; }
    .aura-calendar-foot { margin-top: .6rem; padding-top: .6rem; gap: .25rem; font-size: .87rem; }
    .aura-calendar-foot > span { gap: .25rem; }
    .aura-calendar-foot .aura-calendar-apply { padding-inline: 1.1rem; }
  }
  @media (max-width: 32rem) {
    .aura dialog.aura-calendar {
      width: 100%; margin: auto 0 0; border-radius: 1.4rem 1.4rem 0 0;
      max-height: calc(100dvh - .5rem);
    }
    .aura-calendar-panel { padding-bottom: max(1rem, env(safe-area-inset-bottom)); }
  }
  @media (max-width: 23rem) {
    .aura-calendar-foot > span { flex-basis: 100%; justify-content: center; }
    .aura-calendar-foot .aura-calendar-apply { flex: 1; }
    .aura .aura-calendar .aura-range label { padding-inline: .4rem; }
  }
`
