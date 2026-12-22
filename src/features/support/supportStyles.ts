export const supportStyles = `
  .aura-support-section { max-width: 46rem; }
  .aura-support-actions {
    display: grid; gap: .55rem; grid-auto-rows: 1fr;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
  }
  .aura-support-actions > button {
    display: flex; align-items: center; justify-content: center; min-width: 0; min-height: 3rem;
    padding: .65rem .85rem; border-radius: .45rem; text-align: center; overflow-wrap: anywhere;
  }
  .aura-faq-list { border-block: 1px solid var(--line); }
  .aura-faq-list details + details { border-top: 1px solid var(--line); }
  .aura-faq-list summary {
    display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: .8rem;
    padding: .8rem 0; cursor: pointer; list-style: none; font-weight: 650;
  }
  .aura-faq-list summary::-webkit-details-marker { display: none; }
  .aura-faq-list summary svg { color: var(--accent); }
  .aura-faq-list details[open] summary svg { transform: rotate(180deg); }
  .aura-faq-list details p { padding: 0 1.5rem .85rem 0; }
  .aura-account-panel .aura-faq-chat { display: inline-flex; align-items: center; gap: .5rem; justify-self: start; text-decoration: none; }
  .aura-chat-log { display: grid; gap: .65rem; max-height: 26rem; overflow: auto; padding: .8rem; background: var(--paper); border-radius: .5rem; }
  .aura-chat-message { justify-self: start; max-width: min(100%, 34rem); border: 1px solid var(--line); border-radius: .5rem; padding: .65rem .85rem; background: var(--surface); }
  .aura-chat-message[data-role='guest'] { justify-self: end; background: var(--accent-bg); }
  .aura-chat-message p, .aura-inbox-item > p, .aura-review-reply p { white-space: pre-wrap; overflow-wrap: anywhere; color: var(--ink); }
  .aura-support-status, .aura-review-reply { border-inline-start: 3px solid var(--accent); padding: .65rem .8rem; background: var(--accent-bg); }
  .aura-inbox-list { display: grid; gap: .8rem; }
  .aura-inbox-item { min-width: 0; border: 1px solid var(--line); border-radius: .5rem; padding: .85rem; }
  .aura-inbox-item > * + * { margin-top: .75rem; }
  .aura-inbox-item summary { cursor: pointer; }
  .aura-inbox-item summary span { color: var(--muted); margin-inline-start: .65rem; }
  .aura-inbox-item h2 { font-size: 1.4rem; }
  .aura-inbox-item form > button { justify-self: start; }
`
