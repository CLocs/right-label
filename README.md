# Right Label

**See past the badge. Know what you’re actually paying for.**

Right Label (a play on *white label*) is a product comparison and transparency platform that exposes the mechanical and sourcing overlap between competing products. Whether you are buying a $45,000 SUV or a $90 air fryer, Right Label breaks down which components are identical under the hood, what is actually different, and whether the price gap buys you real engineering—or just a logo.

## The Problem
Modern consumer goods are heavily consolidated. One factory in Shenzhen manufactures the exact same air fryer chassis for five different brands; one automotive platform underpins both a mass-market crossover and a luxury SUV. Standard review sites compare specs on paper, but they rarely answer the buyer's core question: **"Are these basically the same machine, and where does the extra money go?"**

## Core Features (MVP)
1. **Mechanical Overlap Score ("DNA Match"):** A percentage breakdown showing how much of Product A and Product B share the same OEM/ODM factory, platform, chassis, motor, or core components.
2. **Component-by-Component Teardown:** A side-by-side matrix tagging each major part as:
   - `Identical` (same part number / factory spec)
   - `Tuned / Modified` (same base hardware, different calibration or finish)
   - `Unique` (genuinely different engineering)
3. **The Price Delta Breakdown:** A clear, jargon-free explanation of *why* you are spending more (e.g., acoustic glass, longer warranty, better QA) or *why* you are saving money (e.g., stripped-down UI, louder fan, zero brand markup).
4. **Alternative Twins:** Instant discovery of "mechanical siblings" you might not know exist.

## Data Model (Starter Schema)
- `Product`: Name, brand, MSRP, category, image, release year.
- `Core_Platform`: Shared architecture or ODM base model (e.g., `Toyota TNGA-K`, `Ningbo-AF-5L`).
- `Component`: Subsystem (e.g., Powertrain, Heating Element, Chassis, Controls), supplier/spec, similarity status.
- `Verdict`: "Buy X if...", "Buy Y if...", and the quantified "Badge Tax" vs. "Value Add."

## Roadmap
- [ ] **Phase 1 (PoC):** Hand-curated JSON database covering 2–3 high-impact examples (e.g., 1 car pair, 1 kitchen appliance pair) rendered in a static web app.
- [ ] **Phase 2:** Community-submitted teardowns, FCC ID / UL listing lookups (for electronics/appliances), and VIN/platform mapping (for cars).
- [ ] **Phase 3:** Browser extension that flags mechanical twins while you shop on Amazon, Best Buy, or AutoTrader.