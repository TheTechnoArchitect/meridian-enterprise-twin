/* Views: Command Center, Living Enterprise Twin, Future Intelligence. */
(function () {
  window.Views = window.Views || {};
  const { esc, fmt, icon, pill } = UI;
  const C = Charts;
  const E = Engine;
  const D = window.D;

  function secHead(eyebrow, title, sub, actions = '') {
    return `<header class="page-head">
      <div class="page-head-copy"><div class="eyebrow">${eyebrow}</div><h1>${title}</h1><p class="lede">${sub}</p></div>
      <div class="head-actions">${actions}</div>
    </header>`;
  }
  function methodNote(text) {
    return `<div class="method-note">${icon('info', 14)}<span>${text}</span></div>`;
  }
  function kpi(label, value, sub, sparkHtml, tone = '') {
    return `<div class="kpi-card ${tone}">
      <div class="kpi-top"><span class="kpi-label">${label}</span>${sparkHtml ? `<div class="kpi-spark">${sparkHtml}</div>` : ''}</div>
      <div class="kpi-value">${value}</div>
      <div class="kpi-sub">${sub}</div>
    </div>`;
  }
  function dualSpark(series, w = 290, h = 92) {
    const all = series.flatMap(s => s.values);
    const min = Math.min(...all), max = Math.max(...all), span = max - min || 1;
    const x = i => 6 + i * (w - 12) / (series[0].values.length - 1);
    const y = v => h - 8 - (v - min) / span * (h - 20);
    let svg = `<svg viewBox="0 0 ${w} ${h}" class="hero-spark" aria-hidden="true">`;
    [0.25, 0.5, 0.75].forEach(f => { const yy = 8 + f * (h - 20); svg += `<line x1="6" x2="${w - 6}" y1="${yy}" y2="${yy}" stroke="rgba(180,220,208,.09)" stroke-dasharray="2 5"/>`; });
    series.forEach((s, si) => {
      const pts = s.values.map((v, i) => [x(i), y(v)]);
      const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('');
      svg += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.width || 2.2}" ${s.dash ? 'stroke-dasharray="5 6"' : ''} stroke-linecap="round" stroke-linejoin="round" pathLength="1" class="draw-line" style="animation-delay:${si * .15}s"/>`;
      const last = pts[pts.length - 1];
      svg += `<circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="3.4" fill="#081512" stroke="${s.color}" stroke-width="1.8"/>`;
    });
    svg += '</svg>';
    return svg;
  }

  /* ======================================================================
     COMMAND CENTER
     ====================================================================== */
  Views.command = function (ctx) {
    const { state, base, exec, opt, history, val } = ctx;
    const uplift = opt.ev - base.ev;
    const upliftTxt = fmt.b(Math.abs(uplift), 1);
    const headline = uplift >= 0
      ? `The model sees <em>${upliftTxt}</em> of enterprise value on the table.`
      : `The model sees <em>${upliftTxt}</em> of value at risk — and a way to defend it.`;
    const months = history.months;
    const revSpark = C.sparkline(months.slice(-24).map(m => m.revenue), '#8de3c1', { w: 112, h: 34 });
    const ebSpark = C.sparkline(months.slice(-24).map(m => m.ebitda), '#e8bb72', { w: 112, h: 34 });
    const fcfSpark = C.sparkline(months.slice(-24).map(m => m.fcf), '#7fb2ff', { w: 112, h: 34 });
    const roicVals = [base.roic].concat(base.years.map(y => y.roic));
    const roicSpark = C.sparkline(roicVals, '#8de3c1', { w: 112, h: 34 });
    const evSpark = C.sparkline(opt.evPath, '#e8bb72', { w: 112, h: 34 });
    const valSegs = Object.keys(val.cats).sort((a, b) => val.cats[b] - val.cats[a]).map((k, i) => {
      const colors = ['#8de3c1', '#7fb2ff', '#e8bb72', '#b9a3ff', '#ff917e', '#a7d86d'];
      return `<span style="width:${(val.cats[k] / Math.max(1, val.deduped) * 100).toFixed(1)}%;background:${colors[i % colors.length]}"></span>`;
    }).join('');
    const valBar = `<div class="kpi-mini-bar">${valSegs}</div>`;

    // quick what-ifs
    const evTariff = E.runModel(Object.assign({}, state.scenario, { tariff: 12 })).ev - exec.ev;
    const evDemand = E.runModel(Object.assign({}, state.scenario, { demand: state.scenario.demand + 1 })).ev - exec.ev;
    const autoSc = Object.assign({}, state.scenario, { automation: Math.min(1.2, state.scenario.automation + 0.6), capex: Math.min(6.5, state.scenario.capex + 0.6) });
    const evAuto = E.runModel(autoSc).ev - exec.ev;

    const risks = D.events.filter(e => e.direction === 'risk').sort((a, b) => b.exposure.ev - a.exposure.ev).slice(0, 4);
    const topOpps = val.rows.slice().sort((a, b) => b.riskAdjusted - a.riskAdjusted).slice(0, 4);

    const trajectory = C.lineChart({
      labels: ['FY26', 'FY27', 'FY28', 'FY29', 'FY30', 'FY31'],
      series: [
        { name: 'Baseline', values: base.evPath, color: '#8fa6a0', dashed: true, width: 2 },
        { name: 'Executive', values: exec.evPath, color: '#7fb2ff', width: 2.2 },
        { name: 'Optimized', values: opt.evPath, color: '#8de3c1', area: true, endLabel: fmt.b(opt.ev, 1), width: 2.8 }
      ],
      yFormat: v => '$' + v.toFixed(0) + 'B', h: 300, aria: 'Enterprise value trajectory to FY2031'
    });

    const divBar = D.divisions.map(d => `<span style="width:${(d.rev / 48 * 100).toFixed(2)}%;background:${d.color}"></span>`).join('');
    const divRows = D.divisions.map(d => `
      <button class="div-row" data-action="open-twin-division" data-div="${d.id}">
        <span class="dot" style="background:${d.color}"></span>
        <span class="div-name">${esc(d.short)}</span>
        <span class="div-rev">${fmt.b(d.rev, 1)}</span>
        <span class="div-margin">${fmt.pct(d.margin, 1)}</span>
        <span class="div-growth">${fmt.pcts(d.growth, 1)}</span>
        <span class="row-arrow">${icon('chevronRight', 14)}</span>
      </button>`).join('');

    const riskRows = risks.map(e => {
      const resolved = !!state.sim.resolved[e.id];
      const sevTone = e.severity === 'Critical' ? 'coral' : e.severity === 'High' ? 'gold' : 'blue';
      return `<button class="agenda-row" data-action="open-event" data-event="${e.id}">
        <span class="agenda-sev sev-${sevTone}"></span>
        <span class="agenda-main"><span class="agenda-title">${esc(e.title)}</span><span class="agenda-meta">${esc(e.category)} · ${esc(e.time.split('·')[1] || '')} · ${resolved ? 'Intervention verified' : 'Exposure open'}</span></span>
        <span class="agenda-val">${fmt.b(e.exposure.ev / 1000, 2)}<small>EV at risk</small></span>
        <span class="row-arrow">${icon('chevronRight', 15)}</span>
      </button>`;
    }).join('');

    const oppRows = topOpps.map((o, i) => `
      <button class="opp-row" data-action="open-value-opp" data-opp="${o.id}">
        <span class="opp-rank">${String(i + 1).padStart(2, '0')}</span>
        <span class="opp-main"><span class="opp-title">${esc(o.title)}</span><span class="opp-meta">${esc(o.category)} · ${o.time} mo · ${o.feasibility}% feasible</span></span>
        <span class="opp-val">${fmt.m(o.riskAdjusted)}<small>annual EBITDA</small></span>
        <span class="row-arrow">${icon('chevronRight', 14)}</span>
      </button>`).join('');

    return `
    <div class="view command-view">
      ${secHead('FY2026 actuals · Board intelligence', 'Enterprise <em>Command Center</em>', 'One integrated view of value, risk and the decisions that move them.', `
        <button class="btn btn-ghost" data-action="open-briefing">${icon('file', 16)} Board briefing</button>
        <button class="btn btn-primary" data-action="go-scenario">${icon('sliders', 16)} Change the future ${icon('arrowRight', 15)}</button>`)}

      <section class="hero-card">
        <div class="hero-bg">${heroOrbitSvg()}</div>
        <div class="hero-copy">
          <div class="hero-kicker"><span class="live-dot"></span> The next move · model-derived</div>
          <h2 class="hero-title">${headline}</h2>
          <p class="hero-text">Meridian is a $48B, 42-plant enterprise. The twin connects demand, trade, 2,400 suppliers, manufacturing capacity and capital into one causal model — so you can see the second-order effects before you commit the first dollar.</p>
          <div class="hero-actions">
            <button class="btn btn-primary btn-lg" data-action="go-scenario">Explore the scenario studio ${icon('arrowRight', 16)}</button>
            <button class="btn btn-ghost btn-lg" data-action="set-view" data-view="twin">${icon('globe', 16)} Enter the living twin</button>
          </div>
          <div class="hero-tags"><span>Deterministic accounting</span><span>Probabilistic outlook</span><span>Synthetic data</span></div>
        </div>
        <div class="hero-right">
          <div class="hero-value-label">Enterprise value · baseline</div>
          <div class="hero-value">${fmt.b(base.ev, 1)}</div>
          <div class="hero-value-sub">Equity ${fmt.b(base.equity, 1)} · ${fmt.x(base.evMultiple, 1)} EBITDA</div>
          <div class="hero-chart">${dualSpark([
            { values: base.evPath, color: '#8fa6a0', dash: true },
            { values: opt.evPath, color: '#8de3c1' }
          ])}</div>
          <div class="hero-legend">
            <span><i style="background:#8fa6a0"></i>Baseline ${fmt.b(base.ev, 1)}</span>
            <span><i style="background:#8de3c1"></i>Optimized ${fmt.b(opt.ev, 1)}</span>
          </div>
          <div class="hero-delta-band">
            <div><span class="micro-label">Value opportunity</span><strong class="${uplift >= 0 ? 'pos' : 'neg'}">${fmt.bs(uplift, 1)}</strong></div>
            <div><span class="micro-label">vs. plan</span><strong>${fmt.pcts(uplift / base.ev, 1)}</strong></div>
            <div><span class="micro-label">By FY2031</span><strong>${fmt.b(opt.ev2031 - base.ev2031, 1)}</strong></div>
          </div>
        </div>
      </section>

      <div class="kpi-strip kpi-strip-6">
        ${kpi('Revenue · FY2026', fmt.b(48.0, 1), `<span class="pos">${fmt.pcts(history.ttmGrowth, 1)}</span> TTM · 6 divisions`, revSpark)}
        ${kpi('EBITDA · FY2026', fmt.b(7.2, 1), `<span class="muted">15.0% margin</span> · plan ${fmt.b(7.20, 2)}`, ebSpark)}
        ${kpi('Free cash flow', fmt.b(base.fcf, 2), `<span class="muted">22% of EBITDA</span> · capex ${fmt.b(4.0, 1)}`, fcfSpark)}
        ${kpi('ROIC', fmt.pct(base.roic, 1), `<span class="pos">+${fmt.bps(base.roic - 0.082)}</span> vs. 8.2% WACC`, roicSpark)}
        ${kpi('Enterprise value', fmt.b(base.ev, 1), `<span class="muted">${fmt.b(base.netDebt5, 1)} net debt FY31</span> · ${fmt.x(base.evMultiple, 1)}`, evSpark)}
        ${kpi('Unrealized value', fmt.b(val.riskAdjusted / 1000, 2), `<span class="muted">annual EBITDA · de-duplicated</span>`, valBar)}
      </div>

      <div class="quick-whatifs" aria-label="One-click sensitivities">
        <button class="whatif" data-action="quick-whatif" data-kind="tariff">
          <span class="whatif-kicker">If tariffs rise to 12%</span>
          <span class="whatif-value ${evTariff >= 0 ? 'pos' : 'neg'}">${fmt.bs(evTariff, 1)} EV</span>
          <span class="whatif-sub">${icon('arrowUpRight', 13)} test in studio</span>
        </button>
        <button class="whatif" data-action="quick-whatif" data-kind="demand">
          <span class="whatif-kicker">If demand growth adds 1pt</span>
          <span class="whatif-value ${evDemand >= 0 ? 'pos' : 'neg'}">${fmt.bs(evDemand, 1)} EV</span>
          <span class="whatif-sub">${icon('arrowUpRight', 13)} test in studio</span>
        </button>
        <button class="whatif" data-action="quick-whatif" data-kind="automation">
          <span class="whatif-kicker">If automation adds $0.6B/yr</span>
          <span class="whatif-value ${evAuto >= 0 ? 'pos' : 'neg'}">${fmt.bs(evAuto, 1)} EV</span>
          <span class="whatif-sub">${icon('arrowUpRight', 13)} test in studio</span>
        </button>
      </div>

      <div class="grid grid-command-main">
        <div class="card span-7">
          <div class="card-head">
            <div><div class="card-kicker">VALUE TRAJECTORY · FY2026–FY2031</div><h3>Enterprise value under three paths</h3></div>
            <div class="legend-inline"><span><i style="background:#8fa6a0"></i>Baseline</span><span><i style="background:#7fb2ff"></i>Executive</span><span><i style="background:#8de3c1"></i>Optimized</span></div>
          </div>
          ${trajectory}
          <div class="chart-foot">
            <span><strong>${fmt.b(opt.ev2031, 1)}</strong> optimized FY2031 value</span>
            <span>Terminal value at ${fmt.x(14, 0)} EBITDA · WACC 8.2%</span>
            <span>${uplift >= 0 ? 'Capital productivity is the largest lever' : 'Trade and demand shocks dominate'}</span>
          </div>
        </div>
        <div class="card span-5">
          <div class="card-head">
            <div><div class="card-kicker">BOARD AGENDA</div><h3>What needs a decision</h3></div>
            <button class="link-btn" data-action="set-view" data-view="disruption">Open event stream ${icon('arrowRight', 13)}</button>
          </div>
          <div class="agenda-list">${riskRows}</div>
          <div class="agenda-foot">${icon('shield', 14)} <span>Four exposures represent <strong>${fmt.b(risks.reduce((s, e) => s + e.exposure.ev, 0) / 1000, 1)}</strong> of EV at risk. HeartBeatAgents has a feasible intervention for each.</span></div>
        </div>
      </div>

      <div class="grid grid-command-lower">
        <div class="card span-4">
          <div class="card-head"><div><div class="card-kicker">PORTFOLIO ENGINE</div><h3>Six divisions, one balance sheet</h3></div><span class="card-tag">$48.0B</span></div>
          <div class="stack-bar">${divBar}</div>
          <div class="div-table-head"><span></span><span>Division</span><span>Revenue</span><span>Margin</span><span>Growth</span><span></span></div>
          <div class="div-list">${divRows}</div>
          <div class="card-foot-note">Energy Systems and Semiconductor Equipment drive ${Math.round((D.divisions.find(d => d.id === 'energy').growth * D.divisions.find(d => d.id === 'energy').rev + D.divisions.find(d => d.id === 'semi').growth * D.divisions.find(d => d.id === 'semi').rev) / (D.divisions.find(d => d.id === 'energy').rev + D.divisions.find(d => d.id === 'semi').rev) * 100)}% of baseline growth.</div>
        </div>

        <div class="card span-4">
          <div class="card-head">
            <div><div class="card-kicker">UNREALIZED VALUE</div><h3>Where the next $1.7B hides</h3></div>
            <button class="link-btn" data-action="set-view" data-view="value">All initiatives ${icon('arrowRight', 13)}</button>
          </div>
          <div class="opp-total"><div><span class="micro-label">Risk-adjusted annual EBITDA</span><strong>${fmt.b(val.riskAdjusted / 1000, 2)}</strong></div><div class="opp-total-side">${val.selectedCount} initiatives<br><span>${fmt.b(val.overlapDed / 1000, 2)} overlap removed</span></div></div>
          <div class="opp-list">${oppRows}</div>
          <div class="card-foot-note">Ranked by contribution, feasibility and time-to-value. Overlaps are removed before totals are added to the plan.</div>
        </div>

        <div class="card span-4">
          <div class="card-head"><div><div class="card-kicker">RESILIENCE PULSE</div><h3>How much shock can the system absorb?</h3></div><span class="card-tag">${base.maxUtilization > .92 ? 'Capacity tight' : 'Capacity balanced'}</span></div>
          <div class="resilience-top">
            <div class="gauge-wrap">${C.gauge(base.resilience, { sub: 'resilience index' })}</div>
            <div class="resilience-copy">
              <p>Baseline resilience is <strong>${Math.round(base.resilience)}/100</strong>. The network can absorb a single-region shock, but two concurrent chokepoints would breach margin guidance.</p>
              <div class="resilience-tags"><span class="pill pill-gold">5 single-source</span><span class="pill pill-blue">3 chokepoints</span></div>
            </div>
          </div>
          <div class="res-grid">
            ${UI.stat('Capacity headroom', fmt.pct(base.capacityHeadroom5, 1), `FY2031 · ${fmt.pct(base.utilization5, 1)} utilized`)}
            ${UI.stat('Critical suppliers', '5', `of 20 strategic · 2,400 total`)}
            ${UI.stat('Expected disruption loss', fmt.m(1000 * 0.32 * (1 - .5 * state.scenario.diversification / 100) * (1 - .28 * state.scenario.footprint / 100) * (1 - .12 * Math.min(1, state.scenario.automation / 0.8))), 'baseline $320M · lower is better')}
            ${UI.stat('Net leverage', fmt.x(base.leverage5, 2), 'FY2031 · covenant 2.5x')}
          </div>
          <button class="btn btn-ghost btn-sm btn-wide" data-action="set-view" data-view="twin">${icon('globe', 15)} Inspect the network</button>
        </div>
      </div>

      ${methodNote('Synthetic enterprise. FY2026 figures are modeled actuals; FY2027–31 are deterministic projections from the same reconciled engine used in every view. Enterprise value = PV of FY2027–31 FCFF plus terminal value at 14.0× FY2031 EBITDA, discounted at 8.2%. Hover or open the methodology in the board briefing for formulas.')}
    </div>`;
  };

  function heroOrbitSvg() {
    const dots = [
      [66, 118, '#7fddc2'], [124, 68, '#7fb2ff'], [186, 100, '#e8bb72'], [290, 66, '#ff917e'],
      [342, 130, '#b9a3ff'], [280, 210, '#a7d86d'], [196, 238, '#7fddc2'], [104, 200, '#e8bb72']
    ];
    return `<svg viewBox="0 0 420 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><radialGradient id="orbGlow"><stop offset="0" stop-color="#1b4a3f" stop-opacity=".55"/><stop offset="1" stop-color="#07120f" stop-opacity="0"/></radialGradient></defs>
      <circle cx="220" cy="150" r="155" fill="url(#orbGlow)"/>
      <ellipse cx="220" cy="150" rx="176" ry="82" fill="none" stroke="rgba(141,227,193,.16)" stroke-width="1" transform="rotate(-18 220 150)"/>
      <ellipse cx="220" cy="150" rx="136" ry="62" fill="none" stroke="rgba(141,227,193,.12)" stroke-width="1" transform="rotate(28 220 150)"/>
      <ellipse cx="220" cy="150" rx="86" ry="124" fill="none" stroke="rgba(232,187,114,.12)" stroke-width="1"/>
      <path d="M66 118 Q150 36 290 66 T342 130" fill="none" stroke="rgba(141,227,193,.28)" stroke-width="1.1" stroke-dasharray="3 6"/>
      <path d="M124 68 Q230 140 280 210 T196 238" fill="none" stroke="rgba(232,187,114,.22)" stroke-width="1.1" stroke-dasharray="3 6"/>
      ${dots.map(([x, y, c], i) => `<g><circle cx="${x}" cy="${y}" r="${i % 3 === 0 ? 8 : 5}" fill="${c}" opacity=".16"/><circle cx="${x}" cy="${y}" r="${i % 3 === 0 ? 3 : 2.2}" fill="${c}"/></g>`).join('')}
    </svg>`;
  }

  /* ======================================================================
     LIVING ENTERPRISE TWIN
     ====================================================================== */
  function proj(lat, lon) { return [(lon + 180) / 360 * 1000, (90 - lat) / 180 * 500]; }

  let _mapPositions = null;
  function mapPositions() {
    if (_mapPositions) return _mapPositions;
    const items = []
      .concat(D.facilities.map(f => ({ id: f.id, lat: f.lat, lon: f.lon, kind: 'F', r: 4.2 + Math.sqrt(f.revenue) * 3.1 })))
      .concat(D.suppliers.map(s => ({ id: s.id, lat: s.lat, lon: s.lon, kind: 'S', r: 3.8 + Math.sqrt(s.spend / 100) * 1.05 })))
      .concat(D.markets.map(m => ({ id: m.id, lat: m.lat, lon: m.lon, kind: 'M', r: 5 + Math.sqrt(m.rev) * 1.45 })));
    const pos = items.map(it => { const p = proj(it.lat, it.lon); return Object.assign({}, it, { x0: p[0], y0: p[1], x: p[0], y: p[1] }); });
    for (let iter = 0; iter < 160; iter++) {
      for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) {
        const a = pos[i], b = pos[j];
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01;
        const minD = a.r + b.r + 5;
        if (d < minD) {
          const push = (minD - d) * 0.5 * 0.55, ux = dx / d, uy = dy / d;
          a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push;
        }
      }
      pos.forEach(p => {
        p.x += (p.x0 - p.x) * 0.04; p.y += (p.y0 - p.y) * 0.04;
        p.x = Math.max(12, Math.min(988, p.x)); p.y = Math.max(12, Math.min(488, p.y));
      });
    }
    _mapPositions = {};
    pos.forEach(p => { _mapPositions[p.id] = [p.x, p.y]; });
    return _mapPositions;
  }
  function offsetNode(id, xy) { const p = mapPositions()[id]; return p || xy; }
  function dist2(a, b) { const dlat = a.lat - b.lat, dlon = (a.lon - b.lon) * Math.cos((a.lat + b.lat) / 2 * Math.PI / 180); return dlat * dlat + dlon * dlon; }
  function nearestMarkets(node, n = 3) { return D.markets.slice().sort((a, b) => dist2(node, a) - dist2(node, b)).slice(0, n); }
  function nearestFacilities(market, n = 4) { return D.facilities.slice().sort((a, b) => dist2(a, market) - dist2(b, market)).slice(0, n); }
  function nodeTitle(node) {
    if (node.id[0] === 'F') return { type: 'Manufacturing facility', name: node.name, sub: `${node.city} · ${node.country}` };
    if (node.id[0] === 'S') return { type: 'Strategic supplier', name: node.name, sub: `${node.city} · ${node.country}` };
    return { type: 'End market', name: node.name, sub: `${D.facilities.length} plants · 38-country network` };
  }

  Views.twin = function (ctx) {
    const { state, base } = ctx;
    const map = state.twin;
    const zoom = map.zoom || 1;
    const selected = map.selected ? (D.facilityMap[map.selected] || D.supplierMap[map.selected] || D.marketMap[map.selected]) : null;
    const selectedType = selected ? (selected.id[0] === 'F' ? 'facility' : selected.id[0] === 'S' ? 'supplier' : 'market') : null;

    const layerBtns = [['all', 'Network'], ['facilities', 'Facilities'], ['suppliers', 'Suppliers'], ['markets', 'Markets'], ['financial', 'Financial']].map(([v, l]) =>
      `<button class="seg-btn ${map.layer === v ? 'active' : ''}" data-action="twin-layer" data-layer="${v}">${l}</button>`).join('');
    const divChips = `<button class="chip-btn ${map.division === 'all' ? 'active' : ''}" data-action="twin-division" data-div="all">All divisions</button>` +
      D.divisions.map(d => `<button class="chip-btn ${map.division === d.id ? 'active' : ''}" data-action="twin-division" data-div="${d.id}"><i style="background:${d.color}"></i>${esc(d.short)}</button>`).join('');

    const mapHtml = buildMapSvg(state, base);

    return `
    <div class="view twin-view">
      ${secHead('Living Enterprise Twin · 42 facilities · 38 countries', 'The enterprise, <em>alive</em>', 'Every plant, supplier, market and flow is a node in one dependency graph. Select any node to reveal its strategic importance and downstream exposure.', `
        <button class="btn btn-ghost" data-action="twin-reset">${icon('refresh', 15)} Reset view</button>
        <button class="btn btn-primary" data-action="go-scenario">${icon('bolt', 15)} Stress-test a node</button>`)}

      <div class="twin-stats">
        <div><span class="micro-label">Facilities</span><strong>42</strong><small>in 38 countries</small></div>
        <div><span class="micro-label">Annual revenue capacity</span><strong>$56.8B</strong><small>84.5% utilized</small></div>
        <div><span class="micro-label">Direct suppliers</span><strong>2,400</strong><small>$5.8B strategic spend mapped</small></div>
        <div><span class="micro-label">Single-source chokepoints</span><strong class="warn">5</strong><small>2 in Taiwan / China</small></div>
        <div><span class="micro-label">Cross-border flows</span><strong>1,840</strong><small>modeled trade lanes</small></div>
      </div>

      <div class="twin-layout">
        <div class="card twin-map-card">
          <div class="twin-toolbar">
            <div class="seg-control">${layerBtns}</div>
            <div class="twin-filter-label">Filter <span>${map.division === 'all' ? 'all divisions' : D.divisionMap[map.division].name}</span></div>
            <div class="twin-zoom">
              <button class="icon-btn" data-action="twin-zoom" data-dir="out" aria-label="Zoom out">${icon('minus', 15)}</button>
              <span>${Math.round(zoom * 100)}%</span>
              <button class="icon-btn" data-action="twin-zoom" data-dir="in" aria-label="Zoom in">${icon('plus', 15)}</button>
            </div>
          </div>
          <div class="twin-chip-row">${divChips}</div>
          <div class="twin-map-wrap" id="twin-map-wrap">
            <div class="map-scanline"></div>
            ${mapHtml}
            ${map.layer === 'financial' ? '<div class="map-mode-badge">FINANCIAL DEPENDENCY VIEW · EBITDA FLOWS TO MARKETS</div>' : ''}
            <div class="map-tip" id="map-tip"></div>
            <div class="map-legend">
              <span><i class="lg-dot" style="background:#8de3c1"></i>Facility</span>
              <span><i class="lg-diamond" style="background:#ff917e"></i>Single-source supplier</span>
              <span><i class="lg-diamond" style="background:#e8bb72"></i>Dual / service supplier</span>
              <span><i class="lg-ring"></i>Market</span>
              <span><i class="lg-line"></i>Trade / supply flow</span>
            </div>
            <div class="map-hint">${icon('info', 13)} Scroll to explore regions · click a node to trace exposure</div>
          </div>
        </div>
        <aside class="card twin-side" id="twin-side">
          ${renderTwinSide(selected, selectedType, base, state)}
        </aside>
      </div>

      <div class="grid grid-3 twin-insights">
        <div class="card insight-card">
          <div class="insight-icon coral">${icon('cpu', 19)}</div>
          <div class="card-kicker">CHOKEPOINT 01 · TAIWAN</div>
          <h3>Hsinchu advanced packaging</h3>
          <p>F31 carries 93% utilization and supplies three semiconductor product families. A four-week outage puts <strong>${fmt.m(D.facilityMap.F31.revenue * 4 / 52 * 1000)}</strong> of revenue at risk and cascades into Aerospace and Energy Systems.</p>
          <button class="link-btn" data-action="twin-select" data-node="F31">Trace node ${icon('arrowRight', 13)}</button>
        </div>
        <div class="card insight-card">
          <div class="insight-icon gold">${icon('bolt', 19)}</div>
          <div class="card-kicker">CHOKEPOINT 02 · NETHERLANDS</div>
          <h3>Arnhem grid transformers</h3>
          <p>F16 sits on the European grid bottleneck. Demand from data centers and utilities is pulling forward orders while lead times stretch to 48 months. Energy cost is the second-order exposure.</p>
          <button class="link-btn" data-action="twin-select" data-node="F16">Trace node ${icon('arrowRight', 13)}</button>
        </div>
        <div class="card insight-card">
          <div class="insight-icon blue">${icon('layers', 19)}</div>
          <div class="card-kicker">CHOKEPOINT 03 · CHINA</div>
          <h3>Rare-earth magnet dependency</h3>
          <p>Helix Rare Earths is the only qualified source for heavy rare-earth magnets used at four plants. Diversification is underway but qualification takes 14–18 months; current exposure is <strong>${fmt.m(480)}</strong> spend.</p>
          <button class="link-btn" data-action="twin-select" data-node="S01">Trace node ${icon('arrowRight', 13)}</button>
        </div>
      </div>
      ${methodNote('Node economics are synthetic and deterministic. Facility revenue is allocated from division totals; capacity = revenue ÷ utilization. Supplier flows represent the 20 largest strategic relationships of 2,400 total suppliers. Arcs depict primary supply and go-to-market lanes, not every shipment.')}
    </div>`;
  };

  function buildMapSvg(state, base) {
    const map = state.twin;
    const zoom = map.zoom || 1;
    const divFilter = map.division;
    const layer = map.layer;
    const facilities = D.facilities.filter(f => divFilter === 'all' || f.div === divFilter);
    const facIds = new Set(facilities.map(f => f.id));
    const showFac = layer === 'all' || layer === 'facilities' || layer === 'financial';
    const showSup = layer === 'all' || layer === 'suppliers';
    const showMkt = layer === 'all' || layer === 'markets' || layer === 'financial';
    const showFlows = layer === 'all' || layer === 'suppliers' || layer === 'markets' || layer === 'financial';

    let flows = '';
    if (showFlows) {
      // Supplier -> facility flows
      if (layer === 'all' || layer === 'suppliers') {
        const sups = D.suppliers.filter(s => s.tier !== 'service').slice(0, 12);
        sups.forEach((s, i) => {
          const f = D.facilityMap[s.facilities[0]];
          if (!f || !facIds.has(f.id)) return;
          const [x1, y1] = offsetNode(s.id, proj(s.lat, s.lon)), [x2, y2] = offsetNode(f.id, proj(f.lat, f.lon));
          const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 - 22 - (i % 3) * 8;
          flows += `<path d="M${x1.toFixed(1)},${y1.toFixed(1)} Q${mx.toFixed(1)},${my.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}" class="flow-line ${s.single ? 'flow-risk' : ''}" style="animation-delay:${(i * .35).toFixed(2)}s"/>`;
        });
      }
      // Facility -> nearest market flows
      if (layer === 'all' || layer === 'markets' || layer === 'financial') {
        facilities.slice().sort((a, b) => b.revenue - a.revenue).slice(0, layer === 'financial' ? 28 : 18).forEach((f, i) => {
          const m = nearestMarkets(f, 1)[0];
          const [x1, y1] = offsetNode(f.id, proj(f.lat, f.lon)), [x2, y2] = proj(m.lat, m.lon);
          const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + 18;
          const color = D.divisionMap[f.div].color;
          flows += `<path d="M${x1.toFixed(1)},${y1.toFixed(1)} Q${mx.toFixed(1)},${my.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}" class="flow-line flow-market ${layer === 'financial' ? 'flow-fin' : ''}" stroke="${layer === 'financial' ? '#e8bb72' : color}" style="animation-delay:${(i * .28 + .4).toFixed(2)}s"/>`;
        });
      }
    }

    let nodes = '', supNodes = '';
    // markets
    if (showMkt) {
      D.markets.forEach(m => {
        const [x, y] = offsetNode(m.id, proj(m.lat, m.lon));
        const r = 5 + Math.sqrt(m.rev) * 1.45;
        const sel = map.selected === m.id;
        nodes += `<g class="map-node map-market ${sel ? 'selected' : ''}" data-action="twin-select" data-node="${m.id}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
          <circle r="${(r + 5).toFixed(1)}" fill="rgba(232,187,114,.06)" stroke="rgba(232,187,114,.22)"/>
          <circle r="${r.toFixed(1)}" fill="rgba(8,21,18,.55)" stroke="rgba(232,187,114,.72)" stroke-width="1.3"/>
          <circle r="2" fill="#e8bb72"/>
          ${sel ? `<circle r="${(r + 10).toFixed(1)}" fill="none" stroke="#f6e7c8" stroke-width="1.2" stroke-dasharray="3 4" class="node-select"/>` : ''}
          <text y="${(r + 14).toFixed(1)}" text-anchor="middle" class="map-label market-label">${esc(m.name)}</text>
        </g>`;
      });
    }
    // suppliers
    if (showSup) {
      D.suppliers.forEach((s, i) => {
        if (s.tier === 'service' && layer !== 'all' && layer !== 'suppliers') return;
        const [x, y] = offsetNode(s.id, proj(s.lat, s.lon));
        const r = 3.8 + Math.sqrt(s.spend / 100) * 1.05;
        const color = s.single ? '#ff917e' : '#e8bb72';
        const sel = map.selected === s.id;
        supNodes += `<g class="map-node map-supplier ${sel ? 'selected' : ''}" data-action="twin-select" data-node="${s.id}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
          <rect x="${(-r).toFixed(1)}" y="${(-r).toFixed(1)}" width="${(r * 2).toFixed(1)}" height="${(r * 2).toFixed(1)}" rx="1.2" transform="rotate(45)" fill="${color}" fill-opacity="${s.single ? .9 : .72}" stroke="#081512" stroke-width="1"/>
          ${s.risk >= 65 || s.single ? `<circle r="${(r + 5).toFixed(1)}" fill="none" stroke="${color}" stroke-opacity=".4" stroke-width="1" stroke-dasharray="2 3"/>` : ''}
          ${sel ? `<circle r="${(r + 9).toFixed(1)}" fill="none" stroke="#f6e7c8" stroke-width="1.2" stroke-dasharray="3 4" class="node-select"/>` : ''}
        </g>`;
      });
    }
    // facilities
    if (showFac) {
      facilities.forEach(f => {
        const [x, y] = offsetNode(f.id, proj(f.lat, f.lon));
        const r = 4.2 + Math.sqrt(f.revenue) * 3.1;
        const color = D.divisionMap[f.div].color;
        const sel = map.selected === f.id;
        const highRisk = f.risk >= 65;
        nodes += `<g class="map-node map-facility ${sel ? 'selected' : ''}" data-action="twin-select" data-node="${f.id}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
          <circle r="${(r + 6).toFixed(1)}" fill="${color}" opacity=".08"/>
          ${highRisk ? `<circle r="${(r + 4.5).toFixed(1)}" fill="none" stroke="#ff917e" stroke-opacity=".55" stroke-width="1.1" class="risk-ring"/>` : ''}
          <circle r="${r.toFixed(1)}" fill="${color}" fill-opacity=".88" stroke="#06110e" stroke-width="1.3"/>
          <circle r="${Math.max(1.2, r * .22).toFixed(1)}" fill="#06110e" opacity=".65"/>
          ${sel ? `<circle r="${(r + 9).toFixed(1)}" fill="none" stroke="#f6e7c8" stroke-width="1.3" stroke-dasharray="3 4" class="node-select"/>` : ''}
          ${sel || (divFilter !== 'all') ? `<text y="${(r + 13).toFixed(1)}" text-anchor="middle" class="map-label facility-label">${esc(f.city.split(',')[0])}</text>` : ''}
        </g>`;
      });
    }

    nodes += supNodes;
    return `<svg id="twin-map" class="twin-map" viewBox="0 0 1000 500" role="img" aria-label="Interactive enterprise network map">
      <defs>
        <radialGradient id="mapVignette" cx="50%" cy="50%" r="70%"><stop offset="0" stop-color="#102d27" stop-opacity=".28"/><stop offset="1" stop-color="#040b09" stop-opacity=".62"/></radialGradient>
        <clipPath id="mapClip"><rect x="0" y="0" width="1000" height="500"/></clipPath>
      </defs>
      <rect width="1000" height="500" fill="#071411"/>
      <g clip-path="url(#mapClip)">
        <g id="map-viewport" transform="translate(500 250) scale(${zoom}) translate(-500 -250)">
          <g opacity=".55">${window.WORLD_PATH}</g>
          <g class="map-grid">${Array.from({ length: 19 }, (_, i) => `<line x1="${i * 55.5}" y1="0" x2="${i * 55.5}" y2="500"/>`).join('')}${Array.from({ length: 10 }, (_, i) => `<line x1="0" y1="${i * 55.5}" x2="1000" y2="${i * 55.5}"/>`).join('')}</g>
          <g class="region-labels"><text x="190" y="150">NORTH AMERICA</text><text x="520" y="142">EUROPE</text><text x="780" y="222">EAST ASIA</text><text x="560" y="330">MIDDLE EAST</text><text x="330" y="368">LATIN AMERICA</text></g>
          <g class="map-flows">${flows}</g>
          <g class="map-nodes">${nodes}</g>
        </g>
      </g>
      <rect width="1000" height="500" fill="url(#mapVignette)" pointer-events="none"/>
    </svg>`;
  }

  function renderTwinSide(node, type, base, state) {
    if (!node) {
      const defaults = ['F31', 'S02', 'F16', 'S01', 'F08'];
      const rows = defaults.map(id => {
        const n = D.facilityMap[id] || D.supplierMap[id];
        const meta = id[0] === 'F' ? `${D.divisionMap[n.div].short} · ${n.city}` : `Supplier · ${n.commodity}`;
        return `<button class="side-node-row" data-action="twin-select" data-node="${id}"><span>${esc(n.name)}</span><small>${esc(meta)}</small>${icon('chevronRight', 14)}</button>`;
      }).join('');
      return `<div class="side-head"><div class="card-kicker">NETWORK HEALTH</div><h3>Select a node to trace its exposure</h3><p>Click any facility, supplier or market on the map. The twin will show strategic importance, downstream revenue at risk and the dependency chain behind it.</p></div>
        <div class="side-section"><div class="side-section-title">Most critical nodes</div><div class="side-node-list">${rows}</div></div>
        <div class="side-metrics side-metrics-2">
          ${UI.stat('Network resilience', Math.round(base.resilience) + '/100', 'vs. 70 target')}
          ${UI.stat('Critical single-source', '5', 'strategic suppliers')}
          ${UI.stat('Facility utilization', '84.5%', 'weighted average')}
          ${UI.stat('Co-located risk', '3', 'nodes in one region')}
        </div>
        <div class="side-callout">${icon('shield', 14)}<span><strong>Three structural chokepoints</strong> account for 61% of modeled supplier concentration: Taiwan advanced packaging, Dutch transformer test capacity and Chinese rare-earth magnets.</span></div>`;
    }

    if (type === 'facility') {
      const f = node, div = D.divisionMap[f.div];
      const sups = D.suppliers.filter(s => s.facilities.includes(f.id));
      const mkts = nearestMarkets(f, 3);
      const score = Math.round(Math.min(100, 36 + f.revenue * 9 + f.single * 3 + (f.risk > 60 ? 8 : 0)));
      const rev4 = f.revenue * 4 / 52; // 4-week outage
      const eb4 = rev4 * div.margin;
      const status = f.risk >= 65 ? 'Elevated' : f.risk >= 50 ? 'Watch' : 'Stable';
      return `
        <div class="side-head">
          <div class="side-type"><span class="dot" style="background:${div.color}"></span>${esc(div.name)} · ${esc(f.type)}</div>
          <h3>${esc(f.name)}</h3>
          <div class="side-loc">${icon('pin', 13)} ${esc(f.city)}, ${esc(f.country)} <span class="pill pill-${status === 'Elevated' ? 'coral' : status === 'Watch' ? 'gold' : 'mint'}">${status}</span></div>
        </div>
        <div class="importance-block">
          <div class="importance-top"><span>Strategic importance</span><strong>${score}<small>/100</small></strong></div>
          ${UI.bar(score, 'linear-gradient(90deg,#e8bb72,#8de3c1)')}
        </div>
        <div class="exposure-block">
          <div class="micro-label">4-week outage exposure</div>
          <div class="exposure-big">${fmt.m(rev4 * 1000)} <span>revenue</span></div>
          <div class="exposure-sub">${fmt.m(eb4 * 1000)} EBITDA at risk · ${f.workforce.toLocaleString()} employees</div>
        </div>
        <div class="side-metrics side-metrics-2">
          ${UI.stat('Revenue capacity', fmt.b(f.revenue, 1), `${fmt.pct(f.util, 0)} utilized`)}
          ${UI.stat('Plant EBITDA', fmt.m(f.ebitda * 1000), `${fmt.pct(div.margin, 1)} margin`)}
          ${UI.stat('Workforce', f.workforce.toLocaleString(), 'direct + on-site')}
          ${UI.stat('Lead time', f.lead + ' days', 'to primary market')}
        </div>
        <div class="side-section">
          <div class="side-section-title">Dependency chain</div>
          <div class="chain">
            <div class="chain-node"><small>SUPPLIERS</small><strong>${sups.length || 0} strategic</strong></div>
            <span class="chain-arrow">${icon('chevronRight', 14)}</span>
            <div class="chain-node active"><small>PLANT</small><strong>${esc(f.city.split(',')[0])}</strong></div>
            <span class="chain-arrow">${icon('chevronRight', 14)}</span>
            <div class="chain-node"><small>DIVISION</small><strong>${fmt.b(div.rev, 1)}</strong></div>
            <span class="chain-arrow">${icon('chevronRight', 14)}</span>
            <div class="chain-node"><small>MARKETS</small><strong>${esc(mkts[0].name)}</strong></div>
          </div>
        </div>
        <div class="side-section">
          <div class="side-section-title">Direct dependencies</div>
          <div class="dep-chips">${sups.length ? sups.map(s => `<button class="dep-chip ${s.single ? 'risk' : ''}" data-action="twin-select" data-node="${s.id}">${esc(s.name)}${s.single ? ' · sole' : ''}</button>`).join('') : '<span class="muted">No strategic supplier mapped</span>'}</div>
          <div class="dep-chips">${mkts.map(m => `<button class="dep-chip" data-action="twin-select" data-node="${m.id}">${esc(m.name)}</button>`).join('')}</div>
        </div>
        <div class="side-callout">${icon('pulse', 14)}<span>${esc(f.note)}</span></div>
        <div class="side-actions">
          <button class="btn btn-ghost btn-sm" data-action="stress-node" data-node="${f.id}">${icon('bolt', 14)} Stress-test</button>
          <button class="btn btn-ghost btn-sm" data-action="open-twin-division" data-div="${f.div}">Division view ${icon('arrowRight', 13)}</button>
        </div>`;
    }

    if (type === 'supplier') {
      const s = node;
      const facs = s.facilities.map(id => D.facilityMap[id]).filter(Boolean);
      const depShare = s.single ? 0.22 : 0.08;
      const revDep = facs.reduce((a, f) => a + f.revenue * depShare, 0);
      const ebDep = facs.reduce((a, f) => a + f.revenue * depShare * D.divisionMap[f.div].margin, 0);
      const score = Math.round(Math.min(100, 32 + s.risk * 0.5 + (s.single ? 18 : 0) + s.spend / 28));
      const mkts = nearestMarkets(facs[0] || D.facilities[0], 3);
      return `
        <div class="side-head">
          <div class="side-type"><span class="dot" style="background:${s.single ? '#ff917e' : '#e8bb72'}"></span>${s.single ? 'Single-source strategic supplier' : 'Strategic supplier'} · Tier ${esc(s.tier)}</div>
          <h3>${esc(s.name)}</h3>
          <div class="side-loc">${icon('pin', 13)} ${esc(s.city)}, ${esc(s.country)} <span class="pill pill-${s.single ? 'coral' : 'gold'}">${s.single ? 'Sole source' : 'Dual qualified'}</span></div>
        </div>
        <div class="importance-block">
          <div class="importance-top"><span>Strategic importance</span><strong>${score}<small>/100</small></strong></div>
          ${UI.bar(score, 'linear-gradient(90deg,#e8bb72,#ff917e)')}
        </div>
        <div class="exposure-block">
          <div class="micro-label">Annual revenue dependent on this supplier</div>
          <div class="exposure-big">${fmt.b(revDep, 2)}</div>
          <div class="exposure-sub">${fmt.m(ebDep * 1000)} EBITDA · ${facs.length} facilities · ${esc(s.commodity)}</div>
        </div>
        <div class="side-metrics side-metrics-2">
          ${UI.stat('Direct spend', fmt.m(s.spend), 'annual')}
          ${UI.stat('Supplier risk', s.risk + '/100', 'financial + continuity')}
          ${UI.stat('Plants supplied', facs.length, 'across ' + new Set(facs.map(f => f.div)).size + ' divisions')}
          ${UI.stat('Qualification', s.single ? 'Sole source' : 'Dual', s.single ? '14–18 mo to alternate' : 'Second source active')}
        </div>
        <div class="side-section">
          <div class="side-section-title">Dependency chain</div>
          <div class="chain">
            <div class="chain-node active"><small>SUPPLIER</small><strong>${esc(s.city)}</strong></div>
            <span class="chain-arrow">${icon('chevronRight', 14)}</span>
            <div class="chain-node"><small>PLANTS</small><strong>${facs.length} sites</strong></div>
            <span class="chain-arrow">${icon('chevronRight', 14)}</span>
            <div class="chain-node"><small>DIVISIONS</small><strong>${new Set(facs.map(f => f.div)).size}</strong></div>
            <span class="chain-arrow">${icon('chevronRight', 14)}</span>
            <div class="chain-node"><small>MARKETS</small><strong>${esc(mkts[0].name)}</strong></div>
          </div>
        </div>
        <div class="side-section">
          <div class="side-section-title">Supplied facilities</div>
          <div class="dep-chips">${facs.map(f => `<button class="dep-chip" data-action="twin-select" data-node="${f.id}"><i style="background:${D.divisionMap[f.div].color}"></i>${esc(f.city.split(',')[0])}</button>`).join('')}</div>
        </div>
        <div class="side-callout">${icon('info', 14)}<span>${esc(s.note)}</span></div>
        <div class="side-actions">
          <button class="btn btn-ghost btn-sm" data-action="stress-node" data-node="${s.id}">${icon('bolt', 14)} Stress-test</button>
          <button class="btn btn-ghost btn-sm" data-action="twin-clear">Clear selection</button>
        </div>`;
    }

    const m = node;
    const facs = nearestFacilities(m, 5);
    const score = Math.round(Math.min(100, 34 + m.rev * 3 + m.risk * 0.22));
    return `
      <div class="side-head">
        <div class="side-type"><span class="dot" style="background:#e8bb72"></span>End market · ${fmt.pct(m.growth, 1)} baseline growth</div>
        <h3>${esc(m.name)}</h3>
        <div class="side-loc">${icon('pin', 13)} Demand node <span class="pill pill-${m.risk >= 55 ? 'gold' : 'mint'}">${m.risk >= 55 ? 'Watch' : 'Stable'}</span></div>
      </div>
      <div class="importance-block">
        <div class="importance-top"><span>Strategic importance</span><strong>${score}<small>/100</small></strong></div>
        ${UI.bar(score, 'linear-gradient(90deg,#e8bb72,#8de3c1)')}
      </div>
      <div class="exposure-block">
        <div class="micro-label">Annual revenue exposed to this market</div>
        <div class="exposure-big">${fmt.b(m.rev, 1)}</div>
        <div class="exposure-sub">${fmt.pct(m.rev / 48, 1)} of enterprise revenue · ${fmt.pct(m.growth, 1)} baseline growth</div>
      </div>
      <div class="side-metrics side-metrics-2">
        ${UI.stat('Revenue', fmt.b(m.rev, 1), 'FY2026')}
        ${UI.stat('Effective tariff', fmt.pct(m.tariff, 1), 'weighted average')}
        ${UI.stat('Market risk', m.risk + '/100', 'policy + macro')}
        ${UI.stat('Nearest plants', facs.length, 'within primary lane')}
      </div>
      <div class="side-section">
        <div class="side-section-title">Primary supplying facilities</div>
        <div class="dep-chips">${facs.map(f => `<button class="dep-chip" data-action="twin-select" data-node="${f.id}"><i style="background:${D.divisionMap[f.div].color}"></i>${esc(f.city.split(',')[0])}</button>`).join('')}</div>
      </div>
      <div class="side-callout">${icon('info', 14)}<span>${esc(m.note)}</span></div>
      <div class="side-actions"><button class="btn btn-ghost btn-sm" data-action="twin-clear">Clear selection</button></div>`;
  }

  /* ======================================================================
     FUTURE INTELLIGENCE
     ====================================================================== */
  Views.future = function (ctx) {
    const { state, exec, history } = ctx;
    const metric = state.future.metric || 'revenue';
    const mc = ctx.mc; // monte carlo for current scenario
    const monthly = ctx.monthly; // monthly forecast for current scenario

    const metricMeta = {
      revenue: { label: 'Revenue', yFmt: v => '$' + v.toFixed(0) + 'B', histKey: 'revenue' },
      ebitda: { label: 'EBITDA', yFmt: v => '$' + v.toFixed(1) + 'B', histKey: 'ebitda' },
      fcf: { label: 'Free cash flow', yFmt: v => '$' + v.toFixed(1) + 'B', histKey: 'fcf' }
    }[metric];

    const histSeries = history.months.map(m => ({ value: m[metricMeta.histKey] }));
    const forecastSeries = monthly.months.map(m => {
      const q = m[metric];
      return { p10: q.p10, p50: q.p50, p90: q.p90, case: q.case, base: q.base };
    });

    // capacity inflection
    let capYear = null;
    exec.years.forEach(y => { if (capYear == null && y.utilization >= 0.91) capYear = y.year; });
    const capMarkers = [];
    if (capYear) {
      capMarkers.push({ index: 36 + (capYear - 2027) * 12 + 6, label: `Capacity >91% · ${capYear}`, y: null, color: '#e8bb72' });
    }
    const mcY5 = mc.years[4];
    const revQ = mcY5.revenue, ebQ = mcY5.ebitda;
    const capPct = (capYear ? `FY${capYear}` : 'Beyond FY31');
    const commodityPer10 = 0.10 * 8.2 * ((exec.years[0] ? exec.years[0].rev / exec.years[0].baseRev : 1)) * 0.70;
    const tariffPer5 = 0.05 * 13.5 * (1 - 0.55 * state.scenario.footprint / 100) * 0.65;

    // capacity chart
    const labels = ['FY26', 'FY27', 'FY28', 'FY29', 'FY30', 'FY31'];
    const capSeries = [57.5].concat(exec.years.map(y => y.capacity));
    const demSeries = [48.0].concat(exec.years.map(y => y.rev));
    const capChart = C.lineChart({
      labels, h: 236,
      series: [
        { name: 'Capacity', values: capSeries, color: '#e8bb72', width: 2.3 },
        { name: 'Demand', values: demSeries, color: '#8de3c1', area: true, width: 2.6 }
      ],
      yFormat: v => '$' + v.toFixed(0) + 'B', aria: 'Capacity versus demand'
    });

    const indRows = D.indicators.map(ind => `
      <div class="indicator-row">
        <div class="indicator-main"><span class="indicator-name">${esc(ind.name)}</span><span class="indicator-value">${esc(ind.value)}</span></div>
        <div class="indicator-bar-row">${UI.bar(ind.pct, ind.pct >= 65 ? '#e8bb72' : ind.pct <= 45 ? '#7fb2ff' : '#8de3c1')}<span class="indicator-signal ${ind.pct >= 65 ? 'warn' : ind.pct <= 45 ? 'cool' : ''}">${esc(ind.signal)}</span></div>
        <div class="indicator-note">${esc(ind.note)}</div>
      </div>`).join('');

    // inflection points
    const baseOpt = ctx.opt;
    const autopay = state.scenario.automation > 0.05 ? 'FY2028' : 'Not funded';
    const inflections = [
      { when: capYear ? 'FY' + capYear : 'FY2032+', prob: capYear ? 76 : 45, title: 'Capacity ceiling approaches', text: `Utilization crosses 91% at ${fmt.pct(exec.maxUtilization, 1)} peak. A 1pt demand surprise would require ${fmt.b(baseOpt.totalCapex ? 0.9 : 0.9, 1)} of added capacity or lost revenue.`, tone: 'gold' },
      { when: 'FY2028', prob: 68, title: 'Energy Systems crosses 16% of revenue', text: 'Grid, storage and power conversion outgrow the group; capital intensity and utility-cycle exposure rise with it.', tone: 'mint' },
      { when: autopay, prob: state.scenario.automation > .05 ? 72 : 22, title: 'Automation payback crossover', text: state.scenario.automation > .05 ? 'Cumulative automation savings exceed the depreciation and maintenance drag in year two.' : 'No incremental automation is funded in the current case; the base plan leaves 0.9pt of margin upside untouched.', tone: 'blue' },
      { when: 'Q1 2027', prob: 61, title: 'Trade-policy decision window', text: 'The 45-day tariff comment period closes before localization capex can be authorized for FY2028 delivery.', tone: 'coral' }
    ];
    const inflationHtml = inflections.map((it, i) => `
      <div class="inflection">
        <div class="inflection-when"><span class="inflection-dot ${it.tone}"></span>${esc(it.when)}<small>${it.prob}% probability</small></div>
        <div class="inflection-body"><strong>${esc(it.title)}</strong><p>${esc(it.text)}</p></div>
      </div>`).join('');

    // division outlook
    const demandDelta = (state.scenario.demand - 3.0) / 100;
    const divOutlook = D.divisions.map(d => {
      const g = d.growth + demandDelta;
      const rev31 = d.rev * Math.pow(1 + g, 5);
      const cagr = Math.pow(rev31 / d.rev, 1 / 5) - 1;
      return `<div class="outlook-row"><span class="dot" style="background:${d.color}"></span><span class="outlook-name">${esc(d.short)}</span><span class="outlook-bar">${UI.bar(clamp01((cagr - 0.015) / 0.075) * 100, d.color)}</span><strong>${fmt.b(rev31, 1)}</strong><small>${fmt.pcts(cagr, 1)}</small></div>`;
    }).join('');

    // sensitivity matrix
    const tariffs = [3, 8, 15, 22, 30], commodities = [80, 100, 120, 140, 160];
    const vals = tariffs.map(t => commodities.map(c => {
      const sc = Object.assign({}, state.scenario, { tariff: t, commodity: c });
      const r = E.runModel(sc);
      return r.years[1].ebitda; // FY2028
    }));
    const flat = vals.flat();
    const lo = Math.min(...flat), hi = Math.max(...flat);
    const heatRows = tariffs.map((t, ri) => `<div class="heat-row"><span class="heat-label">${t}%</span>${vals[ri].map((v, ci) => {
      const f = (v - lo) / (hi - lo || 1);
      const cur = Math.abs(t - state.scenario.tariff) < 2.6 && Math.abs(commodities[ci] - state.scenario.commodity) <= 10;
      const hue = f > .66 ? 'rgba(141,227,193,' + (0.12 + f * .34) + ')' : f > .33 ? 'rgba(232,187,114,' + (0.10 + f * .24) + ')' : 'rgba(255,133,120,' + (0.10 + (1 - f) * .26) + ')';
      return `<span class="heat-cell ${cur ? 'current' : ''}" style="background:${hue}">${v.toFixed(1)}</span>`;
    }).join('')}</div>`).join('');

    return `
    <div class="view future-view">
      ${secHead('Foresight · 60-month horizon · probabilistic', 'Future <em>Intelligence</em>', 'Where demand, capacity, cost and policy are heading — with probability ranges, leading indicators and the inflection points that should change decisions now.', `
        <button class="btn btn-ghost" data-action="go-scenario">${icon('sliders', 15)} Adjust assumptions</button>
        <button class="btn btn-primary" data-action="open-briefing">${icon('file', 15)} Board briefing</button>`)}

      <div class="kpi-strip kpi-strip-4">
        ${kpi('FY2031 revenue · P50', fmt.b(revQ.p50, 1), `<span class="muted">P10–P90</span> ${fmt.b(revQ.p10, 1)} – ${fmt.b(revQ.p90, 1)}`, '', 'kpi-forecast')}
        ${kpi('FY2031 EBITDA · P50', fmt.b(ebQ.p50, 1), `<span class="muted">P10–P90</span> ${fmt.b(ebQ.p10, 1)} – ${fmt.b(ebQ.p90, 1)}`, '', 'kpi-forecast')}
        ${kpi('Capacity ceiling', capPct, `<span class="muted">FY2031 utilization</span> ${fmt.pct(exec.utilization5, 1)} · <span class="${exec.maxUtilization > .95 ? 'neg' : 'muted'}">limit 96%</span>`, '', 'kpi-forecast')}
        ${kpi('Commodity sensitivity', `±${fmt.b(commodityPer10, 2)}`, `EBITDA per ±10 index pts · tariff ±${fmt.m(tariffPer5 * 1000)} per 5pp`, '', 'kpi-forecast')}
      </div>

      <div class="grid grid-future-main">
        <div class="card span-8">
          <div class="card-head">
            <div><div class="card-kicker">PROBABILITY FORECAST · 36 MONTHS ACTUAL + 60 MONTHS PROJECTED</div><h3>${metricMeta.label} outlook with uncertainty range</h3></div>
            <div class="seg-control seg-small">
              ${['revenue', 'ebitda', 'fcf'].map(k => `<button class="seg-btn ${metric === k ? 'active' : ''}" data-action="future-metric" data-metric="${k}">${k === 'fcf' ? 'FCF' : k[0].toUpperCase() + k.slice(1)}</button>`).join('')}
            </div>
          </div>
          <div class="fan-legend">
            <span><i class="lg-line solid ivory"></i>Actual</span>
            <span><i class="lg-line solid mint"></i>Current case</span>
            <span><i class="lg-line dashed ivory"></i>Monte Carlo P50</span>
            <span><i class="lg-line dashed grey"></i>Base plan</span>
            <span><i class="lg-band"></i>P10–P90 range</span>
          </div>
          ${C.fanChart({ history: histSeries, forecast: forecastSeries, yFormat: metricMeta.yFmt, markers: capMarkers, aria: metricMeta.label + ' probability forecast' })}
          <div class="chart-foot">
            <span><strong>${fmt.b(exec.ev, 1)}</strong> case EV · P10–P90 ${fmt.b(mc.ev.p10, 1)}–${fmt.b(mc.ev.p90, 1)}</span>
            <span>${mc.ev.p50 >= exec.ev ? fmt.b(mc.ev.p50 - exec.ev, 1) + ' positive skew' : fmt.b(mc.ev.p50 - exec.ev, 1) + ' downside skew'}</span>
            <span>Monte Carlo · 320 paths · demand, tariff, commodity shocks</span>
          </div>
        </div>

        <div class="card span-4">
          <div class="card-head"><div><div class="card-kicker">CAPACITY VS. DEMAND</div><h3>Where the system runs out of room</h3></div><span class="card-tag">${capYear ? 'Ceiling FY' + capYear : 'Headroom'}</span></div>
          ${capChart}
          <div class="capacity-readout">
            <div><span class="micro-label">FY2031 headroom</span><strong>${fmt.b(exec.capacity5 - exec.revenue5, 1)}</strong></div>
            <div><span class="micro-label">Utilization</span><strong class="${exec.maxUtilization > .94 ? 'neg' : ''}">${fmt.pct(exec.utilization5, 1)}</strong></div>
            <div><span class="micro-label">Lost revenue</span><strong class="${exec.totalLostRevenue > .01 ? 'neg' : ''}">${fmt.b(exec.totalLostRevenue, 1)}</strong></div>
          </div>
          <div class="leading-title">Leading indicators <span>6 signals · synthetic</span></div>
          <div class="indicator-list">${indRows}</div>
        </div>
      </div>

      <div class="grid grid-future-lower">
        <div class="card span-4">
          <div class="card-head"><div><div class="card-kicker">INFLECTION POINTS</div><h3>What changes the trajectory</h3></div></div>
          <div class="inflection-list">${inflationHtml}</div>
        </div>
        <div class="card span-4">
          <div class="card-head"><div><div class="card-kicker">MARKET SHIFTS · DIVISION OUTLOOK FY2031</div><h3>Growth is concentrated</h3></div></div>
          <div class="outlook-list">${divOutlook}</div>
          <div class="chart-foot"><span>Demand CAGR before pricing actions. ${state.scenario.demand === 3.0 ? 'Plan demand 3.0%.' : 'Demand assumption ' + state.scenario.demand.toFixed(1) + '%.'}</span></div>
        </div>
        <div class="card span-4">
          <div class="card-head"><div><div class="card-kicker">SENSITIVITY MATRIX</div><h3>FY2028 EBITDA · tariff × commodity</h3></div><span class="card-tag">$B</span></div>
          <div class="heatmap">
            <div class="heat-row heat-head"><span class="heat-label">Tariff ↓ / Comm →</span>${commodities.map(c => `<span class="heat-col">${c}</span>`).join('')}</div>
            ${heatRows}
          </div>
          <div class="heat-legend"><span>Lower EBITDA</span>${UI.bar(100, 'linear-gradient(90deg,#ff8578,#e8bb72,#8de3c1)')}<span>Higher EBITDA</span></div>
          <div class="chart-foot"><span>Deterministic. Holds current investment levers constant. Current zone outlined.</span></div>
        </div>
      </div>

      ${methodNote('Probabilistic forecast: 320-path Monte Carlo around the current case, shocking demand (±0.8pt), tariff (±2.6pp) and commodity (±10.5 index pts) with a fixed seed. Deterministic statements are labeled; scenario assumptions are shown in the studio. Monthly paths are interpolated from annual quantiles using the historical seasonal profile and reconcile to annual totals.')}
    </div>`;
  };
  function clamp01(x) { return Math.max(0, Math.min(1, x)); }

})();
