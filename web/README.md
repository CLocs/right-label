# Right Label web mockup

Phase 1 proof of concept: a single-page React + Tailwind mockup with two hand-curated comparisons (cars and air fryers).

```bash
npm install
npm run dev           # local dev server
npm run build         # static build in dist/
npm run build:single  # one self-contained HTML file in dist-single/, for sharing a preview
```

- `src/data/comparisons.js`: the sample data (products, components, weights, price splits). All figures are illustrative placeholders.
- `src/App.jsx`: the page (header and category toggle, product cards, DNA Match meter, component table, money tradeoffs).
- `src/index.css`: Tailwind setup and the color tokens, with light and dark themes.
