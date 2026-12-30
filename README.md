# Meridian Industrial — Enterprise Digital Twin

An interactive strategic intelligence and capital allocation environment for a fictional $48B global advanced manufacturing conglomerate.

**Single-file app:** open `index.html` in any modern browser. No build step, no server, no external APIs, no credentials.

## Contents

| Path | Purpose |
|---|---|
| `index.html` | Self-contained application (fonts, styles, world geometry and model bundled inline) |
| `src/` | Editable sources: enterprise model (`data.js`), simulation engine (`engine.js`), charts (`charts.js`), views (`views-*.js`), styles |
| `assets/` | Font subsets and world geometry source used at build time |
| `build.py` | Rebuilds `index.html` from `src/` and `assets/` (`python3 build.py`) |

## Eight interconnected views

1. **Enterprise Command Center** — revenue, EBITDA, free cash flow, ROIC, enterprise value, strategic risk, unrealized value.
2. **Living Enterprise Twin** — global map of facilities, suppliers, markets and logistics with dependency drill-down.
3. **Future Intelligence** — 60-month probabilistic outlook, leading indicators and inflection points.
4. **Disruption Simulator** — tariffs, supplier failure, energy shocks, FX, demand contraction, logistics disruption.
5. **Capital Allocation Intelligence** — investment pipeline compared on NPV, IRR, ROIC, liquidity, risk; constrained optimizer.
6. **Strategic Alternatives** — five-year strategies compared on growth, profitability, resilience, capital and valuation.
7. **Value Creation Engine** — ranked value levers with de-duplicated financial contribution, feasibility and time-to-value.
8. **Executive Execution Center** — governed simulated actions, approvals, milestones and an auditable decision history.

Plus the **Scenario Studio** (change the future) and the **simulated event stream** (enterprise under pressure), and a board-ready briefing export.

## Provenance

All data, forecasts, simulations and execution outcomes are **synthetic / simulated** for demonstration. Nothing here is real company data. Deterministic calculations, probabilistic forecasts and scenario assumptions are labeled distinctly in the interface.

Built with HeartBeatAgents.
