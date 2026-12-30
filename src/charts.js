/* SVG chart primitives — dependency-free, responsive, print-friendly. */
(function () {
  let _uid = 0;
  const uid = p => `${p}_${++_uid}`;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const fmtSigned = (v, fmt) => (v >= 0 ? '+' : '−') + fmt(Math.abs(v));

  function niceTicks(min, max, count = 4) {
    if (min === max) { min -= 1; max += 1; }
    const span = max - min;
    const step0 = span / count;
    const mag = Math.pow(10, Math.floor(Math.log10(step0)));
    const norm = step0 / mag;
    const step = (norm >= 7.5 ? 10 : norm >= 3.5 ? 5 : norm >= 1.5 ? 2 : 1) * mag;
    const start = Math.floor(min / step) * step;
    const end = Math.ceil(max / step) * step;
    const ticks = [];
    for (let v = start; v <= end + step * 0.001; v += step) ticks.push(+v.toFixed(10));
    return ticks;
  }

  function sparkline(values, color, opts = {}) {
    if (!values || values.length < 2) return '';
    const w = opts.w || 120, h = opts.h || 36, pad = 3;
    const min = Math.min(...values), max = Math.max(...values);
    const span = max - min || 1;
    const pts = values.map((v, i) => [pad + i * (w - pad * 2) / (values.length - 1), h - pad - (v - min) / span * (h - pad * 2)]);
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('');
    const area = d + `L${pts[pts.length - 1][0].toFixed(1)},${h}L${pts[0][0].toFixed(1)},${h}Z`;
    const gid = uid('spark');
    const last = pts[pts.length - 1];
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".28"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
      <path d="${area}" fill="url(#${gid})"/>
      <path d="${d}" fill="none" stroke="${color}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" pathLength="1" class="draw-line"/>
      <circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="2.2" fill="${color}"/>
    </svg>`;
  }

  function lineChart(cfg) {
    const w = cfg.w || 760, h = cfg.h || 300;
    const m = { l: 52, r: 22, t: 24, b: 36 };
    const iw = w - m.l - m.r, ih = h - m.t - m.b;
    const all = cfg.series.flatMap(s => s.values.filter(v => v != null));
    let min = cfg.yMin != null ? cfg.yMin : Math.min(...all);
    let max = cfg.yMax != null ? cfg.yMax : Math.max(...all);
    const pad = (max - min) * 0.12 || 1;
    min -= pad * 0.35; max += pad;
    const ticks = niceTicks(min, max, 4);
    const yMin = ticks[0], yMax = ticks[ticks.length - 1];
    const x = i => m.l + i * iw / (cfg.labels.length - 1);
    const y = v => m.t + ih - (v - yMin) / (yMax - yMin) * ih;
    const yFmt = cfg.yFormat || (v => v.toFixed(0));
    const gid = uid('line');
    let svg = `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(cfg.aria || 'Line chart')}">`;
    svg += `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cfg.series[0].color}" stop-opacity=".20"/><stop offset="1" stop-color="${cfg.series[0].color}" stop-opacity="0"/></linearGradient></defs>`;
    ticks.forEach(t => {
      const yy = y(t);
      svg += `<line x1="${m.l}" x2="${w - m.r}" y1="${yy.toFixed(1)}" y2="${yy.toFixed(1)}" stroke="rgba(183,222,208,.10)" stroke-width="1"/>`;
      svg += `<text x="${m.l - 10}" y="${(yy + 3.5).toFixed(1)}" text-anchor="end" class="chart-tick">${esc(yFmt(t))}</text>`;
    });
    cfg.labels.forEach((lab, i) => {
      svg += `<text x="${x(i).toFixed(1)}" y="${h - 12}" text-anchor="middle" class="chart-tick">${esc(lab)}</text>`;
    });
    if (cfg.annotations) {
      cfg.annotations.forEach(a => {
        const xx = x(a.index), yy = y(a.value);
        svg += `<line x1="${xx.toFixed(1)}" x2="${xx.toFixed(1)}" y1="${m.t}" y2="${m.t + ih}" stroke="${a.color || 'rgba(232,187,114,.35)'}" stroke-width="1" stroke-dasharray="3 5"/>`;
        svg += `<text x="${(xx + 6).toFixed(1)}" y="${(m.t + 12 + (a.dy || 0)).toFixed(1)}" class="chart-note" fill="${a.color || '#e8bb72'}">${esc(a.label)}</text>`;
      });
    }
    cfg.series.forEach((s, si) => {
      const pts = s.values.map((v, i) => [x(i), y(v)]);
      const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('');
      if (s.area) {
        const area = d + `L${pts[pts.length - 1][0].toFixed(1)},${(m.t + ih).toFixed(1)}L${pts[0][0].toFixed(1)},${(m.t + ih).toFixed(1)}Z`;
        svg += `<path d="${area}" fill="url(#${gid})" opacity="${si === 0 ? 1 : 0.5}"/>`;
      }
      svg += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.width || 2.4}" stroke-linecap="round" stroke-linejoin="round" ${s.dashed ? 'stroke-dasharray="6 6"' : ''} pathLength="1" class="draw-line" style="animation-delay:${si * 0.12}s"/>`;
      const last = pts[pts.length - 1];
      svg += `<circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="4" fill="#081512" stroke="${s.color}" stroke-width="2"/>`;
      if (s.endLabel) {
        svg += `<text x="${(last[0] - 8).toFixed(1)}" y="${(last[1] - 11).toFixed(1)}" text-anchor="end" class="chart-endlabel" fill="${s.color}">${esc(s.endLabel)}</text>`;
      }
    });
    svg += '</svg>';
    return svg;
  }

  function fanChart(cfg) {
    // cfg: { history:[{label,value}], forecast:[{p10,p50,p90,case,base,label}], yFormat, markers:[{index,label}], metricLabel }
    const w = 920, h = 390;
    const m = { l: 54, r: 24, t: 34, b: 40 };
    const iw = w - m.l - m.r, ih = h - m.t - m.b;
    const hist = cfg.history, fc = cfg.forecast;
    const total = hist.length + fc.length;
    const all = hist.map(x => x.value).concat(fc.flatMap(x => [x.p10, x.p90, x.case, x.base]));
    let min = Math.min(...all), max = Math.max(...all);
    const pad = (max - min) * 0.10 || 1;
    min -= pad; max += pad * 0.7;
    const ticks = niceTicks(min, max, 5);
    const yMin = ticks[0], yMax = ticks[ticks.length - 1];
    const x = i => m.l + i * iw / (total - 1);
    const y = v => m.t + ih - (v - yMin) / (yMax - yMin) * ih;
    const yFmt = cfg.yFormat || (v => v.toFixed(0));
    const gidBand = uid('fanband'), gidHist = uid('fanhist');
    let svg = `<svg class="chart chart-fan" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(cfg.aria || 'Probability forecast')}">`;
    svg += `<defs>
      <linearGradient id="${gidBand}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#69dcb9" stop-opacity=".26"/><stop offset=".55" stop-color="#69dcb9" stop-opacity=".10"/><stop offset="1" stop-color="#69dcb9" stop-opacity=".03"/></linearGradient>
      <linearGradient id="${gidHist}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fa9a1" stop-opacity=".20"/><stop offset="1" stop-color="#8fa9a1" stop-opacity="0"/></linearGradient>
    </defs>`;
    ticks.forEach(t => {
      const yy = y(t);
      svg += `<line x1="${m.l}" x2="${w - m.r}" y1="${yy.toFixed(1)}" y2="${yy.toFixed(1)}" stroke="rgba(183,222,208,.10)" stroke-width="1"/>`;
      svg += `<text x="${m.l - 10}" y="${(yy + 3.5).toFixed(1)}" text-anchor="end" class="chart-tick">${esc(yFmt(t))}</text>`;
    });
    // vertical year guides
    const yearStarts = [];
    for (let i = 0; i < total; i += 12) {
      const yr = i < hist.length ? 2024 + Math.floor(i / 12) : 2027 + Math.floor((i - hist.length) / 12);
      yearStarts.push({ i, yr });
      const xx = x(i);
      svg += `<line x1="${xx.toFixed(1)}" x2="${xx.toFixed(1)}" y1="${m.t}" y2="${m.t + ih}" stroke="rgba(183,222,208,.07)" stroke-width="1"/>`;
      svg += `<text x="${xx.toFixed(1)}" y="${h - 14}" text-anchor="middle" class="chart-tick">${yr}</text>`;
    }
    // forecast divider
    const divX = x(hist.length);
    svg += `<line x1="${divX.toFixed(1)}" x2="${divX.toFixed(1)}" y1="${m.t}" y2="${m.t + ih}" stroke="rgba(232,187,114,.55)" stroke-width="1.2" stroke-dasharray="4 5"/>`;
    svg += `<rect x="${(divX - 48).toFixed(1)}" y="${m.t - 24}" width="58" height="18" rx="9" fill="rgba(232,187,114,.12)" stroke="rgba(232,187,114,.28)"/><text x="${(divX - 19).toFixed(1)}" y="${m.t - 11}" text-anchor="middle" class="chart-note" fill="#e8bb72" style="letter-spacing:.12em">FORECAST</text>`;

    // fan band
    const upper = fc.map((p, i) => [x(hist.length + i), y(p.p90)]);
    const lower = fc.map((p, i) => [x(hist.length + i), y(p.p10)]).reverse();
    const bandD = upper.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('') +
      lower.map(p => 'L' + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('') + 'Z';
    svg += `<path d="${bandD}" fill="url(#${gidBand})"/>`;

    // history area & line
    const hp = hist.map((p, i) => [x(i), y(p.value)]);
    const hd = hp.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('');
    const hArea = hd + `L${hp[hp.length - 1][0].toFixed(1)},${(m.t + ih).toFixed(1)}L${hp[0][0].toFixed(1)},${(m.t + ih).toFixed(1)}Z`;
    svg += `<path d="${hArea}" fill="url(#${gidHist})"/>`;
    svg += `<path d="${hd}" fill="none" stroke="#dce9e3" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`;

    // forecast lines
    const path = (field, color, width, dash, cls) => {
      const pts = fc.map((p, i) => [x(hist.length + i), y(p[field])]);
      const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('');
      return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${dash ? 'stroke-dasharray="5 6"' : ''} pathLength="1" class="${cls || 'draw-line'}"/>`;
    };
    svg += path('base', '#8fa6a0', 1.6, true, '');
    svg += path('p90', 'rgba(141,227,193,.55)', 1.1, true, '');
    svg += path('p10', 'rgba(141,227,193,.55)', 1.1, true, '');
    svg += path('case', '#8de3c1', 2.7, false, 'draw-line');
    svg += path('p50', '#f3ead8', 1.3, true, '');

    // end dots & labels
    const lastFc = fc[fc.length - 1];
    const lastI = total - 1;
    svg += `<circle cx="${x(lastI).toFixed(1)}" cy="${y(lastFc.case).toFixed(1)}" r="4.2" fill="#081512" stroke="#8de3c1" stroke-width="2"/>`;
    svg += `<text x="${(x(lastI) - 8).toFixed(1)}" y="${(y(lastFc.case) - 10).toFixed(1)}" text-anchor="end" class="chart-endlabel" fill="#8de3c1">${esc(yFmt(lastFc.case))}</text>`;

    // probability labels at end
    svg += `<text x="${(x(lastI) - 8).toFixed(1)}" y="${(y(lastFc.p90) + 3).toFixed(1)}" text-anchor="end" class="chart-tick" style="font-size:9px">P90 ${esc(yFmt(lastFc.p90))}</text>`;
    svg += `<text x="${(x(lastI) - 8).toFixed(1)}" y="${(y(lastFc.p10) + 3).toFixed(1)}" text-anchor="end" class="chart-tick" style="font-size:9px">P10 ${esc(yFmt(lastFc.p10))}</text>`;

    (cfg.markers || []).forEach(mk => {
      const xx = x(mk.index);
      svg += `<line x1="${xx.toFixed(1)}" x2="${xx.toFixed(1)}" y1="${m.t + 6}" y2="${m.t + ih - 8}" stroke="${mk.color || 'rgba(232,187,114,.42)'}" stroke-width="1" stroke-dasharray="2 5"/>`;
      svg += `<circle cx="${xx.toFixed(1)}" cy="${mk.y != null ? y(mk.y) : m.t + 14}" r="3.2" fill="${mk.color || '#e8bb72'}"/>`;
      const anchor = mk.align === 'end' ? 'end' : 'start';
      const dx = mk.align === 'end' ? -8 : 8;
      svg += `<text x="${(xx + dx).toFixed(1)}" y="${(mk.y != null ? y(mk.y) - 10 : m.t + 4).toFixed(1)}" text-anchor="${anchor}" class="chart-note" fill="${mk.color || '#e8bb72'}">${esc(mk.label)}</text>`;
    });
    svg += '</svg>';
    return svg;
  }

  function waterfall(cfg) {
    // cfg: { items:[{label,value,type}], yMin, yMax, yFormat }
    const w = cfg.w || 760, h = cfg.h || 320;
    const m = { l: 54, r: 18, t: 30, b: 62 };
    const iw = w - m.l - m.r, ih = h - m.t - m.b;
    const items = cfg.items;
    let running = 0, vals = [];
    items.forEach((it, idx) => {
      if (it.type === 'total') { running = it.value; vals.push({ from: it.value, to: it.value, running }); }
      else { const from = running; running += it.value; vals.push({ from, to: running, running }); }
    });
    const all = vals.flatMap(v => [v.from, v.to]).concat(items.filter(i => i.type === 'total').map(i => i.value));
    let min = Math.min(...all), max = Math.max(...all);
    const pad = (max - min) * 0.12 || 1;
    if (cfg.yMin != null) min = cfg.yMin; else min -= pad;
    if (cfg.yMax != null) max = cfg.yMax; else max += pad;
    const yFmt = cfg.yFormat || (v => v.toFixed(1));
    const ticks = niceTicks(min, max, 4);
    const yMin = ticks[0], yMax = ticks[ticks.length - 1];
    const y = v => m.t + ih - (v - yMin) / (yMax - yMin) * ih;
    const slot = iw / items.length;
    const bw = Math.min(58, slot * 0.58);
    const gid = uid('wf');
    let svg = `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(cfg.aria || 'Waterfall chart')}">`;
    ticks.forEach(t => {
      const yy = y(t);
      svg += `<line x1="${m.l}" x2="${w - m.r}" y1="${yy.toFixed(1)}" y2="${yy.toFixed(1)}" stroke="rgba(183,222,208,.10)"/>`;
      svg += `<text x="${m.l - 10}" y="${(yy + 3.5).toFixed(1)}" text-anchor="end" class="chart-tick">${esc(yFmt(t))}</text>`;
    });
    items.forEach((it, i) => {
      const v = vals[i];
      const cx = m.l + slot * (i + 0.5), x0 = cx - bw / 2;
      let top, bottom, color, cls;
      if (it.type === 'total') {
        top = y(Math.max(v.to, yMin)); bottom = y(Math.min(v.to, yMax));
        if (bottom - top < 2) bottom = top + 2;
        color = it.color || '#e8ddc8';
        cls = 'wf-total';
      } else {
        top = y(Math.max(v.from, v.to)); bottom = y(Math.min(v.from, v.to));
        if (bottom - top < 1.5) bottom = top + 1.5;
        color = it.value >= 0 ? '#74dcb8' : '#ff8578';
        cls = 'wf-delta';
      }
      svg += `<rect x="${x0.toFixed(1)}" y="${top.toFixed(1)}" width="${bw.toFixed(1)}" height="${(bottom - top).toFixed(1)}" rx="3" fill="${color}" opacity="${it.type === 'total' ? .92 : .86}" class="${cls}"/>`;
      // connector
      if (i < items.length - 1) {
        const next = vals[i + 1];
        const connY = y(v.to);
        const nextX = m.l + slot * (i + 1.5) - bw / 2;
        svg += `<line x1="${(x0 + bw).toFixed(1)}" x2="${nextX.toFixed(1)}" y1="${connY.toFixed(1)}" y2="${connY.toFixed(1)}" stroke="rgba(190,220,210,.22)" stroke-width="1" stroke-dasharray="2 4"/>`;
      }
      const valStr = it.type === 'total' ? yFmt(it.value) : fmtSigned(it.value, yFmt);
      const labelY = it.value >= 0 ? top - 7 : bottom + 14;
      svg += `<text x="${cx.toFixed(1)}" y="${labelY.toFixed(1)}" text-anchor="middle" class="chart-val" fill="${it.type === 'total' ? '#f3ead8' : (it.value >= 0 ? '#8de3c1' : '#ff9b90')}">${esc(valStr)}</text>`;
      // wrapped label
      const words = String(it.label).split(' ');
      const lines = [];
      let line = '';
      words.forEach(wd => { if ((line + ' ' + wd).trim().length > 13) { lines.push(line.trim()); line = wd; } else line = (line + ' ' + wd).trim(); });
      if (line) lines.push(line);
      lines.slice(0, 2).forEach((ln, li) => {
        svg += `<text x="${cx.toFixed(1)}" y="${(m.t + ih + 19 + li * 12).toFixed(1)}" text-anchor="middle" class="chart-xlabel">${esc(ln)}</text>`;
      });
    });
    svg += '</svg>';
    return svg;
  }

  function donut(segments, opts = {}) {
    const size = opts.size || 220, sw = opts.stroke || 26, r = (size - sw) / 2 - 2, c = size / 2;
    const total = segments.reduce((s, x) => s + Math.max(0, x.value), 0) || 1;
    const circ = 2 * Math.PI * r;
    let offset = 0;
    let svg = `<svg class="donut" viewBox="0 0 ${size} ${size}" role="img" aria-label="${esc(opts.aria || 'Donut chart')}">`;
    svg += `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="rgba(190,220,210,.08)" stroke-width="${sw}"/>`;
    segments.forEach(seg => {
      const frac = Math.max(0, seg.value) / total;
      const len = Math.max(0, frac * circ - 2.2);
      if (len <= 0.2) return;
      svg += `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${seg.color}" stroke-width="${sw}" stroke-dasharray="${len.toFixed(2)} ${(circ - len).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${c} ${c})" stroke-linecap="butt"/>`;
      offset += frac * circ;
    });
    if (opts.centerTop || opts.centerSub) {
      svg += `<text x="${c}" y="${c - 2}" text-anchor="middle" class="donut-top">${esc(opts.centerTop || '')}</text>`;
      svg += `<text x="${c}" y="${c + 18}" text-anchor="middle" class="donut-sub">${esc(opts.centerSub || '')}</text>`;
    }
    svg += '</svg>';
    return svg;
  }

  function radar(cfg) {
    const w = cfg.w || 460, h = cfg.h || 350, cx = w / 2, cy = h / 2 + 4, R = Math.min(w, h) * 0.31;
    const axes = cfg.axes, n = axes.length;
    const angle = i => -Math.PI / 2 + i * 2 * Math.PI / n;
    const pt = (i, val) => [cx + Math.cos(angle(i)) * R * val / 100, cy + Math.sin(angle(i)) * R * val / 100];
    let svg = `<svg class="chart radar" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(cfg.aria || 'Radar comparison')}">`;
    [25, 50, 75, 100].forEach(level => {
      const pts = axes.map((_, i) => pt(i, level).map(v => v.toFixed(1)).join(',')).join(' ');
      svg += `<polygon points="${pts}" fill="${level === 100 ? 'rgba(141,227,193,.025)' : 'none'}" stroke="rgba(183,222,208,.12)" stroke-width="1"/>`;
    });
    axes.forEach((ax, i) => {
      const p = pt(i, 100);
      svg += `<line x1="${cx}" y1="${cy}" x2="${p[0].toFixed(1)}" y2="${p[1].toFixed(1)}" stroke="rgba(183,222,208,.11)"/>`;
      const lp = pt(i, 123);
      const cos = Math.cos(angle(i));
      const anchor = Math.abs(cos) < 0.25 ? 'middle' : cos > 0 ? 'start' : 'end';
      const dy = Math.sin(angle(i)) > 0.5 ? 6 : Math.sin(angle(i)) < -0.5 ? -2 : 4;
      svg += `<text x="${lp[0].toFixed(1)}" y="${(lp[1] + dy).toFixed(1)}" text-anchor="${anchor}" class="radar-label">${esc(ax)}</text>`;
    });
    cfg.series.forEach((s, si) => {
      const pts = s.values.map((v, i) => pt(i, v));
      const d = pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
      svg += `<polygon points="${d}" fill="${s.color}" fill-opacity=".10" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" class="radar-poly" style="animation-delay:${si * .12}s"/>`;
      pts.forEach(p => { svg += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6" fill="#081512" stroke="${s.color}" stroke-width="1.8"/>`; });
    });
    svg += '</svg>';
    return svg;
  }

  function scatter(cfg) {
    // points: {x,y,size,color,label,selected,frontier,highlight}
    const w = cfg.w || 540, h = cfg.h || 360;
    const m = { l: 58, r: 26, t: 26, b: 48 };
    const iw = w - m.l - m.r, ih = h - m.t - m.b;
    const xs = cfg.points.map(p => p.x), ys = cfg.points.map(p => p.y);
    let xmin = cfg.xMin != null ? cfg.xMin : Math.min(...xs), xmax = cfg.xMax != null ? cfg.xMax : Math.max(...xs);
    let ymin = cfg.yMin != null ? cfg.yMin : Math.min(...ys), ymax = cfg.yMax != null ? cfg.yMax : Math.max(...ys);
    const xpad = (xmax - xmin) * 0.14 || 1, ypad = (ymax - ymin) * 0.14 || 1;
    if (cfg.xMin == null) { xmin -= xpad; xmax += xpad; }
    if (cfg.yMin == null) { ymin -= ypad * 0.5; ymax += ypad; }
    const xt = niceTicks(xmin, xmax, 4), yt = niceTicks(ymin, ymax, 4);
    xmin = xt[0]; xmax = xt[xt.length - 1]; ymin = yt[0]; ymax = yt[yt.length - 1];
    const x = v => m.l + (v - xmin) / (xmax - xmin) * iw;
    const y = v => m.t + ih - (v - ymin) / (ymax - ymin) * ih;
    const xFmt = cfg.xFormat || (v => v.toFixed(0));
    const yFmt = cfg.yFormat || (v => v.toFixed(1));
    const gid = uid('scatter');
    let svg = `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(cfg.aria || 'Scatter plot')}">`;
    svg += `<defs><radialGradient id="${gid}"><stop offset="0" stop-color="#8de3c1" stop-opacity=".55"/><stop offset="1" stop-color="#8de3c1" stop-opacity="0"/></radialGradient></defs>`;
    xt.forEach(t => {
      const xx = x(t);
      svg += `<line x1="${xx.toFixed(1)}" x2="${xx.toFixed(1)}" y1="${m.t}" y2="${m.t + ih}" stroke="rgba(183,222,208,.08)"/>`;
      svg += `<text x="${xx.toFixed(1)}" y="${h - 24}" text-anchor="middle" class="chart-tick">${esc(xFmt(t))}</text>`;
    });
    yt.forEach(t => {
      const yy = y(t);
      svg += `<line x1="${m.l}" x2="${w - m.r}" y1="${yy.toFixed(1)}" y2="${yy.toFixed(1)}" stroke="rgba(183,222,208,.08)"/>`;
      svg += `<text x="${m.l - 10}" y="${(yy + 3.5).toFixed(1)}" text-anchor="end" class="chart-tick">${esc(yFmt(t))}</text>`;
    });
    svg += `<text x="${m.l + iw / 2}" y="${h - 6}" text-anchor="middle" class="axis-label">${esc(cfg.xLabel || '')}</text>`;
    svg += `<text transform="translate(14 ${m.t + ih / 2}) rotate(-90)" text-anchor="middle" class="axis-label">${esc(cfg.yLabel || '')}</text>`;

    // Frontier line
    if (cfg.frontier && cfg.frontier.length > 1) {
      const fp = cfg.frontier.filter(p => p.npv > 0).sort((a, b) => a.risk - b.risk);
      if (fp.length > 1) {
        const d = fp.map((p, i) => (i ? 'L' : 'M') + x(p.risk).toFixed(1) + ',' + y(p.npv).toFixed(1)).join('');
        svg += `<path d="${d}" fill="none" stroke="#e8bb72" stroke-width="1.6" stroke-dasharray="5 5" opacity=".8"/>`;
      }
    }

    // points sorted so selected on top
    const sorted = cfg.points.slice().sort((a, b) => (a.selected ? 1 : 0) - (b.selected ? 1 : 0));
    sorted.forEach(p => {
      const r = p.r || (4 + Math.sqrt(p.size || 100) * 0.22);
      const cx = x(p.x), cy = y(p.y);
      if (p.selected) {
        svg += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(r + 6).toFixed(1)}" fill="${p.color}" opacity=".12"/>`;
        svg += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${p.color}" opacity=".88" stroke="#081512" stroke-width="1.5"/>`;
      } else {
        svg += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="rgba(8,21,18,.6)" stroke="${p.color}" stroke-width="1.5" opacity=".72"/>`;
      }
      if (p.label && (p.selected || p.showLabel)) {
        const anchor = cx > w - 110 ? 'end' : 'start';
        const dx = anchor === 'end' ? -r - 5 : r + 5;
        svg += `<text x="${(cx + dx).toFixed(1)}" y="${(cy + 3).toFixed(1)}" text-anchor="${anchor}" class="scatter-label">${esc(p.label)}</text>`;
      }
      svg += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(r + 3).toFixed(1)}" fill="transparent"><title>${esc(p.label || '')} · ${esc(cfg.xLabel || 'x')}: ${esc(xFmt(p.x))} · ${esc(cfg.yLabel || 'y')}: ${esc(yFmt(p.y))}</title></circle>`;
    });
    svg += '</svg>';
    return svg;
  }

  function tornado(items, cfg = {}) {
    const w = cfg.w || 700, h = cfg.h || 310;
    const m = { l: 158, r: 74, t: 22, b: 28 };
    const iw = w - m.l - m.r, ih = h - m.t - m.b;
    const maxAbs = Math.max(...items.flatMap(it => [Math.abs(it.low || 0), Math.abs(it.high || 0)]), 0.1) * 1.12;
    const mid = m.l + iw / 2;
    const rowH = ih / items.length;
    const bh = Math.min(18, rowH * 0.58);
    const x = v => mid + v / maxAbs * (iw / 2);
    let svg = `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(cfg.aria || 'Sensitivity tornado')}">`;
    [0, 0.5, 1].forEach((f, i) => {
      [-1, 1].forEach(sgn => {
        const xx = mid + sgn * f * (iw / 2);
        svg += `<line x1="${xx.toFixed(1)}" x2="${xx.toFixed(1)}" y1="${m.t}" y2="${m.t + ih}" stroke="rgba(183,222,208,${i === 0 ? '.20' : '.07'})" ${i === 0 ? '' : 'stroke-dasharray="2 5"'}/>`;
      });
    });
    items.forEach((it, i) => {
      const cy = m.t + rowH * (i + 0.5);
      svg += `<text x="${m.l - 14}" y="${(cy + 3.5).toFixed(1)}" text-anchor="end" class="tornado-label">${esc(it.label)}</text>`;
      const low = it.low || 0, high = it.high || 0;
      // low bar
      if (Math.abs(low) > 0.001) {
        const x0 = x(Math.min(0, low)), x1 = x(0);
        svg += `<rect x="${x0.toFixed(1)}" y="${(cy - bh / 2).toFixed(1)}" width="${Math.max(1, x1 - x0).toFixed(1)}" height="${bh}" rx="2" fill="#ff8578" opacity=".86"/>`;
        svg += `<text x="${(x0 - 6).toFixed(1)}" y="${(cy + 3.5).toFixed(1)}" text-anchor="end" class="tornado-val" fill="#ff9b90">${esc(cfg.format ? cfg.format(low) : low.toFixed(1))}</text>`;
      }
      if (Math.abs(high) > 0.001) {
        const x0 = x(0), x1 = x(Math.max(0, high));
        svg += `<rect x="${x0.toFixed(1)}" y="${(cy - bh / 2).toFixed(1)}" width="${Math.max(1, x1 - x0).toFixed(1)}" height="${bh}" rx="2" fill="#74dcb8" opacity=".86"/>`;
        svg += `<text x="${(x1 + 6).toFixed(1)}" y="${(cy + 3.5).toFixed(1)}" text-anchor="start" class="tornado-val" fill="#8de3c1">${esc(cfg.format ? cfg.format(high) : '+' + high.toFixed(1))}</text>`;
      }
    });
    svg += '</svg>';
    return svg;
  }

  function gauge(score, opts = {}) {
    const w = 190, h = 118, cx = 95, cy = 96, r = 68;
    const pct = Math.max(0, Math.min(100, score));
    const color = opts.color || (pct >= 70 ? '#e8bb72' : pct >= 55 ? '#8de3c1' : '#ff8578');
    const arc = `M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`;
    let svg = `<svg class="gauge" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(opts.label || 'Gauge')}">`;
    svg += `<path d="${arc}" fill="none" stroke="rgba(190,220,210,.13)" stroke-width="12" stroke-linecap="round"/>`;
    svg += `<path d="${arc}" fill="none" stroke="${color}" stroke-width="12" stroke-linecap="round" pathLength="100" stroke-dasharray="${pct} 100" class="gauge-arc"/>`;
    svg += `<text x="${cx}" y="${cy - 11}" text-anchor="middle" class="gauge-num">${Math.round(pct)}</text>`;
    svg += `<text x="${cx}" y="${cy + 9}" text-anchor="middle" class="gauge-label">${esc(opts.sub || '/ 100')}</text>`;
    svg += '</svg>';
    return svg;
  }

  window.Charts = { sparkline, lineChart, fanChart, waterfall, donut, radar, scatter, tornado, gauge, niceTicks };
})();
