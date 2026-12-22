export const choiceStyles = `
  .aura-choice { min-width: 0; display: grid; gap: .45rem; }
  .aura .aura-choice > label { display: block; cursor: pointer; }
  .aura-choice-trigger, .aura-choice-list [role=option] {
    display: flex; align-items: center; gap: .65rem; min-width: 0; min-height: 2.8rem; width: 100%;
    padding: .62rem .8rem; text-align: left; font-size: .96rem; line-height: 1.35; cursor: pointer;
  }
  .aura-choice-trigger {
    color: var(--ink); background: var(--surface); border-radius: .65rem; border: 1px solid var(--line);
  }
  .aura-choice-trigger:is(:hover, [aria-expanded=true]) { border-color: var(--accent); }
  .aura-choice-trigger[aria-expanded=true] { box-shadow: 0 0 0 3px var(--accent-bg); }
  .aura-choice-trigger[aria-expanded=true] svg:last-child { transform: rotate(180deg); }
  .aura-choice-trigger span, .aura-choice-list span { flex: 1; min-width: 0; overflow-wrap: anywhere; }
  .aura-choice-trigger svg, .aura-choice-list svg { width: 1.1rem; height: 1.1rem; flex: none; color: var(--accent); }
  .aura-choice-list {
    position: fixed; z-index: 1100; background: var(--surface); color: var(--ink);
    box-sizing: border-box; border: 1px solid var(--line); padding: .35rem; border-radius: .95rem;
    overflow-y: auto; overscroll-behavior: contain; box-shadow: 0 .65rem 2rem #25170720, 0 2px 6px #25170709;
    scrollbar-width: thin; scrollbar-color: var(--line) transparent;
  }
  .aura-choice-list [role=option] { border-radius: .6rem; padding: .55rem .65rem; }
  .aura-choice-list [role=option]:is(:hover, [data-active=true]) { background: var(--paper); }
  .aura-choice-list [aria-selected=true] { background: var(--accent-bg); color: var(--accent); font-weight: 620; }
  .aura-choice-list [data-active=true][aria-selected=false] { box-shadow: inset 0 0 0 1px var(--line); }
  .aura-sort .aura-choice > label { font-size: .95rem; font-weight: 650; }
`
