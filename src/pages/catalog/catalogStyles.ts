export const catalogHeadingStyles = `
  .aura-catalog-heading { padding-block: 3.25rem 1.35rem; }
  .aura-catalog-heading p { margin-top: .55rem; }
  .aura-catalog-search .aura-search-wrap { margin-top: 0; }
`

export const catalogToolsStyles = `
  .aura-search-tools { width: min(100% - 4.25rem, 73rem); margin: .85rem auto 0; }
  .aura-search-tools-actions { display: flex; flex-wrap: wrap; gap: .55rem; }
  .aura-advanced-trigger, .aura-ai-agent-trigger {
    display: inline-flex; align-items: center; gap: .55rem; min-height: 2.85rem;
    color: var(--accent); padding-inline: .9rem;
    border: 1px solid var(--line); border-radius: .45rem; font-weight: 720;
  }
  .aura-advanced-trigger { background: var(--surface); }
  .aura-advanced-trigger[aria-expanded='true'], .aura-ai-agent-trigger { background: var(--accent-bg); }
  .aura-advanced-trigger[aria-expanded='true'] svg:last-child { transform: rotate(180deg); }
  .aura-advanced-trigger:hover, .aura-ai-agent-trigger:hover, .aura-ai-agent-examples button:hover { border-color: var(--accent); }
  .aura-ai-agent {
    display: grid; gap: .65rem; margin-top: .65rem; padding: 1.15rem;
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
`

export const catalogFilterStyles = `
  .aura-filters {
    padding: 1.15rem; margin-top: .65rem;
    border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface);
  }
  .aura-filter-title { display: flex; justify-content: flex-end; margin-bottom: .7rem; }
  .aura-filter-title button { color: var(--accent); font-size: .85rem; text-decoration: underline; text-underline-offset: .2em; }
  .aura-filter-groups { columns: 13.5rem 3; column-gap: 1.6rem; }
  .aura-filter-groups > * {
    display: inline-block; vertical-align: top; width: 100%; min-width: 0; break-inside: avoid;
    margin-bottom: .9rem; padding-bottom: .75rem; border-bottom: 1px solid var(--line);
  }
  .aura-filter-groups > :last-child { border-bottom: 0; margin-bottom: 0; padding-bottom: 0; }
  .aura-filters legend { margin-bottom: .4rem; font-size: .95rem; font-weight: 650; }
  .aura-distance { display: flex; gap: .45rem; align-items: center; color: var(--muted); }
  .aura-metro { display: flex; gap: .5rem; align-items: center; margin-top: .45rem; font-size: .9rem; }
  .aura-price-range { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .5rem; }
  .aura-price-range label { color: var(--muted); display: grid; gap: .2rem; font-size: .86rem; }
  .aura-price-range label { min-width: 0; }
  .aura :is(.aura-price-range, .aura-distance) input[type=number] {
    appearance: textfield; border-radius: .65rem; font-size: 1rem; font-variant-numeric: tabular-nums;
  }
  :is(.aura-price-range, .aura-distance) input::-webkit-inner-spin-button, :is(.aura-price-range, .aura-distance) input::-webkit-outer-spin-button {
    -webkit-appearance: none; margin: 0;
  }
  .aura-range-slider {
    display: flex; align-items: center; height: 44px; margin-top: .25rem; padding-inline: 10px;
    touch-action: pan-y; cursor: pointer; -webkit-user-select: none; user-select: none;
  }
  .aura-range-rail { position: relative; width: 100%; height: 5px; background: var(--line); border-radius: 1rem; }
  .aura-range-fill { position: absolute; inset-block: 0; background: var(--accent); border-radius: inherit; }
  .aura-filters .aura-range-rail input[type=range] {
    -webkit-appearance: none; appearance: none; position: absolute; top: 50%; left: -10px;
    transform: translateY(-50%); width: calc(100% + 20px); max-width: none; height: 44px;
    background: transparent; cursor: pointer; margin: 0; padding: 0; border: 0;
    --thumb-shadow: 0 2px 5px #29180a28;
  }
  .aura-range-rail input[data-bound] { pointer-events: none; }
  .aura .aura-range-rail input[type=range]:focus-visible {
    outline: none; z-index: 2; --thumb-shadow: 0 0 0 4px var(--accent-bg), 0 0 0 5px var(--accent);
  }
  .aura-range-rail input::-webkit-slider-runnable-track { background: transparent; height: 20px; }
  .aura-range-rail input::-moz-range-track { background: transparent; height: 20px; }
  .aura-range-rail input::-webkit-slider-thumb {
    -webkit-appearance: none; appearance: none; box-sizing: border-box; width: 20px; height: 20px;
    border-radius: 50%; border: 3px solid var(--accent); background: var(--surface); box-shadow: var(--thumb-shadow);
  }
  .aura-range-rail input::-moz-range-thumb {
    -webkit-appearance: none; appearance: none; box-sizing: border-box; width: 20px; height: 20px;
    border-radius: 50%; border: 3px solid var(--accent); background: var(--surface); box-shadow: var(--thumb-shadow);
  }
  .aura-checks label { display: flex; align-items: center; gap: .55rem; margin: .4rem 0; font-size: .9rem; }
  .aura-result-count { margin: 0 0 .65rem; }
  .aura-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; }
  .aura-no-results { padding: 1.4rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
  .aura-card { min-width: 0; min-height: 100%; display: flex; flex-direction: column; border: 1px solid var(--line); background: var(--surface); border-radius: var(--radius); overflow: clip; }
`

export const catalogCardStyles = `
  .aura-card-body { display: grid; grid-template-rows: auto auto 1fr auto auto; gap: .52rem; padding: 1rem 1.15rem 1.15rem; flex: 1; }
  .aura-card-meta { display: flex; align-items: center; justify-content: space-between; color: var(--muted); font-size: .9rem; }
  .aura-rating { padding: .08rem .43rem; border-radius: .24rem; background: var(--accent-bg); color: var(--accent); font-weight: 750; }
  .aura-card-description { color: var(--muted); font-size: .93rem; }
  .aura-card-bottom { display: flex; justify-content: space-between; align-items: end; flex-wrap: wrap; gap: .5rem; padding-top: .65rem; margin-top: .25rem; border-top: 1px solid var(--line); }
  .aura-card-bottom p { display: grid; }
  .aura-card-bottom strong { font-size: 1.15rem; font-weight: 760; }
  .aura-card-bottom a { color: var(--accent); font-size: .88rem; font-weight: 700; display: inline-flex; align-items: center; gap: .25rem; min-height: 2.5rem; }
`
