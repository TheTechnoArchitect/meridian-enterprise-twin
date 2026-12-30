/* Views: Executive Execution Center and the board-ready briefing. */
(function () {
  window.Views = window.Views || {};
  const { esc, fmt, icon } = UI;
  const C = Charts, E = Engine, D = window.D;

  function secHead(eyebrow, title, sub, actions = '') {
    return `<header class="page-head">
      <div class="page-head-copy"><div class="eyebrow">${eyebrow}</div><h1>${title}</h1><p class="lede">${sub}</p></div>
      <div class="head-actions">${actions}</div>
    </header>`;
  }
  function methodNote(text) { return `<div class="method-note">${icon('info', 14)}<span>${text}</span></div>`; }
  function kpi(label, value, sub) {
    return `<div class="kpi-card"><div class="kpi-top"><span class="kpi-label">${label}</span></div><div class="kpi-value">${value}</div><div class="kpi-sub">${sub}</div></div>`;
  }
  function kpiPct(k) {
    const parse = s => { const m = String(s).replace(/,/g, '').match(/-?\d+(\.\d+)?/); return m ? parseFloat(m[0]) : null; };
    const c = parse(k.current), t = parse(k.target);
    if (c == null || t == null || t === 0) return 55;
    return Math.max(4, Math.min(100, c / t * 100));
  }

  const STATUS_ORDER = { 'Awaiting authorization': 0, 'In execution': 1, 'Verified': 2 };
  const STAGE_NAMES = ['Mandate', 'Authorize', 'Mobilize', 'Deliver', 'Verify'];

  /* ======================================================================
     EXECUTIVE EXECUTION CENTER
     ====================================================================== */
  Views.execution = function (ctx) {
    const { state, base, exec, opt, val, capEval } = ctx;
    const ex = state.execution;
    const actions = ex.actions.slice().sort((a, b) => (STATUS_ORDER[a.status] - STATUS_ORDER[b.status]) || (a.due > b.due ? 1 : -1));
    const selId = ex.selectedAction || (actions[0] && actions[0].id);
    const selected = actions.find(a => a.id === selId) || actions[0];

    const capitalReleased = ex.actions.filter(a => a.unit.includes('capex') && a.status !== 'Awaiting authorization').reduce((s, a) => s + a.value, 0);
    const activeCount = ex.actions.filter(a => a.status !== 'Verified').length;
    const allMs = ex.actions.flatMap(a => a.milestones || []);
    const msDone = allMs.filter(m => m.done).length;
    const govValue = ex.actions.filter(a => !a.unit.includes('capex')).reduce((s, a) => s + a.value, 0);
    const verified = ex.actions.filter(a => a.status === 'Verified');

    const actionCards = actions.map(a => {
      const tone = a.status === 'Verified' ? 'mint' : a.status === 'In execution' ? 'blue' : 'gold';
      const p = a.status === 'Verified' ? 100 : a.progress;
      return `<button class="action-card ${a.id === selId ? 'active' : ''}" data-action="exec-select" data-id="${a.id}">
        <div class="action-top"><span class="action-ref">${esc(a.ref)}</span><span class="pill pill-${tone} pill-xs">${esc(a.status)}</span></div>
        <div class="action-title">${esc(a.title)}</div>
        <div class="action-meta"><span>${esc(a.type)} · ${esc(a.owner)}</span><strong>${a.unit.includes('capex') ? fmt.b(a.value, 2) : fmt.b(a.value, 2)}</strong></div>
        <div class="action-progress">${UI.bar(p, a.status === 'Verified' ? '#8de3c1' : a.status === 'Awaiting authorization' ? '#e8bb72' : '#7fb2ff')}<small>${p}%</small></div>
      </button>`;
    }).join('');

    let detailHtml = '';
    if (selected) {
      const gates = STAGE_NAMES.map((name, i) => {
        const n = i + 1;
        let cls = '';
        if (selected.status === 'Verified') cls = 'done';
        else if (n < selected.gate) cls = 'done';
        else if (n === selected.gate) cls = 'current';
        return `<div class="gate ${cls}"><span class="gate-dot">${cls === 'done' ? icon('check', 12) : n}</span><small>${name}</small></div>${i < 4 ? '<span class="gate-line"></span>' : ''}`;
      }).join('');
      const milestoneRows = (selected.milestones || []).map(m => `<div class="milestone ${m.done ? 'done' : ''}"><span class="ms-check">${m.done ? icon('check', 12) : ''}</span><div><strong>${esc(m.name)}</strong><small>Due ${esc(m.due)}</small></div><span class="ms-status">${m.done ? 'Complete' : 'Open'}</span></div>`).join('');
      const kpiRows = (selected.kpis || []).map(k => `<div class="kpi-outcome"><div class="kpi-outcome-top"><span>${esc(k.name)}</span><strong>${esc(k.current)} <small>/ ${esc(k.target)}</small></strong></div>${UI.bar(kpiPct(k), 'linear-gradient(90deg,#7fb2ff,#8de3c1)')}</div>`).join('');
      const evidence = (selected.evidence || []).map(e => `<div class="evidence-row">${icon('file', 14)}<span>${esc(e)}</span>${icon('check', 12)}</div>`).join('');
      const actionAudit = ex.audit.filter(a => a.ref === selected.ref).slice().reverse().slice(0, 4);
      const auditMini = actionAudit.length ? actionAudit.map(a => `<div class="mini-audit"><span class="audit-dot"></span><div><strong>${esc(a.action)}</strong><small>${esc(a.actor)} · ${esc(a.role)} · ${esc(a.ts)}</small></div><span class="pill pill-${a.status === 'Verified' || a.status === 'Approved' || a.status === 'Effective' ? 'mint' : 'gold'} pill-xs">${esc(a.status)}</span></div>`).join('') : `<div class="empty-audit">No ledger entries yet — approvals and gate advances appear here immediately.</div>`;

      let actionBtn = '';
      if (selected.status === 'Awaiting authorization') actionBtn = `<button class="btn btn-primary" data-action="exec-approve" data-id="${selected.id}">${icon('checkSquare', 15)} Approve & release</button>`;
      else if (selected.status === 'In execution' && selected.gate < 5) actionBtn = `<button class="btn btn-primary" data-action="exec-advance" data-id="${selected.id}">Advance to ${STAGE_NAMES[selected.gate]} ${icon('arrowRight', 14)}</button>`;
      else if (selected.status === 'In execution' && selected.gate >= 5) actionBtn = `<button class="btn btn-primary" data-action="exec-verify" data-id="${selected.id}">${icon('shield', 15)} Verify outcome</button>`;
      else actionBtn = `<span class="verified-badge">${icon('checkSquare', 16)} Outcome verified</span>`;

      detailHtml = `
        <div class="exec-detail-head">
          <div>
            <div class="exec-ref-row"><span class="action-ref">${esc(selected.ref)}</span><span class="pill pill-${selected.status === 'Verified' ? 'mint' : selected.status === 'In execution' ? 'blue' : 'gold'}">${esc(selected.status)}</span><span class="pill pill-neutral">${esc(selected.type)}</span></div>
            <h2>${esc(selected.title)}</h2>
            <p>${esc(selected.objective)}</p>
          </div>
          <div class="exec-actions">${actionBtn}</div>
        </div>
        <div class="exec-meta-row">
          <div><small>Accountable executive</small><strong>${esc(selected.owner)}</strong></div>
          <div><small>Executive sponsor</small><strong>${esc(selected.sponsor)}</strong></div>
          <div><small>Target completion</small><strong>${esc(selected.due)}</strong></div>
          <div><small>Stage gate</small><strong>${selected.status === 'Verified' ? '5 of 5 · closed' : selected.gate + ' of 5'}</strong></div>
          <div><small>Modeled value</small><strong>${fmt.b(selected.value, 2)}</strong><span>${esc(selected.unit)}</span></div>
        </div>
        <div class="gate-track">${gates}</div>
        <div class="exec-detail-grid">
          <div class="exec-block">
            <div class="side-section-title">Milestones</div>
            <div class="milestone-list">${milestoneRows}</div>
          </div>
          <div class="exec-block">
            <div class="side-section-title">Measurable outcomes</div>
            <div class="kpi-outcome-list">${kpiRows}</div>
            <div class="side-section-title" style="margin-top:22px">Evidence</div>
            <div class="evidence-list">${evidence}</div>
          </div>
        </div>
        <div class="exec-block audit-mini-block">
          <div class="side-section-title">Decision history · ${esc(selected.ref)}</div>
          <div class="mini-audit-list">${auditMini}</div>
        </div>`;
    }

    const auditRows = ex.audit.slice().reverse().slice(0, 16).map(a => `<tr>
      <td class="audit-time">${esc(a.ts)}</td>
      <td><span class="action-ref">${esc(a.ref)}</span></td>
      <td><strong>${esc(a.actor)}</strong><small>${esc(a.role)}</small></td>
      <td>${esc(a.action)}<small>${esc(a.detail)}</small></td>
      <td><span class="pill pill-${a.status === 'Verified' || a.status === 'Approved' || a.status === 'Effective' ? 'mint' : a.status === 'Escalated' ? 'coral' : 'gold'} pill-xs">${esc(a.status)}</span></td>
    </tr>`).join('');

    return `
    <div class="view execution-view">
      ${secHead('Executive Execution Center · governed simulated actions', 'Execution <em>Center</em>', 'Turn the chosen strategy into accountable actions, stage-gated funding and measurable outcomes — with an auditable decision history behind every commitment.', `
        <button class="btn btn-ghost" data-action="open-briefing">${icon('file', 15)} Board briefing</button>
        <button class="btn btn-primary" data-action="go-scenario">${icon('sliders', 15)} Open scenario studio</button>`)}

      <div class="kpi-strip kpi-strip-5">
        ${kpi('Capital released', fmt.b(capitalReleased, 2), 'Stage-gated · within $4.0B annual envelope')}
        ${kpi('Active governed actions', activeCount.toString(), ex.actions.length + ' total · ' + verified.length + ' verified')}
        ${kpi('Milestones complete', Math.round(msDone / Math.max(1, allMs.length) * 100) + '%', msDone + ' of ' + allMs.length + ' across the portfolio')}
        ${kpi('Value under governance', fmt.b(govValue, 2), 'modeled annual EBITDA + EV outcomes')}
        ${kpi('Audit events', ex.audit.length.toString(), 'append-only in this browser session')}
      </div>

      <div class="exec-layout">
        <aside class="card exec-list">
          <div class="card-head compact"><div><div class="card-kicker">GOVERNED ACTIONS</div><h3>Portfolio of decisions</h3></div><span class="stream-count">${ex.actions.length}</span></div>
          <div class="action-list">${actionCards}</div>
          <div class="stream-foot">${icon('info', 13)} New actions are created when you approve a strategy or authorize an intervention.</div>
        </aside>
        <div class="card exec-detail" id="exec-detail">${detailHtml}</div>
      </div>

      <div class="card ledger-card">
        <div class="card-head">
          <div><div class="card-kicker">DECISION LEDGER · APPEND-ONLY WITHIN THIS SESSION</div><h3>Every choice leaves a trace</h3></div>
          <button class="link-btn" data-action="reset-session">${icon('refresh', 13)} Restore seed data</button>
        </div>
        <div class="table-scroll">
          <table class="data-table ledger-table">
            <thead><tr><th>Timestamp</th><th>Reference</th><th>Actor</th><th>Decision / event</th><th>Status</th></tr></thead>
            <tbody>${auditRows}</tbody>
          </table>
        </div>
        <div class="table-foot">${icon('shield', 13)} Simulated governance. Ledger entries are generated locally and stored in this browser only; they are not a legal or accounting record. All actions, owners and outcomes are synthetic.</div>
      </div>
      ${methodNote('Execution Center holds simulated commitments only. Approvals, gate advances and verification do not commit real capital. Actions created from other views inherit the selected scenario or intervention economics; the ledger records actor role, reference and modeled value.')}
    </div>`;
  };

  /* ======================================================================
     BOARD BRIEFING (printable)
     ====================================================================== */
  Views.briefing = function (ctx) {
    const { state, base, exec, opt, val, capEval } = ctx;
    const ex = state.execution;
    const caseLabel = ctx.scenarioLabel;
    const exDelta = exec.ev - base.ev;
    const optGap = opt.ev - exec.ev;
    const bridge = ctx.bridge;
    const risks = D.events.filter(e => e.direction === 'risk').sort((a, b) => b.exposure.ev - a.exposure.ev).slice(0, 3);
    const topOpps = val.rows.slice().sort((a, b) => b.riskAdjusted - a.riskAdjusted).slice(0, 4);
    const selectedProjects = (capEval.selected || []).slice().sort((a, b) => b.npv - a.npv).slice(0, 4);
    const audits = ex.audit.slice().reverse().slice(0, 6);
    const activeActions = ex.actions.filter(a => a.status !== 'Verified').slice(0, 6);
    const checks = E.validateModel();

    let recTitle, recBody;
    if (optGap > 0.25) {
      recTitle = `Approve the executive case and close the ${fmt.b(optGap, 1)} value gap`;
      recBody = `The executive case values Meridian at ${fmt.b(exec.ev, 1)}, ${fmt.bs(exDelta, 1)} versus the standing plan. The optimized investment posture reaches ${fmt.b(opt.ev, 1)} within the same external assumptions, primarily by reallocating capital toward automation, pricing and supply resilience. We recommend approving the strategy direction and authorizing management to bring back a stage-gated capital plan that closes the gap without exceeding 2.6× leverage.`;
    } else if (exDelta > 0.5) {
      recTitle = `Approve the ${caseLabel} and release Stage 1 capital`;
      recBody = `The ${caseLabel} values Meridian at ${fmt.b(exec.ev, 1)}, ${fmt.bs(exDelta, 1)} versus the standing plan, with FY2031 EBITDA of ${fmt.b(exec.ebitda5, 2)} and ROIC of ${fmt.pct(exec.roic5, 1)}. The case is within the modeled frontier. We recommend approving the strategy and releasing capital in stage-gated tranches against the milestones in Section 3.`;
    } else {
      recTitle = 'Maintain the plan of record and fund resilience-first moves';
      recBody = `The current case values Meridian at ${fmt.b(exec.ev, 1)}, broadly in line with the standing plan. The model identifies ${fmt.b(val.riskAdjusted / 1000, 2)} of annual risk-adjusted value creation opportunities, led by pricing, procurement and automation. We recommend maintaining capital discipline while funding the highest-feasibility, shortest-payback initiatives and pre-authorizing the top resilience intervention.`;
    }

    const bridgeRows = bridge.steps.length ? bridge.steps.map(s => `<tr><td>${esc(s.label)}</td><td class="num ${s.delta >= 0 ? 'pos' : 'neg'}">${fmt.bs(s.delta, 2)}</td></tr>`).join('') : `<tr><td>No change from baseline</td><td class="num">$0.00B</td></tr>`;

    const metricRows = [
      ['Revenue · FY2031', r => fmt.b(r.revenue5, 1)],
      ['EBITDA · FY2031', r => fmt.b(r.ebitda5, 2)],
      ['EBITDA margin · FY2031', r => fmt.pct(r.margin5, 1)],
      ['5-year cumulative FCF', r => fmt.b(r.fcfCum, 1)],
      ['ROIC · FY2031', r => fmt.pct(r.roic5, 1)],
      ['Net debt / EBITDA · FY2031', r => fmt.x(r.leverage5, 2)],
      ['Resilience index', r => Math.round(r.resilience) + ' / 100'],
      ['Enterprise value today', r => fmt.b(r.ev, 1)],
      ['Value vs. baseline', r => fmt.bs(r.ev - base.ev, 1)]
    ].map(([label, f]) => `<tr><td>${label}</td><td class="num">${f(base)}</td><td class="num">${f(exec)}</td><td class="num">${f(opt)}</td></tr>`).join('');

    const oppRows = topOpps.map((o, i) => `<tr><td class="num">${i + 1}</td><td><strong>${esc(o.title)}</strong><small>${esc(o.category)} · ${esc(o.owner)}</small></td><td class="num">${fmt.m(o.riskAdjusted)}</td><td class="num">${o.feasibility}%</td><td class="num">${o.time} mo</td></tr>`).join('');
    const projectRows = selectedProjects.map(p => `<tr><td><strong>${esc(p.name)}</strong><small>${esc(p.category)}</small></td><td class="num">${fmt.m(p.cost)}</td><td class="num pos">+${fmt.m(p.npv)}</td><td class="num">${fmt.pct(p.irr, 1)}</td><td class="num">${p.risk}</td></tr>`).join('');
    const riskRows = risks.map(e => {
      const rec = E.eventEconomics(e, E.eventEconomics(e, 0).recIdx);
      return `<tr><td><strong>${esc(e.title)}</strong><small>${esc(e.category)} · ${e.horizon}-month window</small></td><td class="num neg">${fmt.b(e.exposure.ev / 1000, 2)}</td><td>${esc(rec.recOpt.name)}</td><td class="num pos">${fmt.ms(rec.recNet)}</td></tr>`;
    }).join('');
    const actionRows = activeActions.map(a => `<tr><td><span class="brief-ref">${esc(a.ref)}</span></td><td><strong>${esc(a.title)}</strong><small>${esc(a.type)} · ${esc(a.owner)}</small></td><td>${esc(a.status)}</td><td>${esc(a.due)}</td><td class="num">${fmt.b(a.value, 2)}</td></tr>`).join('');
    const auditRows = audits.map(a => `<tr><td class="brief-time">${esc(a.ts)}</td><td><span class="brief-ref">${esc(a.ref)}</span></td><td>${esc(a.actor)} · ${esc(a.role)}</td><td>${esc(a.action)}</td><td>${esc(a.status)}</td></tr>`).join('');

    return `
    <div class="briefing-shell">
      <div class="briefing-toolbar">
        <div><span class="live-dot"></span><strong>Board briefing preview</strong><small>Reflects: ${esc(caseLabel)} · 30 December 2026</small></div>
        <div class="briefing-toolbar-actions">
          <button class="btn btn-ghost btn-sm" data-action="close-briefing">Close</button>
          <button class="btn btn-primary btn-sm" data-action="print-briefing">${icon('download', 14)} Print / Save PDF</button>
        </div>
      </div>
      <div class="briefing-scroll">
        <article class="briefing-sheet" id="briefing-sheet">
          <div class="brief-page brief-cover">
            <div class="brief-brand"><div class="brief-mark">M</div><div><strong>MERIDIAN INDUSTRIAL</strong><span>Board of Directors · Strategic briefing</span></div><div class="brief-class">Strictly private &amp; confidential<br>Synthetic simulation</div></div>
            <div class="brief-cover-mid">
              <div class="brief-kicker">FY2027–FY2031 · Strategy & capital allocation</div>
              <h1>Choosing the next <em>five years</em></h1>
              <p class="brief-deck">A board-ready view of the ${esc(caseLabel).toLowerCase()}, the value at stake, the capital required and the decisions requested today.</p>
            </div>
            <div class="brief-cover-stats">
              <div><span>Enterprise value</span><strong>${fmt.b(exec.ev, 1)}</strong><small>${fmt.bs(exDelta, 1)} vs. plan · optimized ${fmt.b(opt.ev, 1)}</small></div>
              <div><span>FY2031 EBITDA</span><strong>${fmt.b(exec.ebitda5, 2)}</strong><small>${fmt.pct(exec.margin5, 1)} margin</small></div>
              <div><span>5-year capital program</span><strong>${fmt.b(exec.capitalProgram, 1)}</strong><small>capex ${fmt.b(exec.totalCapex, 1)} + M&A ${fmt.b(exec.totalMA, 1)}</small></div>
            </div>
            <div class="brief-cover-foot"><span>Prepared by HeartBeatAgents Enterprise Twin</span><span>30 December 2026 · Version 1.0</span></div>
          </div>

          <div class="brief-page">
            <div class="brief-page-head"><span>01</span><h2>Executive summary & decision requested</h2><small>Meridian Industrial · Board briefing</small></div>
            <div class="brief-rec">
              <div class="brief-rec-label">Recommendation</div>
              <h3>${esc(recTitle)}</h3>
              <p>${esc(recBody)}</p>
            </div>
            <div class="brief-two-col">
              <div>
                <h4>Why this case</h4>
                <ul class="brief-list">
                  <li><strong>Value:</strong> ${fmt.b(exec.ev, 1)} enterprise value today, ${fmt.bs(exDelta, 1)} vs. the standing plan; optimized case reaches ${fmt.b(opt.ev, 1)} under the same external assumptions.</li>
                  <li><strong>Growth:</strong> revenue CAGR of ${fmt.pcts(exec.revenueCAGR, 1)} to ${fmt.b(exec.revenue5, 1)} by FY2031, led by Energy Systems and Semiconductor Equipment.</li>
                  <li><strong>Productivity:</strong> FY2031 EBITDA margin of ${fmt.pct(exec.margin5, 1)} and ROIC of ${fmt.pct(exec.roic5, 1)}, ${fmt.bps(exec.roic5 - 0.082)} above WACC.</li>
                  <li><strong>Resilience:</strong> ${Math.round(exec.resilience)}/100 resilience index with ${fmt.x(exec.leverage5, 2)} net leverage and ${fmt.pct(exec.utilization5, 1)} capacity utilization.</li>
                  <li><strong>Capital:</strong> ${fmt.b(exec.capitalProgram, 1)} five-year program, within the ${fmt.b(exec.capitalProgram, 1)} modeled envelope; ${fmt.b(val.riskAdjusted / 1000, 2)} of risk-adjusted annual value opportunities identified.</li>
                </ul>
              </div>
              <div class="brief-decision-box">
                <h4>Decisions requested</h4>
                <ol>
                  <li><strong>Approve</strong> the ${esc(caseLabel)} as the FY2027–31 plan of record.</li>
                  <li><strong>Authorize</strong> Stage 1 capital of ${fmt.b(Math.min(exec.capex, 2.0), 2)} and stage-gated release thereafter.</li>
                  <li><strong>Direct</strong> management to fund the top three value initiatives and close the ${fmt.b(Math.max(0, optGap), 1)} gap to the modeled frontier.</li>
                  <li><strong>Pre-authorize</strong> the top resilience intervention and report progress at the next board meeting.</li>
                </ol>
                <div class="brief-decision-foot">Decisions are simulated in the twin and recorded in the governance ledger.</div>
              </div>
            </div>
            <table class="brief-table">
              <thead><tr><th>Key financials · FY2026–FY2031</th><th class="num">Baseline</th><th class="num">Executive</th><th class="num">Optimized</th></tr></thead>
              <tbody>${metricRows}</tbody>
            </table>
            <div class="brief-note">Deterministic model outputs. Enterprise value = PV of FY2027–31 FCFF plus 14.0× FY2031 EBITDA, discounted at 8.2%. All figures USD; synthetic data.</div>
            <div class="brief-page-foot"><span>Meridian Industrial · Board briefing</span><span>1</span></div>
          </div>

          <div class="brief-page">
            <div class="brief-page-head"><span>02</span><h2>How value is created & where capital goes</h2><small>Meridian Industrial · Board briefing</small></div>
            <div class="brief-two-col">
              <div>
                <h4>Value bridge · baseline to executive</h4>
                <table class="brief-table brief-table-compact"><thead><tr><th>Driver</th><th class="num">EV impact</th></tr></thead><tbody>${bridgeRows}<tr class="brief-total"><td>Enterprise value change</td><td class="num ${exDelta >= 0 ? 'pos' : 'neg'}">${fmt.bs(exDelta, 2)}</td></tr></tbody></table>
                <div class="brief-note">Additive attribution; each step applies one lever group in sequence. Sum reconciles exactly to the enterprise-value change.</div>
                <h4 style="margin-top:18px">Capital allocation · selected portfolio</h4>
                <div class="brief-kpi-row">
                  <div><small>Capital deployed</small><strong>${fmt.b(capEval.cost / 1000, 1)}</strong></div>
                  <div><small>Portfolio NPV</small><strong class="pos">+${fmt.b(capEval.npv / 1000, 1)}</strong></div>
                  <div><small>Blended IRR</small><strong>${fmt.pct(capEval.irr, 1)}</strong></div>
                  <div><small>Risk index</small><strong>${capEval.risk.toFixed(1)}</strong></div>
                </div>
                <table class="brief-table brief-table-compact"><thead><tr><th>Project</th><th class="num">Capital</th><th class="num">NPV</th><th class="num">IRR</th><th class="num">Risk</th></tr></thead><tbody>${projectRows || '<tr><td colspan="5">No capital plan selected.</td></tr>'}</tbody></table>
              </div>
              <div>
                <h4>Value creation priorities</h4>
                <table class="brief-table brief-table-compact"><thead><tr><th class="num">#</th><th>Initiative</th><th class="num">Annual EBITDA</th><th class="num">Feas.</th><th class="num">Time</th></tr></thead><tbody>${oppRows}</tbody></table>
                <div class="brief-note">${fmt.b(val.gross / 1000, 2)} gross → ${fmt.b(val.deduped / 1000, 2)} de-duplicated → ${fmt.b(val.riskAdjusted / 1000, 2)} risk-adjusted. Overlap guardrail applied before aggregation.</div>
                <h4 style="margin-top:18px">Principal risks & pre-approved responses</h4>
                <table class="brief-table brief-table-compact"><thead><tr><th>Risk</th><th class="num">EV at risk</th><th>Recommended response</th><th class="num">Net value</th></tr></thead><tbody>${riskRows}</tbody></table>
              </div>
            </div>
            <div class="brief-page-foot"><span>Meridian Industrial · Board briefing</span><span>2</span></div>
          </div>

          <div class="brief-page">
            <div class="brief-page-head"><span>03</span><h2>Governance, evidence & next 100 days</h2><small>Meridian Industrial · Board briefing</small></div>
            <h4>Active governed actions</h4>
            <table class="brief-table brief-table-compact"><thead><tr><th>Reference</th><th>Action</th><th>Status</th><th>Due</th><th class="num">Modeled value</th></tr></thead><tbody>${actionRows || '<tr><td colspan="5">No active actions.</td></tr>'}</tbody></table>
            <div class="brief-two-col" style="margin-top:18px">
              <div>
                <h4>Next 100 days</h4>
                <ol class="brief-timeline">
                  <li><strong>Days 1–30 · Mandate & capital release.</strong> Board resolution, funding release, owner scorecards and baseline KPI lock.</li>
                  <li><strong>Days 31–60 · Mobilize no-regret moves.</strong> Launch pricing governance, dual-sourcing RFQs and automation wave purchase orders.</li>
                  <li><strong>Days 61–100 · First value checkpoint.</strong> Verify early run-rate EBITDA, update risk register and re-run the twin with actuals.</li>
                </ol>
                <h4 style="margin-top:16px">Analytical integrity</h4>
                <ul class="brief-list brief-list-small">
                  <li>All statements, cash flows and valuations reconcile through one deterministic engine; ${checks.filter(c => c.pass).length} of ${checks.length} model checks pass.</li>
                  <li>Deterministic outputs, probabilistic forecasts and scenario assumptions are explicitly labeled in every view.</li>
                  <li>Value-creation initiatives are de-duplicated before aggregation; capital projects are additive by design and dependency-checked.</li>
                  <li>All data, events, suppliers, facilities and execution outcomes are synthetic or simulated.</li>
                </ul>
              </div>
              <div>
                <h4>Decision ledger excerpt</h4>
                <table class="brief-table brief-table-compact brief-ledger"><thead><tr><th>Time</th><th>Ref</th><th>Actor</th><th>Decision</th><th>Status</th></tr></thead><tbody>${auditRows}</tbody></table>
                <div class="brief-signoff">
                  <div><small>Prepared by</small><strong>HeartBeatAgents Enterprise Twin</strong><span>Model version 2.4 · synthetic dataset</span></div>
                  <div class="brief-signoff-mark"><span class="live-dot"></span> Built with HeartBeatAgents</div>
                </div>
              </div>
            </div>
            <div class="brief-disclaimer">This document is a synthetic demonstration. Meridian Industrial, its divisions, facilities, suppliers, employees, financial results, risks, initiatives and outcomes are fictional. Nothing herein is investment, legal, tax or accounting advice. Model outputs depend on assumptions; see the methodology notes in the application.</div>
            <div class="brief-page-foot"><span>Meridian Industrial · Board briefing</span><span>3</span></div>
          </div>
        </article>
      </div>
    </div>`;
  };

})();
