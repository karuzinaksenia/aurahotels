export const adminStyles = `
  .aura-admin-section { max-width: 56rem; }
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
  .aura-admin-wide { grid-column: 1 / -1; }
  .aura-admin-photo-field { min-width: 0; display: grid; gap: .45rem; }
  .aura-admin-photo-field small { color: var(--muted); }
  .aura-admin-fields textarea { resize: vertical; }
  .aura-admin-choices { padding: .5rem 0 0; border: 0; gap: .65rem 1rem; }
  .aura-admin-choices legend { font-weight: 650; }
  .aura-admin-choices label { display: grid; grid-template-columns: 1.05rem 1fr; align-items: start; gap: .6rem; }
  .aura-admin-choices input { margin-top: .2em; }
  .aura-admin-group > .aura-quiet-button, .aura-admin-room > .aura-quiet-button,
  .aura-admin-photo-field > .aura-quiet-button { justify-self: start; }
`
