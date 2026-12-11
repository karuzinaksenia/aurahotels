export const themeStyles = `
  .aura {
    --paper: #f7f5f0;
    --surface: #fffdfa;
    --ink: #29231d;
    --muted: #6f645a;
    --accent: #785334;
    --accent-bg: #f0e5d7;
    --on-accent: #fff9f1;
    --primary-button-bg: var(--accent);
    --primary-button-text: var(--on-accent);
    --line: #ded7ce;
    --error: #9c3e31;
    --radius: .8rem;
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    background: var(--paper);
    color: var(--ink);
    font-family: Onest, system-ui, sans-serif;
    color-scheme: light;
  }

  .aura[data-theme='dark'] {
    --paper: #1b1815;
    --surface: #26211c;
    --ink: #fcf1e4;
    --muted: #c3b4a1;
    --accent: #e2b78f;
    --accent-bg: #3e3024;
    --on-accent: #2f2014;
    --line: #56483c;
    --error: #ffad9e;
    color-scheme: dark;
  }
`
