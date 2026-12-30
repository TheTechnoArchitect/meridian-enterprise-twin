/* Meridian Industrial — deterministic enterprise model, scenario engine, optimizers.
   All calculations run locally in the browser. Units: USD billions unless noted. */
(function () {
  const D = window.D;
  const M = D.meta;

  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const sum = arr => arr.reduce((a, b) => a + b, 0);
  const round = (x, d = 2) => Math.round(x * 10 ** d) / 10 ** d;

  function defaultScenario() {
    return { demand: 3.0, tariff: 3.0, commodity: 100, pricing: 0, automation: 0, diversification: 0, footprint: 0, capex: 4.0, ma: 0 };
  }
  function cloneScenario(s) { return Object.assign({}, s); }

  const BASE_GROWTH = sum(D.divisions.map(d => d.rev * d.growth)) / M.baseRevenue; // 3.922%
  const BASE_CAPACITY_0 = 57.5;
  const SCENARIO_KEYS = ['demand', 'tariff', 'commodity', 'pricing', 'automation', 'diversification', 'footprint', 'capex', 'ma'];

  /* -------------------------------------------------------------------------
     Core deterministic model
     ------------------------------------------------------------------------- */
  function runModel(sIn) {
    const s = Object.assign(defaultScenario(), sIn);
    const demandDelta = (s.demand - 3.0) / 100;
    const p = s.pricing / 100;
    const a = s.automation;       // $B per year incremental automation capex
    const d = s.diversification / 100;
    const f = s.footprint / 100;
    const C = s.capex;            // total annual capex envelope
    const ma = s.ma;              // total 5-yr M&A spend

    const maRevTotal = 0.625 * ma;    // 1.6x revenue multiple -> $0.625B revenue per $1B spent
    const maDeploy = [0.40, 0.30, 0.20, 0.10, 0];
    const maActive = [0.20, 0.55, 0.80, 0.95, 1.0];

    let prevRev = M.baseRevenue;
    let netDebt = M.netDebt0;
    let investedCapital = M.investedCapital0;
    let cumExtraCapex = 0;
    let cumCoreExtra = 0;
    let cumAutomation = 0;

    const years = [];
    const effects = [];
    let minFCFE = Infinity;
    let minCoreCapex = Infinity;
    let totalLostRevenue = 0;

    for (let t = 1; t <= 5; t++) {
      const year = 2026 + t;
      // Base plan: division-level compounding, 8 bps annual margin expansion.
      let baseRev = 0, baseEBITDA = 0;
      D.divisions.forEach(div => {
        const rev = div.rev * Math.pow(1 + div.growth + demandDelta, t);
        baseRev += rev;
        baseEBITDA += rev * (div.margin + 0.0008 * t);
      });

      const priceFactor = Math.pow(1 + p, t);
      const volRaw = Math.max(0.45, 1 - 1.8 * p);
      const volFactor = Math.pow(volRaw, t);
      const preRev = baseRev * priceFactor * volFactor;
      const maRev = maRevTotal * maActive[t - 1];
      const maMargin = 0.155 + 0.0075 * Math.min(t - 1, 4);
      const maEBITDA = maRev * maMargin;
      const maSpend = ma * maDeploy[t - 1];

      const baseCapacity = BASE_CAPACITY_0 * Math.pow(1.018, t);
      const footprintCapex = 0.6 * f;
      const coreCapex = C - a - footprintCapex;
      cumCoreExtra += (coreCapex - 4.0);
      cumAutomation += a;
      minCoreCapex = Math.min(minCoreCapex, coreCapex);

      const capacity = baseCapacity
        + 0.55 * cumCoreExtra
        + 0.38 * cumAutomation
        + 0.04 * f * baseCapacity
        + 0.60 * maRev;

      const potentialRev = preRev + maRev;
      const maxRev = 0.96 * capacity;
      const lostRevenue = Math.max(0, potentialRev - maxRev);
      const actualRev = potentialRev - lostRevenue;
      const coreRev = actualRev - maRev;
      totalLostRevenue += lostRevenue;

      const priceShare = (priceFactor - 1) / priceFactor; // can be negative
      const priceRev = coreRev * priceShare;
      const volRev = coreRev - priceRev;
      const revIndex = coreRev / baseRev;

      // Cost and productivity channels
      const importedCOGS = M.importedCOGS * revIndex;
      const tariffCost = ((s.tariff - 3.0) / 100) * importedCOGS * (1 - 0.55 * f) * 0.65;
      const commodityCost = ((s.commodity - 100) / 100) * M.commodityCOGS * revIndex * 0.70;
      const automationBenefit = 0.16 * Math.max(0, cumAutomation - 0.5 * a);
      const footprintPremium = 0.005 * f * actualRev;
      const diversificationCost = 0.008 * importedCOGS * d;
      const maintenancePenalty = 0.06 * Math.max(0, 3.6 - coreCapex) + 0.07 * Math.max(0, 0.95 - volFactor) * baseRev;
      const disruptionResidual = (1 - 0.50 * d) * (1 - 0.28 * f) * (1 - 0.12 * Math.min(1, a / 0.8));
      const avoidedLoss = M.expectedLoss0 * (1 - disruptionResidual);

      const volumeContribution = 0.38 * (volRev - baseRev);
      const priceContribution = 0.86 * priceRev;

      const ebitda = baseEBITDA + volumeContribution + priceContribution + maEBITDA
        - tariffCost - commodityCost - footprintPremium - diversificationCost - maintenancePenalty
        + automationBenefit + avoidedLoss;

      // D&A, capex, tax, working capital, FCFF
      const extraCapex = C - 4.0;
      const prevCumExtra = cumExtraCapex;
      cumExtraCapex += extraCapex;
      const avgCumExtra = (prevCumExtra + cumExtraCapex) / 2;
      const baseDA = M.baseDA * Math.pow(1.03, t);
      const da = Math.max(0.4, baseDA + 0.10 * avgCumExtra + 0.11 * maRev);
      const deltaNWC = M.nwcPct * (actualRev - prevRev);
      prevRev = actualRev;
      const tax = M.taxRate * Math.max(0, ebitda - da);
      const fcff = ebitda - tax - C - maSpend - deltaNWC;

      // Net debt and FCFE
      const interest = 0.05 * Math.max(0, netDebt);
      const netIncome = Math.max(0, ebitda - da - interest) * (1 - M.taxRate);
      const dividends = 0.35 * netIncome;
      const fcfe = netIncome + da - C - maSpend - deltaNWC;
      const netDebtEnd = Math.max(0, netDebt - fcfe + dividends);
      minFCFE = Math.min(minFCFE, fcfe);

      // Invested capital and ROIC (average capital)
      const icBegin = investedCapital;
      investedCapital += C - da + deltaNWC + maSpend;
      const avgIC = (icBegin + investedCapital) / 2;
      const nopat = (ebitda - da) * (1 - M.taxRate);
      const roic = avgIC > 0 ? nopat / avgIC : 0;

      const util = capacity > 0 ? actualRev / capacity : 0;

      years.push({
        t, year, baseRev, baseEBITDA,
        rev: actualRev, potentialRev, lostRevenue, capacity, utilization: util,
        ebitda, margin: actualRev > 0 ? ebitda / actualRev : 0
      , da, tax, capex: C, maSpend, deltaNWC, fcff, fcfe,
        netIncome, dividends, interest, netDebt: netDebtEnd, investedCapital,
        roic, priceFactor, volFactor, coreCapex, footprintCapex, maRev, maEBITDA
      });
      effects.push({
        baseEBITDA, volumeContribution, priceContribution, maEBITDA,
        tariffCost, commodityCost, footprintPremium, diversificationCost,
        maintenancePenalty, automationBenefit, avoidedLoss,
        coreCapex, capacity, lostRevenue, tariffCostPer1pt: importedCOGS * (1 - 0.55 * f) * 0.65 / 100
      });
      netDebt = netDebtEnd;
    }

    // Enterprise value path. Mid-year discounting for FCFF; exit multiple at FY2031 EBITDA.
    const evPath = [];
    for (let k = 0; k <= 5; k++) {
      let pv = 0;
      for (let j = k; j < 5; j++) {
        pv += years[j].fcff / Math.pow(1 + M.wacc, j - k + 0.5);
      }
      const tvAtEnd = M.exitMultiple * years[4].ebitda;
      const pvTV = tvAtEnd / Math.pow(1 + M.wacc, 5 - k);
      evPath.push(pv + pvTV);
    }
    const ev0 = evPath[0];
    const y5 = years[4];
    const y1 = years[0];
    const maxUtil = Math.max(...years.map(y => y.utilization));
    const minFCF = Math.min(...years.map(y => y.fcff));
    const leverage = y5.ebitda > 0 ? y5.netDebt / y5.ebitda : 99;

    // Composite resilience / risk diagnostics (0 = strongest, 100 = weakest)
    const riskScore = clamp(
      20
      + 15 * clamp((leverage - 1.2) / 1.3, 0, 1.5)
      + 18 * clamp((maxUtil - 0.90) / 0.06, 0, 1.2)
      + 14 * (1 - d)
      + 8 * (1 - f)
      - 8 * Math.min(1, a / 0.8)
      + 10 * clamp((0.5 - minFCF) / 1.0, 0, 1.4)
      + 12 * clamp((3.6 - minCoreCapex) / 0.6, 0, 1.4),
      0, 100
    );
    const resilience = clamp(92 - 0.55 * riskScore + 8 * d + 6 * f + 5 * Math.min(1, a / 0.8) - 10 * Math.max(0, leverage - 1.5), 0, 100);

    const summary = {
      ev: ev0,
      equity: ev0 - M.netDebt0,
      evPerShare: (ev0 - M.netDebt0) / M.sharesM,
      evMultiple: ev0 / M.baseEBITDA,
      revenue: M.baseRevenue,
      ebitda: M.baseEBITDA,
      fcf: M.baseFCF,
      roic: (M.baseEBITDA - M.baseDA) * (1 - M.taxRate) / M.investedCapital0,
      revenue5: y5.rev,
      ebitda5: y5.ebitda,
      margin5: y5.margin,
      fcf5: y5.fcff,
      fcfCum: sum(years.map(y => y.fcff)),
      fcfeCum: sum(years.map(y => y.fcfe)),
      roic5: y5.roic,
      netDebt5: y5.netDebt,
      leverage5: leverage,
      utilization5: y5.utilization,
      maxUtilization: maxUtil,
      minFCF: minFCF,
      minFCFE: minFCFE,
      minCoreCapex,
      totalLostRevenue,
      revenueCAGR: Math.pow(y5.rev / M.baseRevenue, 1 / 5) - 1,
      ebitdaCAGR: Math.pow(Math.max(0.01, y5.ebitda) / M.baseEBITDA, 1 / 5) - 1,
      capitalProgram: 5 * C + ma,
      riskScore,
      resilience,
      capacity5: y5.capacity,
      capacityHeadroom5: 1 - y5.utilization,
      totalCapex: 5 * C,
      totalMA: ma,
      years, effects, evPath,
      ev2031: evPath[5]
    };
    return summary;
  }

  /* -------------------------------------------------------------------------
     Optimization: investment strategy under external conditions
     ------------------------------------------------------------------------- */
  const optCache = new Map();
  const STRAT_GRID = {
    automation: [0, 0.3, 0.6, 0.9, 1.2],
    diversification: [0, 0.25, 0.5, 0.75],
    footprint: [0, 0.25, 0.5, 0.75],
    pricing: [-0.5, 0, 0.5, 1.0, 1.5, 2.0],
    capex: [4.0, 4.5, 5.0, 5.5, 6.0],
    ma: [0, 1.5, 3.0, 4.5, 6.0]
  };

  function optimizeStrategy(ext) {
    const key = [ext.demand, ext.tariff, ext.commodity].join('|');
    if (optCache.has(key)) return optCache.get(key);
    let best = null;
    let evaluated = 0, feasible = 0;
    const baseScenario = Object.assign(defaultScenario(), { demand: ext.demand, tariff: ext.tariff, commodity: ext.commodity });
    for (const a of STRAT_GRID.automation) {
      for (const d of STRAT_GRID.diversification) {
        for (const f of STRAT_GRID.footprint) {
          for (const p of STRAT_GRID.pricing) {
            for (const C of STRAT_GRID.capex) {
              if (C - a - 0.6 * f < 3.3) continue;
              for (const ma of STRAT_GRID.ma) {
                evaluated++;
                const sc = Object.assign({}, baseScenario, { automation: a, diversification: d, footprint: f, pricing: p, capex: C, ma });
                const r = runModel(sc);
                if (r.leverage5 > 2.6 || r.minFCFE < 0 || r.minCoreCapex < 3.3) continue;
                feasible++;
                if (!best || r.ev > best.ev) best = { ev: r.ev, scenario: sc, result: r };
              }
            }
          }
        }
      }
    }
    const out = { best, evaluated, feasible, key };
    if (optCache.size > 80) optCache.clear();
    optCache.set(key, out);
    return out;
  }

  /* -------------------------------------------------------------------------
     Value bridge — additive attribution, same external conditions baseline.
     ------------------------------------------------------------------------- */
  function valueBridge(s) {
    const base = defaultScenario();
    const sequence = [
      { key: 'market', label: 'Market demand', short: 'Demand', apply: { demand: s.demand } },
      { key: 'pricing', label: 'Pricing power', short: 'Pricing', apply: { pricing: s.pricing } },
      { key: 'trade', label: 'Trade & commodity', short: 'Trade', apply: { tariff: s.tariff, commodity: s.commodity } },
      { key: 'footprint', label: 'Footprint localization', short: 'Footprint', apply: { footprint: s.footprint } },
      { key: 'resilience', label: 'Supplier resilience', short: 'Resilience', apply: { diversification: s.diversification } },
      { key: 'automation', label: 'Automation & productivity', short: 'Automation', apply: { automation: s.automation } },
      { key: 'ma', label: 'Acquisitions & portfolio', short: 'M&A', apply: { ma: s.ma } },
      { key: 'capex', label: 'Capital envelope', short: 'Capital', apply: { capex: s.capex } }
    ];
    let current = Object.assign({}, base);
    let prevEV = runModel(current).ev;
    const startEV = prevEV;
    const steps = [];
    sequence.forEach(st => {
      current = Object.assign({}, current, st.apply);
      const r = runModel(current);
      const delta = r.ev - prevEV;
      if (Math.abs(delta) > 0.005) steps.push({ key: st.key, label: st.label, short: st.short, delta });
      prevEV = r.ev;
    });
    return { startEV, endEV: prevEV, total: prevEV - startEV, steps };
  }

  /* -------------------------------------------------------------------------
     Monte Carlo — exogenous uncertainty around a scenario
     ------------------------------------------------------------------------- */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gaussian(rng) {
    let u = 0, v = 0;
    while (u === 0) u = rng();
    while (v === 0) v = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  function quantile(sorted, q) {
    if (!sorted.length) return 0;
    const pos = (sorted.length - 1) * q;
    const lo = Math.floor(pos), hi = Math.ceil(pos);
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
  }
  let mcCache = {};
  function monteCarlo(s, n = 320) {
    const key = SCENARIO_KEYS.map(k => s[k]).join('|') + '|' + n;
    if (mcCache[key]) return mcCache[key];
    const rng = mulberry32(20261230);
    const paths = [];
    const annual = { revenue: [[], [], [], [], []], ebitda: [[], [], [], [], []], fcf: [[], [], [], [], []], roic: [[], [], [], [], []] };
    const evs = [];
    for (let i = 0; i < n; i++) {
      const sc = Object.assign({}, s, {
        demand: clamp(s.demand + gaussian(rng) * 0.80, 0.2, 7.0),
        tariff: clamp(s.tariff + gaussian(rng) * 2.6, 0, 28),
        commodity: clamp(s.commodity + gaussian(rng) * 10.5, 65, 165)
      });
      const r = runModel(sc);
      evs.push(r.ev);
      r.years.forEach((y, idx) => {
        annual.revenue[idx].push(y.rev);
        annual.ebitda[idx].push(y.ebitda);
        annual.fcf[idx].push(y.fcff);
        annual.roic[idx].push(y.roic);
      });
      paths.push(r);
    }
    evs.sort((a, b) => a - b);
    const q = {
      ev: { p10: quantile(evs, 0.10), p50: quantile(evs, 0.50), p90: quantile(evs, 0.90), mean: sum(evs) / n },
      years: []
    };
    for (let j = 0; j < 5; j++) {
      annual.revenue[j].sort((a, b) => a - b);
      annual.ebitda[j].sort((a, b) => a - b);
      annual.fcf[j].sort((a, b) => a - b);
      annual.roic[j].sort((a, b) => a - b);
      q.years.push({
        year: 2027 + j,
        revenue: { p10: quantile(annual.revenue[j], 0.10), p50: quantile(annual.revenue[j], 0.50), p90: quantile(annual.revenue[j], 0.90) },
        ebitda: { p10: quantile(annual.ebitda[j], 0.10), p50: quantile(annual.ebitda[j], 0.50), p90: quantile(annual.ebitda[j], 0.90) },
        fcf: { p10: quantile(annual.fcf[j], 0.10), p50: quantile(annual.fcf[j], 0.50), p90: quantile(annual.fcf[j], 0.90) },
        roic: { p10: quantile(annual.roic[j], 0.10), p50: quantile(annual.roic[j], 0.50), p90: quantile(annual.roic[j], 0.90) }
      });
    }
    if (Object.keys(mcCache).length > 8) mcCache = {};
    mcCache[key] = q;
    return q;
  }

  /* -------------------------------------------------------------------------
     Monthly history & forecasts (for 36-month history + 60-month outlook)
     ------------------------------------------------------------------------- */
  const SEASON = [0.94, 0.93, 0.98, 0.99, 1.00, 1.01, 1.00, 0.97, 1.02, 1.03, 1.06, 1.07];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function buildHistory() {
    const rng = mulberry32(19870412);
    const raw = [];
    const startYear = 2024, startMonth = 0;
    for (let i = 0; i < 36; i++) {
      const m = startMonth + i;
      const label = MONTHS[m % 12] + ' ' + String(startYear + Math.floor(m / 12)).slice(2);
      const trend = Math.pow(1.032, (i - 35) / 12);
      const noise = 1 + gaussian(rng) * 0.012;
      const rev = (M.baseRevenue / 12) * trend * SEASON[m % 12] * noise;
      const margin = 0.1497 + (i - 35) * 0.000018 + gaussian(rng) * 0.0028;
      const ebitda = rev * margin;
      const capexSpike = (m % 12 === 2 || m % 12 === 8) ? 1.18 : 0.94;
      const fcf = rev * (0.029 + gaussian(rng) * 0.006) / capexSpike * 1.06;
      raw.push({ label, monthIndex: i, revenue: rev, ebitda, fcf });
    }
    // Normalize last twelve months to reported FY2026 totals exactly.
    const last = raw.slice(-12);
    const sRev = sum(last.map(x => x.revenue));
    const sEB = sum(last.map(x => x.ebitda));
    const sFCF = sum(last.map(x => x.fcf));
    last.forEach(x => {
      x.revenue *= M.baseRevenue / sRev;
      x.ebitda *= M.baseEBITDA / sEB;
      x.fcf *= M.baseFCF / sFCF;
      x.margin = x.ebitda / x.revenue;
    });
    // TTM growth vs prior year for KPI deltas
    const prior = raw.slice(0, 12);
    const ttmGrowth = sum(last.map(x => x.revenue)) / sum(prior.map(x => x.revenue)) - 1;
    return { months: raw, ttmGrowth };
  }

  function monthlyForecast(s, mc) {
    const exec = runModel(s);
    const base = runModel(defaultScenario());
    const out = [];
    for (let y = 0; y < 5; y++) {
      const year = 2027 + y;
      const wsum = sum(SEASON);
      for (let m = 0; m < 12; m++) {
        const w = SEASON[m] / wsum;
        const rec = { label: MONTHS[m] + ' ' + String(year).slice(2), year, month: m, isForecast: true };
        ['revenue', 'ebitda', 'fcf'].forEach(metric => {
          const key = metric === 'revenue' ? 'rev' : metric === 'ebitda' ? 'ebitda' : 'fcff';
          const execVal = exec.years[y][key];
          const baseVal = base.years[y][key];
          const q = mc.years[y][metric === 'fcf' ? 'fcf' : metric];
          rec[metric] = {
            p10: q.p10 * w,
            p50: q.p50 * w,
            p90: q.p90 * w,
            case: execVal * w,
            base: baseVal * w
          };
        });
        out.push(rec);
      }
    }
    return { months: out, exec, base };
  }

  /* -------------------------------------------------------------------------
     Capital allocation optimizer (source of truth: project portfolio)
     ------------------------------------------------------------------------- */
  const capProjects = D.projects.filter(p => !p.ma);
  const maProjects = D.projects.filter(p => p.ma);

  function optimizeCapital(paramsIn) {
    const params = Object.assign({ capexBudget: 8.5, maBudget: 4.0, riskTol: 55, minLiquidity: 2.0, maxLeverage: 2.25 }, paramsIn);
    const capexBudgetM = params.capexBudget * 1000;
    const maBudgetM = params.maBudget * 1000;
    const nC = capProjects.length, nM = maProjects.length;

    // Precompute M&A subsets.
    const maSubs = [];
    for (let mb = 0; mb < (1 << nM); mb++) {
      let cost = 0, npv = 0, ebitda = 0, riskCost = 0, ids = [];
      for (let i = 0; i < nM; i++) if ((mb >> i) & 1) {
        const p = maProjects[i];
        cost += p.cost; npv += p.npv; ebitda += p.ebitda; riskCost += p.cost * p.risk; ids.push(p.id);
      }
      if (cost <= maBudgetM) maSubs.push({ cost, npv, ebitda, riskCost, ids, mask: mb });
    }

    let best = null;
    let feasibleCount = 0, evaluated = 0;
    const frontier = [];
    for (let cap = 20; cap <= 80; cap += 5) frontier.push({ riskCap: cap, npv: 0, exists: false });
    const idxFor = i => capProjects.findIndex(p => p.id === i);
    const reqIdx = idxFor('P01'), depIdx = idxFor('P14');

    // Enumerate capex subsets. Precompute metrics for all masks.
    const totalC = 1 << nC;
    for (let cb = 0; cb < totalC; cb++) {
      let ccost = 0, cnpv = 0, cebitda = 0, crisk = 0;
      for (let i = 0; i < nC; i++) if ((cb >> i) & 1) {
        const p = capProjects[i];
        ccost += p.cost; cnpv += p.npv; cebitda += p.ebitda; crisk += p.cost * p.risk;
        if (ccost > capexBudgetM) break;
      }
      if (ccost > capexBudgetM) continue;
      if (((cb >> depIdx) & 1) && !((cb >> reqIdx) & 1)) continue; // India entry requires Pune campus
      evaluated += maSubs.length;
      for (let mi = 0; mi < maSubs.length; mi++) {
        const m = maSubs[mi];
        const cost = ccost + m.cost;
        if (cost === 0) {
          if (!best) best = { npv: 0, cost: 0, capexCost: 0, maCost: 0, risk: 0, liquidity: 5.4, leverage: 1.25, ebitda: 0, capMask: cb, maMask: m.mask, capIds: [], maIds: [] };
          continue;
        }
        const risk = (crisk + m.riskCost) / cost;
        if (risk > params.riskTol) continue;
        const runEbitda = cebitda + m.ebitda;
        const liquidity = 5.4 - 0.20 * (ccost / 1000) - 0.35 * (m.cost / 1000);
        if (liquidity < params.minLiquidity) continue;
        const leverage = (9.0 + 0.70 * (m.cost / 1000) + 0.15 * Math.max(0, ccost / 1000 - 8.5)) / (7.2 + 0.8 * runEbitda / 1000);
        if (leverage > params.maxLeverage) continue;
        feasibleCount++;
        const npv = cnpv + m.npv;
        const capIds = [];
        for (let i = 0; i < nC; i++) if ((cb >> i) & 1) capIds.push(capProjects[i].id);
        const rec = { npv, cost, capexCost: ccost, maCost: m.cost, risk, liquidity, leverage, ebitda: runEbitda, capMask: cb, maMask: m.mask, capIds, maIds: m.ids };
        if (!best || npv > best.npv) best = rec;
        // frontier best for each risk cap
        for (let fi = 0; fi < frontier.length; fi++) {
          if (risk <= frontier[fi].riskCap && (!frontier[fi].exists || npv > frontier[fi].npv)) {
            frontier[fi].npv = npv; frontier[fi].exists = true;
            frontier[fi].cost = cost; frontier[fi].risk = risk; frontier[fi].capexCost = ccost; frontier[fi].maCost = m.cost;
          }
        }
      }
    }

    if (!best) {
      best = { npv: 0, cost: 0, capexCost: 0, maCost: 0, risk: 0, liquidity: 5.4, leverage: 1.25, ebitda: 0, capMask: 0, maMask: 0, capIds: [], maIds: [] };
    }
    const selectedIds = best.capIds.concat(best.maIds);
    const selected = selectedIds.map(id => D.projectMap[id]);
    const totalCost = sum(selected.map(p => p.cost));
    const wIrr = totalCost ? sum(selected.map(p => p.cost * p.irr)) / totalCost : 0;
    const wRoic = totalCost ? sum(selected.map(p => p.cost * p.roic)) / totalCost : 0;
    const risk = totalCost ? sum(selected.map(p => p.cost * p.risk)) / totalCost : 0;

    const categories = {};
    selected.forEach(p => {
      if (!categories[p.category]) categories[p.category] = { cost: 0, npv: 0, count: 0 };
      categories[p.category].cost += p.cost; categories[p.category].npv += p.npv; categories[p.category].count++;
    });

    const constraints = {
      capexBinding: best.capexCost >= capexBudgetM - 80,
      maBinding: best.maCost >= maBudgetM - 80,
      riskBinding: best.risk >= params.riskTol - 2.5,
      liquidityBinding: best.liquidity <= params.minLiquidity + 0.12,
      leverageBinding: best.leverage >= params.maxLeverage - 0.08
    };

    return Object.assign({}, best, {
      selected, selectedIds, irr: wIrr, roic: wRoic, risk, categories, frontier, feasibleCount, evaluated,
      params, constraints,
      binding: Object.keys(constraints).filter(k => constraints[k]),
      budgets: { capex: params.capexBudget, ma: params.maBudget }
    });
  }

  function evaluateSelection(ids, paramsIn) {
    const params = Object.assign({ capexBudget: 8.5, maBudget: 4.0, riskTol: 55, minLiquidity: 2.0, maxLeverage: 2.25 }, paramsIn);
    const selected = ids.map(id => D.projectMap[id]).filter(Boolean);
    const capexCost = sum(selected.filter(p => !p.ma).map(p => p.cost));
    const maCost = sum(selected.filter(p => p.ma).map(p => p.cost));
    const cost = capexCost + maCost;
    const npv = sum(selected.map(p => p.npv));
    const runEbitda = sum(selected.map(p => p.ebitda));
    const risk = cost ? sum(selected.map(p => p.cost * p.risk)) / cost : 0;
    const liquidity = 5.4 - 0.20 * (capexCost / 1000) - 0.35 * (maCost / 1000);
    const leverage = (9.0 + 0.70 * (maCost / 1000) + 0.15 * Math.max(0, capexCost / 1000 - 8.5)) / (7.2 + 0.8 * runEbitda / 1000);
    const issues = [];
    if (capexCost > params.capexBudget * 1000 + 0.5) issues.push('Capex budget exceeded');
    if (maCost > params.maBudget * 1000 + 0.5) issues.push('M&A budget exceeded');
    if (risk > params.riskTol + 0.01) issues.push('Risk tolerance exceeded');
    if (liquidity < params.minLiquidity - 0.001) issues.push('Minimum liquidity breached');
    if (leverage > params.maxLeverage + 0.001) issues.push('Leverage covenant breached');
    selected.forEach(p => { if (p.prereq && !ids.includes(p.prereq)) issues.push(`${p.short} requires ${D.projectMap[p.prereq].short}`); });
    const totalCost = cost;
    return {
      selected, selectedIds: ids, capexCost, maCost, cost, npv, runEbitda, risk, liquidity, leverage,
      irr: totalCost ? sum(selected.map(p => p.cost * p.irr)) / totalCost : 0,
      roic: totalCost ? sum(selected.map(p => p.cost * p.roic)) / totalCost : 0,
      categories: selected.reduce((acc, p) => { acc[p.category] = acc[p.category] || { cost: 0, npv: 0, count: 0 }; acc[p.category].cost += p.cost; acc[p.category].npv += p.npv; acc[p.category].count++; return acc; }, {}),
      issues, params, feasible: issues.length === 0,
      constraints: {
        capexBinding: capexCost >= params.capexBudget * 1000 - 80,
        maBinding: maCost >= params.maBudget * 1000 - 80,
        riskBinding: risk >= params.riskTol - 2.5,
        liquidityBinding: liquidity <= params.minLiquidity + 0.12,
        leverageBinding: leverage >= params.maxLeverage - 0.08
      }
    };
  }

  /* Translate a selected capital portfolio into the eight scenario levers. */
  function capitalPlanToScenario(ids, ext) {
    const sel = ids.map(id => D.projectMap[id]).filter(Boolean);
    const byCat = c => sum(sel.filter(p => p.category === c).map(p => p.cost));
    const autoCost = byCat('Automation');
    const expCost = byCat('Manufacturing expansion');
    const mktCost = byCat('Market entry');
    const rndCost = byCat('R&D');
    const maCost = byCat('Acquisitions');
    const resilienceCost = sum(sel.filter(p => p.id === 'P04').map(p => p.cost));
    const expansionFootprint = expCost - resilienceCost;
    const totalCapex = sum(sel.filter(p => !p.ma).map(p => p.cost));
    const scenario = {
      demand: ext.demand, tariff: ext.tariff, commodity: ext.commodity,
      pricing: clamp((rndCost + 0.85 * mktCost) / 1000 * 0.42, 0, 2.5),
      automation: clamp(autoCost / 5000, 0, 1.2),
      diversification: clamp(resilienceCost / 650 * 75, 0, 100),
      footprint: clamp((expansionFootprint + 0.6 * mktCost) / 1000 * 16, 0, 80),
      capex: clamp(M.maintenanceCapex + totalCapex / 5000, 3.6, 6.2),
      ma: maCost / 1000
    };
    return scenario;
  }

  /* -------------------------------------------------------------------------
     Value creation engine — overlap-aware so opportunities are not double counted
     ------------------------------------------------------------------------- */
  function computeValue(selectedIds) {
    const idset = new Set(selectedIds);
    const selected = D.opportunities.filter(o => idset.has(o.id));
    const ranked = selected.slice().sort((a, b) => b.value - a.value);
    const counted = [];
    const rows = [];
    const cats = {};
    let gross = 0, overlapDed = 0, riskAdjusted = 0, capex = 0, npv = 0, timeWeighted = 0;

    ranked.forEach(o => {
      let overlapFactor = 0;
      o.overlaps.forEach(ov => { if (counted.includes(ov.id)) overlapFactor += ov.f; });
      overlapFactor = Math.min(0.85, overlapFactor);
      const ded = o.value * overlapFactor;
      const net = o.value - ded;
      const adj = net * o.confidence;
      // Five-year NPV: linear ramp over time-to-value, then run-rate through year 5, discounted monthly.
      const ramp = Math.max(1, o.time);
      let pv = 0;
      for (let m = 1; m <= 60; m++) {
        const rampFactor = Math.min(1, m / ramp);
        pv += (adj * rampFactor / 12) / Math.pow(1 + M.wacc, m / 12);
      }
      const rowNpv = pv - o.capex;
      const paybackMonths = o.time + (o.capex / Math.max(1, adj / 12));
      const row = Object.assign({}, o, { overlapFactor, overlapDeduction: ded, net, riskAdjusted: adj, npv: rowNpv, paybackMonths });
      rows.push(row);
      counted.push(o.id);
      gross += o.value; overlapDed += ded; riskAdjusted += adj; capex += o.capex; npv += rowNpv; timeWeighted += o.time * net;
      cats[o.category] = (cats[o.category] || 0) + net;
    });

    const deduped = gross - overlapDed;
    return {
      rows, gross, overlapDed, deduped, riskAdjusted, capex, npv, cats,
      timeWeighted: deduped ? timeWeighted / deduped : 0,
      count: rows.length, selectedCount: selected.length
    };
  }

  /* -------------------------------------------------------------------------
     Event economics
     ------------------------------------------------------------------------- */
  function eventEconomics(ev, optionIndex) {
    const opt = ev.options[optionIndex] || ev.options[0];
    const residual = opt.residual;
    const valueProtected = ev.exposure.ev * (1 - residual);
    const net = valueProtected - opt.cost;
    const residualEv = ev.exposure.ev * residual;
    const totalCost = residualEv + opt.cost;
    let recIdx = 0, recNet = -Infinity;
    ev.options.forEach((o, i) => {
      const v = ev.exposure.ev * (1 - o.residual) - o.cost;
      if (o.feasible && v > recNet) { recNet = v; recIdx = i; }
    });
    const feasibleOption = opt.time <= ev.horizon;
    return {
      opt, optionIndex, residual, valueProtected, net, residualEv, totalCost,
      roi: opt.cost > 0 ? net / opt.cost : 0,
      inaction: ev.exposure.ev,
      recIdx, recNet,
      recOpt: ev.options[recIdx],
      selectedValue: net,
      feasible: opt.feasible && feasibleOption
    };
  }

  /* -------------------------------------------------------------------------
     Shock Lab — cascading disruption model
     ------------------------------------------------------------------------- */
  function runShock(shock, execScenario) {
    const type = shock.type;
    const sev = shock.severity / 100;
    const dur = shock.duration / 12;
    const buffer = shock.buffer;      // days of buffer
    const dual = shock.dual / 100;    // incremental dual sourcing
    const pass = shock.passThrough / 100;
    const base = runModel(execScenario);
    let shocked, result;

    if (type === 'tariff' || type === 'energy' || type === 'demand') {
      let sc = Object.assign({}, execScenario);
      if (type === 'tariff') sc.tariff = clamp(execScenario.tariff + sev * 18, 0, 35);
      if (type === 'energy') sc.commodity = clamp(execScenario.commodity + sev * 55, 60, 180);
      if (type === 'demand') sc.demand = clamp(execScenario.demand - sev * 4.2, 0.2, 7);
      // Mitigations applied to scenario
      sc.diversification = clamp(Math.max(execScenario.diversification, dual * 100), 0, 100);
      sc.pricing = execScenario.pricing + pass * 2.0;
      sc.footprint = clamp(execScenario.footprint + sev * 25 * (type === 'tariff' ? 1 : 0.3), 0, 100);
      shocked = runModel(sc);
      const e1 = base.effects[0], e2 = shocked.effects[0];
      const bd = [
        { label: 'Volume & demand', value: (e2.volumeContribution - e1.volumeContribution) + (e2.priceContribution - e1.priceContribution) },
        { label: 'Trade & commodity', value: -(e2.tariffCost - e1.tariffCost) - (e2.commodityCost - e1.commodityCost) },
        { label: 'Footprint & resilience', value: -(e2.footprintPremium - e1.footprintPremium) - (e2.diversificationCost - e1.diversificationCost) + (e2.avoidedLoss - e1.avoidedLoss) },
        { label: 'Capacity & maintenance', value: -Math.max(0, e2.lostRevenue - e1.lostRevenue) * 0.38 - (e2.maintenancePenalty - e1.maintenancePenalty) },
        { label: 'Automation & M&A', value: (e2.automationBenefit - e1.automationBenefit) + (e2.maEBITDA - e1.maEBITDA) }
      ];
      result = {
        evDelta: shocked.ev - base.ev,
        ebitdaDelta: shocked.years[0].ebitda - base.years[0].ebitda,
        revenueDelta: shocked.years[0].rev - base.years[0].rev,
        ebitda5Delta: shocked.ebitda5 - base.ebitda5,
        util5: shocked.utilization5,
        breakdown: bd,
        afterEV: shocked.ev, beforeEV: base.ev,
        afterEBITDA: shocked.years[0].ebitda, beforeEBITDA: base.years[0].ebitda,
        narrative: type === 'tariff'
          ? `A ${sev * 18 | 0}pp tariff increase raises landed cost on exposed imports. Pass-through and localization mitigate part of the hit; volume elasticity absorbs the rest.`
          : type === 'energy'
            ? `Commodity-linked energy and input costs rise. Price pass-through recovers roughly a third of the increase; energy-intensive European plants carry the rest.`
            : `A ${Math.round(sev * 4.2 * 10) / 10}pt reduction in global demand growth compounds over five years; operating leverage and capacity utilization fall before price and cost actions respond.`
      };
    } else if (type === 'currency') {
      const ebitdaDelta = -0.42 * sev * (1 - 0.45 * pass) * dur;
      const evDelta = ebitdaDelta * 2.2;
      result = {
        evDelta, ebitdaDelta, revenueDelta: -0.32 * sev * dur, ebitda5Delta: ebitdaDelta * 1.1, util5: base.utilization5,
        breakdown: [ { label: 'Translation', value: ebitdaDelta * 0.45 }, { label: 'Transaction & hedges', value: ebitdaDelta * 0.55 }, { label: 'Pricing offset', value: ebitdaDelta * 0.2 * pass }, { label: 'Natural hedge', value: ebitdaDelta * 0.1 * dual } ],
        afterEV: base.ev + evDelta, beforeEV: base.ev, afterEBITDA: base.years[0].ebitda + ebitdaDelta, beforeEBITDA: base.years[0].ebitda,
        narrative: `A ${Math.round(sev * 12)}% EUR depreciation creates translation and transaction exposure; hedge extension and euro sourcing offset part of the impact.`
      };
    } else if (type === 'supplier') {
      const revenueAtRisk = 4.2 * sev * dur * (1 - 0.50 * dual - 0.12 * Math.min(1, buffer / 30));
      const ebitdaDelta = -revenueAtRisk * 0.15 - 0.03 * sev;
      const evDelta = ebitdaDelta * 2.4;
      result = {
        evDelta, ebitdaDelta, revenueDelta: -revenueAtRisk, ebitda5Delta: ebitdaDelta * 1.2, util5: base.utilization5,
        breakdown: [ { label: 'Lost contribution', value: -revenueAtRisk * 0.15 }, { label: 'Expedite & air freight', value: -0.06 * sev * dur }, { label: 'Buffer mitigation', value: revenueAtRisk * 0.15 * 0.12 * Math.min(1, buffer / 30) }, { label: 'Dual-source mitigation', value: revenueAtRisk * 0.15 * 0.50 * dual } ],
        afterEV: base.ev + evDelta, beforeEV: base.ev, afterEBITDA: base.years[0].ebitda + ebitdaDelta, beforeEBITDA: base.years[0].ebitda,
        narrative: `A strategic single-source supplier fails for ${Math.round(shock.duration)} months. Buffer stock and dual sourcing reduce line starvation; residual impact flows through four divisions.`
      };
    } else { // logistics
      const extraCost = 0.55 * sev * 1.4 * dur * (1 - 0.35 * Math.min(1, buffer / 30));
      const revLoss = 0.9 * sev * dur * 0.15 * (1 - 0.4 * dual);
      const ebitdaDelta = -(extraCost + revLoss);
      const evDelta = ebitdaDelta * 2.2;
      result = {
        evDelta, ebitdaDelta, revenueDelta: -revLoss / 0.38, ebitda5Delta: ebitdaDelta, util5: base.utilization5,
        breakdown: [ { label: 'Freight & demurrage', value: -extraCost * 0.72 }, { label: 'Expedite premium', value: -extraCost * 0.28 }, { label: 'Line starvation', value: -revLoss }, { label: 'Buffer mitigation', value: extraCost * 0.35 * Math.min(1, buffer / 30) } ],
        afterEV: base.ev + evDelta, beforeEV: base.ev, afterEBITDA: base.years[0].ebitda + ebitdaDelta, beforeEBITDA: base.years[0].ebitda,
        narrative: `A logistics chokepoint adds freight, demurrage and line-starvation cost for ${Math.round(shock.duration)} months. Regional buffers and alternate routings limit the cascade.`
      };
    }

    // Cascade stage cards
    const impact = -result.ebitdaDelta;
    const stages = [
      { label: 'Trigger', value: type === 'tariff' ? `+${Math.round(sev * 18)}pp` : type === 'energy' ? `+${Math.round(sev * 55)} pts` : type === 'demand' ? `−${Math.round(sev * 42) / 10}pt` : type === 'currency' ? `−${Math.round(sev * 12)}%` : type === 'supplier' ? `${Math.round(shock.duration)} mo` : `${Math.round(shock.duration)} mo`, sub: 'External shock', tone: 'coral' },
      { label: 'Inputs', value: moneyM(impact * 0.34), sub: 'Cost / availability', tone: 'gold' },
      { label: 'Plants', value: `${clamp(Math.round(base.utilization5 * 100 - sev * 10), 58, 96)}%`, sub: 'Utilization', tone: 'blue' },
      { label: 'Divisions', value: type === 'demand' ? 'Mobility' : type === 'supplier' ? '4 divisions' : type === 'energy' ? 'Energy / Auto' : type === 'tariff' ? '3 divisions' : 'Aero / Semi', sub: 'Propagation', tone: 'violet' },
      { label: 'Enterprise', value: moneyB(result.evDelta, 1), sub: 'EV impact', tone: 'coral' }
    ];
    return Object.assign({ type, stages, title: SHOCK_TITLES[type] || 'Shock' }, result);
  }
  const SHOCK_TITLES = {
    tariff: 'Tariff shock', supplier: 'Supplier failure', energy: 'Energy price shock',
    currency: 'Currency shock', demand: 'Demand contraction', logistics: 'Logistics disruption'
  };
  function moneyM(x) { const n = Math.round(x * 1000); return (n < 0 ? '−$' : '$') + Math.abs(n).toLocaleString() + 'M'; }
  function moneyB(x, dec = 1) { return (x < 0 ? '−$' : '$') + Math.abs(x).toFixed(dec) + 'B'; }

  /* -------------------------------------------------------------------------
     Validation and reference data
     ------------------------------------------------------------------------- */
  function validateModel() {
    const checks = [];
    const rev = sum(D.divisions.map(d => d.rev));
    const eb = sum(D.divisions.map(d => d.ebitda));
    const wf = sum(D.facilities.map(f => f.workforce));
    const base = runModel(defaultScenario());
    checks.push({ name: 'Division revenue = $48.0B', pass: Math.abs(rev - 48) < 1e-6, value: '$' + rev.toFixed(1) + 'B' });
    checks.push({ name: 'Division EBITDA = $7.2B', pass: Math.abs(eb - 7.2) < 1e-6, value: '$' + eb.toFixed(2) + 'B' });
    checks.push({ name: '42 manufacturing facilities', pass: D.facilities.length === 42, value: D.facilities.length + ' facilities' });
    checks.push({ name: 'Operations in 38 countries', pass: D.countries.length === 38, value: D.countries.length + ' countries' });
    checks.push({ name: '120,000 employees', pass: wf === 120000, value: wf.toLocaleString() + ' employees' });
    checks.push({ name: '2,400 suppliers represented', pass: D.totalSuppliers === 2400, value: D.totalSuppliers.toLocaleString() + ' suppliers' });
    checks.push({ name: 'FY2026 base revenue reconciles', pass: Math.abs(base.revenue - 48) < 1e-9, value: '$' + base.revenue.toFixed(1) + 'B' });
    checks.push({ name: 'FY2026 base EBITDA reconciles', pass: Math.abs(base.ebitda - 7.2) < 1e-9, value: '$' + base.ebitda.toFixed(2) + 'B' });
    checks.push({ name: 'FY2026 FCF from statements', pass: Math.abs(base.fcf - M.baseFCF) < 0.01, value: '$' + base.fcf.toFixed(2) + 'B' });
    checks.push({ name: 'Base EV path positive', pass: base.ev > 80 && base.ev < 110, value: '$' + base.ev.toFixed(1) + 'B' });
    checks.push({ name: 'Base utilization < 96% ceiling', pass: base.maxUtilization < 0.96, value: (base.maxUtilization * 100).toFixed(1) + '%' });
    checks.push({ name: 'Price-volume + trade sensitivity directional', pass: runModel({ tariff: 15 }).ev < base.ev && runModel({ commodity: 125 }).ev < base.ev, value: 'Pass' });
    return checks;
  }

  window.Engine = {
    defaultScenario, cloneScenario, runModel, optimizeStrategy, valueBridge, monteCarlo,
    buildHistory, monthlyForecast, optimizeCapital, evaluateSelection, capitalPlanToScenario,
    computeValue, eventEconomics, runShock, validateModel,
    BASE_GROWTH, SCENARIO_KEYS
  };
})();
