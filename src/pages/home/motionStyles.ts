export const motionStyles = `
  .aura-home { overflow-x: clip; --ease: cubic-bezier(.18,.78,.2,1); }
  .aura-hero-content h1 > span { display: block; overflow: hidden; padding: 0 .1em .14em; margin: 0 -.1em -.14em; }
  .aura-hero-content h1 > span > span { display: block; }
  .aura-welcome .aura-home-search { border-radius: 1.35rem; padding: clamp(1rem, 2vw, 1.8rem); }
  .aura-home-search h2 {
    display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.25rem;
    font-size: clamp(1.5rem, 2.2vw, 2rem); font-weight: 500;
  }
  .aura-home-search h2 svg { color: var(--accent); stroke-width: 1.25; }
  .aura-welcome .aura-home-search .aura-search { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .9rem; }
  .aura-welcome .aura-home-search .aura-search > :is(.aura-destination, label:last-of-type, .aura-button) { grid-column: 1 / -1; }
  .aura-welcome .aura-home-search .aura-search .aura-button {
    margin-top: .42rem; background: var(--ink); color: var(--paper); border-radius: 2rem; font-size: .96rem; height: 3rem;
  }
  @media (min-width: 62.01rem) {
    .aura:has(.aura-welcome) .aura-header {
      position: relative; z-index: 4; color: white; margin-bottom: -5.2rem;
      width: min(90%, 86rem); border-bottom: 1px solid #ffffff3b;
    }
    .aura-header:has(+ .aura-main .aura-welcome) :is(.aura-brand, nav, .aura-setting-select, .aura-settings > button, .aura-support-trigger) {
      --accent: white; --accent-bg: #ffffff25; --line: #ffffff69;
    }
    .aura:has(.aura-welcome) .aura-header :is(select,.aura-access-link) { color: white; background: #17131035; border-radius: 2rem; }
    .aura:has(.aura-welcome) .aura-header select option { color: var(--ink); background: var(--surface); }
    .aura-welcome {
      --inset: max(5vw, (100% - 86rem) / 2);
      display: grid; grid-template-columns: minmax(0, 1fr) clamp(22rem, 30vw, 27rem) var(--inset);
      grid-template-rows: 5.2rem auto; min-height: clamp(38rem, 96svh, 65rem);
    }
    .aura-welcome .aura-hero {
      grid-area: 1 / 1 / 3 / -1; width: 100%; margin: 0; border-radius: 0;
      padding: 7rem var(--inset) 5rem; min-height: 0;
    }
    .aura-welcome .aura-hero::after {
      background: linear-gradient(180deg, #0d1119bd, transparent 33%, transparent 65%, #070a0e91),
        linear-gradient(90deg, #080e17ab, #0e141c3d 58%, #13171916);
    }
    .aura-hero .aura-hero-content h1 { font-size: clamp(3.4rem, 6.35vw, 6.6rem); }
    .aura-hero .aura-slide-controls { left: var(--inset); right: auto; bottom: 7%; }
    .aura-welcome .aura-home-search {
      grid-area: 2 / 2; align-self: center; width: 100%; margin: 2rem 0 3rem;
      box-shadow: 0 1rem 5rem #0002; border: 0;
    }
  }
  @media (max-width: 62rem) {
    .aura-welcome .aura-hero { width: 100%; border-radius: 0; padding-inline: 5%; }
    .aura-welcome .aura-home-search { margin-top: -1.6rem; max-width: 37rem; }
    .aura-hero .aura-slide-controls { bottom: 3.3rem; }
  }
  @media (max-width: 23rem) {
    .aura-welcome .aura-home-search .aura-search { grid-template-columns: minmax(0, 1fr); }
  }

  .aura-scenery { text-align: center; padding: clamp(5rem, 12vw, 12rem) 0 clamp(2rem, 6vw, 6rem); }
  .aura-scenery h2 { font-size: clamp(1.4rem, 6vw, 5.5rem); font-weight: 440; letter-spacing: -.06em; line-height: 1.19; }
  .aura-scenery h2 span { display: flex; justify-content: center; align-items: center; gap: .27em; }
  .aura-scenery img {
    display: inline-block; flex: none; height: .88em; border-radius: 2em; object-fit: cover;
    width: calc(.88em + 1.87em * var(--open, 1)); transform: translateY(calc(-.52em * var(--drift, 0))) rotate(calc(-16deg * var(--drift, 0)));
  }
  .aura-scenery span + span img {
    width: calc(.88em + 1.35em * var(--open, 1) + 2.15em * var(--drift, 0));
    transform: translateY(calc(-.13em * var(--drift, 0))) rotate(calc(5deg * var(--drift, 0)));
  }
  .aura-scenery:lang(en) h2 { font-size: clamp(1.05rem, 5vw, 4.5rem); }
  .aura-scenery a { display: inline-flex; gap: .48rem; align-items: center; color: var(--accent); margin-top: 2rem; padding: .5rem 0; border-bottom: 1px solid var(--accent); }
  .aura-scenery a:hover { text-decoration: none; }
  .aura-scenery + section { padding-bottom: 1rem; }
  .aura-featured-story .aura-featured-media { border-radius: 1.4rem; overflow: hidden; }
  .aura-featured-info .aura-button { border-radius: 2rem; }
  .aura-hotel-facts { margin-top: 1.5rem; }
  .aura-hotel-facts > div { display: flex; justify-content: space-between; align-items: center; gap: 1rem; padding: .6rem 0; border-top: 1px solid var(--line); }
  .aura-hotel-facts dt { color: var(--muted); font-size: .92rem; }

  .aura-hotel-facts dd { font-size: 1.24rem; font-weight: 540; }
  .aura-home [aria-labelledby='trip-ideas'] .aura-section-heading { justify-content: center; text-align: center; margin-bottom: 2rem; }
  .aura-trip-grid .aura-trip-card { border-radius: 1.15rem; }
  .aura-trip-card[data-trip='carnival'] img { object-position: center 45%; }
  .aura-trip-card[data-trip='baikal'] img { object-position: center 4%; }
  .aura-trip-card[data-trip='sakura'] img { object-position: center 32%; }
  @media (min-width: 43.01rem) {
    .aura-home .aura-trip-grid { grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 1.15rem; }
    .aura-trip-card { grid-column: span 4; }
    .aura-trip-card:nth-child(6n+2), .aura-trip-card:nth-child(6n+4) { grid-column: span 8; }
    .aura-trip-card:nth-child(3n) { grid-column: span 12; }
    .aura-trip-card[data-trip='oktoberfest'] { grid-column: span 7; }
    .aura-trip-card[data-trip='carnival'] { grid-column: span 5; }
    .aura-trip-card[data-trip='baikal'] > a { min-height: clamp(14rem, 32vw, 25rem); }
    .aura-motion .aura-trip-card:nth-child(3n):not(.aura-revealed,:focus-within) { transform: translateY(28%) scale(.91); }
  }
  @media (max-width: 43rem) {
    .aura-home .aura-featured-story { grid-template-columns: 1fr; gap: 1rem; }
  }

  @keyframes aura-fade { from { opacity: 0; } }
  @keyframes aura-rise { from { opacity: 0; transform: translateY(110%); } }
  @keyframes aura-lift { from { opacity: 0; transform: translateY(2.5rem); } }
  @keyframes aura-glide { from { opacity: 0; transform: translateX(130%); } }
  @keyframes aura-focus { from { transform: scale(1.09); } }
  @keyframes aura-nav { from { opacity: 0; transform: translateY(-1rem); } }
  @media (prefers-reduced-motion: no-preference) {
    .aura:has(.aura-welcome) .aura-header { animation: aura-nav .8s .12s backwards; }
    .aura-hero-media { animation: aura-focus 2.6s var(--ease) backwards; }
    .aura-hero-content h1 > span > span { animation: aura-rise 1.08s var(--ease) .22s backwards; }
    .aura-hero-content h1 > span + span > span { animation-delay: .37s; }
    .aura-hero-content p { animation: aura-lift 1s var(--ease) .54s backwards; }
    .aura-hero .aura-slide-controls { animation: aura-lift 1s var(--ease) .65s backwards; }
    .aura-welcome .aura-home-search { animation: aura-glide 1.18s var(--ease) .68s backwards; }
    @media (max-width: 62rem) {
      .aura-welcome .aura-home-search { animation-name: aura-lift; animation-delay: .4s; }
    }
    .aura-welcome :is(.aura-home-search,.aura-slide-controls):has(:focus-visible) { animation: none; }
    .aura-motion .aura-featured-story:not(:focus-within) .aura-featured-media { transition: clip-path 1.1s var(--ease); clip-path: inset(0 round 1.4rem); }
    .aura-motion .aura-featured-story:not(.aura-revealed,:focus-within) .aura-featured-media { clip-path: inset(100% 0 0 round 1.4rem); }
    .aura-motion .aura-featured-story:not(.aura-revealed,:focus-within) .aura-featured-info { opacity: 0; }
    .aura-motion .aura-featured-story.aura-revealed .aura-featured-copy { animation: aura-lift .9s var(--ease) .1s backwards; }
    .aura-motion .aura-featured-story.aura-revealed .aura-featured-info > :not(.aura-featured-copy,:focus-within) { animation: aura-fade .75s .2s backwards; }
    .aura-motion .aura-featured-story.aura-revealed .aura-hotel-facts > div { animation: aura-lift .9s var(--ease) .22s backwards; }
    .aura-motion .aura-featured-story.aura-revealed .aura-hotel-facts > div:nth-child(2) { animation-delay: .32s; }
    .aura-motion .aura-featured-story.aura-revealed .aura-hotel-facts > div:nth-child(3) { animation-delay: .42s; }
    .aura-motion .aura-trip-card { transition: transform 1.08s var(--ease), opacity .75s; }
    .aura-motion .aura-trip-card:not(.aura-revealed,:focus-within) { transform: translateX(-36%); opacity: 0; }
    .aura-motion .aura-trip-card:nth-child(3n+2):not(.aura-revealed,:focus-within) { transform: translateX(36%); }
    .aura-motion .aura-trip-card:focus-within { transition: none; }
  }
`
