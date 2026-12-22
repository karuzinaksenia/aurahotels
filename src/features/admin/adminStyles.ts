export const adminStyles = `
  .aura-admin-section { max-width: 64rem; }
  .aura-admin-section .aura-profile-tabs { gap: .5rem; }
  .aura-admin-heading { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .8rem 1rem; }
  .aura-admin-section .aura-account-form { gap: 1.15rem; }
  .aura-admin-section .aura-account-form[hidden] { display: none; }
  .aura-admin-group, .aura-admin-room {
    display: grid; gap: 1rem; min-width: 0; padding: clamp(.8rem, 3vw, 1.3rem);
    border: 1px solid var(--line); border-radius: .5rem;
  }
  .aura-admin-group > legend, .aura-admin-room > legend { padding-inline: .35rem; font-weight: 700; }
  .aura-admin-fields, .aura-admin-choices {
    display: grid; align-items: start; gap: 1rem; grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .aura-admin-city { min-width: 0; }
  .aura-admin-section select[hidden] { display: none; }
  .aura-admin-city [aria-invalid=true] { border-color: var(--accent); }
  .aura-admin-city [role=alert] { font-weight: 600; }
  .aura-admin-section .aura-form-note { margin: 0; font-size: .9rem; }
  .aura-admin-wide { grid-column: 1 / -1; }
  .aura-admin-photo-field { min-width: 0; display: grid; gap: .45rem; }
  .aura-admin-photo-field small { color: var(--muted); }
  .aura-admin-photo-field input[hidden] { display: none; }
  .aura-admin-photo-field [role=alert] { color: var(--ink); overflow-wrap: anywhere; }
  .aura-photo-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 10rem), 1fr)); gap: .75rem; margin-block: .35rem; }
  .aura-photo-tile, .aura-photo-pick {
    position: relative; display: grid; overflow: hidden; min-height: 7rem; border-radius: .8rem;
    color: var(--accent); background: var(--accent-bg); border: 1px solid var(--line);
  }
  .aura-photo-pick { border: 1px dashed var(--accent); place-content: center; justify-items: center; gap: .4rem; }
  .aura-photo-pick svg { width: 1.6rem; height: 1.6rem; }
  .aura-photo-tile img { width: 100%; aspect-ratio: 1.55; object-fit: cover; }
  .aura-photo-tile > :last-child { display: grid; place-items: center; min-height: 2.6rem; font-size: .88rem; font-weight: 650; }
  .aura-photo-tile > span { background: var(--accent); color: var(--surface); }
  .aura-photo-tile button:hover, .aura-photo-pick:hover { background: var(--surface); }
  .aura-photo-tile .aura-photo-remove {
    position: absolute; top: .35rem; right: .35rem; border-radius: 50%; width: 2.25rem; height: 2.25rem;
    display: grid; place-items: center; background: var(--surface); box-shadow: 0 2px 6px #0002;
  }
  @media (max-width: 32rem) {
    .aura-photo-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .4rem; }
    .aura-photo-pick, .aura-photo-tile > :last-child { font-size: .81rem; }
  }
  .aura-admin-fields textarea { resize: vertical; }
  .aura-admin-choices { padding: .5rem 0 0; border: 0; gap: .65rem 1rem; }
  .aura-admin-choices legend { font-weight: 650; }
  .aura-admin-choices label { display: grid; grid-template-columns: 1.05rem 1fr; align-items: start; gap: .6rem; }
  .aura-admin-choices input { margin-top: .2em; }
  .aura-admin-group > .aura-quiet-button, .aura-admin-room > .aura-quiet-button,
  .aura-admin-photo-field > .aura-quiet-button { justify-self: start; }

  .aura-management { display: grid; min-width: 0; gap: 1rem; overflow-wrap: anywhere; }
  .aura-management .aura-admin-fields { gap: .8rem; }
  .aura-management .aura-bookings-list { margin: 0; padding: 0; }
  .aura-management .aura-admin-controls { display: flex; align-items: center; flex-wrap: wrap; gap: .6rem; }
  .aura-metrics { display: grid; grid-template-columns: repeat(auto-fit,minmax(min(100%,10rem),1fr)); gap: .65rem; margin: 0; }
  .aura-metrics div { padding: .9rem; border: 1px solid var(--line); border-radius: .7rem; display: flex; flex-direction: column-reverse; justify-content: flex-end; }
  .aura-metrics dd { font-size: 1.8rem; font-weight: 600; margin: 0; }
  .aura-metrics dt { font-size: .88rem; color: var(--muted); }
  .aura-management { grid-template-columns: minmax(0,1fr); }
  .aura-admin-city { display: grid; gap: .9rem; }
  .aura-pages { justify-content: center; font-variant-numeric: tabular-nums; }
  .aura-pages button { min-height: 2.75rem; }
  .aura-pages button:disabled { opacity: .48; }
  .aura-admin-report { min-width: 0; padding-block: .8rem; }
  .aura-admin-report h2 { font-size: clamp(1.25rem,3vw,1.55rem); margin: 0; line-height: 1.25; }
  .aura-admin-report p { margin: .55rem 0 1rem; font-size: .92rem; }
  .aura-admin-ranking, .aura-occupancy { padding: 0; margin: 0; list-style: none; }
  .aura-admin-ranking li { display: grid; grid-template-columns: 2rem minmax(0,1fr) auto; align-items: center;
    gap: .75rem; padding: .7rem 0; border-bottom: 1px solid var(--line); }
  .aura-admin-ranking li > span { display: grid; place-items: center; border-radius: 50%; width: 2rem;
    height: 2rem; background: var(--accent-bg); color: var(--accent); font-weight: 650; }
  .aura-admin-ranking strong { font-weight: 550; }
  .aura-admin-ranking b, .aura-occupancy { font-variant-numeric: tabular-nums; }
  .aura-remove-hotel { justify-self: start; }
  .aura-occupancy { margin-bottom: .6rem; }
  .aura-occupancy li { display: grid; align-items: center; grid-template-columns: 2fr 1fr 8rem; gap: .8rem; border-bottom: 1px solid var(--line); padding-block: .8rem; }
  .aura-occupancy progress { display: block; min-width: 0; width: 100%; height: .42rem; border: 0; border-radius: 2rem;
    overflow: hidden; appearance: none; background: var(--line); accent-color: var(--accent); }
  .aura-occupancy progress::-webkit-progress-bar { background: transparent; }
  .aura-occupancy progress::-webkit-progress-value { background: var(--accent); border-radius: 2rem; }
  .aura-occupancy progress::-moz-progress-bar { background: var(--accent); }
  @media(max-width: 640px) {
    .aura-metrics { grid-template-columns: repeat(2,minmax(0,1fr)); }
    .aura-metrics div:first-child { grid-column: 1/-1; }
    .aura-management .aura-admin-fields, .aura-management .aura-admin-choices { grid-template-columns: minmax(0,1fr); }
    .aura-occupancy li { grid-template-columns: minmax(0,1fr) auto; }
    .aura-occupancy li span:first-child { grid-column: 1/-1; }
  }
`
