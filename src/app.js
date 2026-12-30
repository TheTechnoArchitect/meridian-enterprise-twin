/* Application shell, state, interaction and persistence. */
(function () {
  const { esc, fmt, icon } = UI;
  const E = Engine, D = window.D, V = window.Views;

  const BASE_RUN = E.runModel(E.defaultScenario());
  const HISTORY = E.buildHistory();
  const LS_KEY = 'meridian_twin_exec_v1';
  const STAGE_NAMES = ['Mandate', 'Authorize', 'Mobilize', 'Deliver', 'Verify'];

  function freshExecution() {
    return {
      actions: JSON.parse(JSON.stringify(D.seedActions)),
      audit: JSON.parse(JSON.stringify(D.seedAudit)),
      selectedAction: 'A01'
    };
  }
  function loadExecution() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.actions) && Array.isArray(parsed.audit)) return parsed;
      }
    } catch (e) { /* ignore */ }
    return freshExecution();
  }
  function saveExecution() {
    try { localStorage.setItem(LS_KEY, JSON.stringify({ actions: state.execution.actions, audit: state.execution.audit })); } catch (e) { /* ignore */ }
  }

  const state = {
    view: (location.hash || '#command').replace('#', '') || 'command',
    scenario: E.defaultScenario(),
    source: 'baseline',
    future: { metric: 'revenue' },
    twin: { layer: 'all', division: 'all', selected: null, zoom: 1 },
    disruption: { tab: 'pressure' },
    shock: { type: 'tariff', severity: 55, duration: 12, buffer: 12, dual: 20, passThrough: 30, result: null, dirty: false },
    sim: { selected: 'E02', options: {}, authorized: {}, resolved: {}, authOption: {}, ref: {}, time: {}, streamRunning: false },
    capital: { capexBudget: 8.5, maBudget: 4.0, riskTol: 55, minLiquidity: 2.0, maxLeverage: 2.25, selectedIds: [], frontier: [], feasibleCount: 0, manual: false },
    value: { selected: D.opportunities.map(o => o.id), filter: 'All', sort: 'priority', expanded: null },
    execution: loadExecution(),
    briefingOpen: false
  };
  if (!V[state.view]) state.view = 'command';

  // Initial capital optimization and shock result
  (function initComputations() {
    const res = E.optimizeCapital(capParams());
    state.capital.selectedIds = res.selectedIds.slice();
    state.capital.frontier = res.frontier;
    state.capital.feasibleCount = res.feasibleCount;
    state.shock.result = E.runShock(state.shock, state.scenario);
  })();

  function capParams() {
    const c = state.capital;
    return { capexBudget: c.capexBudget, maBudget: c.maBudget, riskTol: c.riskTol, minLiquidity: c.minLiquidity, maxLeverage: c.maxLeverage };
  }

  function scenarioChanged(s = state.scenario) {
    const d = E.defaultScenario();
    return E.SCENARIO_KEYS.some(k => Math.abs((s[k] == null ? 0 : s[k]) - d[k]) > 1e-6);
  }
  function scenarioLabel() {
    if (state.source === 'optimized') return 'Optimized case';
    if (state.source === 'capital') return 'Capital plan case';
    if (state.source === 'strategy') return 'Strategy case';
    if (scenarioChanged()) return 'Executive case';
    return 'Baseline plan';
  }

  function getContext() {
    const base = BASE_RUN;
    const exec = E.runModel(state.scenario);
    const ext = { demand: state.scenario.demand, tariff: state.scenario.tariff, commodity: state.scenario.commodity };
    const optData = E.optimizeStrategy(ext);
    const opt = optData.best.result;
    const optScenario = optData.best.scenario;
    const capEval = E.evaluateSelection(state.capital.selectedIds, capParams());
    capEval.constraints = capEval.constraints || {};
    const val = E.computeValue(state.value.selected);
    const bridge = E.valueBridge(state.scenario);
    let mc = null, monthly = null;
    if (state.view === 'future') {
      mc = E.monteCarlo(state.scenario);
      monthly = E.monthlyForecast(state.scenario, mc);
    }
    return {
      state, base, exec, opt, optScenario, optData, capEval, val, bridge, mc, monthly, history: HISTORY,
      changed: scenarioChanged(), scenarioLabel: scenarioLabel(),
      ext
    };
  }

  /* ---------------------------------------------------------------------
     Rendering
     --------------------------------------------------------------------- */
  function updateTopbar(ctx) {
    const chip = document.getElementById('topbar-scenario');
    if (chip) chip.innerHTML = `<span class="scenario-dot ${ctx.state.source}"></span><span class="topbar-chip-text"><small>SCENARIO</small><strong>${esc(ctx.scenarioLabel)}</strong></span>${icon('chevronDown', 13)}`;
    const ev = document.getElementById('topbar-ev');
    if (ev) ev.innerHTML = `<span class="micro-label">CASE EV</span><strong>${fmt.b(ctx.exec.ev, 1)}</strong><em class="${ctx.exec.ev - ctx.base.ev >= 0 ? 'pos' : 'neg'}">${fmt.bs(ctx.exec.ev - ctx.base.ev, 1)}</em>`;
  }

  function render(opts = {}) {
    const y = opts.scrollTop ? 0 : window.scrollY;
    const ctx = getContext();
    window.App.lastCtx = ctx;
    document.querySelectorAll('.nav-item').forEach(el => el.classList.toggle('active', el.dataset.view === state.view));
    updateTopbar(ctx);
    const root = document.getElementById('view-root');
    root.innerHTML = V[state.view](ctx);
    if (state.briefingOpen) {
      const ov = document.getElementById('overlay');
      ov.innerHTML = V.briefing(ctx);
      ov.classList.add('open');
      document.body.classList.add('modal-open');
    } else {
      const ov = document.getElementById('overlay');
      ov.innerHTML = '';
      ov.classList.remove('open');
      document.body.classList.remove('modal-open');
    }
    if (state.view === 'twin') attachMapHover();
    window.scrollTo(0, y);
  }
  function renderPreserve() { render({ scrollTop: false }); }

  function updateOverlay() {
    if (!state.briefingOpen) return;
    const ctx = getContext();
    const ov = document.getElementById('overlay');
    ov.innerHTML = V.briefing(ctx);
    ov.classList.add('open');
    document.body.classList.add('modal-open');
  }

  function navigate(view) {
    if (!V[view]) return;
    if (state.view === 'disruption' && view !== 'disruption') stopStream();
    const changing = state.view !== view;
    state.view = view;
    try { history.replaceState(null, '', '#' + view); } catch (e) { location.hash = view; }
    render({ scrollTop: changing });
  }

  function toast(msg, tone = 'mint') {
    const host = document.getElementById('toasts');
    if (!host) return;
    const el = document.createElement('div');
    el.className = 'toast toast-' + tone;
    el.innerHTML = `${icon(tone === 'warn' ? 'alert' : tone === 'info' ? 'info' : 'check', 15)}<span>${msg}</span>`;
    host.appendChild(el);
    while (host.children.length > 4) host.removeChild(host.firstChild);
    setTimeout(() => { el.classList.add('leaving'); setTimeout(() => el.remove(), 320); }, 3800);
  }

  /* ---------------------------------------------------------------------
     Time helpers
     --------------------------------------------------------------------- */
  const pad2 = n => String(n).padStart(2, '0');
  function nowParts() {
    const real = new Date();
    return { hh: pad2(real.getHours()), mm: pad2(real.getMinutes()) };
  }
  function nowStamp() { const p = nowParts(); return `2026-12-30 ${p.hh}:${p.mm}`; }
  function prettyNow() { const p = nowParts(); return `30 Dec 2026 · ${p.hh}:${p.mm} ET`; }
  function nextSeq(prefix, existing, pad = 4) {
    let max = 0;
    existing.forEach(x => { const m = String(x).match(/(\d+)$/); if (m) max = Math.max(max, parseInt(m[1], 10)); });
    return prefix + String(max + 1).padStart(pad, '0');
  }
  function nextActionId() { return nextSeq('A', state.execution.actions.map(a => a.id), 2); }
  function nextMdrRef() { return nextSeq('MDR-2026-', state.execution.audit.map(a => a.ref).filter(r => r.startsWith('MDR'))); }
  function nextEventRef() { return nextSeq('EVT-2026-', Object.values(state.sim.ref)); }

  function addAudit({ actor, role, action, detail, ref, status }) {
    state.execution.audit.push({ id: 'L' + Date.now() + Math.floor(Math.random() * 900), ts: nowStamp(), actor, role, action, detail, ref, status });
    saveExecution();
  }
  function createAction(a) {
    const action = Object.assign({
      id: nextActionId(), ref: nextMdrRef(), status: 'Awaiting authorization', gate: 1, progress: 10,
      due: 'Q4 2027', owner: 'CFO', sponsor: 'CEO', type: 'Strategy', value: 0, unit: 'B annual EBITDA',
      objective: '', milestones: [], kpis: [], evidence: []
    }, a);
    state.execution.actions.push(action);
    state.execution.selectedAction = action.id;
    saveExecution();
    return action;
  }

  /* ---------------------------------------------------------------------
     Scenario interactions
     --------------------------------------------------------------------- */
  const LEVER_META = {
    demand: { min: 0.5, max: 6.5, group: 'demand' },
    pricing: { min: -3, max: 4, group: 'demand' },
    tariff: { min: 0, max: 25, group: 'trade' },
    commodity: { min: 70, max: 150, group: 'trade' },
    automation: { min: 0, max: 1.2, group: 'prod' },
    diversification: { min: 0, max: 100, group: 'prod' },
    footprint: { min: 0, max: 100, group: 'prod' },
    capex: { min: 3.0, max: 6.5, group: 'capital' },
    ma: { min: 0, max: 8, group: 'capital' }
  };
  function leverLabel(key, v) {
    switch (key) {
      case 'demand': return v.toFixed(1) + '%';
      case 'pricing': return (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(1) + '%';
      case 'tariff': return v.toFixed(1) + '%';
      case 'commodity': return Math.round(v).toString();
      case 'automation': return fmt.b(v, 2) + '/yr';
      case 'diversification': return Math.round(v) + '%';
      case 'footprint': return Math.round(v) + '%';
      case 'capex': return fmt.b(v, 1) + '/yr';
      case 'ma': return fmt.b(v, 1);
    }
    return v;
  }
  let scenarioTimer = null;
  function handleScenarioInput(input) {
    const key = input.dataset.scenarioKey;
    const v = parseFloat(input.value);
    state.scenario[key] = v;
    if (state.source === 'baseline' || state.source === 'optimized') state.source = 'executive';
    const label = document.querySelector(`[data-val-for="${key}"]`);
    if (label) label.textContent = leverLabel(key, v);
    const meta = LEVER_META[key];
    if (meta) input.style.setProperty('--fill', ((v - meta.min) / (meta.max - meta.min) * 100).toFixed(1) + '%');
    input.closest('.slider-row')?.classList.add('changed');
    if (scenarioTimer) clearTimeout(scenarioTimer);
    const delay = ['demand', 'tariff', 'commodity'].includes(key) ? 180 : 45;
    scenarioTimer = setTimeout(() => { scenarioTimer = null; refreshScenario(); }, delay);
  }
  function refreshScenario() {
    if (state.view !== 'scenario') return;
    const ctx = getContext();
    window.App.lastCtx = ctx;
    const html = V.scenario(ctx);
    const temp = document.createElement('div');
    temp.innerHTML = html;
    const newMain = temp.querySelector('#studio-main');
    const newTop = temp.querySelector('#studio-topbar');
    const mainEl = document.getElementById('studio-main');
    const topEl = document.getElementById('studio-topbar');
    if (mainEl && newMain) mainEl.innerHTML = newMain.innerHTML;
    if (topEl && newTop) topEl.innerHTML = newTop.innerHTML;
    updateTopbar(ctx);
  }
  function applyQuick(kind) {
    const sc = Object.assign({}, state.scenario);
    if (kind === 'tariff') sc.tariff = 12;
    if (kind === 'demand') sc.demand = Math.min(6.5, sc.demand + 1);
    if (kind === 'automation') { sc.automation = Math.min(1.2, sc.automation + 0.6); sc.capex = Math.min(6.5, sc.capex + 0.6); }
    state.scenario = sc;
    state.source = 'executive';
    navigate('scenario');
    toast(kind === 'tariff' ? 'Tariff rate set to 12% — scenario recalculated' : kind === 'demand' ? 'Demand growth +1pt — scenario recalculated' : 'Automation +$0.6B/yr — scenario recalculated', 'info');
  }
  function resetScenario() {
    state.scenario = E.defaultScenario();
    state.source = 'baseline';
    renderPreserve();
    toast('Scenario reset to the plan of record', 'info');
  }
  function applyOptimized() {
    const ctx = getContext();
    state.scenario = Object.assign({}, ctx.optScenario);
    state.source = 'optimized';
    renderPreserve();
    toast(`Optimized levers adopted — enterprise value ${fmt.b(ctx.opt.ev, 1)}`, 'mint');
  }
  function approveStrategy() {
    const ctx = getContext();
    if (!ctx.changed) { toast('Move a lever or adopt the optimized case before approving a strategy', 'warn'); return; }
    const key = 'strategy:' + E.SCENARIO_KEYS.map(k => state.scenario[k]).join('|');
    const existing = state.execution.actions.find(a => a.sourceKey === key);
    if (existing) {
      state.execution.selectedAction = existing.id;
      guardar();
      toast(`This strategy is already governed as ${existing.ref}`, 'info');
      return;
    }
    const value = Math.max(0, ctx.exec.ev - ctx.base.ev);
    const action = createAction({
      title: `FY2027–31 strategy — ${ctx.scenarioLabel}`, type: 'Strategy', value, unit: 'B EV uplift',
      owner: 'CFO', sponsor: 'CEO', status: 'In execution', gate: 2, progress: 20, due: 'Q4 2027',
      objective: `Deliver the ${ctx.scenarioLabel}: FY2031 EBITDA of ${fmt.b(ctx.exec.ebitda5, 2)}, ROIC of ${fmt.pct(ctx.exec.roic5, 1)}, and enterprise value of ${fmt.b(ctx.exec.ev, 1)}.`,
      milestones: [
        { name: 'Board mandate & capital envelope approved', due: 'Q1 2027', done: true },
        { name: 'Stage 1 capital release and owner scorecards', due: 'Q1 2027', done: false },
        { name: 'First value checkpoint vs. model', due: 'Q3 2027', done: false },
        { name: 'Annual strategy re-baseline with actuals', due: 'Q4 2027', done: false }
      ],
      kpis: [
        { name: 'Enterprise value', target: fmt.b(ctx.exec.ev, 1), current: fmt.b(ctx.exec.ev, 1) },
        { name: 'FY2031 EBITDA', target: fmt.b(ctx.exec.ebitda5, 2), current: 'In delivery' },
        { name: 'ROIC · FY2031', target: fmt.pct(ctx.exec.roic5, 1), current: 'In delivery' }
      ],
      evidence: ['Scenario studio approval · ' + nowStamp(), `Value bridge ${fmt.bs(ctx.exec.ev - ctx.base.ev, 1)} vs. plan`, 'Stage-gated capital plan linked'],
      sourceKey: key
    });
    addAudit({ actor: 'CEO', role: 'Executive sponsor', action: `Approved strategy — ${ctx.scenarioLabel}`, detail: `Modeled EV ${fmt.b(ctx.exec.ev, 1)}, ${fmt.bs(ctx.exec.ev - ctx.base.ev, 1)} vs. baseline; capital program ${fmt.b(ctx.exec.capitalProgram, 1)}.`, ref: action.ref, status: 'Approved' });
    guardar();
    toast(`Strategy approved — governed action ${action.ref} created`, 'mint');
    renderPreserve();
  }
  function guardar() { saveExecution(); }

  /* ---------------------------------------------------------------------
     Event stream / Under Pressure
     --------------------------------------------------------------------- */
  let streamTimer = null;
  function stopStream() {
    if (streamTimer) clearInterval(streamTimer);
    streamTimer = null;
    state.sim.streamRunning = false;
  }
  function startStream() {
    if (streamTimer) clearInterval(streamTimer);
    streamTimer = setInterval(() => {
      if (state.view !== 'disruption' || !state.sim.streamRunning) { stopStream(); return; }
      const idx = D.events.findIndex(e => e.id === state.sim.selected);
      const next = D.events[(idx + 1) % D.events.length];
      state.sim.selected = next.id;
      renderPreserve();
    }, 3800);
  }
  function toggleStream() {
    if (state.sim.streamRunning) {
      stopStream();
      renderPreserve();
      toast('Event stream paused', 'info');
    } else {
      state.sim.streamRunning = true;
      state.disruption.tab = 'pressure';
      renderPreserve();
      startStream();
      toast('Event stream running — advancing every 4 seconds', 'info');
    }
  }
  let authTimer = null;
  function authorizeEvent() {
    if (state.disruption.tab !== 'pressure') return;
    const ev = D.eventMap[state.sim.selected] || D.events[0];
    const prelim = E.eventEconomics(ev, 0);
    const optIdx = state.sim.options[ev.id] != null ? state.sim.options[ev.id] : prelim.recIdx;
    const ec = E.eventEconomics(ev, optIdx);
    if (!ec.feasible) { toast('Selected response falls outside the exposure window', 'warn'); return; }
    if (state.sim.authorized[ev.id]) return;
    stopStream();
    const ref = nextEventRef();
    state.sim.authorized[ev.id] = true;
    state.sim.authOption[ev.id] = optIdx;
    state.sim.ref[ev.id] = ref;
    state.sim.time[ev.id] = prettyNow();
    renderPreserve();
    toast(`Intervention authorized — simulating execution`, 'info');
    if (authTimer) clearTimeout(authTimer);
    authTimer = setTimeout(() => {
      authTimer = null;
      state.sim.resolved[ev.id] = true;
      const upside = ev.direction === 'upside';
      addAudit({
        actor: 'CEO', role: 'Executive sponsor',
        action: `${upside ? 'Captured opportunity' : 'Authorized intervention'}: ${ev.title}`,
        detail: `${ec.opt.name}. ${fmt.m(ec.net)} net value ${upside ? 'captured' : 'protected'} vs. inaction; residual exposure ${Math.round(ec.residual * 100)}%; response cost ${fmt.m(ec.opt.cost)}.`,
        ref, status: 'Verified'
      });
      const existing = state.execution.actions.find(a => a.sourceKey === 'event:' + ev.id);
      if (!existing) {
        createAction({
          ref, title: `Intervention: ${ev.title.length > 64 ? ev.title.slice(0, 61) + '…' : ev.title}`,
          type: upside ? 'Opportunity' : 'Resilience', value: ec.net / 1000, unit: 'B EV protected / captured',
          owner: ev.category === 'Logistics' ? 'Chief Supply Chain Officer' : ev.category === 'Demand' ? 'COO' : 'COO',
          sponsor: 'CEO', status: 'In execution', gate: 2, progress: 25, due: 'Q3 2027',
          objective: `${upside ? 'Capture' : 'Mitigate'} the ${ev.category.toLowerCase()} event: ${ec.opt.name}. ${upside ? 'Captured' : 'Protected'} value is ${fmt.m(ec.net)} net of ${fmt.m(ec.opt.cost)} response cost.`,
          milestones: ev.execution.map((s, i) => ({ name: s.length > 72 ? s.slice(0, 69) + '…' : s, due: ['+2h', '+6h', '+18h', '+36h'][i] || '+2d', done: true })),
          kpis: [
            { name: 'Residual exposure', target: `≤ ${Math.round(ec.residual * 100)}%`, current: `${Math.round(ec.residual * 100)}%` },
            { name: 'Net value vs. inaction', target: fmt.m(ec.net), current: fmt.m(ec.net) }
          ],
          evidence: [`Signal: ${ev.signal.source}`, `Recommendation: ${ec.opt.name}`, `Execution verified ${prettyNow()}`],
          sourceKey: 'event:' + ev.id
        });
      }
      if (state.view === 'disruption' && state.disruption.tab === 'pressure') renderPreserve();
      toast(`${upside ? 'Upside captured' : 'State verified'} — ${fmt.m(ec.net)} net value ${upside ? 'captured' : 'protected'}`, 'mint');
    }, 1600);
  }
  function resetEvent() {
    const ev = D.eventMap[state.sim.selected]; if (!ev) return;
    delete state.sim.authorized[ev.id]; delete state.sim.resolved[ev.id]; delete state.sim.authOption[ev.id]; delete state.sim.ref[ev.id]; delete state.sim.time[ev.id];
    renderPreserve();
    toast('Event reset for re-simulation', 'info');
  }

  /* ---------------------------------------------------------------------
     Shock lab
     --------------------------------------------------------------------- */
  let shockTimer = null;
  function handleShockInput(input) {
    const key = input.dataset.shockKey;
    const v = parseFloat(input.value);
    state.shock[key] = v;
    state.shock.dirty = true;
    const val = input.closest('.shock-slider')?.querySelector('.slider-val');
    const unit = { severity: ' / 100', duration: ' months', buffer: ' days', dual: '%', passThrough: '%' }[key] || '';
    if (val) val.textContent = v + unit;
    const meta = { severity: [10, 100], duration: [3, 24], buffer: [0, 30], dual: [0, 100], passThrough: [0, 100] }[key];
    if (meta) input.style.setProperty('--fill', ((v - meta[0]) / (meta[1] - meta[0]) * 100).toFixed(1) + '%');
    if (shockTimer) clearTimeout(shockTimer);
  }
  function runShockNow() {
    state.shock.result = E.runShock(state.shock, state.scenario);
    state.shock.dirty = false;
    renderPreserve();
  }

  /* ---------------------------------------------------------------------
     Capital allocation
     --------------------------------------------------------------------- */
  function optimizeCapitalNow(showToast = true) {
    const res = E.optimizeCapital(capParams());
    state.capital.selectedIds = res.selectedIds.slice();
    state.capital.frontier = res.frontier;
    state.capital.feasibleCount = res.feasibleCount;
    state.capital.manual = false;
    if (showToast) toast(`Portfolio optimized — +${fmt.b(res.npv / 1000, 2)} NPV across ${res.selectedIds.length} projects`, 'mint');
    renderPreserve();
  }
  function toggleProject(id) {
    const ids = new Set(state.capital.selectedIds);
    if (ids.has(id)) {
      ids.delete(id);
      D.projects.filter(p => p.prereq === id && ids.has(p.id)).forEach(p => { ids.delete(p.id); toast(`Removed ${p.short} — prerequisite was deselected`, 'warn'); });
    } else {
      ids.add(id);
      const p = D.projectMap[id];
      if (p && p.prereq && !ids.has(p.prereq)) {
        ids.add(p.prereq);
        toast(`Added prerequisite: ${D.projectMap[p.prereq].name}`, 'info');
      }
    }
    state.capital.selectedIds = Array.from(ids);
    state.capital.manual = true;
    renderPreserve();
  }
  function applyCapital() {
    const ctx = getContext();
    if (!ctx.capEval.feasible) { toast('Portfolio breaches a constraint — optimize or adjust before applying', 'warn'); return; }
    const sc = E.capitalPlanToScenario(state.capital.selectedIds, { demand: state.scenario.demand, tariff: state.scenario.tariff, commodity: state.scenario.commodity });
    state.scenario = sc;
    state.source = 'capital';
    const key = 'capital:' + state.capital.selectedIds.slice().sort().join(',');
    if (!state.execution.actions.find(a => a.sourceKey === key)) {
      const action = createAction({
        title: `Capital plan — ${fmt.b(ctx.capEval.cost / 1000, 1)} portfolio`, type: 'Capital plan', value: ctx.capEval.cost / 1000, unit: 'B capex + M&A',
        owner: 'CFO', sponsor: 'CEO', status: 'Awaiting authorization', gate: 1, progress: 10, due: 'Q1 2027',
        objective: `Fund ${ctx.capEval.selected.length} projects across expansion, automation, R&D, market entry and M&A; portfolio NPV +${fmt.b(ctx.capEval.npv / 1000, 2)}, blended IRR ${fmt.pct(ctx.capEval.irr, 1)}.`,
        milestones: [
          { name: 'Investment committee review', due: 'Q1 2027', done: false },
          { name: 'Board approval of capital envelope', due: 'Q1 2027', done: false },
          { name: 'Stage 1 funding release', due: 'Q2 2027', done: false },
          { name: 'First portfolio value review', due: 'Q4 2027', done: false }
        ],
        kpis: [
          { name: 'Portfolio NPV', target: `+${fmt.b(ctx.capEval.npv / 1000, 2)}`, current: 'Pending approval' },
          { name: 'Blended IRR', target: fmt.pct(ctx.capEval.irr, 1), current: 'Pending approval' }
        ],
        evidence: [`Optimizer run · ${nowStamp()}`, `Capital ${fmt.b(ctx.capEval.capExCost || ctx.capEval.capexCost / 1000, 1)} capex + ${fmt.b(ctx.capEval.maCost / 1000, 1)} M&A`, `Risk ${ctx.capEval.risk.toFixed(1)} vs. tolerance ${ctx.capEval.params.riskTol}`],
        sourceKey: key
      });
      addAudit({ actor: 'Strategy Office', role: 'Portfolio management', action: 'Filed capital portfolio for authorization', detail: `${ctx.capEval.selected.length} projects · +${fmt.b(ctx.capEval.npv / 1000, 2)} NPV · risk ${ctx.capEval.risk.toFixed(1)}.`, ref: action.ref, status: 'Filed' });
      saveExecution();
    }
    navigate('scenario');
    toast(`Capital plan applied — enterprise value ${fmt.b(ctx.capEval.npv ? E.runModel(sc).ev : 0, 1)}`, 'mint');
  }

  /* ---------------------------------------------------------------------
     Value creation / projects
     --------------------------------------------------------------------- */
  function toggleValue(id) {
    const set = new Set(state.value.selected);
    if (set.has(id)) set.delete(id); else set.add(id);
    state.value.selected = Array.from(set);
    renderPreserve();
  }
  function promoteOpp(id) {
    const row = E.computeValue(state.value.selected).rows.find(r => r.id === id) || D.oppMap[id];
    if (!row) return;
    const existing = state.execution.actions.find(a => a.sourceKey === 'opp:' + id);
    if (existing) { state.execution.selectedAction = existing.id; saveExecution(); toast(`Already governed as ${existing.ref}`, 'info'); return; }
    const action = createAction({
      title: row.title, type: 'Value initiative', value: (row.riskAdjusted || row.value) / 1000, unit: 'B annual EBITDA',
      owner: row.owner, sponsor: row.category === 'Pricing' ? 'CCO' : 'COO', status: 'Awaiting authorization', gate: 1, progress: 10, due: row.time <= 6 ? 'Q2 2027' : row.time <= 12 ? 'Q4 2027' : 'Q2 2028',
      objective: row.desc,
      milestones: [
        { name: 'Business case and executive sponsor', due: 'Q1 2027', done: false },
        { name: 'Pilot design and baseline KPI lock', due: 'Q2 2027', done: false },
        { name: 'Scale deployment', due: 'Q4 2027', done: false },
        { name: 'Value audit vs. formula', due: 'Q4 2028', done: false }
      ],
      kpis: [
        { name: 'Annual run-rate EBITDA', target: fmt.m(row.riskAdjusted || row.value), current: '$0M' },
        { name: 'Time-to-value', target: `${row.time} months`, current: 'Not started' }
      ],
      evidence: [`Formula: ${row.formula || 'See Value Creation Engine'}`, `Feasibility ${row.feasibility}% · confidence ${Math.round((row.confidence || 0.85) * 100)}%`, `Overlap guardrail applied`],
      sourceKey: 'opp:' + id
    });
    addAudit({ actor: 'Strategy Office', role: 'Value office', action: 'Promoted value initiative to execution', detail: `${row.title} · ${fmt.m(row.riskAdjusted || row.value)} annual run-rate; feasibility ${row.feasibility}%.`, ref: action.ref, status: 'Filed' });
    saveExecution();
    toast(`Promoted to Execution Center — ${action.ref}`, 'mint');
    renderPreserve();
  }

  /* ---------------------------------------------------------------------
     Execution Center
     --------------------------------------------------------------------- */
  function findAction(id) { return state.execution.actions.find(a => a.id === id); }
  function execApprove(id) {
    const a = findAction(id); if (!a) return;
    a.status = 'In execution'; a.gate = Math.max(2, a.gate); a.progress = Math.max(20, a.progress);
    if (a.milestones[0]) a.milestones[0].done = true;
    addAudit({ actor: 'CEO', role: 'Executive sponsor', action: 'Approved & released funds', detail: `${a.title} · ${fmt.b(a.value, 2)} ${a.unit}; stage-gated against milestones.`, ref: a.ref, status: 'Approved' });
    saveExecution(); renderPreserve(); toast(`Approved — ${a.ref} moved into execution`, 'mint');
  }
  function execAdvance(id) {
    const a = findAction(id); if (!a || a.status !== 'In execution') return;
    a.gate = Math.min(5, a.gate + 1);
    a.progress = Math.min(100, Math.max(a.progress + 20, a.gate * 20));
    const mark = Math.min(a.milestones.length, a.gate - 1);
    a.milestones.forEach((m, i) => { if (i < mark) m.done = true; });
    const stage = STAGE_NAMES[a.gate - 1] || 'next gate';
    addAudit({ actor: a.owner, role: 'Accountable executive', action: a.gate >= 5 ? 'Delivery complete — ready for verification' : `Advanced to gate ${a.gate} · ${stage}`, detail: `${a.progress}% complete; ${a.milestones.filter(m => m.done).length} of ${a.milestones.length} milestones closed.`, ref: a.ref, status: a.gate >= 5 ? 'Ready' : 'In progress' });
    saveExecution(); renderPreserve(); toast(a.gate >= 5 ? 'Delivery complete — outcome ready for verification' : `Advanced to ${stage} — ${a.ref}`, 'info');
  }
  function execVerify(id) {
    const a = findAction(id); if (!a) return;
    a.status = 'Verified'; a.gate = 5; a.progress = 100;
    a.milestones.forEach(m => { m.done = true; });
    a.kpis.forEach(k => { if (k.current && /pending|in delivery|not started|^—$/i.test(k.current)) k.current = k.target; });
    addAudit({ actor: 'Internal Audit', role: 'Independent verification', action: 'Verified outcome', detail: `${a.title} · ${fmt.b(a.value, 2)} ${a.unit} verified against baseline; evidence attached.`, ref: a.ref, status: 'Verified' });
    saveExecution(); renderPreserve(); toast(`Outcome verified — ${a.ref}`, 'mint');
  }

  /* ---------------------------------------------------------------------
     Briefing / overlay
     --------------------------------------------------------------------- */
  function openBriefing() {
    const ctx = getContext();
    state.briefingOpen = true;
    const ov = document.getElementById('overlay');
    ov.innerHTML = V.briefing(ctx);
    ov.classList.add('open');
    document.body.classList.add('modal-open');
  }
  function closeBriefing() {
    state.briefingOpen = false;
    const ov = document.getElementById('overlay');
    ov.classList.remove('open');
    ov.innerHTML = '';
    document.body.classList.remove('modal-open');
  }

  /* ---------------------------------------------------------------------
     Twin interactions / hover
     --------------------------------------------------------------------- */
  function attachMapHover() {
    const wrap = document.getElementById('twin-map-wrap');
    const tip = document.getElementById('map-tip');
    if (!wrap || !tip) return;
    wrap.addEventListener('mousemove', e => {
      const g = e.target.closest ? e.target.closest('.map-node') : null;
      if (!g) { tip.classList.remove('show'); return; }
      const id = g.dataset.node;
      const n = D.facilityMap[id] || D.supplierMap[id] || D.marketMap[id];
      if (!n) return;
      let html;
      if (id[0] === 'F') html = `<strong>${esc(n.name)}</strong><span>${esc(D.divisionMap[n.div].name)} · ${esc(n.city)}</span><small>${fmt.b(n.revenue, 1)} revenue · ${fmt.pct(n.util, 0)} utilization · risk ${n.risk}</small>`;
      else if (id[0] === 'S') html = `<strong>${esc(n.name)}</strong><span>${esc(n.commodity)} · ${esc(n.city)}</span><small>${fmt.m(n.spend)} spend · ${n.single ? 'sole source' : 'dual qualified'} · risk ${n.risk}</small>`;
      else html = `<strong>${esc(n.name)}</strong><span>End market · ${fmt.b(n.rev, 1)} revenue</span><small>${fmt.pcts(n.growth, 1)} growth · tariff ${fmt.pct(n.tariff, 1)} · risk ${n.risk}</small>`;
      tip.innerHTML = html;
      tip.classList.add('show');
      const r = wrap.getBoundingClientRect();
      let x = e.clientX - r.left + 16, y = e.clientY - r.top + 16;
      if (x > r.width - 250) x -= 270;
      if (y > r.height - 100) y -= 92;
      tip.style.left = x + 'px'; tip.style.top = y + 'px';
    });
    wrap.addEventListener('mouseleave', () => tip.classList.remove('show'));
  }

  /* ---------------------------------------------------------------------
     Click delegation
     --------------------------------------------------------------------- */
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    if (el.disabled) return;
    const action = el.dataset.action;
    switch (action) {
      case 'set-view': navigate(el.dataset.view); break;
      case 'go-scenario': navigate('scenario'); break;
      case 'open-briefing': openBriefing(); break;
      case 'close-briefing': closeBriefing(); break;
      case 'print-briefing': window.print(); break;
      case 'quick-whatif': applyQuick(el.dataset.kind); break;
      case 'open-event': stopStream(); state.sim.selected = el.dataset.event; state.disruption.tab = 'pressure'; navigate('disruption'); break;
      case 'open-twin-division': state.twin.division = el.dataset.div; state.twin.selected = null; navigate('twin'); break;
      case 'open-value-opp': state.value.filter = 'All'; state.value.expanded = el.dataset.opp; navigate('value'); break;
      case 'twin-layer': state.twin.layer = el.dataset.layer; renderPreserve(); break;
      case 'twin-division': state.twin.division = el.dataset.div; state.twin.selected = null; renderPreserve(); break;
      case 'twin-select': state.twin.selected = el.dataset.node; renderPreserve(); break;
      case 'twin-clear': state.twin.selected = null; renderPreserve(); break;
      case 'twin-zoom': state.twin.zoom = Math.max(1, Math.min(1.8, (state.twin.zoom || 1) + (el.dataset.dir === 'in' ? 0.15 : -0.15))); renderPreserve(); break;
      case 'twin-reset': state.twin = { layer: 'all', division: 'all', selected: null, zoom: 1 }; renderPreserve(); break;
      case 'stress-node': {
        const id = el.dataset.node;
        state.disruption.tab = 'shock';
        state.shock.type = id && id[0] === 'S' ? 'supplier' : id && id[0] === 'F' ? 'logistics' : 'tariff';
        state.shock.severity = 70; state.shock.duration = 6;
        state.shock.result = E.runShock(state.shock, state.scenario); state.shock.dirty = false;
        navigate('disruption');
        toast('Shock Lab configured from selected node', 'info');
        break;
      }
      case 'future-metric': state.future.metric = el.dataset.metric; renderPreserve(); break;
      case 'disruption-tab': stopStream(); state.disruption.tab = el.dataset.tab; renderPreserve(); break;
      case 'sim-event': stopStream(); state.sim.selected = el.dataset.event; renderPreserve(); break;
      case 'sim-option': {
        const ev = D.eventMap[state.sim.selected]; if (!ev || state.sim.authorized[ev.id]) break;
        state.sim.options[ev.id] = parseInt(el.dataset.idx, 10); renderPreserve(); break;
      }
      case 'authorize-event': authorizeEvent(); break;
      case 'reset-event': resetEvent(); break;
      case 'toggle-stream': toggleStream(); break;
      case 'shock-type': {
        state.shock.type = el.dataset.type; state.shock.dirty = false;
        state.shock.result = E.runShock(state.shock, state.scenario); renderPreserve(); break;
      }
      case 'run-shock': runShockNow(); break;
      case 'reset-scenario': resetScenario(); break;
      case 'apply-optimized': applyOptimized(); break;
      case 'approve-strategy': approveStrategy(); break;
      case 'optimize-capital': optimizeCapitalNow(true); break;
      case 'apply-capital': applyCapital(); break;
      case 'load-strategy': {
        const st = D.strategies.find(s => s.id === el.dataset.id); if (!st) break;
        state.scenario = Object.assign({}, E.defaultScenario(), st.scenario);
        state.source = 'strategy'; navigate('scenario'); toast(`${st.name} loaded into the studio`, 'info'); break;
      }
      case 'value-filter': state.value.filter = el.dataset.filter; renderPreserve(); break;
      case 'value-reset': state.value.selected = D.opportunities.map(o => o.id); state.value.filter = 'All'; renderPreserve(); toast('All initiatives selected', 'info'); break;
      case 'value-row': {
        if (e.target.closest('input,button,select,a')) break;
        const id = el.dataset.id; state.value.expanded = state.value.expanded === id ? null : id; renderPreserve(); break;
      }
      case 'promote-opp': promoteOpp(el.dataset.id); break;
      case 'exec-select': state.execution.selectedAction = el.dataset.id; saveExecution(); renderPreserve(); break;
      case 'exec-approve': execApprove(el.dataset.id); break;
      case 'exec-advance': execAdvance(el.dataset.id); break;
      case 'exec-verify': execVerify(el.dataset.id); break;
      case 'reset-session': {
        if (window.confirm('Restore the seed governance data, clear simulated interventions and reset the scenario to the plan of record?')) {
          stopStream(); if (authTimer) clearTimeout(authTimer);
          state.execution = freshExecution(); state.sim = { selected: 'E02', options: {}, authorized: {}, resolved: {}, authOption: {}, ref: {}, time: {}, streamRunning: false };
          state.scenario = E.defaultScenario(); state.source = 'baseline'; state.briefingOpen = false;
          try { localStorage.removeItem(LS_KEY); } catch (err) { /* ignore */ }
          closeBriefing(); render({ scrollTop: true }); toast('Session restored to seed data', 'info');
        }
        break;
      }
    }
  });

  /* ---------------------------------------------------------------------
     Input / change delegation
     --------------------------------------------------------------------- */
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.matches('[data-scenario-key]')) handleScenarioInput(t);
    else if (t.matches('[data-shock-key]')) handleShockInput(t);
    else if (t.matches('[data-cap-param]')) {
      const key = t.dataset.capParam, v = parseFloat(t.value);
      state.capital[key] = v;
      const lbl = document.querySelector(`[data-cap-val="${key}"]`);
      if (lbl) lbl.textContent = key === 'capexBudget' ? fmt.b(v, 1) : key === 'maBudget' ? fmt.b(v, 2) : key === 'minLiquidity' ? fmt.b(v, 1) : Math.round(v).toString();
      const meta = { capexBudget: [5, 12], maBudget: [0, 7], riskTol: [25, 80], minLiquidity: [1.5, 3] }[key];
      if (meta) t.style.setProperty('--fill', ((v - meta[0]) / (meta[1] - meta[0]) * 100).toFixed(1) + '%');
    }
  });

  document.addEventListener('change', e => {
    const t = e.target;
    if (t.matches('[data-scenario-key]')) {
      if (scenarioTimer) { clearTimeout(scenarioTimer); scenarioTimer = null; }
      refreshScenario();
    } else if (t.matches('[data-shock-key]')) {
      // auto-run on release
      state.shock.result = E.runShock(state.shock, state.scenario); state.shock.dirty = false; renderPreserve();
    } else if (t.matches('[data-cap-param]')) {
      optimizeCapitalNow(false);
    } else if (t.matches('[data-project-toggle]')) {
      toggleProject(t.dataset.projectToggle);
    } else if (t.matches('[data-value-toggle]')) {
      toggleValue(t.dataset.valueToggle);
    } else if (t.matches('[data-value-sort]')) {
      state.value.sort = t.value; renderPreserve();
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && state.briefingOpen) closeBriefing();
  });

  window.addEventListener('hashchange', () => {
    const v = (location.hash || '#command').replace('#', '');
    if (v && V[v] && v !== state.view) { stopStream(); state.view = v; render({ scrollTop: true }); }
  });

  // Expose for inspection/testing
  window.App = {
    state, getContext, render, navigate, BASE_RUN, HISTORY,
    authorizeEvent, optimizeCapitalNow, applyCapital, applyOptimized, approveStrategy,
    execApprove, execAdvance, execVerify, computeNow: getContext
  };


  function renderSidebar() {
    const nav = [
      { group: 'Intelligence', items: [
        ['command', 'grid', 'Command Center'],
        ['twin', 'globe', 'Living Enterprise'],
        ['future', 'future', 'Future Intelligence'],
        ['disruption', 'bolt', 'Disruption Simulator']
      ]},
      { group: 'Capital & strategy', items: [
        ['scenario', 'sliders', 'Change the Future', 'signature'],
        ['capital', 'layers', 'Capital Allocation'],
        ['strategies', 'compass', 'Strategic Alternatives'],
        ['value', 'diamond', 'Value Creation']
      ]},
      { group: 'Governance', items: [
        ['execution', 'checkSquare', 'Execution Center']
      ]}
    ];
    document.getElementById('sidebar').innerHTML = `
      <div class="brand">
        <div class="brand-mark"><span>M</span></div>
        <div class="brand-copy"><strong>MERIDIAN</strong><small>Enterprise Twin</small></div>
      </div>
      <div class="sidebar-rule"></div>
      <nav class="nav">
        ${nav.map(g => `<div class="nav-group"><div class="nav-label">${g.group}</div>${g.items.map(([view, ic, label, cls]) => `<button class="nav-item ${cls || ''}" data-view="${view}" data-action="set-view"><span class="nav-icon">${icon(ic, 18)}</span><span class="nav-text">${label}</span>${cls ? '<i class="nav-sig"></i>' : ''}</button>`).join('')}</div>`).join('')}
      </nav>
      <div class="sidebar-foot">
        <div class="sync-row"><span class="live-dot"></span><span>Twin synchronized</span><small>v2.4 · synthetic</small></div>
        <div class="built-with"><span class="hb-mark">${icon('pulse', 13)}</span> Built with HeartBeatAgents</div>
      </div>`;
  }

  // Boot
  function boot() {
    renderSidebar();
    const checks = E.validateModel();
    const failed = checks.filter(c => !c.pass);
    if (failed.length) console.warn('Model validation failed:', failed);
    render({ scrollTop: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
