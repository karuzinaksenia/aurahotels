export const hotelStyles = `
  .aura-back { display: inline-block; color: var(--accent); margin-bottom: 1.1rem; text-decoration: underline; text-underline-offset: .24em; }
  .aura-detail-title { display: flex; align-items: end; justify-content: space-between; gap: 1rem; margin-bottom: 1.35rem; }
  .aura-detail-title p { margin-bottom: .4rem; }
  .aura-detail-actions { display: flex; flex-wrap: wrap; align-items: center; gap: .55rem; }
  .aura-hotel-gallery-main { position: relative; }
  .aura-official-gallery { margin-top: .75rem; }
  .aura-detail-photo { display: block; width: 100%; max-height: 33rem; aspect-ratio: 1.8; object-fit: cover; border-radius: var(--radius); }
  .aura-detail-photo[data-portrait='true'] { object-fit: contain; background: var(--surface); }
  .aura-hotel-gallery-controls { display: flex; align-items: center; gap: .6rem; padding: .3rem; position: absolute; bottom: .7rem; left: 50%; transform: translateX(-50%); background: #211a15dd; color: white; border-radius: 2rem; white-space: nowrap; }
  .aura-hotel-thumbnails { display: flex; gap: .55rem; margin-top: .75rem; }
  .aura-hotel-thumbnails button { width: min(28%, 8rem); padding: 2px; border: 2px solid transparent; border-radius: .55rem; overflow: hidden; }
  .aura-hotel-thumbnails button[aria-pressed='true'] { border-color: var(--accent); }
  .aura-hotel-thumbnails img { display: block; width: 100%; aspect-ratio: 1.55; object-fit: cover; border-radius: .3rem; }
  .aura-detail-body { display: grid; grid-template-columns: minmax(0, 1fr) minmax(16rem, 24rem); align-items: start; gap: clamp(1rem, 5vw, 5rem); margin-top: 1.75rem; }
  .aura-detail-body h2 { margin-top: 1.5rem; font-size: 1.75rem; }
  .aura-facilities { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: .75rem; list-style: none; }
  .aura-facilities li { border-radius: .35rem; padding: .4rem .65rem; background: var(--accent-bg); color: var(--accent); }
  .aura-detail-body > *, .aura-booking-panel { min-width: 0; }
  .aura-booking-form, .aura-booking-room { grid-template-columns: minmax(0, 1fr); }
  .aura-detail-booking { scroll-margin-top: 1rem; }
  .aura-detail-booking > * + * { margin-top: 1rem; }
  .aura-room-list ul { display: grid; gap: .55rem; list-style: none; }
  .aura-room-list li { display: grid; gap: .2rem; border-top: 1px solid var(--line); padding-block: .6rem; }
  .aura-room-list li span { color: var(--muted); font-size: .9rem; }
  .aura-room-choose { justify-self: start; color: var(--accent); font-weight: 650; }
  .aura-review-heading {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    margin: 1.65rem 0 .85rem; gap: .75rem;
  }
  .aura-review-heading h2 { margin: 0; }
  .aura-digest-toggle, .aura-digest-source { display: inline-flex; gap: .5rem; align-items: center; }
  .aura-digest-toggle {
    background: var(--header-ink); color: var(--header-gold); border: 1px solid #ead5aa66;
    padding: .6rem 1rem; border-radius: 2rem; min-height: 2.75rem; font-size: .92rem; font-weight: 580;
  }
  .aura-digest-toggle:is(:hover, :focus-visible, [aria-expanded=true]) { background: var(--header-gold); color: var(--header-ink); }
  .aura-digest:not([hidden]) {
    display: grid; justify-items: start; gap: .9rem; padding: clamp(1rem, 3vw, 1.4rem); margin-bottom: 1rem;
    background: var(--accent-bg); border: 1px solid var(--line); border-radius: var(--radius); overflow-wrap: anywhere;
  }
  .aura-digest h3 { font-size: 1.1rem; margin-bottom: .25rem; letter-spacing: -.025em; }
  .aura-digest-source { font-weight: 600; color: var(--accent); font-size: .88rem; }
  .aura-digest small { color: var(--muted); line-height: 1.45; }
  .aura-booking-room { display: grid; gap: .4rem; }
`
