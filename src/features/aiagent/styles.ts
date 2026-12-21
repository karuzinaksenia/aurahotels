import { css } from '@emotion/react'

export const styles = css`
  .aura-ai-agent-examples button:hover { border-color: var(--accent); }
  .aura-ai-agent {
    display: grid; flex-basis: 100%; min-width: 0; gap: .65rem; margin-top: .65rem; padding: 1.15rem;
    background: var(--surface); border-radius: var(--radius); border: 1px solid var(--line);
  }
  .aura-ai-agent-head { display: flex; align-items: center; justify-content: space-between; gap: .5rem; }
  .aura-ai-agent-head h2 { display: flex; align-items: center; gap: .65rem; font-size: 1.55rem; }
  .aura-ai-agent-head button { min-height: 2.75rem; }
  .aura-ai-agent-examples { display: flex; flex-wrap: wrap; gap: .45rem; }
  .aura-ai-agent-examples button {
    padding: .35rem .65rem; color: var(--accent); border: 1px solid var(--line); border-radius: .35rem;
    font-size: .88rem; text-align: left;
  }
  .aura-ai-agent-form { display: flex; align-items: end; gap: .7rem; }
  .aura-ai-agent-form label { display: grid; gap: .3rem; flex: 1; }
  .aura-ai-agent-form textarea { resize: vertical; }
  .aura-ai-agent-reply { background: var(--paper); border-radius: .4rem; padding: .75rem; }
  .aura-ai-agent-reply p { margin-top: .28rem; }
  .aura-ai-agent-reply ul { display: grid; gap: .35rem; margin-top: .35rem; list-style: none; }
  .aura-ai-agent-reply li { display: flex; flex-wrap: wrap; gap: .2rem .65rem; }
  .aura-ai-agent-reply a { color: var(--accent); text-decoration: underline; text-underline-offset: .2em; }
  .aura-ai-agent-reply li span { color: var(--muted); font-size: .9rem; }
  @media (max-width: 32rem) {
    .aura-ai-agent-form { flex-direction: column; align-items: stretch; }
  }
`
