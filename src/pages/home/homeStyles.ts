export const homeHeroStyles = `
  .aura-hero {
    position: relative; isolation: isolate; display: grid; align-content: center;
    width: min(100% - 2rem, 93rem); min-height: clamp(27rem, 50vw, 34rem);
    margin-inline: auto; padding: 3rem clamp(3rem, 10vw, 10rem) 6.5rem;
    overflow: hidden; border-radius: 1.1rem; color: #fff8f1; background: #2c231e;
  }
  .aura-hero::after {
    content: ''; position: absolute; inset: 0; z-index: -1;
    background: linear-gradient(90deg, #100f16cd, #10151b80 40%, #12182008 82%),
      linear-gradient(0deg, #1d140f88, transparent 36%);
  }
  .aura-hero-media, .aura-hero-media > img, .aura-hero-media > video { position: absolute; inset: 0; width: 100%; height: 100%; }
  .aura-hero-media { z-index: -2; }
  .aura-hero-media > img, .aura-hero-media > video { display: block; object-fit: cover; object-position: center; }
  .aura-hero-media > video { pointer-events: none; }
  .aura-hero .aura-slide-controls { border-radius: 3rem; padding: .3rem; background: #1f140e66; backdrop-filter: blur(12px); border: 1px solid #fff4; gap: .3rem; }
  .aura-hero .aura-slide-arrow { background: transparent; border: 0; }
  .aura-hero .aura-slide-arrow:hover { background: #ffffff30; }
  .aura-hero .aura-slide-arrow:first-child { font-size: 1rem; }
  .aura-hero .aura-dots button { width: 1.65rem; }
  .aura-hero .aura-dots button::after { border: none; border-radius: 1rem; background: #ffffff75; width: 1.3rem; height: .17rem; }
  .aura-hero .aura-dots button[aria-pressed='true']::after { background: white; }
  @media (max-width: 420px) {
    .aura-hero .aura-slide-controls { gap: .1rem; right: 50%; transform: translateX(50%); }
    .aura-hero .aura-dots button { width: clamp(1.15rem, 6vw, 1.55rem); }
    .aura-hero .aura-dots button::after { width: 76%; }
  }
  @media (max-width: 600px) {
    .aura .aura-hero h1 { font-size: clamp(2.15rem, 10.1vw, 3.8rem); }
    .aura-hero::after { background: linear-gradient(90deg, #10141acd, #10151b55); }
  }
  .aura-hero-content { max-width: 45rem; }
  .aura-hero h1 {
    max-width: 11ch; font-size: clamp(3.2rem, 7.15vw, 6.7rem); font-weight: 450; letter-spacing: -.065em;
    min-height: 2.18em;
  }
  .aura-hero-content p { max-width: 27rem; margin-top: 1.08rem; font-size: clamp(1rem, 1.7vw, 1.22rem); color: #f3e5d7; }
  .aura-slide-controls { position: absolute; right: clamp(1rem, 4vw, 3.25rem); bottom: 4.5rem; display: flex; align-items: center; gap: .6rem; }
  .aura-slide-arrow {
    width: 2.55rem; height: 2.55rem; border: 1px solid #fff9f59e; display: grid; place-items: center;
    border-radius: 50%; font-size: 1.3rem; background: #17100c78;
  }
  .aura-slide-arrow:hover { background: #17100cbd; }
  .aura-dots { display: flex; align-items: center; }
  .aura-dots button { display: grid; place-items: center; width: 1.34rem; height: 2rem; }
  .aura-dots button::after { content: ''; width: .34rem; height: .34rem; border: 1px solid white; border-radius: 50%; }
`

export const homeSearchContainerStyles = `
  .aura-search-wrap.aura-home-search {
    --search-input-inset: .5rem; --search-control-height: 2.75rem;
    width: var(--section-width); padding: clamp(.65rem, 1.5vw, 1.2rem);
  }
`

