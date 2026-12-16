export const continentStyles = `
  .aura-world {
    position: relative; isolation: isolate; overflow: hidden; color: #fffaf3; background: #192929;
    margin-top: clamp(2.5rem, 6vw, 6rem); touch-action: pan-y pinch-zoom;
  }
  .aura-world-preload { position: absolute; top: 0; width: 1px; height: 1px; overflow: hidden; opacity: 0; pointer-events: none; }
  .aura-world-scenes, .aura-world-scenes::after, .aura-world-scenes img {
    position: absolute; inset: 0; width: 100%; height: 100%;
  }
  .aura-world-scenes { z-index: -1; overflow: hidden; }
  .aura-world-scenes img { object-fit: cover; opacity: 0; }
  .aura-world-scenes .is-current { opacity: 1; }
  .aura-world-scenes::after {
    content: ''; background: linear-gradient(90deg, #0b141cc7, #0d18224d 58%, #101a2412),
      linear-gradient(0deg,#070e1c91,transparent 30%,transparent 72%,#0a111940);
  }
  .aura-world-inner {
    display: grid; align-items: center; grid-template-rows: auto 1fr auto;
    margin: auto; width: min(91%, 95rem); min-height: 100vh; min-height: 100svh; padding-block: 5vh; gap: 2rem;
    --left: 38%;
  }
  .aura-world-stage, .aura-world-footer { display: grid; grid-template-columns: var(--left) minmax(0,1fr); align-items: center; }
  .aura-world-neighbor {
    justify-self: start; max-width: 100%; font-size: clamp(1.45rem, 2.45vw, 2.8rem);
    font-weight: 450; letter-spacing: -.05em; text-align: left; color: #ffffffa6;
  }
  .aura-world-neighbor:hover, .aura-world-neighbor:focus-visible { color: white; }
  .aura-world-copy { padding-right: 5%; }
  .aura-world-label { display: flex; align-items: center; gap: .65rem; font-size: .75rem; font-weight: 600; letter-spacing: .18em; text-transform: uppercase; }
  .aura-world-label svg { width: 1.15rem; height: 1.15rem; stroke-width: 1.4; }
  .aura-world-copy h2 { font-size: min(6.1vw, 6.35rem); font-weight: 510; line-height: 1; margin: 1.35rem 0 1.2rem; }
  .aura-world-copy p { max-width: 23rem; font-size: clamp(.95rem, 1.2vw, 1.2rem); line-height: 1.5; text-wrap: pretty; }
  .aura-world-copy > a {
    display: inline-flex; gap: 1.45rem; align-items: center; background: #fffaf3; color: #221e1a; padding: .92rem 1.35rem;
    border-radius: 2rem; font-weight: 560; font-size: .94rem; margin-top: 2rem;
  }
  .aura-world-copy > a:focus-visible { outline-color: white; }
  .aura-world-copy > a:hover { background: white; text-decoration: none; }
  .aura-world-hotels {
    display: grid; grid-template-columns: 1.14fr 1fr 1fr; gap: clamp(.65rem, 1.15vw, 1.35rem);
    align-items: center; perspective: 80rem;
  }
  .aura-world-hotel { min-width: 0; border-radius: 1.25rem; }
  .aura-world-hotel:first-child { --card-height: clamp(23rem, 31vw, 35rem); }
  .aura-world-hotel:nth-child(2) { --turn-delay: .1s; }
  .aura-world-hotel:nth-child(3) { --turn-delay: .2s; }
  .aura-world-hotel:hover { text-decoration: none; }
  .aura-world-face {
    display: flex; align-items: end; isolation: isolate; position: relative; overflow: hidden; border-radius: inherit;
    min-height: var(--card-height, clamp(20rem, 27vw, 31rem)); background: #283235; box-shadow: 0 1rem 2.5rem #0003;
    padding: clamp(.8rem, 1.25vw, 1.5rem); color: white; overflow-wrap: anywhere;
  }
  .aura-world-face > img, .aura-world-face::before {
    position: absolute; inset: 0; width: 100%; height: 100%; z-index: -2; object-fit: cover;
  }
  .aura-world-face::before {
    content: ''; z-index: -1; background: linear-gradient(0deg, #0a1016f5, #080f18a8 28%, transparent 73%);
    border: 1px solid #fff3; border-radius: inherit;
  }
  .aura-world-face svg { position: absolute; top: .8rem; right: .8rem; width: 2.25rem; height: 2.25rem; padding: .55rem; background: #fffaf3; color: #27231d; border-radius: 50%; }
  .aura-world-face span { font-size: .76rem; font-weight: 550; letter-spacing: .04em; }
  .aura-world-face h3 { font-size: clamp(1.03rem, 1.6vw, 1.8rem); margin-block: .28rem .7rem; font-weight: 530; letter-spacing: -.035em; }
  .aura-world-face p { font-size: clamp(.75rem, .9vw, .96rem); color: #fff2dd; }
  .aura-world-controls, .aura-world-pages { display: flex; align-items: center; gap: .6rem; }
  .aura-world-controls > button {
    border: 1px solid #fffa; border-radius: 50%; background: #121b2026; backdrop-filter: blur(1rem); height: 3rem; width: 3rem;
    display: grid; place-items: center; font-size: 1.32rem;
  }
  .aura-world-controls > button:hover { color: #27231d; background: white; }
  .aura-world-pages { margin-left: auto; gap: 0; font-size: .85rem; font-variant-numeric: tabular-nums; }
  .aura-world-pages span:first-child { margin-right: .8rem; }
  .aura-world-pages span:last-child { margin-left: .8rem; }
  .aura-world-pages button { display: grid; align-items: center; height: 2.75rem; width: clamp(1.5rem, 2.8vw, 3.2rem); }
  .aura-world-pages button::before { content: ''; height: 2px; margin: 0 .11rem; background: #ffffff69; }
  .aura-world-pages button:is([aria-pressed='true'],:hover)::before { background: white; height: 4px; }

  @media (max-width: 62rem) {
    .aura-world-inner { grid-template-rows: 1fr auto; gap: 1.8rem; padding-block: 3rem; }
    .aura-world-neighbor { display: none; }
    .aura-world-stage, .aura-world-footer { grid-template-columns: 1fr; gap: 2rem; }
    .aura-world-copy h2 { font-size: 8vw; margin-block: .9rem; }
    .aura-world-copy p { max-width: 35rem; }
    .aura-world-copy > a { margin-top: 1.2rem; }
    .aura-world-face h3 { font-size: clamp(1.1rem, 2.45vw, 1.55rem); }
  }
  @media (max-width: 43rem) {
    .aura-world-inner { padding-block: 2rem; gap: 1.25rem; }
    .aura-world-copy { padding: 0; }
    .aura-world-copy h2 { font-size: clamp(1.95rem, 9.48vw, 3.55rem); }
    .aura-world-copy p { font-size: .94rem; }
    .aura-world-copy > a { padding: .72rem 1.1rem; }
    .aura-world-stage { gap: 1.6rem; }
    .aura-world-hotels { grid-template-columns: minmax(0, 1fr); gap: .7rem; }
    .aura-world-hotels .aura-world-face { padding: .85rem 3.6rem .85rem 1rem; min-height: clamp(7rem, 14svh, 10.5rem); align-items: center; border-radius: 1rem; }
    .aura-world-face::before { background: linear-gradient(90deg,#090f18e6,#0b151e99 58%,#0c182221); }
    .aura-world-face h3 { margin: .2rem 0 .3rem; }
    .aura-world-face svg { top: calc(50% - 1.05rem); width: 2.1rem; height: 2.1rem; }
    .aura-world-controls { gap: .35rem; flex-wrap: wrap; }
    .aura-world-controls > button { width: 2.75rem; height: 2.75rem; }
    .aura-world-pages { font-size: .78rem; }
    .aura-world-pages span:first-child { margin-right: .35rem; }
    .aura-world-pages span:last-child { margin-left: .35rem; }
  }
  @media (max-width: 23rem) {
    .aura-world-pages span { display: none; }
  }
  @media (max-width: 43rem) and (max-height: 46rem) {
    .aura-world-inner { padding-block: 1.15rem; gap: .75rem; }
    .aura-world-stage { gap: 1rem; }
    .aura-world-copy h2 { margin-block: .6rem; }
    .aura-world-copy p { font-size: .88rem; }
    .aura-world-copy > a { margin-top: .75rem; }
    .aura-world-hotels .aura-world-face { padding-block: .5rem; min-height: 6rem; }
  }
  @keyframes aura-world-turn {
    from { transform: perspective(65rem) translateX(12%) rotateY(-76deg) scale(.9); opacity: 0; }
    to { transform: perspective(65rem) translateX(0) rotateY(0) scale(1); opacity: 1; }
  }
  @keyframes aura-world-title { from { opacity: 0; transform: translateY(36%); } }
  @media (prefers-reduced-motion: no-preference) {
    .aura-world-scenes img { transition: opacity .65s, transform 1.05s var(--ease); transform: scale(1.1); }
    .aura-world-scenes .is-current { transform: scale(1); }
    .aura-world.aura-revealed .aura-world-face { animation: aura-world-turn .78s var(--ease) var(--turn-delay, 0s) backwards; }
    .aura-world.aura-revealed .aura-world-copy :is(h2,p) { animation: aura-world-title .72s var(--ease) backwards; }
    .aura-world-face img { transition: transform .6s var(--ease); }
    .aura-world-hotel:is(:hover,:focus-visible) img { transform: scale(1.075); }
  }
`
