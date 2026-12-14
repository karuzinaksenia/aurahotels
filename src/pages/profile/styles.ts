export const profileStyles = `
  .aura-member { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.25rem; margin-bottom: 2rem; }
  .aura-personal, .aura-club { border-radius: 1.25rem; display: flex; flex-direction: column; gap: 1.25rem; justify-content: space-between; padding: clamp(1.2rem, 3vw, 2rem); }
  .aura-personal { background: var(--surface); border: 1px solid var(--line); }
  .aura-identity, .aura-club-top, .aura-club-gift, .aura-redeem, .aura-photo-actions, .aura .aura-photo-actions label { display: flex; align-items: center; gap: .75rem; }
  .aura-identity { overflow-wrap: anywhere; }
  .aura .aura-identity h2 { font-size: 1.65rem; }
  .aura-identity p, .aura-personal small { color: var(--muted); font-size: .9rem; }
  .aura-avatar { flex-shrink: 0; display: grid; place-items: center; width: 4.5rem; height: 4.5rem; border-radius: 50%; object-fit: cover; background: var(--accent-bg); color: var(--accent); font-size: 2rem; }
  .aura-personal > button { align-self: flex-start; display: inline-flex; gap: .5rem; align-items: center; }
  .aura-personal [role='status'] { display: flex; align-items: center; gap: .45rem; }
  .aura-photo-actions { flex-wrap: wrap; font-size: .9rem; }
  .aura .aura-photo-actions label { position: relative; display: inline-flex; cursor: pointer; gap: .4rem; border: 1px dashed var(--accent); padding: .6rem; border-radius: .55rem; }
  .aura-photo-actions label:focus-within { outline: 2px solid var(--accent); }
  .aura-photo-actions input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
  .aura-club { align-self: start; color: #fff7ea; background: radial-gradient(ellipse at 115% 10%, #a77748, transparent 53%), linear-gradient(130deg,#281e19,#563b28); font-size: .92rem; }
  .aura-club-top { justify-content: space-between; letter-spacing: .12em; }
  .aura-club-top span { border: 1px solid #ffebca91; border-radius: 3rem; padding: .25rem .8rem; }
  .aura-balance strong { font-size: 2.85rem; line-height: 1.1; font-weight: 500; letter-spacing: -.05em; }
  .aura-club progress { display: block; width: 100%; height: .35rem; margin-bottom: .6rem; accent-color: #efc693; }
  .aura-club-gift { text-wrap: pretty; border-top: 1px solid #ffe6bc50; padding-top: 1rem; margin: 1rem 0 .75rem; }
  .aura-club-gift svg { font-size: 1.4rem; flex-shrink: 0; }
  .aura-club summary { cursor: pointer; text-decoration: underline; text-underline-offset: .2em; }
  .aura-club details p { margin-top: .75rem; }
  .aura-redeem { color: var(--accent); font-weight: 600; }
  @media (max-width: 760px) { .aura-member { grid-template-columns: minmax(0, 1fr); } }
`
