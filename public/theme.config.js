/* Design tokens for the web-player style front-end. Loaded before the main script.
   If this file fails to load, index.html falls back to the same values via CSS and JS defaults. */
window.SPOTIFY_THEME = {
  brand: {
    name: 'The Architect System',
    short: 'Architect',
    logoGlyph: 'A',
    tagline: 'Hunter Network'
  },
  tokens: {
    '--background-base': '#050409',
    '--background-highlight': '#14111f',
    '--background-press': '#050409',
    '--background-elevated-base': '#1b1730',
    '--background-elevated-highlight': '#251f3f',
    '--text-base': '#ffffff',
    '--text-subdued': '#b4adc9',
    '--text-bright-accent': '#f0c75e',
    '--essential-bright-accent': '#f0c75e',
    '--essential-base': '#ffffff',
    '--essential-subdued': '#6b6486',
    '--accent': '#d4af37',
    '--accent-bright': '#f0c75e'
  },
  radius: { card: 8, cover: 6, pill: 500 },
  font: {
    stack: "'Inter','Segoe UI','Helvetica Neue',Arial,sans-serif",
    weights: { regular: 400, bold: 700, black: 900 }
  },
  layout: { sidebar: 280, sidebarCollapsed: 72, player: 72, gap: 8 },
  features: {
    autoplaySeconds: 18,
    featuredCount: 12,
    quickPicks: 8,
    autoplayOnLoad: false,
    shuffleDefault: false
  }
};
