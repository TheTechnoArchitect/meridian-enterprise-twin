/* Views: Disruption Simulator (Under Pressure + Shock Lab) and Change the Future. */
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
  function methodNote(text) {
    return `<div class="method-note">${icon('info', 14)}<span>${text}</span></div>`;
  }
  function kpi(label, value, sub, extra = '') {
    return `<div class="kpi-card ${extra}"><div class="kpi-top"><span class="kpi-label">${label}</span></div><div class="kpi-value">${value}</div><div class="kpi-sub">${sub}</div></div>`;
  }
  function authorityFor(cost) {
    if (cost > 400) return { role: 'Board Capital Committee + CFO', note: 'Above $400M delegated threshold · 48-hour notice' };
    if (cost > 100) return { role: 'CEO + CFO', note: 'Above $100M delegated threshold' };
    return { role: 'CEO · delegated authority', note: 'Within $100M delegated threshold' };
  }
  function normalizeBreakdown(bd, total) {
    const s = bd.reduce((a, b) => a + b.value, 0);
    if (Math.abs(s) < 0.001) return bd.map(b => Object.assign({}, b, { value: total / bd.length }));
    return bd.map(b => Object.assign({}, b, { value: b.value * total / s }));
  }

  /* ======================================================================
     DISRUPTION SIMULATOR
     ====================================================================== */
  Views.disruption = function (ctx) {
    const { state, exec } = ctx;
    const tab = state.disruption.tab || 'pressure';
    const tabs = `<div class="seg-control seg-page">
      <button class="seg-btn ${tab === 'pressure' ? 'active' : ''}" data-action="disruption-tab" data-tab="pressure">${icon('pulse', 14)} Under Pressure</button>
      <button class="seg-btn ${tab === 'shock' ? 'active' : ''}" data-action="disruption-tab" data-tab="shock">${icon('bolt', 14)} Shock Lab</button>
    </div>`;
    const head = secHead('Resilience · signal engine · simulated event stream', 'Disruption <em>Simulator</em>', tab === 'pressure'
      ? 'HeartBeatAgents detects the signal, traces the dependency, quantifies the exposure and brings you a decision — with the cost of inaction made explicit.'
      : 'Design a shock, choose mitigations and watch the cascade travel from inputs to plants to the P&L and enterprise value.', `${tabs}`);
    return `<div class="view disruption-view">${head}${tab === 'pressure' ? pressureBody(state, exec) : shockBody(state, exec)}</div>`;
  };

  function pressureBody(state, exec) {
    const sim = state.sim;
    const events = D.events;
    const selectedId = sim.selected || 'E02';
    const ev = D.eventMap[selectedId] || events[0];
    const prelim = E.eventEconomics(ev, 0);
    const recIdx = prelim.recIdx;
    const optIdx = sim.options[ev.id] != null ? sim.options[ev.id] : recIdx;
    const ec = E.eventEconomics(ev, optIdx);
    const authorized = !!sim.authorized[ev.id];
    const resolved = !!sim.resolved[ev.id];
    const upside = ev.direction === 'upside';
    const authOptIdx = sim.authOption[ev.id];
    const execEc = authOptIdx != null ? E.eventEconomics(ev, authOptIdx) : ec;
    const auth = authorityFor(ec.opt.cost);
    const resolvedCount = events.filter(e => sim.resolved[e.id]).length;
    const protectedValue = events.reduce((s, e) => sim.resolved[e.id] ? s + (e.direction === 'upside' ? E.eventEconomics(e, sim.authOption[e.id] ?? E.eventEconomics(e, 0).recIdx).net : E.eventEconomics(e, sim.authOption[e.id] ?? E.eventEconomics(e, 0).recIdx).net) : s, 0);
    const openExposure = events.reduce((s, e) => (e.direction === 'risk' && !sim.resolved[e.id]) ? s + e.exposure.ev : s, 0);
    const tone = e => e.severity === 'Critical' ? 'coral' : e.severity === 'High' ? 'gold' : e.direction === 'upside' ? 'mint' : 'blue';

    const eventCards = events.map(e => {
      const done = !!sim.resolved[e.id];
      const authz = !!sim.authorized[e.id] && !done;
      const isSel = e.id === ev.id;
      const status = done ? (e.direction === 'upside' ? 'Captured' : 'Resolved') : authz ? 'Executing' : 'Action required';
      return `<button class="event-card ${isSel ? 'active' : ''} ${done ? 'resolved' : ''}" data-action="sim-event" data-event="${e.id}">
        <div class="event-card-top"><span class="event-time">${esc(e.time)}</span><span class="pill pill-${tone(e)} pill-xs">${esc(e.category)}</span></div>
        <div class="event-title">${esc(e.title)}</div>
        <div class="event-card-foot"><span class="event-exposure">${fmt.b(e.exposure.ev / 1000, 2)} <small>${e.direction === 'upside' ? 'upside' : 'EV at risk'}</small></span><span class="event-status ${done ? 'done' : authz ? 'auth' : ''}">${done ? icon('check', 12) : ''}${status}</span></div>
      </button>`;
    }).join('');

    const optionRows = ev.options.map((o, i) => {
      const e = E.eventEconomics(ev, i);
      const feasible = o.time <= ev.horizon;
      const isRec = i === recIdx;
      return `<button class="option-row ${i === optIdx ? 'selected' : ''} ${!feasible ? 'infeasible' : ''}" data-action="sim-option" data-idx="${i}" ${authorized ? 'disabled' : ''}>
        <span class="option-radio">${i === optIdx ? '<i></i>' : ''}</span>
        <span class="option-main"><span class="option-name">${esc(o.name)} ${isRec ? '<em class="rec-tag">Recommended</em>' : ''}${!feasible ? '<em class="warn-tag">Beyond window</em>' : ''}</span><span class="option-desc">${esc(o.desc)}</span></span>
        <span class="option-stat"><small>Cost</small><strong>${fmt.m(o.cost)}</strong></span>
        <span class="option-stat"><small>Residual</small><strong>${Math.round(o.residual * 100)}%</strong></span>
        <span class="option-stat"><small>Time</small><strong>${o.time} mo</strong></span>
        <span class="option-stat option-net"><small>Net value</small><strong class="${e.net >= 0 ? 'pos' : 'neg'}">${fmt.ms(e.net)}</strong></span>
      </button>`;
    }).join('');

    const deps = ev.dependencies;
    const chainItems = deps.slice(0, 3);
    const wfSteps = 1;
    const stepCls = n => {
      if (n <= 5) return 'done';
      if (n === 6) return authorized ? 'done' : 'active';
      return resolved ? 'done' : authorized ? 'active' : '';
    };

    const residualPct = Math.round(ec.residual * 100);
    const interventionBarPct = Math.max(4, Math.min(100, ec.totalCost / ec.inaction * 100));

    return `
      <div class="pressure-top">
        <div class="signal-console">
          <div class="signal-live"><span class="live-dot"></span> SIGNAL ENGINE ACTIVE</div>
          <div class="signal-scan">Scanning <strong>2,400</strong> suppliers · <strong>38</strong> markets · <strong>42</strong> plants · <strong>1,840</strong> trade lanes</div>
          <div class="signal-meta"><span>${events.length} live events</span><span>${resolvedCount} resolved</span><span>Latency 1.8s</span></div>
        </div>
        <div class="pressure-metrics">
          <div><span class="micro-label">EV protected / captured</span><strong class="pos">${fmt.b(protectedValue / 1000, 2)}</strong></div>
          <div><span class="micro-label">Open EV exposure</span><strong class="${openExposure > 0 ? 'neg' : ''}">${fmt.b(openExposure / 1000, 2)}</strong></div>
          <div><span class="micro-label">Decisions verified</span><strong>${resolvedCount}<small> / ${events.length}</small></strong></div>
          <button class="btn ${sim.streamRunning ? 'btn-primary' : 'btn-ghost'} btn-sm" data-action="toggle-stream">${icon(sim.streamRunning ? 'pause' : 'play', 14)} ${sim.streamRunning ? 'Pause stream' : 'Run stream'}</button>
        </div>
      </div>

      <div class="event-layout">
        <aside class="card event-stream">
          <div class="event-stream-head"><div><div class="card-kicker">LIVE EVENT STREAM</div><h3>Signals requiring judgment</h3></div><span class="stream-count">${events.length}</span></div>
          <div class="event-list">${eventCards}</div>
          <div class="stream-foot">${icon('info', 13)} Synthetic event stream. HeartBeatAgents analysis and exposures are illustrative.</div>
        </aside>

        <div class="event-detail">
          <div class="card event-banner">
            <div class="event-banner-top">
              <span class="pill pill-${tone(ev)}">${upside ? 'Emerging opportunity' : ev.severity + ' priority'} · ${esc(ev.category)}</span>
              <span class="event-banner-time">${esc(ev.time)} · ${esc(ev.location)}</span>
            </div>
            <h2>${esc(ev.title)}</h2>
            <p>${esc(ev.summary)}</p>
            <div class="event-banner-meta">
              <span>${icon('clock', 14)} ${ev.horizon}-month exposure window</span>
              <span>${icon('target', 14)} Signal confidence ${Math.round(ev.confidence * 100)}%</span>
              <span>${icon('refresh', 14)} Detected: ${esc(ev.signal.lead)}</span>
            </div>
          </div>

          <div class="event-body">
            <div class="card workflow-card">
              <div class="workflow-step ${stepCls(1)}">
                <div class="wf-rail"><span class="wf-num">01</span><span class="wf-line"></span></div>
                <div class="wf-body">
                  <div class="wf-head"><h4>Detect the signal</h4><span class="wf-status">${stepCls(1) === 'done' ? 'Confirmed' : ''}</span></div>
                  <div class="signal-grid">
                    <div><small>Source</small><strong>${esc(ev.signal.source)}</strong></div>
                    <div><small>Confidence</small><strong>${Math.round(ev.signal.confidence * 100)}%</strong></div>
                    <div><small>Lead time</small><strong>${esc(ev.signal.lead)}</strong></div>
                  </div>
                  <p class="wf-text">${esc(ev.signal.detail)}</p>
                </div>
              </div>

              <div class="workflow-step ${stepCls(2)}">
                <div class="wf-rail"><span class="wf-num">02</span><span class="wf-line"></span></div>
                <div class="wf-body">
                  <div class="wf-head"><h4>Identify affected dependencies</h4><span class="wf-status">${deps.length} nodes traced</span></div>
                  <div class="dep-chain">
                    <div class="dc-node signal"><small>${upside ? 'SIGNAL' : 'TRIGGER'}</small><strong>${esc(ev.category)}</strong></div>
                    ${chainItems.map((d, i) => `<span class="dc-arrow">${icon('chevronRight', 14)}</span><div class="dc-node ${i === 0 ? 'hot' : ''}"><small>${i === 0 ? 'PRIMARY NODE' : i === 1 ? 'DOWNSTREAM' : 'MARKET'}</small><strong>${esc(d.split(' ').slice(0, 2).join(' '))}</strong></div>`).join('')}
                    <span class="dc-arrow">${icon('chevronRight', 14)}</span><div class="dc-node end"><small>ENTERPRISE</small><strong>P&L · cash · EV</strong></div>
                  </div>
                  <div class="dep-chips">${deps.map(d => `<span class="dep-chip">${esc(d)}</span>`).join('')}</div>
                </div>
              </div>

              <div class="workflow-step ${stepCls(3)}">
                <div class="wf-rail"><span class="wf-num">03</span><span class="wf-line"></span></div>
                <div class="wf-body">
                  <div class="wf-head"><h4>Quantify financial exposure</h4><span class="wf-status">${ev.exposure.window}-month window</span></div>
                  <div class="exposure-grid">
                    <div><small>${upside ? 'Incremental EBITDA' : 'EBITDA at risk'}</small><strong>${fmt.m(ev.exposure.ebitda)}</strong><span>${upside ? 'upside pool' : 'cumulative over window'}</span></div>
                    <div><small>Revenue ${upside ? 'opportunity' : 'exposed'}</small><strong>${ev.exposure.revenue ? fmt.m(ev.exposure.revenue) : '—'}</strong><span>${ev.exposure.revenue ? 'top-line exposure' : 'cost-only event'}</span></div>
                    <div class="exposure-ev"><small>${upside ? 'EV value at stake' : 'EV at risk'}</small><strong>${fmt.m(ev.exposure.ev)}</strong><span>after-tax + multiple effect</span></div>
                  </div>
                  <p class="wf-text">${esc(ev.exposure.note)}</p>
                </div>
              </div>

              <div class="workflow-step ${stepCls(4)}">
                <div class="wf-rail"><span class="wf-num">04</span><span class="wf-line"></span></div>
                <div class="wf-body">
                  <div class="wf-head"><h4>Evaluate alternative responses</h4><span class="wf-status">${ev.options.length} options · net of residual exposure</span></div>
                  <div class="option-list">${optionRows}</div>
                </div>
              </div>

              <div class="workflow-step ${stepCls(5)}">
                <div class="wf-rail"><span class="wf-num">05</span><span class="wf-line"></span></div>
                <div class="wf-body">
                  <div class="wf-head"><h4>Recommendation</h4><span class="wf-status">HeartBeatAgents</span></div>
                  <div class="recommendation">
                    <div class="rec-icon">${icon('diamond', 18)}</div>
                    <div class="rec-main">
                      <div class="rec-label">Highest-value feasible intervention</div>
                      <strong>${esc(ec.recOpt.name)}</strong>
                      <p>${upside ? 'Captures' : 'Protects'} <strong>${fmt.m(ec.recNet + ec.recOpt.cost)}</strong> of EV for <strong>${fmt.m(ec.recOpt.cost)}</strong>, leaving ${Math.round(ec.recOpt.residual * 100)}% residual exposure. Net value <strong class="pos">${fmt.ms(ec.recNet)}</strong> · ROI ${ec.recOpt.cost ? fmt.x(ec.recNet / ec.recOpt.cost, 1) : '—'}. Note: longer-dated options create more value but fall outside the ${ev.horizon}-month exposure window.</p>
                      ${optIdx !== recIdx ? `<div class="rec-diff">Your selection differs from the recommendation by <strong>${fmt.m(Math.abs(ec.net - ec.recNet))}</strong> in net value.</div>` : ''}
                    </div>
                  </div>
                </div>
              </div>

              <div class="workflow-step ${stepCls(6)}">
                <div class="wf-rail"><span class="wf-num">06</span><span class="wf-line"></span></div>
                <div class="wf-body">
                  <div class="wf-head"><h4>Executive authorization</h4><span class="wf-status">${authorized ? 'Authorized' : 'Required'}</span></div>
                  <div class="auth-box ${authorized ? 'authorized' : ''}">
                    <div class="auth-info"><small>Approval required from</small><strong>${esc(auth.role)}</strong><span>${esc(auth.note)}</span></div>
                    ${authorized
                      ? `<div class="auth-stamp">${icon('check', 15)} Authorized · ${esc(sim.ref[ev.id] || 'EVT-2026')}<small>${esc(sim.time[ev.id] || '30 Dec 2026 · 14:42 ET')}</small></div>`
                      : `<button class="btn btn-primary" data-action="authorize-event" ${!ec.feasible ? 'disabled' : ''}>${ec.feasible ? `Authorize ${fmt.m(ec.opt.cost)} intervention` : 'Selected response exceeds window'} ${icon('arrowRight', 14)}</button>`}
                  </div>
                  <p class="wf-text">Authorization is simulated. No real capital is committed. The decision is written to the append-only ledger in the Execution Center.</p>
                </div>
              </div>

              <div class="workflow-step ${stepCls(7)} last">
                <div class="wf-rail"><span class="wf-num">07</span></div>
                <div class="wf-body">
                  <div class="wf-head"><h4>Simulate execution & verify state change</h4><span class="wf-status">${resolved ? 'State verified' : authorized ? 'Executing' : 'Locked'}</span></div>
                  ${resolved ? `
                    <div class="exec-verified">
                      <div class="verified-head">${icon('checkSquare', 18)} Intervention verified <span class="pill pill-mint">Residual exposure ${Math.round(execEc.residual * 100)}%</span></div>
                      <div class="exec-steps">${ev.execution.map((s, i) => `<div class="exec-step"><span>${icon('check', 12)}</span><p>${esc(s)}</p><small>${['+2h', '+6h', '+18h', '+36h'][i] || '+2d'}</small></div>`).join('')}</div>
                      <div class="verified-result"><span>Verified state change</span><strong>${fmt.m(execEc.net)} net value ${upside ? 'captured' : 'protected'} vs. inaction</strong><small>Independent model reconciliation passed · ledger ref ${esc(sim.ref[ev.id] || 'EVT-2026')}</small></div>
                    </div>` : authorized ? `
                    <div class="exec-progress">
                      <div class="exec-progress-head"><span class="spinner"></span> Executing simulated playbook — ${esc(execEc.opt.name)}</div>
                      ${UI.bar(72, 'linear-gradient(90deg,#e8bb72,#8de3c1)', 'bar-lg')}
                      <div class="exec-progress-steps"><span>${icon('check', 12)} Order released</span><span>${icon('check', 12)} Logistics booked</span><span class="pending">Verifying state…</span></div>
                    </div>` : `
                    <div class="locked-box">${icon('lock', 20)}<span>Awaiting authorization. Execution steps, residual exposure and the verified state change will appear here.</span></div>`}
                </div>
              </div>
            </div>

            <aside class="decision-panel">
              <div class="decision-card">
                <div class="card-kicker">DECISION ECONOMICS</div>
                <h3>${upside ? 'Upside capture vs. inaction' : 'Intervention vs. inaction'}</h3>
                <div class="decision-selected"><small>Selected response</small><strong>${esc(ec.opt.name)}</strong></div>
                <div class="decision-net"><span>Net value ${upside ? 'captured' : 'protected'}</span><strong class="pos">${fmt.ms(ec.net)}</strong><small>${upside ? 'incremental EV captured' : 'EV loss avoided, net of response cost'}</small></div>
                <div class="compare-bars">
                  <div class="cbar"><div class="cbar-label"><span>${upside ? 'Value forgone' : 'Inaction'}</span><strong class="neg">−${fmt.b(ec.inaction / 1000, 2)}</strong></div><div class="cbar-track"><span class="neg" style="width:100%"></span></div></div>
                  <div class="cbar"><div class="cbar-label"><span>With intervention</span><strong>${fmt.b((ec.residualEv + ec.opt.cost) / 1000, 2)}</strong></div><div class="cbar-track"><span class="mint" style="width:${interventionBarPct.toFixed(1)}%"></span></div></div>
                </div>
                <div class="decision-rows">
                  <div><span>Residual exposure</span><strong>${fmt.m(ec.residualEv)}</strong></div>
                  <div><span>Response cost</span><strong>${fmt.m(ec.opt.cost)}</strong></div>
                  <div><span>Return on investment</span><strong>${ec.opt.cost ? fmt.x(ec.net / ec.opt.cost, 1) : '—'}</strong></div>
                  <div><span>Time to effect</span><strong>${ec.opt.time} months</strong></div>
                  <div><span>Residual exposure</span><strong>${residualPct}%</strong></div>
                </div>
                ${authorized
                  ? `<div class="decision-status ${resolved ? 'done' : 'running'}">${icon(resolved ? 'checkSquare' : 'clock', 16)} <span>${resolved ? 'Executed & verified' : 'Execution in progress'}<small>${esc(sim.ref[ev.id] || '')}</small></span></div>`
                  : `<button class="btn btn-primary btn-wide" data-action="authorize-event" ${!ec.feasible ? 'disabled' : ''}>${ec.feasible ? 'Authorize intervention' : 'Response exceeds window'} ${icon('arrowRight', 14)}</button>`}
                <div class="decision-compare"><span>Cost of inaction</span><strong class="neg">${fmt.b(ec.inaction / 1000, 2)} EV</strong></div>
              </div>
              <div class="decision-card second-order">
                <div class="card-kicker">SECOND-ORDER EFFECTS</div>
                <ul>${ev.secondOrder.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
              </div>
              <div class="decision-card trace-card">
                <div class="card-kicker">TRACEABILITY</div>
                <div class="trace-row"><span>Model</span><strong>Deterministic event overlay</strong></div>
                <div class="trace-row"><span>Tax rate</span><strong>22% · WACC 8.2%</strong></div>
                <div class="trace-row"><span>EV factor</span><strong>2.2× after-tax EBITDA</strong></div>
                <div class="trace-row"><span>Data</span><strong>Synthetic</strong></div>
              </div>
            </aside>
          </div>
        </div>
      </div>
      ${methodNote('Event exposures are cumulative over the stated window and are computed with a transparent event overlay (not additive to the macro scenario model without the overlap guardrail). EV impact uses after-tax EBITDA × 2.2 to reflect temporary cash loss and multiple compression. All events, options, recommendations and execution steps are synthetic and simulated.')}
    `;
  }

  function shockBody(state, exec) {
    const shock = state.shock;
    const res = shock.result || E.runShock(shock, state.scenario);
    const types = [
      { id: 'tariff', label: 'Tariff shock', icon: 'scale', desc: 'Trade barriers on imported components' },
      { id: 'supplier', label: 'Supplier failure', icon: 'cpu', desc: 'Single-source interruption' },
      { id: 'energy', label: 'Energy price shock', icon: 'bolt', desc: 'Gas and power cost surge' },
      { id: 'currency', label: 'Currency shock', icon: 'dollar', desc: 'EUR / USD dislocation' },
      { id: 'demand', label: 'Demand contraction', icon: 'future', desc: 'Global order reset' },
      { id: 'logistics', label: 'Logistics disruption', icon: 'truck', desc: 'Port or lane closure' }
    ];
    const controls = [
      { key: 'severity', label: 'Shock severity', min: 10, max: 100, step: 1, unit: ' / 100' },
      { key: 'duration', label: 'Duration', min: 3, max: 24, step: 1, unit: ' months' },
      { key: 'buffer', label: 'Safety-stock buffer', min: 0, max: 30, step: 1, unit: ' days' },
      { key: 'dual', label: 'Dual-sourcing coverage', min: 0, max: 100, step: 5, unit: '%' },
      { key: 'passThrough', label: 'Price pass-through', min: 0, max: 100, step: 5, unit: '%' }
    ];
    const typeCards = types.map(t => `<button class="shock-type ${shock.type === t.id ? 'active' : ''}" data-action="shock-type" data-type="${t.id}">${icon(t.icon, 19)}<span><strong>${t.label}</strong><small>${t.desc}</small></span></button>`).join('');
    const sliders = controls.map(c => {
      const v = shock[c.key];
      const fill = (v - c.min) / (c.max - c.min) * 100;
      return `<div class="slider-row shock-slider">
        <div class="slider-top"><label for="shock-${c.key}">${c.label}</label><span class="slider-val">${v}${c.unit}</span></div>
        <input id="shock-${c.key}" type="range" class="range" data-shock-key="${c.key}" min="${c.min}" max="${c.max}" step="${c.step}" value="${v}" style="--fill:${fill}%">
      </div>`;
    }).join('');

    const bd = normalizeBreakdown(res.breakdown, res.ebitdaDelta);
    const wfItems = bd.map(b => ({ label: b.label, value: b.value, type: 'delta' }));
    wfItems.push({ label: '2027 EBITDA impact', value: res.ebitdaDelta, type: 'total' });
    const waterfall = C.waterfall({ items: wfItems, w: 700, h: 300, yFormat: v => fmt.m(v * 1000), aria: 'Shock EBITDA impact waterfall' });

    const stages = res.stages.map((s, i) => `<div class="cascade-stage tone-${s.tone}">
      <div class="cascade-num">0${i + 1}</div>
      <div class="cascade-label">${esc(s.label)}</div>
      <div class="cascade-value">${esc(s.value)}</div>
      <div class="cascade-sub">${esc(s.sub)}</div>
    </div>${i < res.stages.length - 1 ? `<span class="cascade-arrow">${icon('chevronRight', 16)}</span>` : ''}`).join('');

    const playbook = {
      tariff: ['Re-contract exposed suppliers before the effective date.', 'Use price pass-through selectively; protect volume in strategic accounts.', 'Accelerate localization only where tariff savings exceed the cost premium.'],
      supplier: ['Bridge with inventory and expedite to protect near-term revenue.', 'Fund dual-source qualification now; it is the only durable fix.', 'Re-sequence customer commitments to protect highest-margin programs.'],
      energy: ['Hedge the winter forward curve and index contracts.', 'Shift load to off-peak where furnace physics allows.', 'Prioritize electrification and PPA at the two most energy-intensive plants.'],
      currency: ['Extend hedge coverage and natural-hedge euro sourcing.', 'Use local price adjustments selectively, not across the board.', 'Do not chase translation with speculative positions.'],
      demand: ['Repurpose Mobility lines toward defense and hybrid programs.', 'Take structural cost out early; do not rely on incentives alone.', 'Protect R&D for the next cycle while lowering break-even.'],
      logistics: ['Diversify port and carrier concentration to 20% alternate routing.', 'Keep regional buffers at chokepoints rather than centralized stock.', 'Pre-negotiate expedite capacity before peak season.']
    }[res.type] || [];

    return `
      <div class="shock-layout">
        <aside class="card shock-controls">
          <div class="card-kicker">SHOCK DESIGN</div>
          <h3>Choose the pressure point</h3>
          <div class="shock-types">${typeCards}</div>
          <div class="shock-sliders">${sliders}</div>
          <div class="shock-run-row">
            <button class="btn btn-primary btn-wide" data-action="run-shock">${icon('bolt', 15)} Run cascade simulation</button>
            ${shock.dirty ? `<span class="dirty-note">${icon('refresh', 12)} Parameters changed — run to refresh</span>` : `<span class="clean-note">${icon('check', 12)} Model up to date</span>`}
          </div>
          <div class="shock-assumption">${icon('info', 13)} Mitigations are applied inside the deterministic model; tariff and demand shocks use price elasticity and capacity constraints.</div>
        </aside>

        <div class="shock-results">
          <div class="card shock-banner">
            <div>
              <div class="card-kicker">CASCADE RESULT · ${esc(res.title.toUpperCase())}</div>
              <h2>${res.evDelta < 0 ? 'Value erosion' : 'Value creation'} of <span class="${res.evDelta >= 0 ? 'pos' : 'neg'}">${fmt.bs(res.evDelta, 1)}</span> in enterprise value</h2>
              <p>${esc(res.narrative)}</p>
            </div>
            <div class="shock-big-metrics">
              <div><small>FY2027 EBITDA</small><strong class="${res.ebitdaDelta >= 0 ? 'pos' : 'neg'}">${fmt.bs(res.ebitdaDelta, 2)}</strong><span>${fmt.b(res.beforeEBITDA, 2)} → ${fmt.b(res.afterEBITDA, 2)}</span></div>
              <div><small>Enterprise value</small><strong class="${res.evDelta >= 0 ? 'pos' : 'neg'}">${fmt.bs(res.evDelta, 1)}</strong><span>${fmt.b(res.beforeEV, 1)} → ${fmt.b(res.afterEV, 1)}</span></div>
              <div><small>FY2031 EBITDA</small><strong class="${res.ebitda5Delta >= 0 ? 'pos' : 'neg'}">${fmt.bs(res.ebitda5Delta, 2)}</strong><span>${fmt.pct(res.util5, 1)} utilization</span></div>
            </div>
          </div>

          <div class="card">
            <div class="card-head"><div><div class="card-kicker">CASCADE MAP</div><h3>How the shock travels through the enterprise</h3></div><span class="card-tag">5 stages</span></div>
            <div class="cascade-map">${stages}</div>
          </div>

          <div class="grid grid-shock-lower">
            <div class="card span-7">
              <div class="card-head"><div><div class="card-kicker">IMPACT ATTRIBUTION · FY2027</div><h3>Where the EBITDA impact comes from</h3></div></div>
              ${waterfall}
            </div>
            <div class="card span-5">
              <div class="card-head"><div><div class="card-kicker">EXECUTIVE PLAYBOOK</div><h3>What to do next</h3></div></div>
              <div class="playbook-list">${playbook.map((p, i) => `<div class="playbook-step"><span>0${i + 1}</span><p>${esc(p)}</p></div>`).join('')}</div>
              <div class="shock-verdict">${icon('shield', 15)} <span><strong>${res.type === 'tariff' ? 'Localization is the only structural hedge' : res.type === 'supplier' ? 'Dual sourcing converts a crisis into a qualification program' : res.type === 'energy' ? 'Hedges buy time; PPAs change the cost curve' : res.type === 'demand' ? 'Portfolio mix is the fastest defense' : res.type === 'currency' ? 'Natural hedges reduce the cost of protection' : 'Routing flexibility is cheaper than inventory'}</strong> than relying on a single mitigation.</span></div>
            </div>
          </div>
        </div>
      </div>
      ${methodNote('Shock Lab is a deterministic stress test on the current executive scenario. The cascade and waterfall reconcile to the modeled FY2027 EBITDA change. Direct shocks (currency, supplier, logistics) use transparent parametric overlays rather than the full accounting engine and are labeled as such.')}
    `;
  }

  /* ======================================================================
     CHANGE THE FUTURE — signature scenario studio
     ====================================================================== */
  const SLIDERS = [
    { key: 'demand', group: 'demand', label: 'Global demand growth', min: 0.5, max: 6.5, step: 0.1, base: 3.0, fmt: v => v.toFixed(1) + '%', hint: 'Real demand growth; plan 3.0%' },
    { key: 'pricing', group: 'demand', label: 'Pricing posture', min: -3, max: 4, step: 0.1, base: 0, fmt: v => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(1) + '%', hint: 'Annual price vs. plan; elasticity −1.8' },
    { key: 'tariff', group: 'trade', label: 'Effective tariff rate', min: 0, max: 25, step: 0.5, base: 3.0, fmt: v => v.toFixed(1) + '%', hint: 'On imported input COGS; plan 3.0%' },
    { key: 'commodity', group: 'trade', label: 'Commodity price index', min: 70, max: 150, step: 1, base: 100, fmt: v => Math.round(v).toString(), hint: 'Base 100 = plan; 70% of move flows to EBITDA' },
    { key: 'automation', group: 'prod', label: 'Automation investment', min: 0, max: 1.2, step: 0.05, base: 0, fmt: v => fmt.b(v, 2) + '/yr', hint: 'Incremental capex; 16% run-rate EBITDA yield' },
    { key: 'diversification', group: 'prod', label: 'Supplier diversification', min: 0, max: 100, step: 5, base: 0, fmt: v => Math.round(v) + '%', hint: 'Dual-source coverage of exposed spend' },
    { key: 'footprint', group: 'prod', label: 'Footprint localization', min: 0, max: 100, step: 5, base: 0, fmt: v => Math.round(v) + '%', hint: 'Relocate up to 25% of revenue capacity' },
    { key: 'capex', group: 'capital', label: 'Capital expenditure', min: 3.0, max: 6.5, step: 0.1, base: 4.0, fmt: v => fmt.b(v, 1) + '/yr', hint: 'Total annual envelope; maintenance floor $3.6B' },
    { key: 'ma', group: 'capital', label: 'Acquisition investment', min: 0, max: 8, step: 0.2, base: 0, fmt: v => fmt.b(v, 1), hint: 'Total 5-year M&A; 1.6× revenue, 10× EBITDA' }
  ];
  const GROUPS = [
    { id: 'demand', label: 'Demand & price' },
    { id: 'trade', label: 'Trade & input costs' },
    { id: 'prod', label: 'Footprint & productivity' },
    { id: 'capital', label: 'Capital deployment' }
  ];

  Views.scenario = function (ctx) {
    const { state, base, exec, opt, optScenario, bridge } = ctx;
    const sc = state.scenario;
    const uplift = opt.ev - base.ev;
    const exDelta = exec.ev - base.ev;

    const sliderHtml = GROUPS.map(g => `
      <div class="control-group">
        <div class="control-group-title">${g.label}</div>
        ${SLIDERS.filter(s => s.group === g.id).map(s => {
      const v = sc[s.key];
      const fill = (v - s.min) / (s.max - s.min) * 100;
      const changed = Math.abs(v - s.base) > 0.001;
      return `<div class="slider-row ${changed ? 'changed' : ''}">
            <div class="slider-top"><label for="cf-${s.key}">${s.label}</label><span class="slider-val" data-val-for="${s.key}">${s.fmt(v)}</span></div>
            <input id="cf-${s.key}" type="range" class="range" data-scenario-key="${s.key}" min="${s.min}" max="${s.max}" step="${s.step}" value="${v}" style="--fill:${fill}%">
            <div class="slider-hint"><span>${s.hint}</span><b>plan ${s.fmt(s.base)}</b></div>
          </div>`;
    }).join('')}
      </div>`).join('');

    const compare = (name, sub, run, tone, badge, isOpt = false) => {
      const d = run.ev - base.ev;
      const rows = [
        ['FY2031 revenue', fmt.b(run.revenue5, 1)],
        ['FY2031 EBITDA', fmt.b(run.ebitda5, 2)],
        ['EBITDA margin', fmt.pct(run.margin5, 1)],
        ['5-yr cumulative FCF', fmt.b(run.fcfCum, 1)],
        ['FY2031 ROIC', fmt.pct(run.roic5, 1)],
        ['Net debt / EBITDA', fmt.x(run.leverage5, 2)],
        ['Capacity utilization', fmt.pct(run.utilization5, 1)],
        ['Capital program', fmt.b(run.capitalProgram, 1)]
      ];
      return `<div class="case-card tone-${tone} ${badge === 'Your case' ? 'exec-card' : ''}">
        <div class="case-top"><div><div class="case-kicker">${esc(sub)}</div><h3>${esc(name)}</h3></div><span class="pill pill-${tone === 'mint' ? 'mint' : tone === 'blue' ? 'blue' : 'neutral'}">${badge}</span></div>
        <div class="case-ev"><span>Enterprise value today</span><strong>${fmt.b(run.ev, 1)}</strong><em class="${d >= 0 ? 'pos' : 'neg'}">${fmt.bs(d, 1)} vs. plan</em></div>
        <div class="case-rows">${rows.map(([k, v]) => `<div><span>${k}</span><strong>${v}</strong></div>`).join('')}</div>
        ${isOpt ? `<button class="btn btn-primary btn-sm btn-wide" data-action="apply-optimized">Adopt optimized levers ${icon('arrowRight', 13)}</button>` : `<div class="case-foot">${badge === 'Baseline' ? 'Plan of record · no incremental actions' : badge === 'Your case' ? 'Reflects your current lever settings' : ''}</div>`}
      </div>`;
    };

    // waterfall
    const wfItems = [{ label: 'Baseline EV', value: base.ev, type: 'total' }]
      .concat(bridge.steps.map(st => ({ label: st.short, value: st.delta, type: 'delta' })))
      .concat([{ label: 'Executive EV', value: exec.ev, type: 'total' }]);
    const bridgeChart = C.waterfall({ items: wfItems, w: 780, h: 320, yFormat: v => '$' + v.toFixed(0) + 'B', aria: 'Value bridge from baseline to executive case' });

    // constraints diagnostics
    const v = exec;
    const maxUtil = v.maxUtilization;
    const capStatus = maxUtil > 0.95 ? ['Binding', 'coral'] : maxUtil > 0.92 ? ['Tight', 'gold'] : ['Clear', 'mint'];
    const maintStatus = v.minCoreCapex < 3.3 ? ['Breach', 'coral'] : v.minCoreCapex < 3.6 ? ['Tight', 'gold'] : ['Clear', 'mint'];
    const levStatus = v.leverage5 > 2.5 ? ['Breach', 'coral'] : v.leverage5 > 2.0 ? ['Watch', 'gold'] : ['Clear', 'mint'];
    const fcfStatus = v.minFCFE < 0 ? ['Breach', 'coral'] : v.minFCF < 0.5 ? ['Tight', 'gold'] : ['Clear', 'mint'];
    const priceStatus = sc.pricing > 1.0 && exec.years[4].volFactor < 0.9 ? ['Watch', 'gold'] : ['Clear', 'mint'];
    const supplyResidual = 0.32 * (1 - 0.5 * sc.diversification / 100) * (1 - 0.28 * sc.footprint / 100) * (1 - 0.12 * Math.min(1, sc.automation / 0.8));
    const supplyStatus = supplyResidual > 0.25 ? ['Elevated', 'gold'] : ['Clear', 'mint'];
    const implLoad = (sc.automation + 0.6 * sc.footprint / 100) / Math.max(0.1, sc.capex) * 100;
    const implStatus = implLoad > 65 ? ['Watch', 'gold'] : ['Clear', 'mint'];
    const constraints = [
      { label: 'Capacity ceiling', status: capStatus, value: `${fmt.pct(maxUtil, 1)} peak`, note: `vs. 96% max · ${v.totalLostRevenue > 0.005 ? fmt.b(v.totalLostRevenue, 1) + ' revenue lost' : 'no lost revenue'}` },
      { label: 'Maintenance coverage', status: maintStatus, value: `$${v.minCoreCapex.toFixed(2)}B core`, note: 'vs. $3.60B maintenance + growth floor' },
      { label: 'Balance-sheet leverage', status: levStatus, value: `${fmt.x(v.leverage5, 2)} FY31`, note: 'vs. 2.5× covenant · $' + v.netDebt5.toFixed(1) + 'B net debt' },
      { label: 'Liquidity & cash generation', status: fcfStatus, value: `${fmt.b(v.minFCFE, 2)} min FCFE`, note: `min FCFF ${fmt.b(v.minFCF, 2)} · dividends funded` },
      { label: 'Pricing elasticity', status: priceStatus, value: `${fmt.pct(exec.years[4].volFactor - 1, 1)} volume by FY31`, note: `at ${sc.pricing > 0 ? '+' : ''}${sc.pricing.toFixed(1)}% annual price` },
      { label: 'Supplier concentration', status: supplyStatus, value: `${fmt.m(supplyResidual * 1000)} expected loss`, note: `from $320M baseline; diversification ${Math.round(sc.diversification)}%` },
      { label: 'Implementation load', status: implStatus, value: `${Math.round(implLoad)}% of capex`, note: 'automation + localization share of annual capex' }
    ];
    const constraintRows = constraints.map(c => `<div class="constraint-row">
      <span class="constraint-dot ${c.status[1]}"></span>
      <span class="constraint-main"><strong>${c.label}</strong><small>${c.note}</small></span>
      <span class="constraint-value">${c.value}</span>
      <span class="pill pill-${c.status[1]} pill-xs">${c.status[0]}</span>
    </div>`).join('');

    // unintended effects
    const unint = [];
    if (v.totalLostRevenue > 0.01) unint.push(`Demand outruns capacity by ${fmt.b(v.totalLostRevenue, 1)} over five years — revenue is capped at the 96% utilization ceiling.`);
    if (exec.years[4].volFactor < 0.9) unint.push(`Pricing extracts margin but volume ends ${fmt.pct(exec.years[4].volFactor - 1, 1)} below plan by FY2031; fixed-cost underabsorption is already charged.`);
    if (v.minCoreCapex < 3.55) unint.push(`Automation is partly funded by deferring core capex: maintenance + growth coverage falls to $${v.minCoreCapex.toFixed(2)}B.`);
    if (sc.ma > 3.5) unint.push(`Acquisition spend of ${fmt.b(sc.ma, 1)} adds goodwill and lifts FY2031 net debt to ${fmt.b(v.netDebt5, 1)}; integration capacity is the hidden constraint.`);
    if (sc.footprint > 35 && sc.tariff < 6) unint.push(`Localization carries ${fmt.b(exec.effects[0].footprintPremium * 5, 1)} of five-year cost premium with limited tariff benefit at ${sc.tariff.toFixed(1)}%.`);
    if (sc.diversification > 60 && sc.tariff < 4) unint.push(`Dual-sourcing spend is defensive: it lowers expected disruption loss to ${fmt.m(supplyResidual * 1000)} but is not a near-term margin lever.`);
    if (v.maxUtilization > 0.93 && sc.demand > 3.8) unint.push(`Capacity and demand are both tight; a single plant outage now has above-normal margin spillover.`);
    if (!unint.length) unint.push('No material second-order conflicts detected at these settings. The binding constraint is capital productivity, not financial capacity.');

    // EBITDA trajectory
    const labels = ['FY26', 'FY27', 'FY28', 'FY29', 'FY30', 'FY31'];
    const ebitdaChart = C.lineChart({
      labels, h: 300,
      series: [
        { name: 'Baseline', values: [7.2].concat(base.years.map(y => y.ebitda)), color: '#8fa6a0', dashed: true, width: 2 },
        { name: 'Executive', values: [7.2].concat(exec.years.map(y => y.ebitda)), color: '#7fb2ff', width: 2.3 },
        { name: 'Optimized', values: [7.2].concat(opt.years.map(y => y.ebitda)), color: '#8de3c1', area: true, endLabel: fmt.b(opt.ebitda5, 2), width: 2.8 }
      ], yFormat: v => '$' + v.toFixed(1) + 'B', aria: 'EBITDA trajectory comparison'
    });

    // tornado
    const sensDefs = [
      ['Demand ±0.5pt', 'demand', 0.5], ['Tariff ±5pp', 'tariff', 5], ['Commodity ±20 pts', 'commodity', 20],
      ['Pricing ±0.5pt', 'pricing', 0.5], ['Automation ±$0.3B', 'automation', 0.3], ['Footprint ±25pt', 'footprint', 25],
      ['M&A ±$2.0B', 'ma', 2.0], ['Capex ±$0.5B', 'capex', 0.5]
    ];
    const tornadoItems = sensDefs.map(([label, key, amt]) => {
      const plus = E.runModel(Object.assign({}, sc, { [key]: Math.min(SLIDERS.find(s => s.key === key).max, sc[key] + amt) }));
      const minus = E.runModel(Object.assign({}, sc, { [key]: Math.max(SLIDERS.find(s => s.key === key).min, sc[key] - amt) }));
      return { label, low: minus.ev - exec.ev, high: plus.ev - exec.ev };
    }).sort((a, b) => Math.max(Math.abs(b.low), Math.abs(b.high)) - Math.max(Math.abs(a.low), Math.abs(a.high)));
    const tornado = C.tornado(tornadoItems, { w: 700, h: 320, format: v => fmt.bs(v, 1), aria: 'EV sensitivity tornado' });

    const topStep = bridge.steps.slice().sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, 3);

    return `
    <div class="view scenario-view">
      ${secHead('Scenario studio · live causal model', 'Change the <em>future</em>', 'Move the levers. Watch revenue, margin, capital, capacity, cash and enterprise value respond together — then compare your case with the plan and the model’s best response.', `
        <button class="btn btn-ghost" data-action="reset-scenario">${icon('refresh', 15)} Reset</button>
        <button class="btn btn-ghost" data-action="open-briefing">${icon('file', 15)} Briefing</button>
        <button class="btn btn-primary" data-action="approve-strategy">${icon('checkSquare', 15)} Approve strategy</button>`)}

      <div class="studio-topbar" id="studio-topbar">
        <div class="studio-status"><span class="live-dot"></span><div><strong>${esc(ctx.scenarioLabel)}</strong><small>${ctx.changed ? 'Modified from plan · all outputs recalculated' : 'Plan of record · move a lever to begin'}</small></div></div>
        <div class="studio-topstats">
          <div><span class="micro-label">Executive value</span><strong>${fmt.b(exec.ev, 1)}</strong><em class="${exDelta >= 0 ? 'pos' : 'neg'}">${fmt.bs(exDelta, 1)}</em></div>
          <div><span class="micro-label">Model optimum</span><strong>${fmt.b(opt.ev, 1)}</strong><em class="${uplift >= 0 ? 'pos' : 'neg'}">${fmt.bs(uplift, 1)}</em></div>
          <div><span class="micro-label">Value gap to close</span><strong>${fmt.b(opt.ev - exec.ev, 1)}</strong><em>${opt.ev - exec.ev > 0.05 ? 'adopt optimized' : 'at optimum'}</em></div>
        </div>
      </div>

      <div class="studio-layout">
        <aside class="card studio-controls">
          <div class="card-head compact"><div><div class="card-kicker">LEVERS</div><h3>Design the strategy</h3></div><button class="link-btn" data-action="reset-scenario">Reset</button></div>
          <div class="controls-scroll">${sliderHtml}</div>
          <div class="controls-foot">${icon('info', 13)} All outputs are deterministic. Exogenous uncertainty is shown in Future Intelligence.</div>
        </aside>

        <div class="studio-main" id="studio-main">
          <div class="compare-grid">
            ${compare('Baseline', 'Plan of record · FY2027–31', base, 'neutral', 'Baseline')}
            ${compare('Executive case', ctx.changed ? 'Your current levers' : 'Plan unchanged · move a lever', exec, 'blue', 'Your case')}
            ${compare('Optimized', 'Best modeled response', opt, 'mint', 'Recommended', true)}
          </div>

          <div class="grid grid-studio-mid">
            <div class="card span-7">
              <div class="card-head">
                <div><div class="card-kicker">VALUE BRIDGE · BASELINE → EXECUTIVE</div><h3>Where the value comes from</h3></div>
                <span class="card-tag">${fmt.bs(exDelta, 1)}</span>
              </div>
              ${bridge.steps.length ? bridgeChart : `<div class="empty-chart"><div>${icon('sliders', 24)}<strong>Your case matches the baseline</strong><span>Move any lever to decompose the value bridge by driver.</span></div></div>`}
              <div class="bridge-takeaways">
                ${topStep.length ? topStep.map(s => `<div><span>${esc(s.label)}</span><strong class="${s.delta >= 0 ? 'pos' : 'neg'}">${fmt.bs(s.delta, 1)}</strong></div>`).join('') : '<div><span>No deltas yet</span><strong>$0.0B</strong></div>'}
                <div><span>Total enterprise value</span><strong class="${exDelta >= 0 ? 'pos' : 'neg'}">${fmt.bs(exDelta, 1)}</strong></div>
              </div>
            </div>
            <div class="card span-5">
              <div class="card-head"><div><div class="card-kicker">BINDING CONSTRAINTS</div><h3>What limits the answer</h3></div><span class="card-tag">${constraints.filter(c => ['Binding', 'Breach'].includes(c.status[0])).length} binding</span></div>
              <div class="constraint-list">${constraintRows}</div>
            </div>
          </div>

          <div class="card unintended-card">
            <div class="card-head"><div><div class="card-kicker">SECOND-ORDER CONSEQUENCES</div><h3>What the headline numbers do not tell you</h3></div></div>
            <div class="unintended-list">${unint.map((u, i) => `<div><span>${String(i + 1).padStart(2, '0')}</span><p>${esc(u)}</p></div>`).join('')}</div>
          </div>

          <div class="grid grid-studio-charts">
            <div class="card span-6">
              <div class="card-head"><div><div class="card-kicker">EBITDA TRAJECTORY</div><h3>Earnings power · FY2026–FY2031</h3></div></div>
              ${ebitdaChart}
              <div class="chart-foot"><span>Optimized ${fmt.b(opt.ebitda5, 2)}</span><span>Executive ${fmt.b(exec.ebitda5, 2)}</span><span>Baseline ${fmt.b(base.ebitda5, 2)}</span></div>
            </div>
            <div class="card span-6">
              <div class="card-head"><div><div class="card-kicker">SENSITIVITY · ENTERPRISE VALUE</div><h3>What moves the answer most</h3></div><span class="card-tag">± range</span></div>
              ${tornado}
              <div class="chart-foot"><span>One-at-a-time sensitivity around the executive case. Bars show EV change vs. current case.</span></div>
            </div>
          </div>
        </div>
      </div>
      ${methodNote('Deterministic scenario model. Every output reconciles to the same five-year P&L, cash-flow and balance-sheet engine. The optimized case is the best combination of investment levers under leverage ≤2.6×, positive FCFE and a $3.3B core-capex floor, holding your demand, tariff and commodity assumptions. All data synthetic.')}
    </div>`;
  };

})();