export const homeSearchFieldStyles = `
  .aura-home-search .aura-search { gap: clamp(.5rem, 1vw, 1rem); }
  .aura-home-search :is(.aura-search > label > span, .aura-destination > label) {
    line-height: 1.25rem;
  }
  .aura .aura-home-search .aura-search input:not([type='hidden']) {
    box-sizing: border-box; height: var(--search-control-height); min-height: 0;
    padding: 0 var(--search-input-inset); font: inherit; font-size: .85rem;
  }
  .aura-home-search input[type='date']::-webkit-datetime-edit { padding: 0; }
  .aura-home-search .aura-destination-field { display: grid; }
  .aura .aura-home-search .aura-destination-field input[role='combobox'] { padding-inline-end: 1.9rem; }
  .aura-home-search .aura-destination-toggle { inset-inline-end: .12rem; width: 1.75rem; }
  .aura-home-search .aura-search > .aura-button {
    box-sizing: border-box; height: var(--search-control-height); min-height: 0;
    padding: 0 .6rem; border-radius: .4rem; gap: .35rem; font-size: .85rem; white-space: nowrap;
  }
`

export const homeCollectionStyles = `
  .aura-featured-story {
    display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr);
    border: 1px solid var(--line); background: var(--surface); border-radius: var(--radius); overflow: clip;
  }
  .aura-featured-photo { min-height: clamp(18rem, 34vw, 29rem); touch-action: pan-y; }
  .aura-featured-photo img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .aura-featured-info { display: flex; flex-direction: column; justify-content: center; align-items: flex-start; gap: 1.2rem; padding: clamp(1.25rem, 4vw, 3.25rem); }
  .aura-featured-copy { display: grid; width: 100%; }
  .aura-featured-copy > div { grid-area: 1 / 1; min-width: 0; }
  .aura-featured-copy > [aria-hidden='true'] { visibility: hidden; }
  .aura-featured-info h3 { font-size: clamp(1.85rem, 4vw, 3.5rem); margin: .55rem 0 .7rem; }
  .aura-featured-location { display: flex; gap: .65rem; flex-wrap: wrap; align-items: baseline; color: var(--accent); font-weight: 650; }
  .aura-featured-location span { font-size: .75rem; letter-spacing: .13em; }
  .aura-featured-rate { margin-top: 1.3rem; }
  .aura-featured-rate strong { font-size: 1.33rem; }
  .aura-featured-controls, .aura-featured-indicators { display: flex; align-items: center; gap: .35rem; }
  .aura-featured-indicators button { display: grid; place-items: center; background: transparent; color: var(--accent); min-width: 1.6rem; min-height: 2.4rem; border: 0; cursor: pointer; }
  .aura-featured-indicators button::before { content: ''; width: .44rem; height: .44rem; border: 1px solid currentColor; border-radius: 50%; }
  .aura-featured-indicators button[aria-pressed='true']::before { background: currentColor; }

  .aura-trip-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: .8rem; }
  .aura-trip-card { border-radius: var(--radius); overflow: clip; background: #312722; color: #fffaf3; }
  .aura-trip-card > :is(a, div) { position: relative; display: flex; align-items: end; isolation: isolate; min-height: clamp(12rem, 24vw, 18rem); height: 100%; color: inherit; }
  .aura-trip-card > :is(a, div)::after { content: ''; position: absolute; z-index: 1; inset: 0; background: linear-gradient(0deg, #130e0dec, #130e0d75 50%, transparent 78%); pointer-events: none; }
  .aura-trip-card a:hover { text-decoration: none; }
  .aura-trip-card a:hover h3 { text-decoration: underline; text-underline-offset: .2em; }
  .aura-trip-card a:focus-visible .aura-trip-caption { outline: 2px solid currentColor; outline-offset: -4px; }
  .aura-trip-card img { position: absolute; z-index: 0; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: transform .3s ease; }
  .aura-trip-card:hover img, .aura-trip-card:focus-within img { transform: scale(1.055); }
  .aura-trip-caption { position: relative; z-index: 2; width: 100%; padding: clamp(.85rem, 2vw, 1.4rem); text-align: left; }
  .aura-trip-caption p { font-size: .78rem; color: #ffe4c5; margin: 0 0 .35rem; }
  .aura-trip-caption h3 { font-size: clamp(1.12rem, 2.3vw, 1.65rem); min-height: 3lh; margin: 0; letter-spacing: -.025em; overflow-wrap: anywhere; }
`
