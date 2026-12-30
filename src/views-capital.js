/* Views: Capital Allocation Intelligence, Strategic Alternatives, Value Creation Engine. */
(function () {
  window.Views = window.Views || {};
  const { esc, fmt, icon, pill } = UI;
  const C = Charts, E = Engine, D = window.D;

  function secHead(eyebrow, title, sub, actions = '') {
    return `<header class="page-head">
      <div class="page-head-copy"><div class="eyebrow">${eyebrow}</div><h1>${title}</h1><p class="lede">${sub}</p></div>
      <div class="head-actions">${actions}</div>
    </header>`;
  }
  function methodNote(text) { return `<div class="method-note">${icon('info', 14)}<span>${text}</span></div>`; }
  function kpi(label, value, sub, extra = '') {
    return `<div class="kpi-card ${extra}"><div class="kpi-top"><span class="kpi-label">${label}</span></div><div class="kpi-value">${value}</div><div class="kpi-sub">${sub}</div></div>`;
  }
  const CAT_COLORS = {
    'Manufacturing expansion': '#8de3c1',
    'Automation': '#7fb2ff',
    'R&D': '#b9a3ff',
    'Market entry': '#e8bb72',
    'Acquisitions': '#ff917e'
  };
  const CAT_SHORT = { 'Manufacturing expansion': 'Expansion', 'Automation': 'Automation', 'R&D': 'R&D', 'Market entry': 'Market entry', 'Acquisitions': 'M&A' };

  /* ======================================================================
     CAPITAL ALLOCATION INTELLIGENCE
     ====================================================================== */
  Views.capital = function (ctx) {
    const { state, capEval } = ctx;
    const c = state.capital;
    const params = capEval.params;
    const selectedSet = new Set(c.selectedIds);
    const bindingCount = Object.values(capEval.constraints || {}).filter(Boolean).length;
    const feasible = capEval.feasible;

    const capSlider = (key, label, min, max, step, val, unitFmt, hint) => {
      const fill = (val - min) / (max - min) * 100;
      return `<div class="slider-row">
        <div class="slider-top"><label for="cap-${key}">${label}</label><span class="slider-val" data-cap-val="${key}">${unitFmt(val)}</span></div>
        <input id="cap-${key}" type="range" class="range" data-cap-param="${key}" min="${min}" max="${max}" step="${step}" value="${val}" style="--fill:${fill}%">
        <div class="slider-hint"><span>${hint}</span></div>
      </div>`;
    };

    const constraintDefs = [
      ['Capex budget', capEval.capexCost / 1000, params.capexBudget, 'B', 'capexBinding'],
      ['M&A budget', capEval.maCost / 1000, params.maBudget, 'B', 'maBinding'],
      ['Risk tolerance', capEval.risk, params.riskTol, 'idx', 'riskBinding'],
      ['Min liquidity', capEval.liquidity, params.minLiquidity, 'min', 'liquidityBinding'],
      ['Max leverage', capEval.leverage, params.maxLeverage, 'lev', 'leverageBinding']
    ];
    const constraintRows = constraintDefs.map(([label, val, limit, unit, key]) => {
      const bind = capEval.constraints[key];
      const over = unit === 'min' ? val < limit : val > limit;
      const fmtVal = unit === 'B' ? fmt.b(val, 2) : unit === 'idx' ? val.toFixed(1) : unit === 'min' ? fmt.b(val, 2) : fmt.x(val, 2);
      const fmtLim = unit === 'B' ? fmt.b(limit, 1) : unit === 'idx' ? '≤ ' + limit : unit === 'min' ? '≥ ' + fmt.b(limit, 1) : '≤ ' + fmt.x(limit, 2);
      return `<div class="cap-constraint ${bind ? 'binding' : ''} ${over ? 'breach' : ''}">
        <span class="c-dot"></span><span class="c-name">${label}</span><strong>${fmtVal}</strong><small>${fmtLim}</small>${bind ? '<em>binding</em>' : ''}
      </div>`;
    }).join('');

    const rows = D.projects.map(p => {
      const on = selectedSet.has(p.id);
      const riskTone = p.risk < 35 ? 'mint' : p.risk < 55 ? 'gold' : 'coral';
      return `<tr class="${on ? 'selected' : ''}">
        <td class="cell-check"><input type="checkbox" data-project-toggle="${p.id}" ${on ? 'checked' : ''} aria-label="Select ${esc(p.name)}"></td>
        <td class="cell-project"><strong>${esc(p.name)}</strong><small><i style="background:${CAT_COLORS[p.category]}"></i>${esc(CAT_SHORT[p.category])} · ${esc(p.sub)}</small></td>
        <td class="num">${fmt.m(p.cost)}</td>
        <td class="num pos">+${fmt.m(p.npv)}</td>
        <td class="num">${fmt.pct(p.irr, 1)}</td>
        <td class="num">${fmt.pct(p.roic, 1)}</td>
        <td class="num"><span class="risk-dot ${riskTone}"></span>${p.risk}</td>
        <td class="num fit">${'●'.repeat(p.fit)}<span>${'●'.repeat(5 - p.fit)}</span></td>
      </tr>`;
    }).join('');

    const points = D.projects.map(p => ({
      x: p.risk, y: p.npv / 1000, size: p.cost, color: CAT_COLORS[p.category], label: p.short,
      selected: selectedSet.has(p.id), showLabel: selectedSet.has(p.id) && p.cost >= 1200
    }));
    const frontier = (c.frontier || []).filter(f => f.exists && f.npv > 0).map(f => ({ risk: f.riskCap, npv: f.npv / 1000 }));
    const scatter = C.scatter({
      points, frontier, w: 520, h: 330, xLabel: 'Risk score · lower is better', yLabel: 'NPV ($B)', xDomain: [0, 80], yDomain: [0, 4.4],
      xFormat: v => v.toFixed(0), yFormat: v => '$' + v.toFixed(1) + 'B', aria: 'Project risk versus NPV'
    });

    const cats = Object.keys(capEval.categories).sort((a, b) => capEval.categories[b].cost - capEval.categories[a].cost);
    const donutSegs = cats.map(k => ({ label: k, value: capEval.categories[k].cost, color: CAT_COLORS[k] }));
    const donut = C.donut(donutSegs, { size: 196, stroke: 24, centerTop: fmt.b(capEval.cost / 1000, 1), centerSub: 'deployed' });
    const catLegend = cats.map(k => `<div class="donut-legend-row"><span><i style="background:${CAT_COLORS[k]}"></i>${esc(k)}</span><strong>${fmt.m(capEval.categories[k].cost)}</strong><small>+${fmt.m(capEval.categories[k].npv)} NPV</small></div>`).join('');

    const issueHtml = capEval.issues.length ? `<div class="cap-issues">${icon('alert', 15)}<div><strong>Portfolio needs attention</strong><ul>${capEval.issues.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div></div>` : '';

    return `
    <div class="view capital-view">
      ${secHead('Capital allocation intelligence · $8.5B discretionary envelope', 'Capital <em>Allocation</em>', 'Allocate scarce capital across expansion, acquisitions, automation, R&D and market entry — optimized against NPV, IRR, ROIC, liquidity, leverage and risk.', `
        <button class="btn btn-ghost" data-action="open-briefing">${icon('file', 15)} Board briefing</button>
        <button class="btn btn-primary" data-action="apply-capital" ${!feasible ? 'disabled' : ''}>${icon('arrowRight', 15)} Apply plan to twin</button>`)}

      <div class="kpi-strip kpi-strip-6">
        ${kpi('Capital deployed', fmt.b(capEval.cost / 1000, 2), `of ${fmt.b(params.capexBudget + params.maBudget, 1)} envelope · ${capEval.selected.length} projects`)}
        ${kpi('Portfolio NPV', '+' + fmt.b(capEval.npv / 1000, 2), `at 8.2% WACC · ${fmt.x(capEval.npv / Math.max(1, capEval.cost), 2)} NPV / $1`)}
        ${kpi('Blended IRR', fmt.pct(capEval.irr, 1), `ROIC ${fmt.pct(capEval.roic, 1)} · spread +${fmt.bps(capEval.roic - 0.082)}`)}
        ${kpi('Portfolio risk', capEval.risk.toFixed(1) + ' / 100', `tolerance ${params.riskTol} · weighted by capital`, '', '')}
        ${kpi('Run-rate EBITDA', fmt.b(capEval.runEbitda / 1000, 2), `at maturity · ${fmt.x(capEval.cost / Math.max(1, capEval.runEbitda), 1)} capital multiple`)}
        ${kpi('Pro forma liquidity', fmt.b(capEval.liquidity, 2), `min ${fmt.b(params.minLiquidity, 1)} · leverage ${fmt.x(capEval.leverage, 2)}`)}
      </div>

      <div class="capital-layout">
        <aside class="card capital-controls">
          <div class="card-head compact"><div><div class="card-kicker">OPTIMIZER</div><h3>Set the guardrails</h3></div><span class="pill pill-${c.manual ? 'gold' : 'mint'} pill-xs">${c.manual ? 'Manual edits' : 'Optimized'}</span></div>
          <div class="controls-scroll">
            ${capSlider('capexBudget', '5-year discretionary capex', 5.0, 12.0, 0.5, params.capexBudget, v => fmt.b(v, 1), 'Base maintenance of $2.7B/yr is funded separately')}
            ${capSlider('maBudget', 'M&A budget', 0, 7.0, 0.25, params.maBudget, v => fmt.b(v, 2), 'Acquisitions screened at ~10× EBITDA')}
            ${capSlider('riskTol', 'Risk tolerance', 25, 80, 1, params.riskTol, v => Math.round(v).toString(), 'Max capital-weighted risk score')}
            ${capSlider('minLiquidity', 'Minimum liquidity', 1.5, 3.0, 0.1, params.minLiquidity, v => fmt.b(v, 1), 'Cash + undrawn revolver after program')}
          </div>
          <div class="cap-constraints">
            <div class="side-section-title">Constraint check</div>
            ${constraintRows}
          </div>
          ${issueHtml}
          <div class="cap-actions">
            <button class="btn btn-primary btn-wide" data-action="optimize-capital">${icon('target', 15)} Optimize portfolio</button>
            <button class="btn btn-ghost btn-wide" data-action="apply-capital" ${!feasible ? 'disabled' : ''}>${icon('arrowRight', 14)} Apply to Change the Future</button>
          </div>
          <div class="controls-foot">${icon('info', 13)} Enumerates 1,048,576 portfolio combinations. Dependencies enforced: India market entry requires Pune campus.</div>
        </aside>

        <div class="capital-main">
          <div class="card portfolio-card">
            <div class="card-head">
              <div><div class="card-kicker">PROJECT PORTFOLIO · ${capEval.selected.length} OF 20 SELECTED</div><h3>Where the capital goes</h3></div>
              <div class="portfolio-flags"><span class="pill pill-${feasible ? 'mint' : 'coral'}">${feasible ? 'Portfolio feasible' : 'Constraints breached'}</span>${bindingCount ? `<span class="pill pill-gold">${bindingCount} binding</span>` : ''}</div>
            </div>
            <div class="table-scroll">
              <table class="data-table project-table">
                <thead><tr><th></th><th>Project</th><th class="num">Capital</th><th class="num">NPV</th><th class="num">IRR</th><th class="num">ROIC</th><th class="num">Risk</th><th class="num">Fit</th></tr></thead>
                <tbody>${rows}</tbody>
              </table>
            </div>
            <div class="table-foot">${icon('info', 13)} Project NPVs are unlevered, after-tax and additive by design; overlapping initiatives are excluded upstream. Risk score 0–100 (lower is better). Fit is strategic fit to the FY2031 mandate.</div>
          </div>

          <div class="grid grid-capital-lower">
            <div class="card span-7">
              <div class="card-head"><div><div class="card-kicker">EFFICIENT FRONTIER</div><h3>Risk does not buy as much NPV as it promises</h3></div><span class="card-tag">Selected portfolio ★</span></div>
              ${scatter}
              <div class="chart-foot"><span>Each ring is a candidate project, sized by capital. The dashed line is the best achievable NPV at each risk cap; filled rings are in the selected portfolio.</span></div>
            </div>
            <div class="card span-5">
              <div class="card-head"><div><div class="card-kicker">PORTFOLIO COMPOSITION</div><h3>Balance across the five mandates</h3></div></div>
              <div class="donut-wrap">${donut}<div class="donut-legend">${catLegend}</div></div>
              <div class="portfolio-summary-mini">
                <div><span class="micro-label">Selected</span><strong>${capEval.selected.length}</strong></div>
                <div><span class="micro-label">Capex / M&A</span><strong>${fmt.b(capEval.capexCost / 1000, 1)} / ${fmt.b(capEval.maCost / 1000, 1)}</strong></div>
                <div><span class="micro-label">Feasible portfolios</span><strong>${(c.feasibleCount || 0).toLocaleString()}</strong></div>
              </div>
            </div>
          </div>
        </div>
      </div>
      ${methodNote('Optimizer: exhaustive enumeration of all $1M-granularity combinations (subject to prerequisites) under five constraints — capex budget, M&A budget, weighted risk tolerance, minimum liquidity and maximum leverage — maximizing total NPV. Project cash flows are pre-computed synthetic, after-tax, unlevered estimates; applying the plan maps the portfolio back into the eight scenario levers for a second, independent twin-level valuation.')}
    </div>`;
  };

  /* ======================================================================
     STRATEGIC ALTERNATIVES
     ====================================================================== */
  Views.strategies = function (ctx) {
    const { state, base, exec, opt } = ctx;
    const basePreset = D.strategies.find(s => s.id === 'baseline');
    const alts = D.strategies.filter(s => s.id !== 'baseline');
    const evalPreset = s => ({ id: s.id, name: s.name, tagline: s.tagline, desc: s.desc, tone: s.tone, scenario: s.scenario, run: E.runModel(s.scenario) });
    const altEntries = alts.map(evalPreset);
    const trio = [
      { id: 'baseline', name: 'Plan 2027', scenario: basePreset.scenario, run: base, tone: '#a8bbb5' },
      { id: 'exec', name: 'Executive case', scenario: state.scenario, run: exec, tone: '#7fb2ff' },
      { id: 'optimized', name: 'Optimized case', scenario: ctx.optScenario, run: opt, tone: '#8de3c1' }
    ];
    const allEntries = trio.concat(altEntries.map(a => ({ id: a.id, name: a.name, short: a.name === 'Regionalize & Automate' ? 'Regionalize' : a.name === 'Acquire & Scale' ? 'Acquire' : a.name, scenario: a.scenario, run: a.run, tone: a.tone })));

    const rowsDef = [
      ['FY2031 revenue', r => fmt.b(r.revenue5, 1), 'high'],
      ['Revenue CAGR FY26–31', r => fmt.pcts(r.revenueCAGR, 1), 'high'],
      ['FY2031 EBITDA', r => fmt.b(r.ebitda5, 2), 'high'],
      ['EBITDA margin', r => fmt.pct(r.margin5, 1), 'high'],
      ['5-yr cumulative FCF', r => fmt.b(r.fcfCum, 1), 'high'],
      ['FY2031 ROIC', r => fmt.pct(r.roic5, 1), 'high'],
      ['Net debt / EBITDA', r => fmt.x(r.leverage5, 2), 'low'],
      ['Capacity utilization', r => fmt.pct(r.utilization5, 1), null],
      ['Resilience index', r => Math.round(r.resilience) + '/100', 'high'],
      ['Risk index', r => Math.round(r.riskScore) + '/100', 'low'],
      ['Capital program · 5yr', r => fmt.b(r.capitalProgram, 1), null],
      ['Enterprise value', r => fmt.b(r.ev, 1), 'high'],
      ['Value vs. baseline', r => fmt.bs(r.ev - base.ev, 1), 'high']
    ];
    const scoreRows = rowsDef.map(([label, f, dir]) => {
      const vals = trio.map(t => f(t.run));
      let bestIdx = -1;
      if (dir) {
        const nums = trio.map(t => dir === 'high' ? t.run.ev : -t.run.ev); // placeholder, compute proper below
      }
      const raw = trio.map(t => f(t.run));
      if (dir) {
        let bestVal = dir === 'high' ? -Infinity : Infinity;
        trio.forEach((t, i) => {
          const v = metricRaw(label, t.run);
          if ((dir === 'high' && v > bestVal) || (dir === 'low' && v < bestVal)) { bestVal = v; bestIdx = i; }
        });
      }
      return `<tr><td>${label}</td>${trio.map((t, i) => `<td class="num ${i === bestIdx ? 'best' : ''}">${vals[i]}</td>`).join('')}</tr>`;
    }).join('');

    function metricRaw(label, r) {
      switch (label) {
        case 'FY2031 revenue': return r.revenue5;
        case 'Revenue CAGR FY26–31': return r.revenueCAGR;
        case 'FY2031 EBITDA': return r.ebitda5;
        case 'EBITDA margin': return r.margin5;
        case '5-yr cumulative FCF': return r.fcfCum;
        case 'FY2031 ROIC': return r.roic5;
        case 'Net debt / EBITDA': return r.leverage5;
        case 'Resilience index': return r.resilience;
        case 'Risk index': return r.riskScore;
        case 'Enterprise value': return r.ev;
        case 'Value vs. baseline': return r.ev - base.ev;
        default: return 0;
      }
    }

    const radarSeries = [
      { name: 'Baseline', color: '#a8bbb5', values: radarVals(base) },
      { name: 'Executive', color: '#7fb2ff', values: radarVals(exec) },
      { name: 'Optimized', color: '#8de3c1', values: radarVals(opt) }
    ];
    const radar = C.radar({ axes: ['Growth', 'Margin', 'Resilience', 'Capital efficiency', 'Balance sheet', 'Value creation'], series: radarSeries, w: 470, h: 350, aria: 'Strategy comparison radar' });
    function radarVals(r) {
      const clamp = (x) => Math.max(0, Math.min(100, x));
      return [
        clamp((r.revenueCAGR - 0.015) / 0.065 * 100),
        clamp((r.margin5 - 0.10) / 0.14 * 100),
        clamp(r.resilience),
        clamp(r.roic5 / 0.20 * 100),
        clamp(100 - r.leverage5 * 35),
        clamp(50 + (r.ev - base.ev) / 20 * 50)
      ];
    }

    const scatterPoints = allEntries.map(e => ({
      x: e.run.riskScore, y: e.run.ev, size: e.run.capitalProgram * 100, color: e.tone, label: e.short || e.name,
      selected: ['baseline', 'exec', 'optimized'].includes(e.id),
      showLabel: ['baseline', 'exec', 'optimized', 'acquire', 'fortress'].includes(e.id)
    }));
    const scatter = C.scatter({
      points: scatterPoints, w: 640, h: 370, xLabel: 'Execution risk · lower is better', yLabel: 'Enterprise value ($B)',
      xDomain: [25, 60], yDomain: [85, 115], xFormat: v => v.toFixed(0), yFormat: v => '$' + v.toFixed(0) + 'B', aria: 'Strategy risk return map'
    });

    const altCards = altEntries.map(a => {
      const d = a.run.ev - base.ev;
      return `<div class="alt-card" style="--tone:${a.tone}">
        <div class="alt-top"><span class="alt-tag">${esc(a.tagline)}</span><span class="pill pill-${d >= 0 ? 'mint' : 'coral'} pill-xs">${fmt.bs(d, 1)} EV</span></div>
        <h3>${esc(a.name)}</h3>
        <p>${esc(a.desc)}</p>
        <div class="alt-stats">
          <div><small>2031 margin</small><strong>${fmt.pct(a.run.margin5, 1)}</strong></div>
          <div><small>ROIC</small><strong>${fmt.pct(a.run.roic5, 1)}</strong></div>
          <div><small>Leverage</small><strong>${fmt.x(a.run.leverage5, 1)}</strong></div>
          <div><small>Resilience</small><strong>${Math.round(a.run.resilience)}</strong></div>
        </div>
        <button class="btn btn-ghost btn-sm btn-wide" data-action="load-strategy" data-id="${a.id}">Open in studio ${icon('arrowRight', 13)}</button>
      </div>`;
    }).join('');

    const altMaxEv = altEntries.slice().sort((a, b) => b.run.ev - a.run.ev)[0];
    const altMaxRes = altEntries.slice().sort((a, b) => b.run.resilience - a.run.resilience)[0];
    const altMaxCap = altEntries.slice().sort((a, b) => b.run.capitalProgram - a.run.capitalProgram)[0];
    const gap = opt.ev - exec.ev;

    return `
    <div class="view strategies-view">
      ${secHead('Strategic alternatives · five-year horizon', 'Strategic <em>Alternatives</em>', 'Five coherent strategies, priced on the same engine. Compare growth, profitability, resilience, capital intensity and modeled enterprise value — then choose the risk you want to own.', `
        <button class="btn btn-ghost" data-action="open-briefing">${icon('file', 15)} Board briefing</button>
        <button class="btn btn-primary" data-action="go-scenario">${icon('sliders', 15)} Build your own</button>`)}

      <div class="grid grid-strategy-top">
        <div class="card span-7">
          <div class="card-head"><div><div class="card-kicker">SCORECARD · FY2026–FY2031</div><h3>Plan vs. your case vs. the model’s best response</h3></div><span class="card-tag">${fmt.bs(opt.ev - base.ev, 1)} optimized</span></div>
          <table class="data-table strategy-table">
            <thead><tr><th>Metric</th>${trio.map(t => `<th class="num"><span class="th-dot" style="background:${t.tone}"></span>${esc(t.name)}</th>`).join('')}</tr></thead>
            <tbody>${scoreRows}</tbody>
          </table>
          <div class="table-foot">${icon('info', 13)} Best value in each row shaded. Higher is better except leverage and risk; utilization is shown for capacity context, not ranked. All values from the same reconciled model.</div>
        </div>
        <div class="card span-5">
          <div class="card-head"><div><div class="card-kicker">STRATEGY SHAPE</div><h3>No strategy wins on every dimension</h3></div></div>
          ${radar}
          <div class="radar-legend"><span><i style="background:#a8bbb5"></i>Baseline</span><span><i style="background:#7fb2ff"></i>Executive</span><span><i style="background:#8de3c1"></i>Optimized</span></div>
          <div class="chart-foot"><span>Normalized 0–100 across growth, margin, resilience, capital efficiency, balance-sheet strength and value creation.</span></div>
        </div>
      </div>

      <div class="alt-grid">${altCards}</div>

      <div class="grid grid-strategy-lower">
        <div class="card span-6">
          <div class="card-head"><div><div class="card-kicker">STRATEGY MAP</div><h3>Return versus execution risk</h3></div><span class="card-tag">Bubble = 5-yr capital</span></div>
          ${scatter}
          <div class="chart-foot"><span>Filled bubbles are the comparison set. Up and to the left is better: more value for less risk.</span></div>
        </div>
        <div class="card span-6">
          <div class="card-head"><div><div class="card-kicker">WHAT THE ALTERNATIVES TELL US</div><h3>The trade-offs behind the number</h3></div></div>
          <div class="strategy-readout">
            <div class="readout-item"><span class="readout-num">01</span><div><strong>${gap > 0.1 ? fmt.b(gap, 1) + ' of value is still on the table' : 'Your case is at the modeled frontier'}</strong><p>${gap > 0.1 ? `The optimized case reaches ${fmt.b(opt.ev, 1)} versus ${fmt.b(exec.ev, 1)} for your current case. Closing the gap requires ${opt.capitalProgram > exec.capitalProgram ? fmt.b(opt.capitalProgram - exec.capitalProgram, 1) + ' more capital' : 'reallocating existing capital'} toward productivity and pricing, not simply spending more.` : 'Your current levers match or beat the model optimum within tolerance. The remaining decisions are execution and risk appetite.'}</p></div></div>
            <div class="readout-item"><span class="readout-num">02</span><div><strong>${esc(altMaxRes.name)} is the resilience leader</strong><p>It reaches a resilience index of ${Math.round(altMaxRes.run.resilience)} with leverage of ${fmt.x(altMaxRes.run.leverage5, 2)} — ${altMaxRes.run.resilience > opt.resilience ? Math.round(altMaxRes.run.resilience - opt.resilience) + ' points above the optimized case' : 'broadly in line with the optimized case'}, at an EV of ${fmt.b(altMaxRes.run.ev, 1)}. Resilience is not free: localized capacity carries a premium.</p></div></div>
            <div class="readout-item"><span class="readout-num">03</span><div><strong>${esc(altMaxCap.name)} uses ${fmt.b(altMaxCap.run.capitalProgram, 1)} of capital</strong><p>It targets ${fmt.b(altMaxCap.run.ev, 1)} of EV with ${fmt.x(altMaxCap.run.leverage5, 2)} leverage. ${altMaxEv.id === 'acquire' ? 'Scale creates the largest headline, but integration risk and balance-sheet capacity are the binding constraints.' : 'Capital intensity must be matched by commercial execution or ROIC dilutes.'}</p></div></div>
            <div class="readout-item"><span class="readout-num">04</span><div><strong>Recommendation</strong><p>${gap > 0.1 ? 'Adopt the optimized investment posture as the base case, then stress-test it against a 12% tariff scenario before releasing capital. Keep the regionalization strategy as the resilience fallback.' : 'Proceed with the current case and use the regionalization strategy as the contingency plan if tariffs rise above 10%.'} </p></div></div>
          </div>
        </div>
      </div>
      ${methodNote('All five strategies use the same macro assumptions (3.0% demand growth, 3.0% tariff, commodity 100) and the same accounting engine. Differences come only from the five investment levers. Enterprise valuation uses the same 14.0× exit multiple and 8.2% WACC as every other view. Synthetic data.')}
    </div>`;
  };

  /* ======================================================================
     VALUE CREATION ENGINE
     ====================================================================== */
  const VALUE_CAT_COLORS = { Pricing: '#8de3c1', Procurement: '#7fb2ff', Production: '#e8bb72', Inventory: '#b9a3ff', Automation: '#ff917e', 'Market expansion': '#a7d86d' };

  Views.value = function (ctx) {
    const { state, val } = ctx;
    const vState = state.value;
    const selected = new Set(vState.selected);
    const withPriority = val.rows.map(r => Object.assign({}, r, {
      priorityScore: (r.riskAdjusted / 220) * 55 + (r.feasibility / 100) * 25 + (1 - Math.min(1, r.time / 24)) * 20
    }));
    let rows = withPriority.slice();
    if (vState.filter !== 'All') rows = rows.filter(r => r.category === vState.filter);
    const sorters = {
      priority: (a, b) => b.priorityScore - a.priorityScore,
      value: (a, b) => b.riskAdjusted - a.riskAdjusted,
      feasibility: (a, b) => b.feasibility - a.feasibility,
      speed: (a, b) => a.time - b.time,
      npv: (a, b) => b.npv - a.npv
    };
    rows.sort(sorters[vState.sort] || sorters.priority);

    const cats = ['All', 'Pricing', 'Procurement', 'Production', 'Inventory', 'Automation', 'Market expansion'];
    const filterBtns = cats.map(c => `<button class="chip-btn ${vState.filter === c ? 'active' : ''}" data-action="value-filter" data-filter="${c}">${esc(c)}</button>`).join('');
    const sortOpts = [['priority', 'Priority score'], ['value', 'Annual value'], ['feasibility', 'Feasibility'], ['speed', 'Time-to-value'], ['npv', '5-yr NPV']].map(([v, l]) => `<option value="${v}" ${vState.sort === v ? 'selected' : ''}>${l}</option>`).join('');

    const tableRows = rows.map((r, i) => {
      const open = vState.expanded === r.id;
      const catColor = VALUE_CAT_COLORS[r.category];
      const overlapText = r.overlaps.map(o => `${D.oppMap[o.id].title} (${Math.round(o.f * 100)}%)`).join(' · ');
      return `<tr class="opp-table-row ${open ? 'open' : ''}" data-action="value-row" data-id="${r.id}">
          <td class="cell-check"><input type="checkbox" data-value-toggle="${r.id}" ${selected.has(r.id) ? 'checked' : ''} aria-label="Include ${esc(r.title)}"></td>
          <td class="rank-cell">${String(i + 1).padStart(2, '0')}</td>
          <td class="opp-cell"><strong>${esc(r.title)}</strong><small><i style="background:${catColor}"></i>${esc(r.category)} · ${esc(r.owner)}</small></td>
          <td class="num"><strong>${fmt.m(r.riskAdjusted)}</strong><small>gross ${fmt.m(r.value)}${r.overlapDeduction > 0.5 ? ' · overlap −' + fmt.m(r.overlapDeduction) : ''}</small></td>
          <td class="feas-cell"><div class="feas-wrap">${UI.bar(r.feasibility, r.feasibility >= 80 ? '#8de3c1' : r.feasibility >= 65 ? '#e8bb72' : '#ff917e')}<span>${r.feasibility}%</span></div></td>
          <td class="num">${r.time} mo</td>
          <td class="num pos">+${fmt.m(r.npv)}</td>
          <td class="num">${Math.round(r.paybackMonths)} mo</td>
          <td class="exp-cell">${icon(open ? 'chevronDown' : 'chevronRight', 15)}</td>
        </tr>
        ${open ? `<tr class="opp-detail-row"><td colspan="9"><div class="opp-detail">
          <div class="opp-detail-main">
            <p class="opp-detail-desc">${esc(r.desc)}</p>
            <div class="opp-detail-grid">
              <div><small>How it works</small><p>${esc(r.how)}</p></div>
              <div><small>Value formula</small><p class="formula">${esc(r.formula)}</p></div>
            </div>
          </div>
          <div class="opp-detail-side">
            <div><small>Annual run-rate</small><strong>${fmt.m(r.riskAdjusted)}</strong></div>
            <div><small>Overlap deduction</small><strong class="${r.overlapDeduction > 0.5 ? 'neg' : ''}">${r.overlapDeduction > 0.5 ? '−' + fmt.m(r.overlapDeduction) : '—'}</strong></div>
            <div><small>Capex / confidence</small><strong>${fmt.m(r.capex)} · ${Math.round(r.confidence * 100)}%</strong></div>
            <div><small>Overlaps with</small><span>${overlapText || 'None'}</span></div>
            <button class="btn btn-ghost btn-sm btn-wide" data-action="promote-opp" data-id="${r.id}">${icon('checkSquare', 14)} Promote to execution</button>
          </div>
        </div></td></tr>` : ''}`;
    }).join('');

    const wfItems = [
      { label: 'Gross identified', value: val.gross, type: 'total' },
      { label: 'Overlap removed', value: -val.overlapDed, type: 'delta' },
      { label: 'De-duplicated', value: val.deduped, type: 'total' },
      { label: 'Confidence haircut', value: -(val.deduped - val.riskAdjusted), type: 'delta' },
      { label: 'Risk-adjusted', value: val.riskAdjusted, type: 'total' }
    ];
    const wf = C.waterfall({ items: wfItems, w: 430, h: 310, yFormat: v => '$' + (v / 1000).toFixed(2) + 'B', aria: 'Value de-duplication waterfall' });

    const catKeys = Object.keys(val.cats).sort((a, b) => val.cats[b] - val.cats[a]);
    const catBars = catKeys.map(k => `<div class="value-cat-row">
      <span class="dot" style="background:${VALUE_CAT_COLORS[k]}"></span><span class="value-cat-name">${esc(k)}</span>
      ${UI.bar(val.cats[k] / Math.max(1, val.deduped) * 100, VALUE_CAT_COLORS[k])}
      <strong>${fmt.m(val.cats[k])}</strong>
    </div>`).join('');

    const top3 = val.rows.slice().sort((a, b) => b.priorityScore - a.priorityScore).slice(0, 3);
    const startNow = top3.map((r, i) => `<div class="start-now-row"><span>${i + 1}</span><div><strong>${esc(r.title)}</strong><small>${fmt.m(r.riskAdjusted)} annual · ${r.time} months · ${r.feasibility}% feasible</small></div></div>`).join('');

    return `
    <div class="view value-view">
      ${secHead('Value creation engine · 17 initiatives · overlap-aware', 'Value Creation <em>Engine</em>', 'Find, quantify and rank the moves that create the most value — then remove double counting before a single dollar reaches the plan.', `
        <button class="btn btn-ghost" data-action="value-reset">${icon('refresh', 15)} Select all</button>
        <button class="btn btn-primary" data-action="open-briefing">${icon('file', 15)} Board briefing</button>`)}

      <div class="kpi-strip kpi-strip-6">
        ${kpi('Gross identified', fmt.b(val.gross / 1000, 2), `annual run-rate · ${val.selectedCount} initiatives`)}
        ${kpi('Overlap removed', '−' + fmt.b(val.overlapDed / 1000, 2), 'double-counting guardrail applied')}
        ${kpi('De-duplicated value', fmt.b(val.deduped / 1000, 2), 'unique annual EBITDA at maturity')}
        ${kpi('Risk-adjusted value', fmt.b(val.riskAdjusted / 1000, 2), `confidence-weighted · ${fmt.pct(val.riskAdjusted / Math.max(1, val.deduped), 0)} of de-duped`)}
        ${kpi('5-year NPV', '+' + fmt.b(val.npv / 1000, 2), `at 8.2% WACC · net of ${fmt.m(val.capex)} capex`)}
        ${kpi('Time-to-value', val.timeWeighted.toFixed(1) + ' mo', 'weighted average · from launch')}
      </div>

      <div class="value-layout">
        <div class="card value-table-card">
          <div class="value-toolbar">
            <div class="chip-row">${filterBtns}</div>
            <div class="sort-wrap"><label for="value-sort">Rank by</label><select id="value-sort" class="select" data-value-sort>${sortOpts}</select></div>
          </div>
          <div class="table-scroll table-scroll-tall">
            <table class="data-table value-table">
              <thead><tr><th></th><th>#</th><th>Initiative</th><th class="num">Annual value</th><th>Feasibility</th><th class="num">Time</th><th class="num">5-yr NPV</th><th class="num">Payback</th><th></th></tr></thead>
              <tbody>${tableRows || `<tr><td colspan="9"><div class="empty-table">No initiatives in this category. Adjust the filter.</div></td></tr>`}</tbody>
            </table>
          </div>
          <div class="table-foot">${icon('info', 13)} Click any row to see the value formula, overlaps and owner. Checkboxes include or exclude initiatives from the total. Overlap deductions are applied in descending value order, so no dollar is counted twice.</div>
        </div>

        <aside class="value-side">
          <div class="card">
            <div class="card-head"><div><div class="card-kicker">VALUE WATERFALL</div><h3>From gross to credible</h3></div></div>
            ${wf}
            <div class="waterfall-legend"><span><i style="background:#e8ddc8"></i>Subtotal</span><span><i style="background:#74dcb8"></i>Addition</span><span><i style="background:#ff8578"></i>Deduction</span></div>
          </div>
          <div class="card">
            <div class="card-head"><div><div class="card-kicker">BY CATEGORY</div><h3>Where the value sits</h3></div></div>
            <div class="value-cat-list">${catBars}</div>
          </div>
          <div class="card">
            <div class="card-head"><div><div class="card-kicker">START NOW</div><h3>Highest-priority moves</h3></div></div>
            <div class="start-now-list">${startNow}</div>
            <div class="guardrail">${icon('shield', 14)}<span><strong>No double counting.</strong> Overlapping initiatives are discounted before aggregation; the sum of net rows equals the de-duplicated total on this page and in the Command Center.</span></div>
          </div>
        </aside>
      </div>
      ${methodNote('Annual value is run-rate EBITDA at full deployment. Overlap factors are judgmental, documented per initiative and applied in descending gross-value order. Risk adjustment multiplies net value by a confidence factor (74–92%). Five-year NPV ramps linearly to full run-rate over time-to-value and discounts monthly at 8.2% WACC, net of capex. Synthetic data.')}
    </div>`;
  };

})();
