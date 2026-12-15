# Right Label web mockup

See [../ROADMAP.md](../ROADMAP.md) for where this is headed.

Phase 1 proof of concept: a single-page React + Tailwind mockup with two hand-curated comparisons (cars and air fryers).

```bash
npm install
npm run dev           # local dev server
npm run build         # static build in dist/
npm run build:single  # one self-contained HTML file in dist-single/, for sharing a preview
npm run screenshots   # 1600x900 @2x PNGs of each user-story step into screenshots/ (needs Chrome)
```

- `src/data/comparisons.js`: the sample data (comparisons, twin families, metric scores) and the scoring. All figures are illustrative placeholders.
- `src/App.jsx`: the four-step flow (#lookup, #compare, #simplify, #recommend) and shared state.
- `src/components/`: one file per step, plus the priorities panel, the exploded parts view (`ExplodedView.jsx`) and shared UI.
- `src/index.css`: Tailwind setup and the color tokens, with light and dark themes.
